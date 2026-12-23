// sanitize.js — Making supporter data safe to put into HTML.
// Supporter names, handles, messages and links come from a crowdfunding form,
// so anything inserted into an HTML string must be escaped (text) or
// validated (URLs). Code that builds elements with textContent / properties
// instead of HTML strings doesn't need these.

export const escapeHtml = (str) => {
  if (str == null || str === '') return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Only allow http(s) links (blocks javascript:, data:, etc.). Returns an
// attribute-safe string, or null if the URL isn't allowed.
export const safeUrl = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(String(url).trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return escapeHtml(parsed.href);
  } catch {
    return null;
  }
};
