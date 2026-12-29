# Takeboard · 本地视频选片台

[English](README.md) · [在线试用](https://404000002-oss.github.io/takeboard/)

Takeboard 用来对比同一镜头的多个视频版本。你可以同步预览、选定一版、标记需要改的时间点，再把带图审片单或 Markdown 返工单交给剪辑同事、Codex 或 Antigravity。网页直接读取浏览器里的文件，素材留在你的设备上。

## 快速上手

1. 打开在线版，或下载源码，用 Chrome 或 Edge 打开 `index.html`。
2. 点击 **Load demo** 体验，或把同一镜头的几个视频文件拖入网页。
3. 拖动共用时间轴，用 **Listen** 单独听某个版本。点 **Frames** 展开预览帧，点图即可跳到该时间点。点 **Choose** 选定版本。
4. 在 **Review notes** 选择素材、写下意见并添加到当前时间点。点击批注时间码可以回看，用 **Save frame** 下载参考截图。
5. 用 **Export HTML** 导出可以单独打开的带图审片单，或用 **Export Markdown** 导出可交给 Agent 的文字返工单。

视频格式取决于浏览器，推荐先用 H.264 MP4 或 VP8/VP9 WebM。对比时间以各视频开头为零点。当前工作台保存在标签页里，请在关页或刷新前导出。

## 把返工单交给 Codex 或 Antigravity

在 Agent 客户端里打开 Takeboard 文件夹，附上导出的 Markdown。仓库附带 [takeboard-review 技能](.agents/skills/takeboard-review/SKILL.md)。如果需要核实画面、动作或声音，也把对应截图或源视频交给 Agent。

> 用 takeboard-review 读取这份审片单。保留素材名和时间码，列出能直接剪的修改、要重跑的镜头，以及每项的验收标准。

新版出片后，可以把旧返工单和新版素材放在一起，让 Agent 核对每项问题是否已解决。也可以将技能目录复制到其他项目的 `.agents/skills/`，或在对话中直接提供技能文件。

## 自动发布

提交并推送到 `main` 后，GitHub Pages 会自动更新公开试用站。Windows 上可运行 `./scripts/publish.ps1`，脚本会检查 JavaScript，再用已有的 GitHub CLI 登录推送已提交的改动。Fork 后可在 **Settings → Pages → Deploy from a branch** 选择 **main** 和 **/ (root)**，启用相同流程。

源代码使用 [MIT 许可证](LICENSE)。演示素材是随代码提供的合成示例。
