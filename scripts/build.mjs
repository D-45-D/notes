import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const postsDir = path.join(root, "posts");
const distDir = path.join(root, "dist");
const siteName = "notes";

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

function validateDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${value} is not a valid date`);
  }
}

function parsePost(filename, source) {
  const match = filename.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/u);
  if (!match) {
    throw new Error(
      `${filename}: expected a filename like 2026-12-21-note.md (prefix drafts with _ to ignore them)`,
    );
  }

  const date = match[1];
  validateDate(date);

  const lines = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim().split("\n");
  const heading = lines[0].match(/^#\s+(.+?)\s*$/);
  if (!heading || !heading[1].trim()) {
    throw new Error(`${filename}: the first line must be a level-one heading, for example "# 标题"`);
  }

  const title = heading[1].trim();
  const body = lines.slice(1).join("\n").trim();

  return {
    date,
    filename,
    slug: filename.slice(0, -3),
    title,
    html: body ? marked.parse(body, { gfm: true }) : "",
  };
}

function page(title, content) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
  <header class="site"><a href="/">${siteName}</a></header>
  <main>
${content}
  </main>
</body>
</html>
`;
}

function renderIndex(posts) {
  const content = posts.length
    ? `<h1>文章</h1>
    <ul class="post-list">
${posts
  .map(
    (post) =>
      `      <li><time datetime="${post.date}">${post.date}</time><a href="/posts/${encodeURIComponent(post.slug)}.html">${escapeHtml(post.title)}</a></li>`,
  )
  .join("\n")}
    </ul>`
    : `<h1>文章</h1>
    <p class="empty">暂无文章。</p>`;

  return page(siteName, content);
}

function renderPost(post) {
  const content = `<article class="post">
      <header class="post-header">
        <h1>${escapeHtml(post.title)}</h1>
        <time datetime="${post.date}">${post.date}</time>
      </header>
${post.html}
    </article>
    <p class="back"><a href="/">返回</a></p>`;

  return page(`${post.title} · ${siteName}`, content);
}

function renderNotFound() {
  return page(
    `页面不存在 · ${siteName}`,
    `<h1>页面不存在。</h1>
    <p><a href="/">返回</a></p>`,
  );
}

async function loadPosts() {
  if (!existsSync(postsDir)) return [];

  const entries = await readdir(postsDir, { withFileTypes: true });
  const posts = [];

  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;

    const source = await readFile(path.join(postsDir, entry.name), "utf8");
    posts.push(parsePost(entry.name, source));
  }

  return posts.sort(
    (a, b) => b.date.localeCompare(a.date) || b.filename.localeCompare(a.filename, "en"),
  );
}

async function build() {
  const posts = await loadPosts();

  await rm(distDir, { recursive: true, force: true });
  await mkdir(path.join(distDir, "posts"), { recursive: true });
  await mkdir(path.join(distDir, "assets"), { recursive: true });

  await copyFile(path.join(root, "src", "style.css"), path.join(distDir, "assets", "style.css"));
  await writeFile(path.join(distDir, "index.html"), renderIndex(posts));
  await writeFile(path.join(distDir, "404.html"), renderNotFound());

  for (const post of posts) {
    await writeFile(path.join(distDir, "posts", `${post.slug}.html`), renderPost(post));
  }

  console.log(`Built ${posts.length} post${posts.length === 1 ? "" : "s"} into dist/.`);
}

build().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
