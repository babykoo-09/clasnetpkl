import { jsPDF } from 'jspdf';
import { MOCK_PROGRAM_INFO } from '../data/mockInfo';
import { ParticipantProfile, PrakerinProgramInfo, Work } from '../types/prakerin';

export type PortfolioPdfTemplate = 'editorial' | 'minimalist';

export interface PortfolioPdfOptions {
  profile: ParticipantProfile;
  works: Work[];
  programInfo?: PrakerinProgramInfo;
  template?: PortfolioPdfTemplate;
  includeNarrativeDetails?: boolean;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

async function loadImageForPdf(src?: string): Promise<LoadedImage | null> {
  if (!src || typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const trimmed = src.trim();
  if (!trimmed) return null;

  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 2500);

    if (!trimmed.startsWith('data:') && !trimmed.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        const maxW = 900;
        const maxH = 600;
        const scale = Math.min(1, maxW / (img.naturalWidth || maxW), maxH / (img.naturalHeight || maxH));
        const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 300) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        resolve({ dataUrl, width: w, height: h });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = trimmed;
  });
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function sanitizeFileName(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 60) || 'Peserta_Clasnet';
}

function toPdfSafeText(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/[\u2022\u00B7]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

export async function generatePortfolioPdf({
  profile,
  works,
  programInfo = MOCK_PROGRAM_INFO,
  template = 'editorial',
  includeNarrativeDetails = true,
}: PortfolioPdfOptions): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 18;

  const isEditorial = template === 'editorial';
  const primaryRgb: [number, number, number] = isEditorial ? [37, 46, 120] : [15, 23, 42];
  const accentRgb: [number, number, number] = isEditorial ? [217, 35, 27] : [71, 85, 105];
  const inkRgb: [number, number, number] = [15, 23, 42];
  const mutedRgb: [number, number, number] = [71, 85, 105];
  const borderRgb: [number, number, number] = [226, 232, 240];
  const softBgRgb: [number, number, number] = isEditorial ? [246, 248, 252] : [248, 250, 252];

  const [avatarImg, ...coverImages] = await Promise.all([
    loadImageForPdf(profile.avatarUrl),
    ...works.map((w) => loadImageForPdf(w.coverImage)),
  ]);

  let y = 16;

  const drawTopHeaderAccent = (isFirstPage: boolean) => {
    doc.setFillColor(...primaryRgb);
    doc.rect(0, 0, pageWidth, isFirstPage ? 4.5 : 2.2, 'F');
    if (isEditorial) {
      doc.setFillColor(...accentRgb);
      doc.rect(0, isFirstPage ? 4.5 : 2.2, pageWidth * 0.34, 1.2, 'F');
    }
  };

  const ensureSpace = (neededHeightMm: number) => {
    if (y + neededHeightMm <= bottomLimit) return;
    doc.addPage();
    drawTopHeaderAccent(false);
    y = 16;
  };

  drawTopHeaderAccent(true);

  // Document Eyebrow Bar
  y = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...accentRgb);
  doc.text('PORTOFOLIO PRAKERIN / PKL · CLASNET GROUP', marginX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedRgb);
  const generatedLabel = `Angkatan ${profile.batchPeriod} · Diarsipkan ${new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  })}`;
  doc.text(generatedLabel, pageWidth - marginX, y, { align: 'right' });

  y += 5;
  doc.setDrawColor(...borderRgb);
  doc.setLineWidth(0.35);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // Profile Identity Block
  const avatarSize = 24;
  if (avatarImg) {
    try {
      doc.addImage(avatarImg.dataUrl, 'JPEG', marginX, y, avatarSize, avatarSize);
      doc.setDrawColor(...borderRgb);
      doc.setLineWidth(0.4);
      doc.rect(marginX, y, avatarSize, avatarSize);
    } catch {
      doc.setFillColor(...primaryRgb);
      doc.rect(marginX, y, avatarSize, avatarSize, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text(getInitials(profile.fullName), marginX + avatarSize / 2, y + avatarSize / 2 + 1.5, {
        align: 'center',
      });
    }
  } else {
    doc.setFillColor(...primaryRgb);
    doc.rect(marginX, y, avatarSize, avatarSize, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text(getInitials(profile.fullName), marginX + avatarSize / 2, y + avatarSize / 2 + 1.5, {
      align: 'center',
    });
  }

  const infoX = marginX + avatarSize + 6;
  const infoWidth = contentWidth - avatarSize - 6;

  const safeName = toPdfSafeText(profile.fullName) || 'Peserta PKL Clasnet';
  const safeRoleTitle = toPdfSafeText(profile.roleTitle) || 'Peserta PKL';
  const safeSchool = toPdfSafeText(profile.school);
  const safeMajor = toPdfSafeText(profile.major);
  const safeDivision = toPdfSafeText(profile.division);
  const safeStatus = toPdfSafeText(profile.status);
  const safeBatch = toPdfSafeText(profile.batchPeriod);
  const safeBio = toPdfSafeText(profile.bio);
  const safeQuote = toPdfSafeText(profile.quote);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...inkRgb);
  const nameLines = doc.splitTextToSize(safeName, infoWidth) as string[];
  doc.text(nameLines, infoX, y + 6);
  let headerRightY = y + 6 + (nameLines.length - 1) * 6.5;

  headerRightY += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...primaryRgb);
  doc.text(safeRoleTitle, infoX, headerRightY);

  headerRightY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedRgb);
  const schoolLine = `${safeSchool} - ${safeMajor} - Divisi ${safeDivision} - ${safeStatus} (${safeBatch})`;
  const schoolLines = doc.splitTextToSize(schoolLine, infoWidth) as string[];
  doc.text(schoolLines, infoX, headerRightY);
  headerRightY += (schoolLines.length - 1) * 4.5;

  y = Math.max(y + avatarSize + 5, headerRightY + 6);

  // Links row if available
  const links: string[] = [];
  if (profile.githubUrl) links.push(`GitHub: ${toPdfSafeText(profile.githubUrl)}`);
  if (profile.linkedinUrl) links.push(`LinkedIn: ${toPdfSafeText(profile.linkedinUrl)}`);
  if (profile.portfolioUrl) links.push(`Web: ${toPdfSafeText(profile.portfolioUrl)}`);

  if (links.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...primaryRgb);
    const linkLines = doc.splitTextToSize(links.join('   |   '), contentWidth) as string[];
    doc.text(linkLines, marginX, y);
    y += linkLines.length * 4 + 3;
  }

  // Summary / Bio + Skills card
  const bioLines = doc.splitTextToSize(safeBio, contentWidth - 10) as string[];
  const skillsStr =
    (profile.skills || []).map((s) => toPdfSafeText(s)).filter(Boolean).join('  -  ') ||
    'Dokumentasi Proyek PKL';
  const skillLines = doc.splitTextToSize(`Keahlian: ${skillsStr}`, contentWidth - 10) as string[];
  const quoteLines = safeQuote
    ? (doc.splitTextToSize(`"${safeQuote}"`, contentWidth - 10) as string[])
    : [];

  const bioBoxHeight =
    8 +
    bioLines.length * 4.6 +
    4 +
    skillLines.length * 4.3 +
    (quoteLines.length > 0 ? 4 + quoteLines.length * 4.3 : 0) +
    5;

  ensureSpace(bioBoxHeight + 4);
  doc.setFillColor(...softBgRgb);
  doc.setDrawColor(...borderRgb);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentWidth, bioBoxHeight, 2, 2, 'FD');

  let boxY = y + 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryRgb);
  doc.text('PROFIL & RINGKASAN PRAKERIN', marginX + 5, boxY);
  boxY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...inkRgb);
  doc.text(bioLines, marginX + 5, boxY);
  boxY += bioLines.length * 4.6 + 2.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...primaryRgb);
  doc.text(skillLines, marginX + 5, boxY);
  boxY += skillLines.length * 4.3;

  if (quoteLines.length > 0) {
    boxY += 2.5;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(...mutedRgb);
    doc.text(quoteLines, marginX + 5, boxY);
  }

  y += bioBoxHeight + 9;

  // Section Heading: Karya & Proyek
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...inkRgb);
  doc.text(`Karya & Proyek Terdokumentasi (${works.length})`, marginX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedRgb);
  doc.text('Arsip Resmi Portal Prakerin Clasnet', pageWidth - marginX, y, { align: 'right' });

  y += 2.5;
  doc.setDrawColor(...accentRgb);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, marginX + 36, y);
  doc.setDrawColor(...borderRgb);
  doc.setLineWidth(0.25);
  doc.line(marginX + 36, y, pageWidth - marginX, y);
  y += 6;

  if (works.length === 0) {
    ensureSpace(22);
    doc.setFillColor(...softBgRgb);
    doc.setDrawColor(...borderRgb);
    doc.roundedRect(marginX, y, contentWidth, 18, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...mutedRgb);
    doc.text(
      'Belum ada karya proyek yang diterbitkan pada profil ini saat portofolio diunduh.',
      marginX + 5,
      y + 10.5
    );
    y += 22;
  } else {
    works.forEach((work, index) => {
      const coverImg = coverImages[index] || null;
      const thumbW = 46;
      const thumbH = 32;
      const hasThumb = Boolean(coverImg);
      const textStartX = hasThumb ? marginX + thumbW + 5 : marginX + 4;
      const textColW = hasThumb ? contentWidth - thumbW - 9 : contentWidth - 8;

      const titleLines = doc.splitTextToSize(
        `${index + 1}. ${toPdfSafeText(work.title)}`,
        textColW
      ) as string[];
      const metaLine = `${toPdfSafeText(work.division)}  -  Angkatan ${toPdfSafeText(
        work.batchPeriod
      )}  -  ${toPdfSafeText(work.publishedAt)}  -  ${
        work.isDigital === false ? 'Karya Non-Digital / Fisik' : 'Karya Digital'
      }`;
      const metaLines = doc.splitTextToSize(metaLine, textColW) as string[];
      const summaryLines = doc.splitTextToSize(toPdfSafeText(work.summary), textColW) as string[];

      const problemLines = includeNarrativeDetails
        ? (doc.splitTextToSize(
            `Latar Belakang: ${toPdfSafeText(work.problemBackground)}`,
            contentWidth - 8
          ) as string[])
        : [];
      const solutionLines = includeNarrativeDetails
        ? (doc.splitTextToSize(
            `Solusi & Implementasi: ${toPdfSafeText(work.solutionOverview)}`,
            contentWidth - 8
          ) as string[])
        : [];

      const techStr =
        work.technologies.length > 0
          ? work.technologies.map((t) => toPdfSafeText(t)).filter(Boolean).join(', ')
          : '-';
      const memberStr =
        work.members.length > 0
          ? work.members.map((m) => toPdfSafeText(m.name)).filter(Boolean).join(', ')
          : safeName;
      const footerMetaLines = doc.splitTextToSize(
        `Teknologi/Alat: ${techStr}   |   Tim: ${memberStr}`,
        contentWidth - 8
      ) as string[];

      const urlParts: string[] = [];
      if (work.demoUrl) urlParts.push(`Demo: ${toPdfSafeText(work.demoUrl)}`);
      if (work.repoUrl) urlParts.push(`Repo: ${toPdfSafeText(work.repoUrl)}`);
      const urlLines =
        urlParts.length > 0
          ? (doc.splitTextToSize(urlParts.join('  -  '), contentWidth - 8) as string[])
          : [];

      const topSectionH = Math.max(
        hasThumb ? thumbH + 2 : 0,
        titleLines.length * 5.2 + metaLines.length * 4 + summaryLines.length * 4.3 + 4
      );
      const narrativeH =
        (problemLines.length > 0 ? problemLines.length * 4.1 + 2.5 : 0) +
        (solutionLines.length > 0 ? solutionLines.length * 4.1 + 2.5 : 0);
      const metaFooterH =
        footerMetaLines.length * 4 + (urlLines.length > 0 ? urlLines.length * 4 + 1.5 : 0);
      const cardHeight = 6 + topSectionH + (narrativeH > 0 ? narrativeH + 3 : 0) + metaFooterH + 6;
      const maxPageUsableH = bottomLimit - 16;

      if (cardHeight <= maxPageUsableH) {
        ensureSpace(cardHeight + 4);

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...borderRgb);
        doc.setLineWidth(0.3);
        doc.roundedRect(marginX, y, contentWidth, cardHeight, 2, 2, 'FD');

        let cy = y + 5;
        if (hasThumb && coverImg) {
          try {
            doc.addImage(coverImg.dataUrl, 'JPEG', marginX + 4, cy, thumbW, thumbH);
            doc.setDrawColor(...borderRgb);
            doc.rect(marginX + 4, cy, thumbW, thumbH);
          } catch {
            doc.setFillColor(...softBgRgb);
            doc.rect(marginX + 4, cy, thumbW, thumbH, 'F');
          }
        }

        let ty = cy + 3.5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...inkRgb);
        doc.text(titleLines, textStartX, ty);
        ty += titleLines.length * 5.2 + 0.5;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(...accentRgb);
        doc.text(metaLines, textStartX, ty);
        ty += metaLines.length * 4 + 1.5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(...mutedRgb);
        doc.text(summaryLines, textStartX, ty);

        cy += topSectionH + 2;

        if (includeNarrativeDetails && (problemLines.length > 0 || solutionLines.length > 0)) {
          doc.setDrawColor(...borderRgb);
          doc.line(marginX + 4, cy, marginX + contentWidth - 4, cy);
          cy += 4;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.4);
          doc.setTextColor(...inkRgb);
          if (problemLines.length > 0) {
            doc.text(problemLines, marginX + 4, cy);
            cy += problemLines.length * 4.1 + 2;
          }
          if (solutionLines.length > 0) {
            doc.text(solutionLines, marginX + 4, cy);
            cy += solutionLines.length * 4.1 + 2;
          }
        }

        doc.setDrawColor(...borderRgb);
        doc.line(marginX + 4, cy, marginX + contentWidth - 4, cy);
        cy += 4;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...primaryRgb);
        doc.text(footerMetaLines, marginX + 4, cy);
        cy += footerMetaLines.length * 4;

        if (urlLines.length > 0) {
          cy += 1;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.8);
          doc.setTextColor(...mutedRgb);
          doc.text(urlLines, marginX + 4, cy);
        }

        y += cardHeight + 5;
      } else {
        // Multi-page flow for extra-long project descriptions so nothing overflows off A4
        ensureSpace(topSectionH + 14);
        doc.setDrawColor(...primaryRgb);
        doc.setLineWidth(0.6);
        doc.line(marginX, y, marginX, y + topSectionH + 4);

        let cy = y + 2;
        if (hasThumb && coverImg) {
          try {
            doc.addImage(coverImg.dataUrl, 'JPEG', marginX + 4, cy, thumbW, thumbH);
            doc.setDrawColor(...borderRgb);
            doc.rect(marginX + 4, cy, thumbW, thumbH);
          } catch {
            doc.setFillColor(...softBgRgb);
            doc.rect(marginX + 4, cy, thumbW, thumbH, 'F');
          }
        }

        let ty = cy + 3.5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...inkRgb);
        doc.text(titleLines, textStartX, ty);
        ty += titleLines.length * 5.2 + 0.5;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(...accentRgb);
        doc.text(metaLines, textStartX, ty);
        ty += metaLines.length * 4 + 1.5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(...mutedRgb);
        doc.text(summaryLines, textStartX, ty);

        y = cy + topSectionH + 4;

        const renderWrappedChunkedLines = (lines: string[]) => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.4);
          doc.setTextColor(...inkRgb);
          for (const line of lines) {
            ensureSpace(5);
            doc.text(line, marginX + 4, y);
            y += 4.1;
          }
          y += 2;
        };

        if (includeNarrativeDetails) {
          if (problemLines.length > 0) renderWrappedChunkedLines(problemLines);
          if (solutionLines.length > 0) renderWrappedChunkedLines(solutionLines);
        }

        ensureSpace(metaFooterH + 6);
        doc.setDrawColor(...borderRgb);
        doc.line(marginX + 4, y, marginX + contentWidth - 4, y);
        y += 4;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...primaryRgb);
        doc.text(footerMetaLines, marginX + 4, y);
        y += footerMetaLines.length * 4;

        if (urlLines.length > 0) {
          y += 1;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.8);
          doc.setTextColor(...mutedRgb);
          doc.text(urlLines, marginX + 4, y);
          y += urlLines.length * 4;
        }
        y += 6;
      }
    });
  }

  // Stamp clean footers across all pages
  const totalPages = doc.getNumberOfPages();
  const rawFooterText = toPdfSafeText(
    `Portal Dokumentasi Prakerin Clasnet - ${programInfo.officeAddress}`
  );
  const safeFooterLine = (doc.splitTextToSize(rawFooterText, contentWidth - 36) as string[])[0] || '';

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...mutedRgb);
    doc.text(safeFooterLine, marginX, pageHeight - 8.5);
    doc.text(`Halaman ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  const fileName = `Portofolio_${sanitizeFileName(profile.fullName)}_Clasnet_${profile.batchPeriod}.pdf`;
  doc.save(fileName);
  return fileName;
}
