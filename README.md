# notes

站点：<https://notes.shiosky.workers.dev>

在 `posts/` 新建 `YYYY-MM-DD-名称.md`。第一行写 `# 标题`，空一行后写正文。提交到 `main` 后自动部署。文件名以 `_` 开头时不会发布。

本地构建：

```sh
npm ci
npm run build
npm run preview
```

预览地址：<http://127.0.0.1:8788>
