const fs = require('node:fs/promises');
const path = require('node:path');

const asyncHandler = require('../utils/asyncHandler');

const escapeHtml = (value) => {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
};

const inlineMarkdown = (value) => {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
};

const markdownToHtml = (markdown) => {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  let inCode = false;
  let codeLang = '';
  let codeLines = [];
  let inList = false;
  let paragraph = [];

  const closeParagraph = () => {
    if (!paragraph.length) {
      return;
    }

    html.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
    paragraph = [];
  };

  const closeList = () => {
    if (!inList) {
      return;
    }

    html.push('</ul>');
    inList = false;
  };

  const closeCode = () => {
    html.push(`<pre><code data-lang="${escapeHtml(codeLang)}">${escapeHtml(codeLines.join('\n'))}</code></pre>`);
    inCode = false;
    codeLang = '';
    codeLines = [];
  };

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (inCode) {
        closeCode();
      } else {
        closeParagraph();
        closeList();
        inCode = true;
        codeLang = line.slice(3).trim();
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (!line.trim()) {
      closeParagraph();
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeParagraph();
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    const bullet = line.match(/^\s*-\s+(.+)$/);
    if (bullet) {
      closeParagraph();
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${inlineMarkdown(bullet[1])}</li>`);
      continue;
    }

    paragraph.push(line.trim());
  }

  closeParagraph();
  closeList();

  if (inCode) {
    closeCode();
  }

  return html.join('\n');
};

const pageShell = ({ title, subtitle, content }) => `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --bg: #f7f8fb;
      --surface: #ffffff;
      --text: #17202a;
      --muted: #65748b;
      --border: #d9e0ea;
      --accent: #0f766e;
      --code-bg: #101828;
      --code-text: #e4e7ec;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.62;
    }

    .wrap {
      width: min(1100px, calc(100% - 32px));
      margin: 0 auto;
      padding: 30px 0 48px;
    }

    header {
      display: flex;
      justify-content: space-between;
      gap: 18px;
      align-items: flex-start;
      margin-bottom: 18px;
    }

    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    nav a {
      display: inline-flex;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      background: var(--surface);
      color: var(--text);
      text-decoration: none;
      font-size: 14px;
      font-weight: 650;
    }

    nav a:hover { border-color: var(--accent); color: var(--accent); }

    h1 {
      margin: 0;
      font-size: clamp(28px, 5vw, 42px);
      line-height: 1.1;
      letter-spacing: 0;
    }

    .subtitle {
      margin-top: 10px;
      color: var(--muted);
    }

    .content {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 24px;
    }

    h1, h2, h3, h4 {
      letter-spacing: 0;
    }

    .content h1 { font-size: 32px; margin: 0 0 16px; }
    .content h2 { font-size: 24px; margin: 30px 0 10px; border-top: 1px solid var(--border); padding-top: 22px; }
    .content h3 { font-size: 19px; margin: 22px 0 8px; }
    .content h4 { font-size: 16px; margin: 18px 0 8px; }
    .content p { margin: 10px 0; }
    .content ul { padding-left: 22px; }
    .content li { margin: 5px 0; }
    a { color: var(--accent); }

    code {
      font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
      background: #eef2f7;
      border-radius: 4px;
      padding: 2px 5px;
      font-size: 0.92em;
    }

    pre {
      overflow: auto;
      background: var(--code-bg);
      color: var(--code-text);
      border-radius: 8px;
      padding: 14px;
      line-height: 1.5;
    }

    pre code {
      background: transparent;
      color: inherit;
      padding: 0;
      border-radius: 0;
      font-size: 13px;
    }

    @media (max-width: 760px) {
      header { display: block; }
      nav { margin-top: 16px; }
      .content { padding: 18px; }
    }
  </style>
</head>
<body>
  <main class="wrap">
    <header>
      <div>
        <h1>${escapeHtml(title)}</h1>
        <p class="subtitle">${escapeHtml(subtitle)}</p>
      </div>
      <nav>
        <a href="/">Dashboard</a>
        <a href="/docs">Docs</a>
        <a href="/docs/baileys">Baileys Toolbox</a>
        <a href="/health">Health</a>
      </nav>
    </header>
    <section class="content">
      ${content}
    </section>
  </main>
</body>
</html>`;

const readMarkdown = async (fileName) => {
  const filePath = path.resolve(process.cwd(), fileName);
  return fs.readFile(filePath, 'utf8');
};

const showDocs = asyncHandler(async (req, res) => {
  const readme = await readMarkdown('README.md');
  const toolbox = await readMarkdown('BAILEYS_TOOLBOX.md');
  const content = [
    markdownToHtml(readme),
    '<h1 id="baileys-toolbox">Baileys Toolbox</h1>',
    markdownToHtml(toolbox)
  ].join('\n');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(pageShell({
    title: 'WA Backend Docs',
    subtitle: 'Dokumentasi publik untuk setup, API, dashboard, dan Baileys Toolbox.',
    content
  }));
});

const showBaileysDocs = asyncHandler(async (req, res) => {
  const toolbox = await readMarkdown('BAILEYS_TOOLBOX.md');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(pageShell({
    title: 'Baileys Toolbox Docs',
    subtitle: 'Daftar action advanced dan contoh payload yang tersedia di GUI dan REST API.',
    content: markdownToHtml(toolbox)
  }));
});

module.exports = {
  showDocs,
  showBaileysDocs
};
