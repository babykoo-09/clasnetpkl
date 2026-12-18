import { MOCK_PROGRAM_INFO } from '../data/mockInfo';

function toInternationalWhatsappDigits(raw?: string): string {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function normalizeWhatsappDigits(raw?: string): string {
  return (
    toInternationalWhatsappDigits(raw) ||
    toInternationalWhatsappDigits(MOCK_PROGRAM_INFO.contactWhatsapp)
  );
}

export function formatWhatsappDisplay(raw?: string): string {
  const digits = normalizeWhatsappDigits(raw);
  if (digits.startsWith('62') && digits.length >= 10) {
    const local = digits.slice(2);
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return `+62 ${p1}-${p2}${p3 ? `-${p3}` : ''}`;
  }
  return `+${digits}`;
}

export function buildWhatsappHref(phone?: string, prefillMessage?: string): string {
  const digits = normalizeWhatsappDigits(phone || MOCK_PROGRAM_INFO.contactWhatsapp);
  const message = (
    prefillMessage ??
    MOCK_PROGRAM_INFO.whatsappPrefillMessage ??
    'Halo Admin Clasnet, saya ingin bertanya mengenai program Prakerin / PKL.'
  ).trim();
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}
