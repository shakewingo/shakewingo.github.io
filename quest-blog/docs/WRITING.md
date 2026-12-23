# 写作与发布流程

从 Obsidian 草稿到博客，再到公众号、知乎和 X 的完整流程。

博客是完整版：公式、图片、动画和交互组件都在这里。其他平台发的是降级版，交互和动画换成 GIF 或视频，文末链接回博客。

所有命令都在 `quest-blog/` 目录下运行，不需要 API key，也不联网。

## 一览

| 步骤 | 做什么 | 命令 |
| --- | --- | --- |
| 1 | 在 Obsidian 里用模板写草稿 | 模板：`templates/obsidian-post.md` |
| 2 | 导入成博客文章 | `npm run post:import -- "笔记路径.md"` |
| 3 | 本地预览、修改 | `npm run dev` |
| 4 | 生成另一种语言的版本 | 在 Claude Code 里运行 `/translate-post <slug>` |
| 5 | 检查并发布 | `npm test && npm run lint && npm run build`，然后把 `draft` 改成 `false`，推送到 `master` |
| 6 | 导出各平台版本 | `npm run post:export -- <slug> <zh或en>` |
| 7 | 发到公众号、知乎、X | 见下面各平台一节 |

## 0. 一次性准备

1. 把 `templates/obsidian-post.md` 复制到 Obsidian 库的模板文件夹（设置 → 核心插件 → 模板 → 模板文件夹位置）。
2. 需要 Node.js 22 或更新版本，在 `quest-blog/` 里运行一次 `npm ci`。

## 1. 在 Obsidian 里写草稿

新建笔记，插入「obsidian-post」模板，填好顶部的属性：

| 属性 | 说明 |
| --- | --- |
| `title` | 标题。不填就用正文第一个一级标题，再没有就用文件名 |
| `date` | 发布日期，`YYYY-MM-DD` |
| `lang` | `zh` 或 `en`，这篇是用哪种语言写的。不填会按正文自动判断 |
| `slug` | 网址里的英文短名，只能用小写字母、数字和连字符，例如 `attention-from-scratch`。中英文两个版本共用一个 slug |
| `translation` | 留空，导入和翻译时自动填 |
| `tags` | 标签，两个语言版本保持一致 |
| `summary` | 一两句摘要，显示在文章列表和分享卡片上。不填就取正文开头 |
| `cover` | 封面图，写 `[[cover.png]]`，可以留空 |
| `draft` | `true` 是草稿。导入时如果没写，默认按草稿处理 |

正文可以直接用这些 Obsidian 写法，导入时会自动转换：

| Obsidian 写法 | 导入后 |
| --- | --- |
| `![[图.png]]`、`![[图.png\|说明]]`、`![[图.png\|400]]` | 图片复制到 `public/images/posts/<slug>/`，链接改成站内路径。文件名会转成小写英文，中文文件名换成 `image-<哈希>.png` |
| `![说明](相对路径/图.png)` | 同上。`http(s)://` 开头的外链图片保持不动 |
| `![[演示.mp4]]` | 复制视频并写成 `<video>` |
| `$x^2$`、`$$ ... $$` | 原样保留。写在同一行的 `$$...$$` 会拆成独立的公式块 |
| `> [!tip] 标题` 等 callout | `<Callout type="tip" title="标题">`，支持 note、tip、warning、danger 等类型 |
| `[[笔记]]`、`[[笔记\|显示文字]]` | 如果博客文章或 LLM-Wiki（`/garden/`）里有同名页面就变成链接，否则保留为纯文字并给出提示 |
| `==高亮==` | `<mark>高亮</mark>` |
| `%% 注释 %%`、`<!-- 注释 -->`、行尾的 `^块ID` | 删除 |
| 表格、代码块、脚注、任务列表 | 原样保留 |

不支持的：嵌入另一篇笔记（`![[另一篇笔记]]`）会变成纯文字并给出提示，需要的话把内容直接贴进来。

