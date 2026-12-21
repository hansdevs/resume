import { Marked } from 'marked';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix, resolve } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://hansgamlien.dev';
const AUTHOR = 'Hans Gamlien';
const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23000'/%3E%3Ctext x='32' y='45' font-family='Helvetica,Arial,sans-serif' font-weight='600' font-size='32' fill='%23fff' text-anchor='middle'%3EHG%3C/text%3E%3C/svg%3E";

const DIGITS = [
  '01110 10001 10001 10001 10001 10001 01110',
  '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00010 00100 01000 11111',
  '01110 10001 00001 00110 00001 10001 01110',
  '00010 00110 01010 10010 11111 00010 00010',
  '11111 10000 11110 00001 00001 10001 01110',
  '00110 01000 10000 11110 10001 10001 01110',
  '11111 00001 00010 00100 01000 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110',
  '01110 10001 10001 01111 00001 00010 01100'
];
const DOT = 0.4;
const PITCH = 4;

const SOCIAL = [
  {
    key: 'github',
    label: 'GitHub',
    path: 'M12 .5C5.37.5 0 5.78 0 12.29c0 5.21 3.44 9.63 8.2 11.19.6.11.82-.25.82-.56 0-.28-.01-1.02-.02-2-3.34.71-4.04-1.58-4.04-1.58-.55-1.38-1.34-1.75-1.34-1.75-1.09-.73.08-.72.08-.72 1.2.08 1.84 1.21 1.84 1.21 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.58-2.67-.3-5.47-1.31-5.47-5.83 0-1.29.47-2.34 1.24-3.17-.12-.3-.54-1.52.12-3.16 0 0 1.01-.32 3.3 1.21a11.6 11.6 0 0 1 3-.4c1.02 0 2.05.13 3 .4 2.28-1.53 3.29-1.21 3.29-1.21.66 1.64.24 2.86.12 3.16.77.83 1.23 1.88 1.23 3.17 0 4.53-2.81 5.53-5.49 5.82.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .31.21.68.83.56A12.02 12.02 0 0 0 24 12.29C24 5.78 18.63.5 12 .5z'
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z'
  }
];
const HOME = '../../';
const HERE = 'projects';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const two = (n) => String(n).padStart(2, '0');
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const isLocal = (href) => !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href);

function dotMatrix(text) {
  let d = '';
  [...text].forEach((ch, g) => {
    DIGITS[Number(ch)].split(' ').forEach((row, y) => {
      [...row].forEach((bit, x) => {
        if (bit !== '1') return;
        const cx = g * 6 + x + 0.5;
        d += `M${(cx - DOT).toFixed(2)} ${y + 0.5}a${DOT} ${DOT} 0 1 0 ${DOT * 2} 0a${DOT} ${DOT} 0 1 0-${DOT * 2} 0`;
      });
    });
  });
  const cols = text.length * 6 - 1;
  return `<svg class="dots" viewBox="0 0 ${cols} 7" width="${cols * PITCH}" height="${7 * PITCH}" aria-hidden="true"><path d="${d}"/></svg>`;
}

