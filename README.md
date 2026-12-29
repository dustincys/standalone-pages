# 独立页面与幻灯片

`dustincys/standalone-pages` 从 `master` 发布到 [演示站](https://slide.yanshuo.site/)。根目录的 `index.html` 是目录页。

- `slides/` 包含 Reveal.js 和三份课件。`index.html` 读取 `datascience.md`，另两个入口分别读取 `ailab.md` 和 `gpt2org_elfeed.md`。保留 Markdown 的分页空行。
- `standalone-html/` 下每个目录包含一个页面的 `index.html` 和该页面使用的本地资源。例如 `standalone-html/3DHeart/assets/` 包含该图表的脚本与样式，可以连同页面整个复制。
- 新增独立页面时，在根目录的 `index.html` 添加指向 `standalone-html/页面名/` 的链接。博客嵌入也使用该目录地址。

## 图片

已归档图片存放在 [image-archive 的月度 Release](https://github.com/dustincys/image-archive/releases)。页面使用 `https://media.yanshuo.site/<月份>/img-<SHA256>.<扩展名>`。礼物页先获取图片再创建 Blob URL，供画布读取像素。历史测序页面和 R 包页面中未能恢复的外部图片仍保留原引用。

## 检查

静态网站无需构建。GitHub Actions 工作流位于 `.github/workflows/`，测试从本地文件响应浏览器请求，不启动服务器。运行静态检查只需 Python 3。

```sh
python3 .github/tests/check_static.py
```

运行完整检查需要 Node.js 和 Playwright。字体检查使用主站与中文站的固定版本文件。

```sh
cd .github/tests
npm ci
npx playwright install chromium firefox
python3 prepare_font_fixture.py
npm test
```

天气页原有的 `embed.min.js` 缺失，检查会单独提示。