## 2. 导入成博客文章

```sh
npm run post:import -- "/path/to/vault/文章.md"
```

可选参数：

| 参数 | 作用 |
| --- | --- |
| `--slug my-post` | 指定 slug。笔记属性里没写 `slug`、文件名又是中文时必须加 |
| `--lang zh` 或 `--lang en` | 指定语言，覆盖笔记属性和自动判断 |
| `--vault <目录>` | 指定 Obsidian 库的根目录。默认从笔记所在目录往上找 `.obsidian` 文件夹 |
| `--assets <目录>` | 额外的图片目录，可以写多次 |
| `--force` | 覆盖已存在的文章。不加的话，目标文件已存在时会拒绝执行 |

结果：

- 文章写到 `content/posts/<slug>/<lang>.mdx`
- 图片复制到 `public/images/posts/<slug>/`（两个语言版本共用）
- 如果同一个 slug 已经有另一种语言的版本，两边的 `translation` 会自动互相指向

找不到图片，或者转换结果不是合法的 MDX 时，命令会报错并且不写任何文件。MDX 报错通常是笔记里有没闭合的 HTML 标签；报错信息会指出行号，回到笔记里改掉再导入一次。

## 3. 本地预览和修改

```sh
npm run dev
```

打开 `http://localhost:3000/zh/posts/<slug>/`（英文是 `/en/posts/<slug>/`）。草稿只在这里看得到，日期旁边有「Draft」标记；正式构建时会跳过。

注意：仓库是公开的，草稿虽然不会出现在网站上，但推送后在 GitHub 上能看到源文件。

导入之后，博客里的 `.mdx` 文件就是这篇文章的正式版本，后续修改直接改它。再次从 Obsidian 导入（`--force`）会覆盖你在 `.mdx` 里做的修改。

### 加动画或交互组件

1. 在 `src/components/posts/` 里写一个 React 组件。用到状态、动画（framer-motion）的，文件第一行加 `"use client"`。
2. 在文章里、front matter 下面引入并使用：

```mdx
import LossSurface from '@/components/posts/LossSurface'

<LossSurface learningRate={0.1} />
```

两个语言版本要用同样的组件、同样的顺序。文章模板见 `templates/post.mdx`。

## 4. 翻译成另一种语言

在仓库里打开 Claude Code，运行：

```
/translate-post <slug>
```

它会按 `.claude/commands/translate-post.md` 的规则生成另一种语言的版本：公式、代码、组件和 front matter 结构保持不变，两边的 `translation` 互相指向，术语按 `content/glossary.md` 统一。新遇到的术语会追加到术语表里；想改某个词的译法，直接改术语表，下次翻译就会沿用。

译文默认是草稿。读一遍、改好之后再把 `draft` 改成 `false`。

如果暂时不翻译也可以先发布：访问另一种语言的网址时，会显示已有的版本，并在顶部用英文提示暂时没有这个语言的版本，不会是 404。

## 5. 检查并发布

```sh
npm test
npm run lint
npm run build
```

`npm test` 会检查每篇文章的 front matter、MDX 是否合法、两个语言版本是否互相链接，以及两边的块级公式、代码块、组件是否一致。

确认没问题后，把文章的 `draft` 改成 `false`，提交并推送到 `master`。GitHub Actions（`.github/workflows/deploy.yml`）会构建并发布到 GitHub Pages，一般几分钟内生效：

- 中文版：`https://shakewingo.github.io/zh/posts/<slug>/`
- 英文版：`https://shakewingo.github.io/en/posts/<slug>/`
- 文章列表：`https://shakewingo.github.io/zh/posts/` 和 `/en/posts/`，首页的 Quest Log 也可以切换语言

先发布博客，再发其他平台：导出的文件里都带着博客链接，链接要先能打开。

## 6. 导出各平台版本

```sh
npm run post:export -- <slug> zh
npm run post:export -- <slug> en
```

输出在 `exports/<slug>/<lang>/` 下（这个目录不进 git）：