function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf.readUInt16BE(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      const marker = buf[i + 1];
      const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (frame) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

function imgTags(html) {
  return [...html.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => {
    const attr = (name) => (tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i')) || [])[1];
    return { src: attr('src') || '', alt: attr('alt') || '', width: attr('width') || '' };
  });
}

async function fetchFile(repo, path) {
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/${path}`);
  if (!res.ok) throw new Error(`${repo}/${path}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function localSources(argv) {
  const sources = new Map();
  argv.forEach((arg, i) => {
    if (arg !== '--local') return;
    const [slug, dir] = (argv[i + 1] || '').split('=');
    if (!slug || !dir) throw new Error('usage: --local <slug>=<path to a local clone>');
    sources.set(slug, resolve(dir));
  });
  return sources;
}

async function loadPortfolio() {
  const sandbox = {};
  new Function('window', await readFile(join(root, 'scripts/data.js'), 'utf8'))(sandbox);
  return sandbox.PORTFOLIO;
}

function block(html, pattern, name) {
  const found = html.match(pattern);
  if (!found) throw new Error(`index.html: no ${name} found`);
  const lines = found[0].split('\n');
  const indent = lines[lines.length - 1].match(/^\s*/)[0].length;
  return lines.map((line, i) => (i === 0 ? line : line.slice(Math.min(indent, line.match(/^\s*/)[0].length)))).join('\n');
}

async function loadChrome(links) {
  const home = await readFile(join(root, 'index.html'), 'utf8');
  const nav = block(home, /<nav class="nav"[\s\S]*?<\/nav>/, 'navbar')
    .replace(/href="#top"/g, `href="${HOME}"`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="${HOME}#${id}"${id === HERE ? ' class="active"' : ''}`);
  const icons = SOCIAL.filter((icon) => links[icon.key])
    .map(
      (icon) =>
        `<a class="sicon" href="${esc(links[icon.key])}" target="_blank" rel="noopener" aria-label="${icon.label}"><svg class="sicon__svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${icon.path}"/></svg></a>`
    )
    .join('');
  const foot = block(home, /<footer class="foot">[\s\S]*?<\/footer>/, 'footer').replace(
    /(<span class="foot__social"[^>]*>)\s*(<\/span>)/,
    `$1${icons}$2`
  );
  return { nav, foot };
}

async function buildPage(project, chrome, localDir) {
  const repo = project.readme;
  const readSource = (path) => (localDir ? readFile(join(localDir, path)) : fetchFile(repo, path));
  const repoUrl = `https://github.com/${repo}`;
  const outDir = join(root, 'projects', project.slug);
  const sizes = new Map();

  const figure = (imgs, columns = imgs.length) => {
    const shots = imgs
      .map((im) => {
        const size = sizes.get(im.src);
        const dims = size ? ` width="${size.width}" height="${size.height}"` : '';
        return `<a class="shot" href="${im.src}" target="_blank" rel="noopener"><img src="${im.src}" alt="${im.alt}"${dims} loading="lazy"></a>`;
      })
      .join('\n');
    const width = imgs.length === 1 && /^\d+%$/.test(imgs[0].width) ? ` style="--w:${imgs[0].width}"` : '';
    return `<figure class="shots shots--${Math.min(columns, 4)}"${width}>\n${shots}\n</figure>\n`;
  };

  const md = new Marked({
    gfm: true,
    renderer: {
      code({ text, lang }) {
        const label = lang ? ` data-lang="${esc(lang)}"` : '';
        return `<pre${label}><code>${esc(text)}</code></pre>\n`;
      },
      html({ text }) {
        const imgs = imgTags(text);
        const rest = text.replace(/<img\b[^>]*>|<\/?p\b[^>]*>|&nbsp;|\s/gi, '');
        if (!imgs.length || rest) return text;
        const perRow = text.split(/<\/p>/i).map((block) => imgTags(block).length);
        return figure(imgs, Math.max(...perRow));
      },
      link({ href, title, tokens }) {
        const url = isLocal(href) ? `${repoUrl}/blob/HEAD/${href}` : href;
        const tip = title ? ` title="${esc(title)}"` : '';
        const out = href.startsWith('#') ? '' : ' target="_blank" rel="noopener"';
        return `<a href="${esc(url)}"${tip}${out}>${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, text }) {
        const size = sizes.get(href);
        const dims = size ? ` width="${size.width}" height="${size.height}"` : '';
        return `<img src="${esc(href)}" alt="${esc(text)}"${dims} loading="lazy">`;
      }
    }
  });

  const tokens = md.lexer((await readSource('README.md')).toString('utf8'));

  const srcs = new Set();
  md.walkTokens(tokens, (t) => {
    if (t.type === 'html') imgTags(t.text).forEach((im) => srcs.add(im.src));
    if (t.type === 'image') srcs.add(t.href);
  });

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  for (const src of srcs) {
    const path = posix.normalize(src);
    if (!src || !isLocal(src) || path.startsWith('..') || path.startsWith('/')) continue;
    const buf = await readSource(path);
    const size = imageSize(buf);
    if (size) sizes.set(src, size);
    await mkdir(dirname(join(outDir, path)), { recursive: true });
    await writeFile(join(outDir, path), buf);
  }

  const render = (list) =>
    md.parser(list).replace(/<table>/g, '<div class="tbl"><table>').replace(/<\/table>/g, '</table></div>');

  const h1 = tokens.find((t) => t.type === 'heading' && t.depth === 1);
  const title = h1 ? h1.text : project.name;
  const body = tokens.filter((t) => t !== h1);
  const firstSection = body.findIndex((t) => t.type === 'heading' && t.depth === 2);
  const intro = firstSection === -1 ? body : body.slice(0, firstSection);
  const lede = intro.find((t) => t.type === 'paragraph');

  const sections = [];
  (firstSection === -1 ? [] : body.slice(firstSection)).forEach((t) => {
    if (t.type === 'heading' && t.depth === 2) sections.push({ heading: t, tokens: [] });
    else sections[sections.length - 1].tokens.push(t);
  });
  const taken = new Set();
  sections.forEach((s, i) => {
    let id = slugify(s.heading.text) || `section-${i + 1}`;
    while (taken.has(id)) id += '-';
    taken.add(id);
    s.id = id;
    s.n = two(i + 1);
    s.title = md.parseInline(s.heading.text);
  });

  const toc = sections
    .map((s) => `          <li><a href="#${s.id}"><span>${s.n}</span>${s.title}</a></li>`)
    .join('\n');

  const rows = sections
    .map(
      (s) => `    <section class="row" id="${s.id}">
      <header class="row__side">
        ${dotMatrix(s.n)}
        <h2>${s.title}</h2>
      </header>
      <div class="row__main prose">
${render(s.tokens)}      </div>
    </section>`
    )
    .join('\n\n');

  const url = `${SITE}/projects/${project.slug}/`;
  const pageTitle = `${title} · ${AUTHOR}`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="${esc(project.blurb)}">
<meta name="theme-color" content="#000000">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(project.blurb)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/${project.img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(pageTitle)}">
<meta name="twitter:description" content="${esc(project.blurb)}">
<meta name="twitter:image" content="${SITE}/${project.img}">
<link rel="canonical" href="${url}">
<link rel="icon" href="${FAVICON}">
<title>${esc(pageTitle)}</title>
<link rel="preload" href="${HOME}fonts/roboto-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${HOME}styles/base.css">
<link rel="stylesheet" href="${HOME}styles/index.css">
<link rel="stylesheet" href="${HOME}styles/project.css">
</head>
<body>

${chrome.nav}
<script src="${HOME}scripts/nav.js"></script>

<main class="doc">

  <header class="head">
    <div class="head__row">
      <p class="caps head__label">Readme<a href="${repoUrl}" target="_blank" rel="noopener">${esc(repo)}</a></p>
      <a class="caps head__src" href="${repoUrl}" target="_blank" rel="noopener">View source</a>
    </div>
    <h1>${esc(title)}</h1>
  </header>

  <section class="row row--intro">
    <nav class="row__side toc" aria-label="Contents">
      <p class="caps">Contents</p>
      <ol>
${toc}
      </ol>
    </nav>
    <div class="row__main prose">
${lede ? `<p class="prose__lede">${md.parser([lede]).replace(/^<p>|<\/p>\s*$/g, '')}</p>\n` : ''}${render(intro.filter((t) => t !== lede))}    </div>
  </section>

${rows}

</main>

${chrome.foot}

</body>
</html>
`;

  await writeFile(join(outDir, 'index.html'), html);
  console.log(`projects/${project.slug}/  ${sections.length} sections, ${sizes.size} images, from ${localDir || repo}`);
}

const portfolio = await loadPortfolio();
const chrome = await loadChrome(portfolio.profile.links);
const local = localSources(process.argv.slice(2));
for (const project of portfolio.projects.filter((p) => p.readme)) await buildPage(project, chrome, local.get(project.slug));
