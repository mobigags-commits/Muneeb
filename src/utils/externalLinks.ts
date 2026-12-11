export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizePakistanWhatsApp(phone: string): string {
  const digits = (phone || '03447956085').replace(/[^0-9]/g, '');
  if (!digits) return '923447956085';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return `92${digits}`;
}

export function buildWhatsAppUrl(phone: string, text?: string): string {
  const normalized = normalizePakistanWhatsApp(phone);
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Safely navigates to an external http/https URL via an anchor element
 * instead of calling window.open (which is blocked inside iframes).
 */
export function openExternalUrl(url: string): boolean {
  if (!isSafeHttpUrl(url) || typeof document === 'undefined') {
    return false;
  }
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}
