# notes

站点：<https://notes.shiosky.workers.dev>

使用 Hugo + PaperMod，推送到 `main` 后由 Cloudflare Workers Builds 自动部署。

## 写文章

在 `content/posts/` 新建 Markdown 文件：

```md
---
title: 标题
date: 2026-12-22
---

正文
```

也可以在本机运行 `hugo new content posts/文章名.md`，再修改生成的标题、日期和正文。

## 本地预览

需要 Hugo Extended 0.172.4 和 Node.js 22.19+。

```sh
npm ci
npm run dev
```

预览地址：<http://127.0.0.1:8788>。`npm run build` 会生成 `public/`。
