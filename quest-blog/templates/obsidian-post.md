---
title: "{{title}}"
date: {{date}}
lang: zh
slug:
translation:
tags:
  - 
summary:
cover:
draft: true
---

%%
博客文章模板（Obsidian 核心插件「模板」可直接使用；这段注释不会被导入博客）。

属性怎么填：
- title：文章标题。不填则用笔记里的第一个一级标题，再没有就用文件名。
- date：发布日期，YYYY-MM-DD。
- lang：zh 或 en，这篇笔记用哪种语言写的。
- slug：网址里的英文短名，小写字母、数字、连字符，例如 attention-from-scratch。中英文两个版本共用同一个 slug。
- translation：留空，导入和翻译时会自动填。
- tags：标签，中英文两个版本保持一致。
- summary：一两句话的摘要，显示在文章列表和分享卡片上。
- cover：封面图，写 [[cover.png]] 或留空。
- draft：true 表示草稿，只在本地预览可见；想发布时改成 false。

正文里可以放心用的 Obsidian 写法：
- 图片：![[图.png]]、![[图.png|说明文字]]、![[图.png|400]]（宽度）
- 视频：![[演示.mp4]]
- 公式：行内 $x^2$，块级 $$ ... $$
- Callout：> [!note] 标题 / > [!tip] / > [!warning] / > [!danger]
- 双链：[[另一篇笔记]] 或 [[另一篇笔记|显示文字]]。博客或 LLM-Wiki 上有对应页面的会变成链接，否则保留为纯文字。
- 高亮 ==文字==、表格、代码块、脚注都可以。

写完后在 quest-blog 目录运行：
npm run post:import -- "这篇笔记的路径.md"
%%

## 引言