| 文件 | 用途 |
| --- | --- |
| `wechat.md` | 贴进 doocs/md 编辑器，再复制到公众号 |
| `zhihu.md` | 导入知乎编辑器 |
| `x.md` | X 的串推草稿，英文 |

只要其中一个：`npm run post:export -- <slug> zh --target wechat`（`--target` 可选 `wechat`、`zhihu`、`x`）。

命令最后会打印标题、摘要、标签、封面图地址和博客链接，这些在各平台都要手动填。

导出时做了这些处理：

- 图片和站内链接都改成 `https://shakewingo.github.io/...` 的完整地址
- 交互或动画组件、`<video>` 换成一行占位提示，写明这里要放 GIF 或视频，并附博客链接。命令会列出有几处占位
- `<Callout>` 变成引用块，标题加粗
- 文末加一行「本文首发于我的博客」和博客链接

## 7. 各平台能做什么

| | 博客 | 公众号（经 doocs/md） | 知乎 | X |
| --- | --- | --- | --- | --- |
| 公式 | KaTeX，完整支持 | 由 doocs/md 渲染，可随正文粘贴到公众号 | 导入 Markdown 时识别 `$$...$$` | 不支持 |
| 图片 | 支持 | 支持，需要转存到微信 | 支持，需要转存到知乎 | 每条最多 4 张 |
| GIF | 支持 | 支持，有大小限制 | 支持 | 每条 1 个 |
| 视频 | 支持 | 需要在公众号后台单独上传 | 需要单独上传 | 支持 |
| 交互组件 | 支持 | 不支持 | 不支持 | 不支持 |
| 外部链接 | 支持 | 正文里不能点击 | 可以点击 | 支持 |
| 代码块 | 支持 | 支持 | 支持 | 不支持 |

说明：导出的文件只在本地检查过内容和格式。各平台编辑器的实际表现没有办法在脚本里验证，而且这些编辑器会改版；第一次发的时候，先拿一小段带公式和图片的内容试一下。

### 公众号（doocs/md）

1. 打开 <https://md.doocs.org>，把 `wechat.md` 的全部内容贴到左侧编辑区。
2. 公式：`$...$` 和 `$$...$$` 由 doocs/md 渲染，在右侧预览里确认每个公式都显示正常。
3. 链接：公众号正文里的外部链接不能点击。在 doocs/md 里打开「微信外链转底部引用」，链接会变成文末的引用列表。
4. 占位提示：搜索「【占位】」，把每一处换成对应的 GIF（在博客上录屏）；视频要回到公众号编辑器里用「视频」功能插入。
5. 点「复制」，粘贴到公众号后台的图文编辑器。
6. 图片：公众号只显示微信自己服务器上的图片。粘贴后逐张检查，显示不出来的在公众号编辑器里重新上传。也可以先在 doocs/md 里配置图床。
7. 标题、摘要、封面在公众号后台填写。在「原文链接」里填博客链接，读者点「阅读原文」就能看到完整版。

### 知乎

1. 写文章 → 编辑器工具栏里的「导入」→ 导入文档，选择 `zhihu.md`。
2. 公式：导出时已经把行内公式和块级公式都写成单行的 `$$...$$`，这是知乎导入 Markdown 时识别的写法。导入后检查公式是否都变成了公式块；没有识别的，用编辑器的「公式」按钮把 LaTeX 贴进去。
3. 图片：导入后检查每张图是否显示，缺的手动上传。
4. 占位提示：搜索「【占位】」，换成 GIF 或上传视频。
5. 标题和话题（标签）手动填写。表格、代码块导入后也扫一眼。

### X

1. 打开 `x.md`。里面是几条编号的推文，每条都按 X 的算法控制在 280 字符以内（链接算 23 个字符，一个汉字算 2 个）。
2. 这是草稿：脚本只是从英文版里按章节挑句子，没有理解内容。发之前请改写，也可以让 Claude 根据文章重写一版。
3. 串推用英文写，取自英文版，最后一条是英文版的博客链接。如果文章还没有英文版，导出时会跳过 `x.md` 并提示先运行 `/translate-post`。
4. X 不能显示公式。需要公式的地方，在博客上截图后作为图片附在对应的推文里。

