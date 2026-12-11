# Folio 素刊

一款面向自媒体创作者与文字工作者的**现代杂志风个人数字出版与排版桌面工作室**（支持 macOS 与 Windows，离线优先）。

像 Typora / Obsidian 一样管理本地 Markdown 文稿，以当代顶级数字出版物（*Every* / *Anthropic News* / *OpenAI News*）与经典书籍排版秩序为内核，实现「写完零耗时排版」与「一稿四出」。

---

## 下载安装（给朋友的快捷入口）

👉 **[点击前往 GitHub Releases 下载最新版安装包](https://github.com/OK19966-afk/folio-studio/releases/latest)**

进入页面后，拉到最下方 **Assets** 区域，按你的电脑选择对应文件下载：

| 你的电脑 | 下载文件 | 使用方式 |
| --- | --- | --- |
| **Mac（M1 / M2 / M3 / M4 芯片）** | `Folio-Studio-1.0.0-mac-arm64.dmg` | 双击打开，拖到桌面或「应用程序」即可 |
| **Mac（Intel 芯片）** | `Folio-Studio-1.0.0-mac-x64.dmg` | 双击打开，拖到桌面或「应用程序」即可 |
| **Windows（推荐安装版）** | `Folio-Studio-1.0.0-win-x64-Setup.exe` | 双击安装，自动创建桌面快捷方式 |
| **Windows（免安装便携版）** | `Folio-Studio-1.0.0-win-x64-Portable.exe` | 直接放到桌面，双击即开即用 |

> 不确定 Mac 是什么芯片？点左上角 ** → 关于本机**：显示 Apple M1/M2/M3/M4 选 `arm64`，显示 Intel 选 `x64`。

### 首次打开小提示

因为是个人开源分享的免费桌面工具（未购买苹果 / 微软年度商业签名），系统首次打开可能会弹窗提醒：

- **macOS**：如果提示「无法打开」或「已损坏」，在「系统设置 → 隐私与安全性」底部点「仍要打开」；或打开「终端」运行一行命令即可解除隔离标记：
  ```bash
  # 如果拖到了应用程序文件夹
  xattr -cr "/Applications/Folio 素刊.app"

  # 如果直接放在了桌面
  xattr -cr "$HOME/Desktop/Folio 素刊.app"
  ```
- **Windows**：如果弹出「Windows 已保护你的电脑」，点击 **「更多信息」→「仍要运行」** 即可。

---

## 核心特性

- **三段式案头流转**
  - **01 案头入口**：自由选择「自己码字 · 老式打字机」或「复制粘贴 · 杂志排印台」。
  - **02 机械打字机工坊**：稿纸随敲击缓缓升起，内置真实录制的 3 套老式机械打字机采样（老式手动 / 清脆机械 / IBM Selectric）、暖灯书房 / 日光案头双光线、以及「盖印出纸」仪式。
  - **03 四媒介杂志排印台**：左文稿库、中专注写作、右实时出版预览。
- **纯粹书本排版美学（零冗余框线）**
  - 内置 3 套当代数字出版基因：**素刊 · 专栏（Editorial）**、**素刊 · 书卷（Parchment）**、**素刊 · 画廊（Gallery）**。
  - 中文微排版引擎：盘古之白、规范标点（`——` / `……`）、直角引号 `「」` 切换、外链自动转文末脚注 `[1]`、移动端过长段落提醒。
- **离线优先 + 双模式排版导演**
  - 默认内置零网络本地启发式结构化引擎，支持一键整理凌乱纯文本并做原文守恒校验。
  - 支持接入自定义云端 API（OpenAI / DeepSeek / Claude / Gemini 兼容端点）及本地 **Ollama**，支持「结构导演（0 改写）」与「特稿编辑」双模式。
- **一稿四出原生发布**
  - **微信公众号**：100% 内联 CSS 富文本剪贴板，去微信后台粘贴零跑版。
  - **小红书杂志卡**：3:4 自动分页（封面卡 + 正文卡 + 独立金句卡），一键导出 `1080×1440` 高清 PNG。
  - **印刷级 PDF**：Chromium 原生 A4 电子刊物导出。
  - **纯净 Markdown**：清洗后的标准文稿，适配知乎 / 飞书 / Notion / 博客。

## 开发者本地构建

```bash
npm install
npm run build
npx electron .
```

本地打包桌面安装包：

```bash
# macOS (Intel + Apple Silicon)
npm run dist:mac

# Windows (x64 安装版 + 便携版)
npm run dist:win
```

## 开源音色致谢

打字机实录采样来自开源项目 `orhun/daktilo`、`skywind3000/vim-keysound` 与 `rbanffy/selectric-mode`。
