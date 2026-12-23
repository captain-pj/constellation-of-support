// catalogTooltip.js — Tooltip section for a supporter paired with a real object
// (nebula or galaxy): its name, the start of its description, and a NASA/ESA link.
import { escapeHtml, safeUrl } from '../utils/sanitize.js';

export function catalogTooltip(supporter, tierName) {
  if (!supporter.catalog) return '';
  const { name, description = '', url } = supporter.catalog;
  const pageUrl = safeUrl(url);
  return `
      <br><br>
      <strong class="object-name">${escapeHtml(name)}</strong><br>
      <p class="object-description">${escapeHtml(description.substring(0, 200))}...</p><br>
      ${pageUrl ? `<a href="${pageUrl}" target="_blank" rel="noopener noreferrer" class="${tierName}-link">View on NASA/ESA →</a>` : ''}
    `;
}