## 博客的双语结构

- 每篇文章一个文件夹：`content/posts/<slug>/zh.mdx` 和 `en.mdx`，图片在 `public/images/posts/<slug>/`。
- 网址带语言前缀：`/zh/posts/<slug>/`、`/en/posts/<slug>/`。文章页右上角和文章列表上都有语言切换。
- 文章列表只显示当前语言的文章；只有另一种语言版本的文章，会在列表下方用一行文字列出。
- 首页的 Quest Log 第一次打开时按浏览器语言显示，切换后会记住选择。
- 每个页面都有 canonical 和 hreflang 标签，告诉搜索引擎两个语言版本的对应关系。
- 双语改版之前的旧网址 `/quests/gd-vs-ols/` 会自动跳转到 `/en/posts/gd-vs-ols/`。GitHub Pages 是静态托管，没有服务器端重定向，所以用的是页面内跳转。

## 私密日记：The Night Side

首页星球下方的「Night side」开关通向 `/night-side/`，日记和随笔加密后放在那里，输入口令才能读。

仓库是公开的，所以明文只留在本机：

| 文件 | 说明 |
| --- | --- |
| `my-blog/far-side/*.md` | 日记原文，中英文各一个文件，不进 git |
| `my-blog/far-side/.passphrase` | 口令，第一行，至少 16 个字符，不进 git |
| `quest-blog/src/data/night-side.json` | 加密后的内容，提交并发布的只有这个 |

### 写一篇新的

1. 在 `my-blog/far-side/` 里新建笔记，文件名随意，顶部写：

   ```yaml
   ---
   title: 标题
   date: 2026-12-23
   lang: zh
   slug: my-entry
   tags: [diary]
   summary: 一句话摘要，可以不写
   public: false
   ---
   ```

2. 需要英文版时，在 Claude Code 里运行 `/translate-post night-side/<slug>`。两个版本用同一个 `slug`；只有一种语言也可以，页面会直接显示已有的版本。
3. 运行 `npm run night-side`，然后提交 `src/data/night-side.json`。

私密笔记目前不支持图片，因为图片文件本身会是公开的。

### 以后公开某一篇

把这篇的 `public` 改成 `true`（中英文两个文件都改），运行 `npm run night-side`。它会从加密内容里移除，变成 `content/posts/<slug>/` 下的普通文章。推送之后就是公开的，改回 `false` 不会撤回已经公开的内容。

### 口令

- 换口令：改 `.passphrase`，再运行 `npm run night-side`。旧的加密文件仍留在 git 历史里，用旧口令还能打开。
- 忘了口令没有办法找回，只能从原文重新加密。所以原文要另外备份。
- 外人看不到标题、日期和篇数，但知道有这个页面，也能下载加密文件离线猜口令，所以口令要长且随机。

## 常见问题

| 情况 | 处理 |
| --- | --- |
| `Cannot make a URL slug from ...` | 文件名是中文，加 `--slug my-post`，或在笔记属性里填 `slug` |
| `... already exists. Re-run with --force` | 文章已经导入过。确认要覆盖再加 `--force` |
| `Cannot find: xxx.png` | 图片不在笔记旁边，也不在库里。用 `--assets <目录>` 或 `--vault <目录>` 指明位置 |
| `The converted note is not valid MDX` | 按提示的行号回到笔记里修改，常见原因是没闭合的 HTML 标签 |
| 构建时报 `set translation: ...` | 两个语言版本都已发布，但其中一个没填 `translation`。按提示补上 |
| 公式在博客上显示成一行文字 | 块级公式的 `$$` 要各占一行，前后留空行 |
| 中文段落中间出现多余的空格 | 段落内不要手动换行，一段写成一行 |
