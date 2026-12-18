import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const DEFAULT_ADMIN_EMAIL = 'y59855186@gmail.com';
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);
const REGISTRATIONS_STORE_PATH = '/tmp/clasnet_prakerin_registrations.json';
const VISIT_STATS_STORE_PATH = '/tmp/clasnet_visit_stats.json';

const fileLocks = new Map<string, Promise<unknown>>();
function withFileLock<T>(filePath: string, task: () => Promise<T>): Promise<T> {
  const prev = fileLocks.get(filePath) || Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const cleanup = next.catch(() => undefined);
  fileLocks.set(filePath, cleanup);
  void cleanup.finally(() => {
    if (fileLocks.get(filePath) === cleanup) {
      fileLocks.delete(filePath);
    }
  });
  return next;
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

let cachedFirebaseConfig: FirebaseAppletConfig | null = null;
function getFirebaseConfig(): FirebaseAppletConfig | null {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  try {
    const raw = readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    cachedFirebaseConfig = JSON.parse(raw) as FirebaseAppletConfig;
    return cachedFirebaseConfig;
  } catch {
    return null;
  }
}

async function verifyAdminBearerToken(
  req: express.Request
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) return null;

  const fbConfig = getFirebaseConfig();
  if (!fbConfig?.apiKey || !fbConfig?.projectId) return null;

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!lookupRes.ok) return null;
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = lookupData.users?.[0];
    if (!user?.localId || !user?.email || user.emailVerified !== true) {
      return null;
    }

    const emailLower = user.email.toLowerCase();
    if (ADMIN_EMAILS.has(emailLower)) {
      return { uid: user.localId, email: user.email };
    }

    const dbId = fbConfig.firestoreDatabaseId || '(default)';
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      fbConfig.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}`;
    const adminRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (adminRes.ok) {
      return { uid: user.localId, email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIpv4(normalized.slice('::ffff:'.length));
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  if (
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }
  return false;
}

function isBlockedIp(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 4) return isPrivateIpv4(ip);
  if (kind === 6) return isPrivateIpv6(ip);
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Format tautan tidak valid. Pastikan diawali http:// atau https://.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Tautan harus menggunakan protokol http:// atau https://.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Tautan tidak boleh menyertakan kredensial login.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Tautan lokal atau jaringan internal tidak dapat diakses oleh analyzer.');
  }

  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error('Alamat IP privat atau loopback tidak diizinkan.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some((r) => isBlockedIp(r.address))) {
      throw new Error('Host tautan mengarah ke alamat jaringan privat yang tidak diizinkan.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('jaringan privat')) {
      throw err;
    }
    throw new Error(`Domain "${host}" tidak dapat diresolusi atau tidak dapat diakses.`);
  }

  return parsed;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractPageSignals(html: string): {
  pageTitle: string;
  metaDescription: string;
  bodyExcerpt: string;
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitleMatch = html.match(
    /<meta[^>]+(?:property|name)=["']og:title["'][^>]+content=["']([^"']+)["']/i
  );
  const descMatch =
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
    ) ||
    html.match(
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
    );

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    pageTitle: decodeHtmlEntities((ogTitleMatch?.[1] || titleMatch?.[1] || '').trim()).slice(0, 200),
    metaDescription: decodeHtmlEntities((descMatch?.[1] || '').trim()).slice(0, 400),
    bodyExcerpt: decodeHtmlEntities(stripped).slice(0, 2600),
  };
}

async function fetchSafeUrlSummary(rawUrl: string): Promise<{
  url: string;
  reachable: boolean;
  contextText: string;
}> {
  const validated = await validatePublicUrl(rawUrl);
  let targetUrl = validated;

  for (let hop = 0; hop < 2; hop++) {
    const res = await fetch(targetUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(6000),
      headers: {
        'User-Agent': 'ClasnetPrakerinPortal/1.0 (+https://prakerin.clasnet.id)',
        Accept: 'text/html,application/xhtml+xml,text/plain,application/json;q=0.8',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) break;
      const nextUrl = new URL(location, targetUrl).toString();
      targetUrl = await validatePublicUrl(nextUrl);
      continue;
    }

    if (!res.ok) {
      return {
        url: targetUrl.toString(),
        reachable: false,
        contextText: `HTTP ${res.status} saat mengakses ${targetUrl.hostname}.`,
      };
    }

    const contentType = res.headers.get('content-type') || '';
    const reader = res.body?.getReader();
    let rawText = '';
    if (reader) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let totalBytes = 0;
      const maxBytes = 64 * 1024;
      while (totalBytes < maxBytes) {
        const { value, done } = await reader.read();
        if (done || !value) break;
        totalBytes += value.byteLength;
        rawText += decoder.decode(value, { stream: true });
      }
      await reader.cancel().catch(() => {});
    }

    const parts: string[] = [`URL: ${targetUrl.toString()}`];

    if (contentType.includes('html')) {
      const signals = extractPageSignals(rawText);
      if (signals.pageTitle) parts.push(`Judul Halaman: ${signals.pageTitle}`);
      if (signals.metaDescription) parts.push(`Meta Deskripsi: ${signals.metaDescription}`);
      if (signals.bodyExcerpt) parts.push(`Cuplikan Konten Halaman: ${signals.bodyExcerpt}`);
    } else if (contentType.includes('json') || contentType.includes('text')) {
      parts.push(`Cuplikan Konten: ${rawText.slice(0, 2600)}`);
    }

    // Bonus enrichment if public GitHub repository
    if (
      targetUrl.hostname === 'github.com' ||
      targetUrl.hostname === 'www.github.com'
    ) {
      const segments = targetUrl.pathname.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const owner = encodeURIComponent(segments[0]);
        const repo = encodeURIComponent(segments[1].replace(/\.git$/, ''));
        try {
          const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
            signal: AbortSignal.timeout(4000),
            headers: {
              'User-Agent': 'ClasnetPrakerinPortal/1.0',
              Accept: 'application/vnd.github+json',
            },
          });
          if (ghRes.ok) {
            const ghData = (await ghRes.json()) as {
              description?: string;
              language?: string;
              topics?: string[];
            };
            if (ghData.description) parts.push(`Deskripsi Repo GitHub: ${ghData.description}`);
            if (ghData.language) parts.push(`Bahasa Utama: ${ghData.language}`);
            if (Array.isArray(ghData.topics) && ghData.topics.length > 0) {
              parts.push(`Topik GitHub: ${ghData.topics.slice(0, 8).join(', ')}`);
            }
          }
        } catch {
          // Non-fatal fallback
        }
      }
    }

    return {
      url: targetUrl.toString(),
      reachable: true,
      contextText: parts.join('\n'),
    };
  }

  return {
    url: targetUrl.toString(),
    reachable: false,
    contextText: `Terlalu banyak pengalihan pada tautan ${targetUrl.hostname}.`,
  };
}

interface GenerateDescriptionBody {
  title?: string;
  url?: string;
  repoUrl?: string;
  division?: string;
  workType?: 'digital' | 'non-digital';
  technologiesHint?: string;
}

const DESCRIPTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Ringkasan singkat karya dalam 1-2 kalimat bahasa Indonesia (maksimal 240 karakter).',
    },
    problemBackground: {
      type: 'string',
      description: 'Latar belakang masalah atau kebutuhan yang dijawab karya ini (2-3 kalimat bahasa Indonesia).',
    },
    solutionOverview: {
      type: 'string',
      description: 'Penjelasan solusi, fitur utama, dan alur implementasi atau proses pengerjaan karya (2-4 kalimat bahasa Indonesia).',
    },
    suggestedTechnologies: {
      type: 'array',
      items: { type: 'string' },
      description: 'Daftar 3 sampai 6 teknologi, perangkat lunak, atau alat/bahan utama yang relevan dengan karya.',
    },
    analysisNote: {
      type: 'string',
      description: 'Catatan singkat bahasa Indonesia mengenai sumber analisis yang digunakan (misal dari tautan karya atau judul).',
    },
  },
  required: [
    'summary',
    'problemBackground',
    'solutionOverview',
    'suggestedTechnologies',
    'analysisNote',
  ],
};

function parseJsonOutput(rawText: string | undefined) {
  if (!rawText) {
    throw new Error('Model tidak mengembalikan teks respons.');
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  return JSON.parse(cleaned) as {
    summary: string;
    problemBackground: string;
    solutionOverview: string;
    suggestedTechnologies: string[];
    analysisNote: string;
  };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/ai/generate-description', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Tambahkan GEMINI_API_KEY di panel Settings > Secrets AI Studio, lalu coba lagi.',
      });
    }

    const body = (req.body || {}) as GenerateDescriptionBody;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const rawDemoUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const rawRepoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';
    const division = typeof body.division === 'string' ? body.division.trim() : 'RPL / PPLG';
    const workType = body.workType === 'non-digital' ? 'non-digital' : 'digital';
    const technologiesHint =
      typeof body.technologiesHint === 'string' ? body.technologiesHint.trim().slice(0, 200) : '';

    if (title.length < 3 || title.length > 180) {
      return res.status(400).json({
        error: 'Judul karya wajib diisi (minimal 3 karakter, maksimal 180 karakter) sebelum menggunakan bantuan AI.',
      });
    }

    const collectedContexts: string[] = [];
    const validPublicUrls: string[] = [];

    for (const candidate of [rawDemoUrl, rawRepoUrl]) {
      if (!candidate) continue;
      try {
        const fetched = await fetchSafeUrlSummary(candidate);
        validPublicUrls.push(fetched.url);
        collectedContexts.push(fetched.contextText);
      } catch (err) {
        return res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Salah satu tautan karya tidak valid atau tidak dapat diverifikasi.',
        });
      }
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction =
      'Anda adalah mentor teknis senior di Clasnet yang membantu peserta Prakerin/PKL menulis dokumentasi karya secara akurat, jujur, dan ringkas dalam Bahasa Indonesia. ' +
      'Selalu dasarkan deskripsi secara ketat pada judul karya, kategori divisi, dan isi tautan proyek jika tersedia. ' +
      'Jangan mengarang fitur yang tidak berdasar atau klaim berlebihan; tulis profesional, jelas, dan mudah dipahami penguji sekolah maupun pembimbing industri.';

    const promptLines = [
      `Judul Karya: ${title}`,
      `Divisi / Kategori: ${division}`,
      `Jenis Karya: ${workType === 'non-digital' ? 'Karya Non-Digital / Fisik' : 'Karya Digital'}`,
    ];

    if (technologiesHint) {
      promptLines.push(`Petunjuk Teknologi/Alat Awal: ${technologiesHint}`);
    }

    if (collectedContexts.length > 0) {
      promptLines.push('', 'Hasil Analisis Tautan Karya:', ...collectedContexts);
    } else {
      promptLines.push(
        '',
        'Catatan: Tidak ada tautan eksternal yang dilampirkan. Susun deskripsi yang akurat dan realistis berdasarkan judul dan divisi karya tersebut.'
      );
    }

    const userInput = promptLines.join('\n');

    try {
      let interaction;
      if (validPublicUrls.length > 0) {
        try {
          interaction = await ai.interactions.create({
            model: MODEL_NAME,
            system_instruction: systemInstruction,
            input: `${userInput}\n\nAnalisislah tautan (${validPublicUrls.join(', ')}) bila dapat diakses untuk memvalidasi isi proyek sebelum menyusun ringkasan, latar belakang masalah, solusi & implementasi, serta daftar teknologi.`,
            tools: [{ type: 'url_context' }],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: DESCRIPTION_RESPONSE_SCHEMA,
            },
            store: false,
          });
        } catch {
          interaction = await ai.interactions.create({
            model: MODEL_NAME,
            system_instruction: systemInstruction,
            input: userInput,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: DESCRIPTION_RESPONSE_SCHEMA,
            },
            store: false,
          });
        }
      } else {
        interaction = await ai.interactions.create({
          model: MODEL_NAME,
          system_instruction: systemInstruction,
          input: userInput,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: DESCRIPTION_RESPONSE_SCHEMA,
          },
          store: false,
        });
      }

      const parsed = parseJsonOutput(interaction.output_text);
      return res.json({
        summary: (parsed.summary || '').trim(),
        problemBackground: (parsed.problemBackground || '').trim(),
        solutionOverview: (parsed.solutionOverview || '').trim(),
        suggestedTechnologies: Array.isArray(parsed.suggestedTechnologies)
          ? parsed.suggestedTechnologies
              .map((item) => String(item).trim())
              .filter(Boolean)
              .slice(0, 8)
          : [],
        analysisNote:
          parsed.analysisNote ||
          (validPublicUrls.length > 0
            ? `Deskripsi disusun dari analisis judul dan tautan (${validPublicUrls.join(', ')}).`
            : 'Deskripsi disusun dari judul dan kategori karya. Anda dapat menyuntingnya secara manual.'),
      });
    } catch (err) {
      console.error('Gemini description generation error:', err);
      return res.status(502).json({
        error:
          'Gagal menghasilkan deskripsi AI saat menghubungi Gemini API. Pastikan GEMINI_API_KEY valid dan aktif di Secrets, atau isi deskripsi secara manual.',
      });
    }
  });

  interface StoredVisitStats {
    dailyCounts: Record<string, number>;
    pageCounts: Record<string, number>;
    uniqueVisitors: string[];
  }

  interface StoredRegistrationRecord {
    registrationCode: string;
    submittedAt: string;
    fullName: string;
    nisnOrNim?: string;
    gender: 'Laki-laki' | 'Perempuan';
    whatsapp: string;
    email: string;
    address?: string;
    school: string;
    major: string;
    gradeOrSemester: string;
    division: string;
    batchPeriod: string;
    startDate: string;
    endDate: string;
    participantMode: 'Individu' | 'Kelompok';
    teamMembers?: string;
    notes?: string;
    decisionStatus?: 'Menunggu' | 'Diterima' | 'Ditolak';
    reviewedAt?: string;
    reviewedBy?: string;
    adminNotes?: string;
    emailSentAt?: string;
    emailDeliveryMethod?: 'smtp' | 'mailto' | 'recorded';
    lastEmailSubject?: string;
    lastEmailBody?: string;
  }

  async function readRegistrationsList(): Promise<StoredRegistrationRecord[]> {
    try {
      const raw = await fs.readFile(REGISTRATIONS_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StoredRegistrationRecord[]) : [];
    } catch {
      return [];
    }
  }

  async function writeRegistrationsList(list: StoredRegistrationRecord[]): Promise<void> {
    await writeJsonAtomic(REGISTRATIONS_STORE_PATH, list.slice(0, 500));
  }

  async function readVisitStats(): Promise<StoredVisitStats> {
    try {
      const raw = await fs.readFile(VISIT_STATS_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredVisitStats>;
      if (parsed && parsed.dailyCounts && parsed.pageCounts) {
        return {
          dailyCounts: parsed.dailyCounts,
          pageCounts: parsed.pageCounts,
          uniqueVisitors: Array.isArray(parsed.uniqueVisitors) ? parsed.uniqueVisitors : [],
        };
      }
    } catch {
      // First initialization
    }
    return {
      dailyCounts: {},
      pageCounts: {},
      uniqueVisitors: [],
    };
  }

  const ROUTE_LABELS: Record<string, string> = {
    '/': 'Beranda Portal',
    '/karya': 'Katalog Karya',
    '/peserta': 'Direktori Peserta PKL',
    '/tahun': 'Tahun Angkatan',
    '/info-prakerin': 'Info & Pendaftaran Prakerin',
    '/submit': 'Upload Karya',
    '/login': 'Akun & Profil Pengguna',
    '/admin': 'Panel Admin',
  };

  function normalizeVisitPathServer(rawPath: string): string {
    const clean = rawPath.split('?')[0].split('#')[0].trim() || '/';
    if (clean === '' || clean === '/') return '/';
    if (clean.startsWith('/karya')) return '/karya';
    if (clean.startsWith('/peserta')) return '/peserta';
    if (clean.startsWith('/tahun') || clean.startsWith('/batch')) return '/tahun';
    if (clean.startsWith('/info-prakerin')) return '/info-prakerin';
    if (clean.startsWith('/submit')) return '/submit';
    if (clean.startsWith('/login') || clean.startsWith('/register') || clean.startsWith('/akun')) {
      return '/login';
    }
    if (clean.startsWith('/admin')) return '/admin';
    return clean.slice(0, 60);
  }

  app.post('/api/analytics/visit', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawPath = typeof body.path === 'string' ? body.path.trim() : '/';
    if (!rawPath.startsWith('/') || rawPath.length > 160) {
      return res.status(400).json({ error: 'Path kunjungan tidak valid.' });
    }
    const normalizedPath = normalizeVisitPathServer(rawPath);
    const visitorSeed =
      typeof body.visitorId === 'string' && body.visitorId.trim()
        ? body.visitorId.trim().slice(0, 80)
        : req.ip || 'anon';
    const visitorHash = crypto.createHash('sha256').update(visitorSeed).digest('hex').slice(0, 20);
    const todayKey = new Date().toISOString().slice(0, 10);

    try {
      await withFileLock(VISIT_STATS_STORE_PATH, async () => {
        const stats = await readVisitStats();
        stats.dailyCounts[todayKey] = (stats.dailyCounts[todayKey] || 0) + 1;
        stats.pageCounts[normalizedPath] = (stats.pageCounts[normalizedPath] || 0) + 1;
        if (!stats.uniqueVisitors.includes(visitorHash)) {
          stats.uniqueVisitors = [...stats.uniqueVisitors, visitorHash].slice(-5000);
        }
        await writeJsonAtomic(VISIT_STATS_STORE_PATH, stats);
      });
    } catch (err) {
      console.error('Error recording visit stats:', err);
    }

    return res.status(201).json({ ok: true });
  });

  app.get('/api/admin/stats', async (req, res) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      return res.status(403).json({ error: 'Akses ditolak. Hanya akun Admin yang diizinkan.' });
    }

    const stats = await readVisitStats();
    const today = new Date();
    const daily: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      daily.push({ date: key, count: stats.dailyCounts[key] || 0 });
    }
    const todayKey = today.toISOString().slice(0, 10);
    const totalVisits = Object.values(stats.dailyCounts).reduce((acc, n) => acc + n, 0);
    const topPages = Object.entries(stats.pageCounts)
      .map(([p, count]) => ({ path: p, label: ROUTE_LABELS[p] || p, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return res.json({
      totalVisits,
      uniqueVisitors: stats.uniqueVisitors.length,
      todayVisits: stats.dailyCounts[todayKey] || 0,
      daily,
      topPages,
    });
  });

  app.post('/api/prakerin/register', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const str = (val: unknown, max: number) =>
      typeof val === 'string' ? val.trim().slice(0, max) : '';

    const fullName = str(body.fullName, 120);
    const nisnOrNim = str(body.nisnOrNim, 40);
    const gender = body.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
    const whatsapp = str(body.whatsapp, 24);
    const email = str(body.email, 160);
    const address = str(body.address, 300);
    const school = str(body.school, 140);
    const major = str(body.major, 120);
    const gradeOrSemester = str(body.gradeOrSemester, 60);
    const allowedDivisions = [
      'TKJ / TJKT',
      'RPL / PPLG',
      'Elektro / TEI / Mekatronika',
      'Multimedia / Animasi / Broadcast',
      'Teknik Informatika / Sistem Informasi',
    ];
    const division = allowedDivisions.includes(String(body.division))
      ? String(body.division)
      : 'TKJ / TJKT';
    const rawBatch = str(body.batchPeriod, 40);
    const batchMatch = rawBatch.match(/^(20\d{2})/);
    const batchPeriod = batchMatch ? batchMatch[1] : String(new Date().getFullYear());
    const startDate = str(body.startDate, 20);
    const endDate = str(body.endDate, 20);
    const participantMode = body.participantMode === 'Kelompok' ? 'Kelompok' : 'Individu';
    const teamMembers = participantMode === 'Kelompok' ? str(body.teamMembers, 400) : '';
    const notes = str(body.notes, 1000);

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Nama lengkap peserta wajib diisi.' });
    }
    if (whatsapp.replace(/[^\d+]/g, '').length < 9) {
      return res.status(400).json({ error: 'Nomor WhatsApp aktif tidak valid.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Alamat email tidak valid.' });
    }
    if (school.length < 2 || major.length < 2 || gradeOrSemester.length < 1) {
      return res.status(400).json({
        error: 'Nama sekolah/kampus, jurusan, dan kelas/semester wajib dilengkapi.',
      });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return res.status(400).json({ error: 'Format tanggal mulai/selesai tidak valid.' });
    }
    if (endDate < startDate) {
      return res.status(400).json({
        error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
      });
    }

    const registrationCode = `REG-CLN-${new Date().getFullYear().toString().slice(-2)}${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const registration: StoredRegistrationRecord = {
      registrationCode,
      submittedAt: new Date().toISOString(),
      fullName,
      ...(nisnOrNim ? { nisnOrNim } : {}),
      gender,
      whatsapp,
      email,
      ...(address ? { address } : {}),
      school,
      major,
      gradeOrSemester,
      division,
      batchPeriod,
      startDate,
      endDate,
      participantMode,
      ...(teamMembers ? { teamMembers } : {}),
      ...(notes ? { notes } : {}),
      decisionStatus: 'Menunggu',
    };

    try {
      await withFileLock(REGISTRATIONS_STORE_PATH, async () => {
        const existingList = await readRegistrationsList();
        await writeRegistrationsList([registration, ...existingList]);
      });
    } catch (err) {
      console.error('Error persisting prakerin registration:', err);
      return res.status(500).json({
        error: 'Gagal menyimpan formulir pendaftaran ke server. Silakan coba lagi.',
      });
    }

    return res.status(201).json({ registration });
  });

  app.get('/api/admin/registrations', async (req, res) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      return res.status(403).json({ error: 'Akses ditolak. Hanya akun Admin yang diizinkan.' });
    }
    const registrations = await readRegistrationsList();
    return res.json({ registrations });
  });

  app.patch('/api/admin/registrations/:code', async (req, res) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      return res.status(403).json({ error: 'Akses ditolak. Hanya akun Admin yang diizinkan.' });
    }
    const code = String(req.params.code || '').trim();
    if (!/^[A-Za-z0-9_-]{3,40}$/.test(code)) {
      return res.status(400).json({ error: 'Kode registrasi tidak valid.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const decisionStatus = body.decisionStatus;
    if (
      decisionStatus !== 'Menunggu' &&
      decisionStatus !== 'Diterima' &&
      decisionStatus !== 'Ditolak'
    ) {
      return res.status(400).json({ error: 'Status keputusan tidak valid.' });
    }
    const adminNotes =
      typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 1000) : undefined;

    const updated = await withFileLock(REGISTRATIONS_STORE_PATH, async () => {
      const list = await readRegistrationsList();
      const index = list.findIndex((r) => r.registrationCode === code);
      if (index === -1) {
        return null;
      }

      const nextRecord: StoredRegistrationRecord = {
        ...list[index],
        decisionStatus,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      };
      list[index] = nextRecord;
      await writeRegistrationsList(list);
      return nextRecord;
    });

    if (!updated) {
      return res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
    }

    return res.json({ registration: updated });
  });

  app.post('/api/admin/send-decision-email', async (req, res) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      return res.status(403).json({ error: 'Akses ditolak. Hanya akun Admin yang diizinkan.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const registrationCode =
      typeof body.registrationCode === 'string' ? body.registrationCode.trim() : '';
    const decisionStatus = body.decisionStatus;
    const recipientEmail =
      typeof body.recipientEmail === 'string' ? body.recipientEmail.trim().slice(0, 160) : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 240) : '';
    const emailBody = typeof body.body === 'string' ? body.body.trim().slice(0, 10000) : '';
    const adminNotes =
      typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 1000) : undefined;

    if (!/^[A-Za-z0-9_-]{3,40}$/.test(registrationCode)) {
      return res.status(400).json({ error: 'Kode registrasi tidak valid.' });
    }
    if (decisionStatus !== 'Diterima' && decisionStatus !== 'Ditolak') {
      return res.status(400).json({ error: 'Keputusan harus Diterima atau Ditolak.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ error: 'Alamat email pendaftar tidak valid.' });
    }
    if (subject.length < 3 || emailBody.length < 10) {
      return res.status(400).json({ error: 'Subjek dan isi surat tidak boleh kosong.' });
    }

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser || 'cv.clasnet@gmail.com';
    const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);

    let emailDeliveryMethod: 'smtp' | 'mailto' = 'mailto';
    if (smtpConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number.isFinite(smtpPort) ? smtpPort : 587,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });
        await transporter.sendMail({
          from: smtpFrom,
          to: recipientEmail,
          subject,
          text: emailBody,
        });
        emailDeliveryMethod = 'smtp';
      } catch (err) {
        console.error('SMTP email send failed:', err);
        return res.status(502).json({
          error:
            'Gagal mengirim email melalui server SMTP. Periksa konfigurasi SMTP pada Secrets atau gunakan pengiriman via aplikasi email (mailto).',
        });
      }
    }

    const updatedRegistration = await withFileLock(REGISTRATIONS_STORE_PATH, async () => {
      const list = await readRegistrationsList();
      const index = list.findIndex((r) => r.registrationCode === registrationCode);
      if (index === -1) return null;

      const nowIso = new Date().toISOString();
      const nextRecord: StoredRegistrationRecord = {
        ...list[index],
        decisionStatus,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
        reviewedAt: nowIso,
        reviewedBy: admin.email,
        emailSentAt: nowIso,
        emailDeliveryMethod,
        lastEmailSubject: subject,
        lastEmailBody: emailBody,
      };
      list[index] = nextRecord;
      await writeRegistrationsList(list);
      return nextRecord;
    });

    return res.json({
      registration: updatedRegistration,
      emailDeliveryMethod,
      smtpConfigured,
    });
  });

  app.all('/api/*', (_req, res) => {
    return res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portal Prakerin Clasnet server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
