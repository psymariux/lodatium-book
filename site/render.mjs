// Builds the Lodatium plugin book site from the GitBook-flavoured Markdown in book/.
import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

const BOOK = process.argv[2];
const OUT = process.argv[3];
const NM = new URL('./node_modules/', import.meta.url).pathname;
const REPO = new URL('../', import.meta.url).pathname;

if (!BOOK || !OUT) {
  console.error('Usage: node render.mjs <book-dir> <out-dir>');
  process.exit(1);
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escAttr = s => esc(s).replace(/"/g, '&quot;');
const slug = s => s.toLowerCase().replace(/<[^>]+>|`/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');

const CUSTOM_ICONS = {
  // Outlined lens: the duotone one is a filled disc that reads as a blob at 17px
  'magnifying-glass': '<svg class="fa solar" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="10.75" cy="10.75" r="7.25" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m16.25 16.25 5 5"/></svg>',
  // Official hexagonal C emblem (crisp monochrome currentColor for nav/tabs, brand-tinted in card badges)
  'c-lang': '<svg class="fa" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M117.5 33.5L68.4 5.1c-2.7-1.6-6.1-1.6-8.8 0L10.5 33.5C7.8 35.1 6.1 38 6.1 41.1v56.8c0 3.1 1.7 6 4.4 7.6l49.1 28.4c2.7 1.6 6.1 1.6 8.8 0l49.1-28.4c2.7-1.6 4.4-4.5 4.4-7.6V41.1c0-3.1-1.7-6-4.4-7.6zM64 103c-18.8 0-34-15.2-34-34s15.2-34 34-34c12.1 0 22.8 6.4 28.8 16l-14.7 8.5C75.2 54.4 70 51 64 51c-9.9 0-18 8.1-18 18s8.1 18 18 18c6.2 0 11.7-3.2 14.9-8l14.7 8.5C87.6 96.9 76.6 103 64 103z"/></svg>',
  // Official hexagonal C++ emblem
  'cpp-lang': '<svg class="fa" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M117.5 33.5L68.4 5.1c-2.7-1.6-6.1-1.6-8.8 0L10.5 33.5C7.8 35.1 6.1 38 6.1 41.1v56.8c0 3.1 1.7 6 4.4 7.6l49.1 28.4c2.7 1.6 6.1 1.6 8.8 0l49.1-28.4c2.7-1.6 4.4-4.5 4.4-7.6V41.1c0-3.1-1.7-6-4.4-7.6zM57 101c-18.2 0-33-14.8-33-33s14.8-33 33-33c11.6 0 21.8 6 27.7 15.1L70.8 58c-3-4.6-8.1-7.6-13.8-7.6-9.1 0-16.5 7.4-16.5 16.5S47.9 83.5 57 83.5c5.8 0 11-3.1 13.9-7.8l13.9 8C79 94.1 68.7 101 57 101zm36-28h-6v6h-5v-6h-6v-5h6v-6h5v6h6v5zm22 0h-6v6h-5v-6h-6v-5h6v-6h5v6h6v5z"/></svg>',
  // Official Lua moon-and-orbit emblem (crisp monochrome currentColor for nav/tabs)
  lua: '<svg class="fa" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><circle cx="64" cy="64" r="56" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="10 8" opacity="0.55"/><path fill="currentColor" fill-rule="evenodd" d="M64 21a43 43 0 1 0 0 86 43 43 0 1 0 0-86zm16 14a12 12 0 1 1 0 24 12 12 0 1 1 0-24z"/><circle cx="104" cy="24" r="12" fill="currentColor"/></svg>',
};

// Full-color official brand logos for language cards and language page headers
const BRAND_LOGOS = {
  rust: () => icon('rust').replace('<svg class="fa"', '<svg class="fa brand-logo brand-rust"'),
  python: () => {
    const raw = fs.readFileSync(`${NM}@fortawesome/fontawesome-free/svgs/brands/python.svg`, 'utf8');
    const d = (raw.match(/d="([^"]+)"/) || [])[1] || '';
    const splitAt = d.indexOf('M167.8');
    if (splitAt > 0) {
      const bottom = d.slice(0, splitAt);
      const top = d.slice(splitAt);
      return `<svg class="fa brand-logo brand-python" aria-hidden="true" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path fill="#3776AB" d="${top}"/><path fill="#FFD43B" d="${bottom}"/></svg>`;
    }
    return icon('python');
  },
  js: () => {
    const raw = fs.readFileSync(`${NM}@fortawesome/fontawesome-free/svgs/brands/js.svg`, 'utf8');
    const d = (raw.match(/d="([^"]+)"/) || [])[1] || '';
    // Keep official JS badge silhouette with iconic #F7DF1E yellow fill and dark cutout letters
    return `<svg class="fa brand-logo brand-js" aria-hidden="true" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><rect x="44" y="76" width="360" height="360" rx="20" fill="#1b1b1b"/><path fill="#F7DF1E" d="${d}"/></svg>`;
  },
  golang: () => icon('golang').replace('<svg class="fa"', '<svg class="fa brand-logo brand-go"'),
  lua: () => '<svg class="fa brand-logo brand-lua" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><circle cx="64" cy="64" r="55" fill="none" stroke="#8FA8FF" stroke-width="3.6" stroke-dasharray="10 8" opacity="0.72"/><circle cx="64" cy="64" r="43" fill="#2B50D8"/><path fill="#183299" d="M98 38a43 43 0 0 1-60 60 43 43 0 0 0 60-60z" opacity="0.55"/><circle cx="80" cy="48" r="12.5" fill="#FFFFFF"/><circle cx="104" cy="24" r="12" fill="#4B7BFF"/></svg>',
  'c-lang': () => '<svg class="fa brand-logo brand-c" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><path fill="#659AD2" d="M117.5 33.5L68.4 5.1c-2.7-1.6-6.1-1.6-8.8 0L10.5 33.5C7.8 35.1 6.1 38 6.1 41.1v56.8c0 3.1 1.7 6 4.4 7.6l49.1 28.4c2.7 1.6 6.1 1.6 8.8 0l49.1-28.4c2.7-1.6 4.4-4.5 4.4-7.6V41.1c0-3.1-1.7-6-4.4-7.6z"/><path fill="#00599C" d="M117.5 105.5L68.4 133.9c-2.7 1.6-6.1 1.6-8.8 0L10.5 105.5c-2.7-1.6-4.4-4.5-4.4-7.6V69.5h115.8v28.4c0 3.1-1.7 6-4.4 7.6z" opacity="0.55"/><path fill="#FFFFFF" d="M64 103c-18.8 0-34-15.2-34-34s15.2-34 34-34c12.1 0 22.8 6.4 28.8 16l-14.7 8.5C75.2 54.4 70 51 64 51c-9.9 0-18 8.1-18 18s8.1 18 18 18c6.2 0 11.7-3.2 14.9-8l14.7 8.5C87.6 96.9 76.6 103 64 103z"/></svg>',
  'cpp-lang': () => '<svg class="fa brand-logo brand-cpp" aria-hidden="true" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><path fill="#659AD2" d="M117.5 33.5L68.4 5.1c-2.7-1.6-6.1-1.6-8.8 0L10.5 33.5C7.8 35.1 6.1 38 6.1 41.1v56.8c0 3.1 1.7 6 4.4 7.6l49.1 28.4c2.7 1.6 6.1 1.6 8.8 0l49.1-28.4c2.7-1.6 4.4-4.5 4.4-7.6V41.1c0-3.1-1.7-6-4.4-7.6z"/><path fill="#004482" d="M117.5 105.5L68.4 133.9c-2.7 1.6-6.1 1.6-8.8 0L10.5 105.5c-2.7-1.6-4.4-4.5-4.4-7.6V69.5h115.8v28.4c0 3.1-1.7 6-4.4 7.6z" opacity="0.68"/><path fill="#FFFFFF" d="M57 101c-18.2 0-33-14.8-33-33s14.8-33 33-33c11.6 0 21.8 6 27.7 15.1L70.8 58c-3-4.6-8.1-7.6-13.8-7.6-9.1 0-16.5 7.4-16.5 16.5S47.9 83.5 57 83.5c5.8 0 11-3.1 13.9-7.8l13.9 8C79 94.1 68.7 101 57 101zm36-28h-6v6h-5v-6h-6v-5h6v-6h5v6h6v5zm22 0h-6v6h-5v-6h-6v-5h6v-6h5v6h6v5z"/></svg>',
};

const PAGE_ICON_OVERRIDE = {
  'languages/lua.md': 'lua',
  'languages/c.md': 'c-lang',
  'languages/cpp.md': 'cpp-lang',
};

const SOLAR = JSON.parse(fs.readFileSync(`${NM}@iconify-json/solar/icons.json`, 'utf8')).icons;

// Map book icon keys & UI icon keys to crisp Solar bold-duotone / linear icons
const SOLAR_MAP = {
  // Navigation & page icons
  house: 'home-2-bold-duotone',
  play: 'play-circle-bold-duotone',
  gears: 'settings-bold-duotone',
  'right-left': 'transfer-horizontal-bold-duotone',
  language: 'global-bold-duotone',
  'book-open': 'book-2-bold-duotone',
  bolt: 'bolt-bold-duotone',
  terminal: 'programming-bold-duotone',
  clock: 'clock-circle-bold-duotone',
  user: 'user-rounded-bold-duotone',
  users: 'user-speak-bold-duotone',
  stopwatch: 'stopwatch-bold-duotone',
  trophy: 'cup-star-bold-duotone',
  microchip: 'cpu-bolt-bold-duotone',
  'earth-europe': 'planet-bold-duotone',
  'box-open': 'box-bold-duotone',
  key: 'key-bold-duotone',
  'list-ol': 'ranking-bold-duotone',
  'floppy-disk': 'database-bold-duotone',
  comments: 'chat-round-dots-bold-duotone',
  scroll: 'magic-stick-3-bold-duotone',
  'box-archive': 'archive-bold-duotone',
  paw: 'cat-bold-duotone',
  cube: 'box-minimalistic-bold-duotone',
  train: 'tram-bold-duotone',
  flag: 'flag-bold-duotone',
  server: 'server-square-bold-duotone',
  code: 'code-square-bold-duotone',
  gem: 'star-shine-bold-duotone',
  display: 'monitor-bold-duotone',
  font: 'text-square-bold-duotone',
  vial: 'test-tube-bold-duotone',
  'screwdriver-wrench': 'tuning-square-2-bold-duotone',
  // UI controls & hints
  sun: 'sun-2-bold-duotone',
  moon: 'moon-stars-bold-duotone',
  bars: 'hamburger-menu-linear',
  copy: 'copy-bold-duotone',
  check: 'check-circle-bold-duotone',
  'circle-info': 'info-circle-bold-duotone',
  'circle-check': 'check-circle-bold-duotone',
  'triangle-exclamation': 'danger-triangle-bold-duotone',
  'circle-exclamation': 'danger-circle-bold-duotone',
  'chevron-right': 'alt-arrow-right-linear',
  'arrow-right': 'arrow-right-linear',
  'arrow-left': 'arrow-left-linear',
  'file-lines': 'document-text-bold-duotone',
};

const iconCache = new Map();
const icon = n => {
  if (iconCache.has(n)) return iconCache.get(n);
  if (CUSTOM_ICONS[n]) {
    iconCache.set(n, CUSTOM_ICONS[n]);
    return CUSTOM_ICONS[n];
  }
  const solarName = SOLAR_MAP[n];
  if (solarName && SOLAR[solarName]) {
    const svg = `<svg class="fa solar" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${SOLAR[solarName].body}</svg>`;
    iconCache.set(n, svg);
    return svg;
  }
  for (const d of ['brands', 'solid', 'regular']) {
    const f = `${NM}@fortawesome/fontawesome-free/svgs/${d}/${n}.svg`;
    if (fs.existsSync(f)) {
      const svg = fs.readFileSync(f, 'utf8')
        .replace(/<!--.*?-->/gs, '')
        .replace('<svg', '<svg class="fa" aria-hidden="true"');
      iconCache.set(n, svg);
      return svg;
    }
  }
  console.error('no icon', n);
  iconCache.set(n, '');
  return '';
};
const brandIcon = n => (BRAND_LOGOS[n] ? BRAND_LOGOS[n]() : icon(n));

const LANG_MAP = {
  mcfunction: 'plaintext',
  wit: 'rust',
  sh: 'bash',
  shell: 'bash',
  js: 'javascript',
  ts: 'typescript',
  lua: 'lua',
};
const LANG_LABEL = {
  rust: 'RUST',
  python: 'PYTHON',
  js: 'JS',
  javascript: 'JS',
  ts: 'TS',
  typescript: 'TS',
  sh: 'SH',
  bash: 'SH',
  shell: 'SH',
  toml: 'TOML',
  json: 'JSON',
  go: 'GO',
  lua: 'LUA',
  c: 'C',
  cpp: 'C++',
  wit: 'WIT',
  mcfunction: 'MCFUNCTION',
  yaml: 'YAML',
  yml: 'YAML',
  md: 'MD',
  markdown: 'MD',
};

const hl = (c, l) => {
  const mapped = LANG_MAP[l] || l;
  return mapped && hljs.getLanguage(mapped)
    ? hljs.highlight(c, { language: mapped }).value
    : esc(c);
};

const COPY_BTN = `<button class="copy" type="button" aria-label="Copy code"><span class="ic-copy">${icon('copy')}</span><span class="ic-done">${icon('check')}</span><span class="copy-lbl">Copy</span></button>`;

const renderCode = (raw, info, explicitTitle = '') => {
  const parts = (info || '').trim().split(/\s+/).filter(Boolean);
  const rawLang = (parts[0] || '').toLowerCase();
  const title = explicitTitle || '';
  const badge = LANG_LABEL[rawLang] || '';
  const code = raw.replace(/\n$/, '');
  const hasHead = Boolean(title || badge);
  const head = hasHead
    ? `<div class="code-head">${title ? `<span class="code-title">${esc(title)}</span>` : '<span class="code-spacer"></span>'}${badge ? `<span class="code-lang">${esc(badge)}</span>` : ''}${COPY_BTN}</div>`
    : `<div class="code-float">${COPY_BTN}</div>`;
  return `<div class="code${hasHead ? ' has-head' : ''}">${head}<pre><code${rawLang ? ` class="language-${escAttr(rawLang)}"` : ''}>${hl(code, rawLang)}</code></pre></div>`;
};

// Load descriptive alt texts and SVG aspect metadata
const altMap = new Map();
const aspectMap = new Map();

for (const [name, alt] of Object.entries(JSON.parse(fs.readFileSync(new URL('./alt-text.json', import.meta.url), 'utf8')))) {
  altMap.set(name, alt);
}

const assetsDir = path.join(BOOK, '.gitbook/assets');
if (fs.existsSync(assetsDir)) {
  for (const f of fs.readdirSync(assetsDir)) {
    if (!f.endsWith('.svg')) continue;
    const head = fs.readFileSync(path.join(assetsDir, f), 'utf8').slice(0, 1200);
    const aria = head.match(/aria-label="([^"]+)"/);
    if (aria && !altMap.has(f)) altMap.set(f, aria[1]);
    const vb = head.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/);
    if (vb) {
      const w = parseFloat(vb[1]);
      const h = parseFloat(vb[2]);
      aspectMap.set(f, { w, h, square: Math.abs(w - h) <= Math.max(w, h) * 0.12 });
    }
  }
}

// Load event metadata JSONs + taxonomy for richer search, grouped event cards, and badges
const eventsByCat = new Map();
let eventTaxonomy = {};
const eventsDir = path.join(REPO, 'tools/events');
if (fs.existsSync(eventsDir)) {
  for (const f of fs.readdirSync(eventsDir)) {
    if (!f.endsWith('.json')) continue;
    const data = JSON.parse(fs.readFileSync(path.join(eventsDir, f), 'utf8'));
    if (f === 'taxonomy.json') {
      eventTaxonomy = data;
      continue;
    }
    const cat = f.replace(/\.json$/, '');
    eventsByCat.set(cat, data);
  }
}

const md = new MarkdownIt({ html: true, linkify: false });
md.renderer.rules.fence = (t, i) => renderCode(t[i].content, t[i].info, t[i].meta?.title || '');

const link = h => h.replace(/README\.md(?=#|$)/, 'index.html').replace(/\.md(?=#|$)/, '.html');
const basenameOf = u => path.basename((u || '').split('#')[0].split('?')[0]);
const altFor = (src, fallback = '') => {
  const base = basenameOf(src);
  if (fallback && !/events illustration$/i.test(fallback.trim())) return fallback;
  return altMap.get(base) || fallback || base.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
};

md.core.ruler.push('x', st => {
  for (let i = 0; i < st.tokens.length; i++) {
    const t = st.tokens[i];
    if (t.type === 'heading_open') {
      const plain = st.tokens[i + 1].content.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
      t.attrSet('id', slug(plain));
    }
    if (t.type === 'table_open') t.attrJoin('class', 'grid');
    for (const c of t.children || []) {
      if (c.type === 'link_open') {
        const h = c.attrGet('href');
        if (h && !/^https?:/.test(h)) c.attrSet('href', link(h));
      }
    }
  }
});

let uid = 0;
const problems = [];

function frontmatter(s) {
  const m = s.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return [{}, s];
  const f = {};
  for (const l of m[1].split('\n')) {
    const k = l.match(/^(\w+):\s*(.+)$/);
    if (k) f[k[1]] = k[2].replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"');
  }
  return [f, s.slice(m[0].length)];
}

const attr = (s, n) => (s.match(new RegExp(`\\b${n}="([^"]*)"`)) || [])[1] || '';

function render(src, dir, iconOfTarget = () => '') {
  const park = [];
  const keep = h => {
    park.push(h);
    return `\n\n<!--P${park.length - 1}-->\n\n`;
  };
  const un = h => {
    let p;
    do {
      p = h;
      h = h.replace(/<!--P(\d+)-->/g, (_, n) => park[n]);
    } while (h !== p);
    return h;
  };

  const fences = [];
  src = src.replace(/^( *)(```+)([^\n]*)\n([\s\S]*?)^\1\2 *$/gm, (m, _ind, _ticks, info, body) => {
    fences.push({ raw: m, info, body });
    return `@@F${fences.length - 1}@@`;
  });
  const back = s => s.replace(/@@F(\d+)@@/g, (_, n) => fences[n].raw);
  const M = s => md.render(back(s));

  src = src.replace(/\{% code((?:(?!%\})[\s\S])*)%\}\s*@@F(\d+)@@\s*\{% endcode %\}/g, (_, a, n) => {
    const f = fences[Number(n)];
    return keep(renderCode(f.body, f.info, attr(a, 'title')));
  });

  const H = {
    info: 'circle-info',
    success: 'circle-check',
    warning: 'triangle-exclamation',
    danger: 'circle-exclamation',
  };

  let prev;
  do {
    prev = src;
    src = src.replace(/\{% hint((?:(?!%\})[\s\S])*)%\}((?:(?!\{% hint)[\s\S])*?)\{% endhint %\}/g, (_, a, b) => {
      const s = attr(a, 'style') || 'info';
      return keep(`<div class="hint ${escAttr(s)}">${icon(H[s] || 'circle-info')}<div>${M(b)}</div></div>`);
    });
    src = src.replace(/\{% tabs %\}((?:(?!\{% tabs %\})[\s\S])*?)\{% endtabs %\}/g, (_, b) => {
      const id = ++uid;
      const T = [...b.matchAll(/\{% tab ((?:(?!%\})[\s\S])*)%\}([\s\S]*?)\{% endtab %\}/g)];
      const bar = T.map((t, i) => {
        const title = attr(t[1], 'title');
        const ic = attr(t[1], 'icon');
        return `<button role="tab" type="button" id="t${id}-${i}" aria-controls="p${id}-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${escAttr(title)}">${ic ? brandIcon(ic) : ''}${esc(title)}</button>`;
      }).join('');
      const panels = T.map((t, i) => `<div role="tabpanel" id="p${id}-${i}" aria-labelledby="t${id}-${i}"${i ? ' hidden' : ''}>${M(t[2])}</div>`).join('');
      return keep(`<div class="tabs"><div class="bar" role="tablist">${bar}</div>${panels}</div>`);
    });
    src = src.replace(/\{% stepper %\}([\s\S]*?)\{% endstepper %\}/g, (_, b) => {
      const steps = [...b.matchAll(/\{% step %\}([\s\S]*?)\{% endstep %\}/g)].map(s => `<li>${M(s[1])}</li>`).join('');
      return keep(`<ol class="stepper">${steps}</ol>`);
    });
    src = src.replace(/\{% columns %\}([\s\S]*?)\{% endcolumns %\}/g, (_, b) => {
      const cols = [...b.matchAll(/\{% column((?:(?!%\})[\s\S])*)%\}([\s\S]*?)\{% endcolumn %\}/g)];
      const hasWidths = cols.some(c => attr(c[1], 'width'));
      const widths = cols.map(c => {
        const w = attr(c[1], 'width').trim();
        return w || 'minmax(0, 1fr)';
      });
      const styleAttr = hasWidths ? ` style="grid-template-columns: ${escAttr(widths.join(' '))}"` : '';
      return keep(`<div class="columns"${styleAttr}>${cols.map(s => `<div class="col">${M(s[2])}</div>`).join('')}</div>`);
    });
    src = src.replace(/<details([^>]*)>\s*<summary>([\s\S]*?)<\/summary>((?:(?!<details)[\s\S])*?)<\/details>/g, (_, o, t, b) => {
      return keep(`<details${o}><summary>${icon('chevron-right')}<span>${t}</span></summary><div class="body">${M(b)}</div></details>`);
    });
    src = src.replace(/\{% content-ref url="([^"]+)" %\}([\s\S]*?)\{% endcontent-ref %\}/g, (_, u) => {
      const f = path.join(dir, u.split('#')[0]);
      const t = (fs.readFileSync(path.join(BOOK, f), 'utf8').match(/^# (.+)$/m) || [])[1] || u;
      return keep(`<a class="pageref" href="${link(u)}">${icon('file-lines')}<span>${esc(t)}</span>${icon('chevron-right')}</a>`);
    });
  } while (prev !== src);

  src = src.replace(/<table[^>]*data-view="cards"[^>]*>([\s\S]*?)<\/table>/g, (_, b) => {
    const heads = [...b.split('</thead>')[0].matchAll(/<th(\s[^>]*)?>/g)].map(m => m[1] || '');
    const cards = [...b.split('<tbody>')[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r => {
      const td = [...r[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => m[1]);
      let c = '', t = '', v = '';
      td.forEach((x, i) => {
        if (/data-card-cover/.test(heads[i])) c = attr(x, 'href');
        else if (/data-card-target/.test(heads[i])) t = attr(x, 'href');
        else if (x) v += `<div>${md.renderInline(x)}</div>`;
      });
      const base = basenameOf(c);
      const isSq = Boolean(aspectMap.get(base)?.square);
      const alt = escAttr(altFor(c));
      if (c) {
        const media = `<div class="card-media${isSq ? ' square' : ''}"><img src="${escAttr(c)}" alt="${alt}"${isSq ? ' class="square"' : ''} decoding="async"></div>`;
        return `<a class="card" href="${escAttr(link(t))}">${media}<div class="txt">${v}</div></a>`;
      }
      const targetIcon = iconOfTarget(dir, t);
      const isBrand = Boolean(BRAND_LOGOS[targetIcon]);
      const top = `<div class="card-top">${targetIcon ? `<span class="card-glyph${isBrand ? ' is-brand' : ''}">${isBrand ? brandIcon(targetIcon) : icon(targetIcon)}</span>` : ''}<span class="card-arrow">${icon('arrow-right')}</span></div>`;
      return `<a class="card card-ico" href="${escAttr(link(t))}">${top}<div class="txt">${v}</div></a>`;
    }).join('');
    return keep(`<div class="cards">${cards}</div>`);
  });

  if (/\{%/.test(src)) problems.push(['leftover tag', dir, (src.match(/\{%[^%]*%\}/) || [])[0]]);
  src = src.replace(/href="((?!https?:)[^"]+\.md(?:#[^"]*)?)"/g, (_, u) => `href="${link(u)}"`);

  let out = un(M(src));
  // Ensure inline <img> tags in figures/columns have rich descriptive alt text
  out = out.replace(/<img\b([^>]*)>/g, (tag, attrs) => {
    const srcAttr = attr(attrs, 'src');
    if (!srcAttr) return tag;
    const curAlt = attr(attrs, 'alt');
    const nextAlt = altFor(srcAttr, curAlt);
    if (!/\balt="/.test(attrs)) {
      return `<img${attrs} alt="${escAttr(nextAlt)}">`;
    }
    if (!curAlt || /events illustration$/i.test(curAlt.trim())) {
      return `<img${attrs.replace(/\balt="[^"]*"/, `alt="${escAttr(nextAlt)}"`)}>`;
    }
    return tag;
  });
  return out;
}

function enhanceEventCategory(html, cat) {
  const firstIdx = html.search(/<h2 id="/);
  if (firstIdx === -1) return html;
  const intro = html.slice(0, firstIdx);
  const rest = html.slice(firstIdx);
  const evData = eventsByCat.get(cat) || {};
  const groupChunks = rest.split(/(?=<h2 id=")/);
  const chips = [];

  const renderCard = (headingId, titleHtml, rawBody) => {
    const anchorMatch = rawBody.match(/<a id="([a-z0-9-]+)"><\/a>/);
    const nameMatch = rawBody.match(/<p><strong>Event name:<\/strong>\s*<code>([^<]+)<\/code><\/p>/);
    const slugName = anchorMatch?.[1] || nameMatch?.[1] || headingId;
    let bodyHtml = rawBody
      .replace(/<p>\s*<a id="[a-z0-9-]+"><\/a>\s*<\/p>\s*/g, '')
      .replace(/<a id="[a-z0-9-]+"><\/a>\s*/g, '')
      .replace(/<p><strong>Event name:<\/strong>\s*<code>[^<]+<\/code><\/p>\s*/g, '');
    const info = evData[slugName];
    const cancellable = /<td[^>]*>\s*<code>cancelled<\/code>\s*<\/td>/.test(bodyHtml);
    const fired = info ? info.fired !== false : !/class="hint warning"/.test(bodyHtml);
    const bukkit = info?.bukkit || '';
    const badges = [
      cancellable
        ? '<span class="badge cancel">Cancellable</span>'
        : '<span class="badge ro">Read-only</span>',
      fired ? '' : '<span class="badge unfired">Not fired yet</span>',
    ].filter(Boolean).join('');
    bodyHtml = bodyHtml
      .replace(/<p><strong>If cancelled:<\/strong>/g, '<p class="ev-meta ev-cancel"><strong>If cancelled:</strong>')
      .replace(/<p><strong>Bukkit and Paper:<\/strong>/g, '<p class="ev-meta ev-bukkit"><strong>Bukkit and Paper:</strong>');
    return `<section class="ev-entry" id="${escAttr(slugName)}" data-event="${escAttr(slugName)}" data-cancellable="${cancellable ? '1' : '0'}" data-fired="${fired ? '1' : '0'}" data-bukkit="${escAttr(bukkit.toLowerCase())}"><div class="ev-head"><div class="ev-title-group"><h3>${titleHtml}</h3><button type="button" class="ev-slug" data-copy-slug="${escAttr(slugName)}" title="Copy contract event name"><code>${esc(slugName)}</code></button></div><div class="ev-badges">${badges}</div></div>${bodyHtml}</section>`;
  };

  const wrappedGroups = groupChunks.map(gChunk => {
    const gm = gChunk.match(/^<h2 id="([^"]+)">([\s\S]*?)<\/h2>([\s\S]*)$/);
    if (!gm) return gChunk;
    const [, groupId, groupTitleHtml, groupBody] = gm;
    const evChunks = groupBody.split(/(?=<h3 id=")/);
    let count = 0;
    const cards = evChunks.map(ec => {
      const em = ec.match(/^<h3 id="([^"]+)">([\s\S]*?)<\/h3>([\s\S]*)$/);
      if (!em) return ec;
      count++;
      return renderCard(em[1], em[2], em[3]);
    }).join('\n');
    if (count > 0) {
      chips.push(`<a class="ev-chip" href="#${escAttr(groupId)}">${groupTitleHtml}<span>${count}</span></a>`);
    }
    return `<div class="ev-group" data-group="${escAttr(groupId)}"><div class="ev-group-head"><h2 id="${escAttr(groupId)}">${groupTitleHtml}</h2><span class="ev-group-count">${count} ${count === 1 ? 'event' : 'events'}</span></div>${cards}</div>`;
  }).join('\n');

  const jumpBar = chips.length >= 2
    ? `<div class="ev-jump" aria-label="Event groups on this page">${chips.join('')}</div>\n`
    : '';
  return intro + jumpBar + '<div class="ev-list">' + wrappedGroups + '</div>';
}

function enhanceApiPage(html) {
  // Ensure every h2 and h3 on an API page has a unique id (e.g. if two resources share a category name)
  const seenIds = new Map();
  html = html.replace(/<h([23]) id="([^"]+)">/g, (_, lvl, rawId) => {
    const n = (seenIds.get(rawId) || 0) + 1;
    seenIds.set(rawId, n);
    const id = n === 1 ? rawId : `${rawId}-${n}`;
    return `<h${lvl} id="${id}">`;
  });

  const pieces = html.split(/(?=<h4 id=")/);
  let callIndex = 0;

  const transformed = pieces.map((chunk, idx) => {
    if (idx === 0) return chunk;
    const m = chunk.match(/^<h4 id="([^"]+)"><code>([\s\S]*?)<\/code><\/h4>\s*([\s\S]*)$/);
    if (!m) return chunk;
    const [, id, rawName, rest] = m;
    const ulEnd = rest.indexOf('</ul>');
    if (ulEnd === -1) return chunk;
    const methodPart = rest.slice(0, ulEnd + 5);
    let trailing = rest.slice(ulEnd + 5);

    // Extract optional <details><summary>...</summary><div class="body">...</div></details> right after </ul>
    let detailInner = '';
    const detMatch = trailing.match(/^\s*<details[^>]*>\s*<summary>[\s\S]*?<\/summary>\s*<div class="body">([\s\S]*?)<\/div>\s*<\/details>/);
    if (detMatch) {
      detailInner = detMatch[1].trim();
      trailing = trailing.slice(detMatch[0].length);
    }

    const descMatch = methodPart.match(/^\s*<p>([\s\S]*?)<\/p>/);
    const descHtml = descMatch ? descMatch[1] : '';
    const paramsMatch = methodPart.match(/<li><strong>Parameters:<\/strong>\s*([\s\S]*?)<\/li>/);
    const returnsMatch = methodPart.match(/<li><strong>Returns:<\/strong>\s*([\s\S]*?)<\/li>/);

    let paramsHtml = '';
    if (paramsMatch) {
      const rawP = paramsMatch[1];
      const chips = [...rawP.matchAll(/<code>([^<]+)<\/code>\s*\(<code>([\s\S]*?)<\/code>\)/g)];
      if (chips.length) {
        paramsHtml = `<div class="api-params"><span class="api-params-lbl">Params</span><div class="api-param-list">${chips.map(c => `<span class="api-param"><span class="p-name">${c[1]}</span><code class="p-type">${c[2]}</code></span>`).join('')}</div></div>`;
      } else {
        paramsHtml = `<div class="api-params"><span class="api-params-lbl">Params</span><div class="api-param-list">${rawP}</div></div>`;
      }
    }

    let isAsync = false;
    let isStatic = false;
    let retType = '';
    if (returnsMatch) {
      let r = returnsMatch[1].trim();
      if (/<em>async<\/em>/.test(r)) isAsync = true;
      if (/<em>static<\/em>/.test(r)) isStatic = true;
      r = r.replace(/\s*\((?:<em>(?:async|static)<\/em>(?:,\s*)?)+\)\s*$/, '').trim();
      const codeRet = r.match(/^<code>([\s\S]*?)<\/code>$/);
      retType = codeRet ? codeRet[1] : (r === 'nothing' ? '' : r);
    }

    const badges = [
      isAsync ? '<span class="api-badge async">async</span>' : '',
      isStatic ? '<span class="api-badge static">static</span>' : '',
      retType
        ? `<span class="api-ret"><span class="ret-lbl">Returns</span><code>${retType}</code></span>`
        : '<span class="api-ret void">No return</span>',
      detailInner ? '<span class="api-open-hint"><span class="lbl-closed">Example</span><span class="lbl-open">Hide</span></span>' : '',
    ].filter(Boolean).join('');

    callIndex++;
    const uidAttr = `${id}-${callIndex}`;
    const headHtml = `<div class="api-call-head"><div class="api-call-name">${detailInner ? `<span class="api-chev">${icon('chevron-right')}</span>` : ''}<code>${rawName}</code></div><div class="api-badges">${badges}</div></div>${descHtml ? `<p class="api-desc">${descHtml}</p>` : ''}${paramsHtml}`;

    const card = detailInner
      ? `<details class="api-call" id="${escAttr(uidAttr)}" data-call="${escAttr(unesc(rawName).toLowerCase())}" data-async="${isAsync ? '1' : '0'}" data-returns="${retType ? '1' : '0'}"><summary class="api-call-summary">${headHtml}</summary><div class="api-call-detail">${detailInner}</div></details>`
      : `<div class="api-call static-card" id="${escAttr(uidAttr)}" data-call="${escAttr(unesc(rawName).toLowerCase())}" data-async="${isAsync ? '1' : '0'}" data-returns="${retType ? '1' : '0'}">${headHtml}</div>`;
    return card + trailing;
  }).join('');

  // Wrap h3 category headers with call counts & style their intro paragraphs, plus add category chips per resource
  const h2Blocks = transformed.split(/(?=<h2 id=")/);
  const resourceChips = [];
  const enhancedBlocks = h2Blocks.map(blk => {
    const hm = blk.match(/^<h2 id="([^"]+)">([\s\S]*?)<\/h2>([\s\S]*)$/);
    if (!hm) return blk;
    const [, resId, resTitle, resBody] = hm;
    const totalResCalls = (resBody.match(/<details class="api-call"|<div class="api-call /g) || []).length;
    if (totalResCalls > 0) {
      resourceChips.push(`<a class="api-chip" href="#${escAttr(resId)}"><code>${resTitle}</code><span>${totalResCalls}</span></a>`);
    }

    const h3Blocks = resBody.split(/(?=<h3 id=")/);
    const catChips = [];
    const processedCats = h3Blocks.map((cBlk, cIdx) => {
      if (cIdx === 0) return cBlk;
      const cm = cBlk.match(/^<h3 id="([^"]+)">([\s\S]*?)<\/h3>([\s\S]*)$/);
      if (!cm) return cBlk;
      const [, catId, catTitle, catBody] = cm;
      const nCalls = (catBody.match(/<details class="api-call"|<div class="api-call /g) || []).length;
      if (nCalls > 0) {
        catChips.push(`<a class="api-cat-chip" href="#${escAttr(catId)}">${catTitle}<span>${nCalls}</span></a>`);
      }
      // Tag the category's leading summary paragraph if present right before the first card
      const styledCatBody = catBody.replace(/^\s*<p>([\s\S]*?)<\/p>/, '<p class="api-cat-desc">$1</p>');
      return `<div class="api-cat-head"><h3 id="${escAttr(catId)}">${catTitle}</h3><span class="api-cat-count">${nCalls} ${nCalls === 1 ? 'call' : 'calls'}</span></div>${styledCatBody}`;
    });

    const catJumpHtml = catChips.length >= 2
      ? `\n<div class="api-cat-jump" aria-label="Categories in ${escAttr(unesc(resTitle))}">${catChips.join('')}</div>\n`
      : '';
    return `<h2 id="${escAttr(resId)}">${resTitle}</h2>${processedCats[0]}${catJumpHtml}${processedCats.slice(1).join('')}`;
  });

  let finalHtml = enhancedBlocks.join('');
  if (resourceChips.length >= 2 && resourceChips.length <= 12) {
    const firstH2 = finalHtml.indexOf('<h2 id="');
    if (firstH2 !== -1) {
      finalHtml = finalHtml.slice(0, firstH2) + `<div class="api-jump" aria-label="Resources on this page">${resourceChips.join('')}</div>\n` + finalHtml.slice(firstH2);
    }
  }
  return finalHtml;
}

function pageKindOf(relFile) {
  if (relFile === 'README.md') return 'home';
  if (relFile === 'reference/events/README.md') return 'events-index';
  if (relFile.startsWith('reference/events/')) return 'events-cat';
  if (relFile === 'reference/api/README.md') return 'api-index';
  if (relFile.startsWith('reference/api/')) return 'api-page';
  if (relFile === 'languages/README.md') return 'languages-index';
  if (relFile === 'guides/README.md') return 'guides-index';
  return 'page';
}

function buildCrumb(it, up, title) {
  const f = it.f;
  const sections = [
    ['languages/', 'Languages', 'languages/index.html'],
    ['guides/', 'Guides', 'guides/index.html'],
    ['reference/events/', 'All events', 'reference/events/index.html'],
    ['reference/api/', 'All calls', 'reference/api/index.html'],
  ];
  const hit = sections.find(([prefix]) => f.startsWith(prefix));
  if (!hit) return '';
  const [, sectionLabel, sectionHref] = hit;
  const isIndex = path.basename(f) === 'README.md';
  const sep = icon('chevron-right');
  const home = `<a href="${up}index.html">${icon('house')}<span>Home</span></a>`;
  if (isIndex) {
    return `<div class="crumb" role="navigation" aria-label="Breadcrumb">${home}${sep}<span aria-current="page">${esc(sectionLabel)}</span></div>`;
  }
  return `<div class="crumb" role="navigation" aria-label="Breadcrumb">${home}${sep}<a href="${up}${sectionHref}">${esc(sectionLabel)}</a>${sep}<span aria-current="page">${esc(title)}</span></div>`;
}

// Navigation
const nav = [];
let g = { title: '', items: [] };
nav.push(g);
for (const l of fs.readFileSync(`${BOOK}/SUMMARY.md`, 'utf8').split('\n')) {
  let m;
  if ((m = l.match(/^## (.+)/))) nav.push(g = { title: m[1].replace(/<[^>]*>/g, ''), items: [] });
  else if ((m = l.match(/^( *)\* \[(.+?)\]\((.+?)\)/))) g.items.push({ d: m[1].length / 2, t: m[2], f: m[3] });
}
const flat = nav.flatMap(x => x.items);
const css = fs.readFileSync(new URL('./theme.css', import.meta.url), 'utf8');
const js = fs.readFileSync(new URL('./theme.js', import.meta.url), 'utf8');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(`${BOOK}/.gitbook`, `${OUT}/.gitbook`, { recursive: true });
fs.mkdirSync(`${OUT}/_`, { recursive: true });
fs.writeFileSync(`${OUT}/_/theme.css`, css);
fs.writeFileSync(`${OUT}/_/theme.js`, js);
fs.copyFileSync(`${NM}@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`, `${OUT}/_/inter.woff2`);
fs.copyFileSync(`${NM}@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2`, `${OUT}/_/display.woff2`);
fs.copyFileSync(`${NM}@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2`, `${OUT}/_/body.woff2`);
fs.copyFileSync(`${NM}@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-italic.woff2`, `${OUT}/_/body-italic.woff2`);
fs.copyFileSync(`${NM}@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2`, `${OUT}/_/mono.woff2`);
for (const f of ['lodatium-logo.svg', 'lodatium-mark.svg']) {
  fs.copyFileSync(`${REPO}assets/${f}`, `${OUT}/_/${f}`);
}

const meta = new Map(flat.map(i => {
  if (!fs.existsSync(`${BOOK}/${i.f}`)) {
    console.error('missing page', i.f);
    process.exit(1);
  }
  return [i.f, frontmatter(fs.readFileSync(`${BOOK}/${i.f}`, 'utf8'))];
}));

const search = [];
const themeBtn = `<button class="theme" type="button" aria-label="Switch light and dark"><span class="ic-dark">${icon('sun')}</span><span class="ic-light">${icon('moon')}</span></button>`;

flat.forEach((it, n) => {
  const [fm, src] = meta.get(it.f);
  const dir = path.dirname(it.f);
  const up = dir === '.' ? '' : '../'.repeat(dir.split('/').length);
  const kind = pageKindOf(it.f);
  const body = src.replace(/<!--[\s\S]*?-->/g, '');
  const title = (body.match(/^# (.+)$/m) || [, it.t])[1];
  let html = render(body.replace(/^# .+$/m, ''), dir, (baseDir, relTarget) => {
    const cleanTarget = (relTarget || '').split('#')[0];
    if (!cleanTarget) return '';
    const norm = path.posix.normalize(path.posix.join(baseDir === '.' ? '' : baseDir, cleanTarget));
    return PAGE_ICON_OVERRIDE[norm] || meta.get(norm)?.[0]?.icon || '';
  });

  let outline = [...html.matchAll(/<h([23]) id="([^"]*)">([\s\S]*?)<\/h\1>/g)]
    .map(m => ({ l: +m[1], id: m[2], t: unesc(m[3].replace(/<[^>]+>/g, '')) }));

  if (fm.description) {
    const leadP = `<p>${esc(fm.description)}</p>`;
    if (html.trimStart().startsWith(leadP)) {
      html = html.replace(leadP, '').trimStart();
    }
  }

  const file = link(it.f);
  const navTitle = nav.find(x => x.items.includes(it)).title;
  search.push([title, file, fm.description || '', navTitle]);

  if (kind === 'events-cat') {
    const cat = path.basename(it.f, '.md');
    html = enhanceEventCategory(html, cat);
    const evData = eventsByCat.get(cat) || {};
    const taxEvents = eventTaxonomy[cat]?.events || {};
    for (const [slugName, info] of Object.entries(evData)) {
      const humanTitle = taxEvents[slugName]?.title || slugName;
      const parts = [humanTitle, slugName, info?.bukkit].filter(Boolean);
      search.push([parts.join(' · '), `${file}#${slugName}`, info?.summary || '', `${it.t}`]);
    }
    for (const o of outline) {
      if (o.l === 2) search.push([o.t, `${file}#${o.id}`, '', `${it.t} group`]);
    }
  } else if (kind === 'api-page') {
    html = enhanceApiPage(html);
    outline = [...html.matchAll(/<h([23]) id="([^"]*)">([\s\S]*?)<\/h\1>/g)]
      .map(m => ({ l: +m[1], id: m[2], t: unesc(m[3].replace(/<[^>]+>/g, '')) }));
    for (const o of outline) search.push([o.t, `${file}#${o.id}`, '', title]);
  } else {
    for (const o of outline) search.push([o.t, `${file}#${o.id}`, '', title]);
  }

  const N = nav.map(s => `${s.title ? `<h2>${esc(s.title)}</h2>` : ''}<ul>${s.items.map(i => {
    const icName = PAGE_ICON_OVERRIDE[i.f] || meta.get(i.f)[0].icon;
    return `<li class="d${i.d}"><a href="${up}${link(i.f)}"${i === it ? ' aria-current="page"' : ''}>${icName ? icon(icName) : ''}<span>${esc(i.t)}</span></a></li>`;
  }).join('')}</ul>`).join('');
  const foot = [flat[n - 1], flat[n + 1]].map((x, i) => x ? `<a class="${i ? 'next' : 'prev'}" href="${up}${link(x.f)}"><small>${i ? icon('arrow-right') + ' Next' : icon('arrow-left') + ' Previous'}</small><span>${esc(x.t)}</span></a>` : '<span></span>').join('');
  const coverAlt = fm.cover ? altFor(fm.cover) : '';
  const cov = fm.cover ? `<figure class="cover-wrap"><img class="cover" src="${escAttr(fm.cover)}" alt="${escAttr(coverAlt)}" decoding="async"></figure>` : '';
  const crumb = buildCrumb(it, up, it.t);
  let asideItems;
  if (kind === 'events-cat') {
    const h2Groups = outline.filter(o => o.l === 2);
    if (h2Groups.length > 1) {
      asideItems = h2Groups;
    } else {
      const evCards = [...html.matchAll(/<section class="ev-entry" id="([^"]+)"[\s\S]*?<h3>([\s\S]*?)<\/h3>/g)]
        .map(m => ({ l: 3, id: m[1], t: unesc(m[2].replace(/<[^>]+>/g, '')) }));
      asideItems = [...h2Groups, ...evCards];
    }
  } else {
    asideItems = outline.filter(o => outline.length < 45 || o.l === 2);
  }
  const asideLinks = asideItems
    .map(o => `<a class="l${o.l}" href="#${escAttr(o.id)}">${esc(o.t)}</a>`).join('');

  const pageIcon = PAGE_ICON_OVERRIDE[it.f] || fm.icon;
  const page = `<!doctype html><html lang="en" data-root="${up}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Lodatium plugins</title><link rel="icon" href="${up}_/lodatium-mark.svg"><link rel="stylesheet" href="${up}_/theme.css"><script>try{document.documentElement.dataset.theme=localStorage.theme||'dark'}catch{document.documentElement.dataset.theme='dark'}</script></head><body>
<header><button class="menu" type="button" aria-label="Menu">${icon('bars')}</button><a class="logo" href="${up}index.html"><img src="${up}_/lodatium-logo.svg" alt="Lodatium" height="34"><span class="logo-docs">Docs</span></a><button class="search" type="button">${icon('magnifying-glass')}<span>Search events, calls, guides</span><kbd>Ctrl K</kbd></button>${themeBtn}</header>
<div class="shell"><nav aria-label="Pages">${N}</nav><script>try{document.querySelector("nav").scrollTop=JSON.parse(sessionStorage.nav).scroll}catch{}</script><main data-kind="${kind}">${cov}<article>${crumb}<h1>${pageIcon && !fm.cover ? brandIcon(pageIcon) : ''}<span>${esc(title)}</span></h1>${fm.description ? `<p class="lead">${esc(fm.description)}</p>` : ''}${html}<footer>${foot}</footer></article></main><aside aria-label="On this page">${outline.length > 1 ? `<div><h2>On this page</h2>${asideLinks}</div>` : ''}</aside></div>
<dialog class="finder" aria-label="Search documentation"><div class="finder-head">${icon('magnifying-glass')}<input type="search" placeholder="Try block-break, BlockBreakEvent, or teleport" aria-label="Search"><button class="finder-close" type="button" aria-label="Close search"><kbd>Esc</kbd></button></div><ul></ul><div class="finder-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span></div></dialog>
<script src="${up}_/theme.js"></script></body></html>`;

  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  fs.writeFileSync(path.join(OUT, file), page);
});

fs.writeFileSync(`${OUT}/_/search.json`, JSON.stringify(search));
fs.copyFileSync(new URL('./THIRD-PARTY.md', import.meta.url), `${OUT}/_/THIRD-PARTY.md`);
fs.writeFileSync(`${OUT}/.nojekyll`, '');

// Verify links, anchors, and local assets
for (const it of flat) {
  const f = link(it.f);
  const h = fs.readFileSync(path.join(OUT, f), 'utf8');
  for (const m of h.matchAll(/(?:href|src)="([^"#:]*)(#[^"]*)?"/g)) {
    const t = m[1] ? path.normalize(path.join(path.dirname(f), m[1])) : f;
    const full = path.join(OUT, t);
    if (!fs.existsSync(full)) {
      problems.push([f, 'broken', m[0]]);
    } else if (m[2] && m[2].length > 1 && t.endsWith('.html')) {
      if (!fs.readFileSync(full, 'utf8').includes(`id="${m[2].slice(1)}"`)) {
        problems.push([f, 'anchor', m[0]]);
      }
    }
  }
}

console.log(`${flat.length} pages, ${search.length} search entries, ${problems.length} problems`);
for (const p of problems.slice(0, 20)) console.log(p.join(' '));
if (problems.length > 0) process.exit(1);
