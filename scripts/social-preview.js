import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function lines(value, limit, maxLines) {
  const result = [];
  let line = '', width = 0;
  for (const char of String(value || '').replace(/\s+/g, ' ').trim()) {
    const units = /[\u0000-\u00ff]/.test(char) ? 0.58 : 1;
    if (width + units > limit) {
      result.push(line.trim());
      line = ''; width = 0;
      if (result.length === maxLines) { result[maxLines - 1] += '…'; return result; }
    }
    line += char; width += units;
  }
  if (line) result.push(line.trim());
  return result;
}

export function createSocialCard({ root, origin, title, section, description = '', date = '', accent = '#5eead4' }) {
  const key = crypto.createHash('sha256').update(JSON.stringify({title,section,description,date,accent,version:3})).digest('hex').slice(0,16);
  const filename = `preview-${key}.png`;
  const target = path.join(root, 'dist', 'social', filename);
  fs.mkdirSync(path.dirname(target), { recursive:true });
  if (!fs.existsSync(target)) {
    const titleLines = lines(title, 19, 3);
    const descriptionLines = lines(description.replace(/<[^>]*>/g, ''), 40, 2);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <rect width="1200" height="630" fill="#10171b"/>
      <rect x="0" y="0" width="1200" height="12" fill="${accent}"/>
      <rect x="1032" y="75" width="104" height="104" rx="20" fill="#1c3035"/>
      <path d="M1058 104h52m-52 16h38m-38 16h52m-52 16h25" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      <g font-family="Noto Sans KR" fill="#edf4f3">
        <text x="64" y="91" font-size="23" fill="${accent}">${escapeHtml(lines(section.toUpperCase(), 38, 1)[0])}</text>
        ${titleLines.map((line,i)=>`<text x="64" y="${205+i*80}" font-size="54" font-weight="600">${escapeHtml(line)}</text>`).join('')}
        ${descriptionLines.map((line,i)=>`<text x="64" y="${445+i*39}" font-size="25" fill="#b8c8c9">${escapeHtml(line)}</text>`).join('')}
        <path d="M64 535h1072" stroke="#34474b"/>
        <text x="64" y="582" font-size="22" fill="#b8c8c9">${escapeHtml(new URL(origin).hostname)}</text>
        <text x="1136" y="582" text-anchor="end" font-size="22" fill="${accent}">${escapeHtml(date || 'brokoli.dev')}</text>
      </g></svg>`;
    const renderer = new Resvg(svg, {font:{fontFiles:[path.join(root,'build-assets/fonts/NotoSansKR.ttf')],loadSystemFonts:false,defaultFontFamily:'Noto Sans KR'}});
    fs.writeFileSync(target, renderer.render().asPng());
  }
  // The repositories also support opening their generated root HTML directly.
  const mirror = path.join(root,'social',filename);
  fs.mkdirSync(path.dirname(mirror),{recursive:true});
  fs.copyFileSync(target,mirror);
  return `${origin}/social/${filename}`;
}

export function resolveContentImage({root,origin,html='',explicit=''}) {
  const candidates = [explicit, ...Array.from(html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi),m=>m[1])];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    let url;
    try { url = new URL(candidate,origin); } catch { continue; }
    if (!['https:','http:'].includes(url.protocol) || /(?:profile|avatar|favicon)/i.test(url.pathname)) continue;
    if (!/\.(?:png|jpe?g|webp|gif)$/i.test(url.pathname)) continue;
    if (/blur/i.test(url.searchParams.get('type') || '')) continue;
    if (url.origin === origin) {
      let pathname;
      try { pathname = decodeURIComponent(url.pathname).replace(/^\/+/, ''); } catch { continue; }
      if (!['public',''].some(dir=>fs.existsSync(path.join(root,dir,pathname)))) continue;
    }
    return url.href;
  }
  return null;
}

export function socialMeta({title,description,url,image,type='website'}) {
  const e=escapeHtml;
  return `<meta property="og:type" content="${e(type)}">
  <meta property="og:site_name" content="brokolidev">
  <meta property="og:title" content="${e(title)}">
  <meta property="og:description" content="${e(description)}">
  <meta property="og:url" content="${e(url)}">
  <meta property="og:image" content="${e(image)}">
  <meta property="og:image:secure_url" content="${e(image)}">
  <meta property="og:image:alt" content="${e(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${e(title)}">
  <meta name="twitter:description" content="${e(description)}">
  <meta name="twitter:image" content="${e(image)}">
  <meta name="twitter:image:alt" content="${e(title)}">`;
}
