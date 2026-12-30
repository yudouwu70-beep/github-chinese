# GitHub 中文化 (VS Code 扩展)

[![license GPL-3.0](https://img.shields.io/github/license/maboloshi/github-chinese?style=flat-square&label=License)](https://opensource.org/licenses/GPL-3.0)

在 VS Code 集成浏览器中将 GitHub 网页界面转换为简体中文。

## 工作原理

- 扩展使用 VS Code 的提议 API `browser`（`vscode.window.browserTabs` 和 `startCDPSession()`）
- 在扩展宿主侧从 [南大镜像](https://mirror.nju.edu.cn/github-chinese/) 拉取词库 `locals.js` 与主脚本 `main.user.js`，规避页面 CORS 限制
- 通过 CDP `Page.addScriptToEvaluateOnNewDocument` 直接注入源码（非 eval），绕过 github.com 的 CSP 限制（IBE 因使用 `new Function` 被 CSP 拦截）
- 注入脚本内置 GM_* 兼容层，并在 DOM 加载完成后执行（由 `DOMContentLoaded` 触发）

## 先决条件

### 添加启动参数

VS Code 必须带 `--enable-proposed-api maboloshi.github-chinese` 参数启动，否则无法使用浏览器 API。

<details>
<summary>带参数启动 VS Code 的方式</summary>

- 打开[运行对话框](https://learn.microsoft.com/windows/advanced-settings/modern-run)，输入：

  ```cmd
  "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" --enable-proposed-api maboloshi.github-chinese
  ```
  
- 或修改[“开始”菜单](https://www.microsoft.com/zh-cn/windows/tips/start-menu)的 VS Code 快捷方式，在 `目标` 字段末尾追加 [COMMAND_LINE_ARGUMENTS](https://learn.microsoft.com/openspecs/windows_protocols/ms-shllink/17b69472-0f34-4bcf-b290-eccdb8de224b)：

  ```cmd
   --enable-proposed-api maboloshi.github-chinese
  ```
  
  然后从“开始”菜单启动

</details>

## 安装方式

### 方案一：从 GitHub Actions 下载（推荐）

> 该方案需要登录 GitHub 账号，若你没有账号，请使用 [方案二](#方案二从源码构建)

1. 打开本仓库的 [Actions](https://github.com/maboloshi/github-chinese/actions/workflows/build-vscode-extension.yml) 页面

2. 选择最近一次成功运行的 workflow

3. 滚动到页面底部，在 **Artifacts** 区域下载 `github-chinese-extension.vsix`

4. 在 VS Code 中按 `Ctrl+Shift+P` 打开命令面板

5. 输入 `Extensions: Install from VSIX...` 并选择刚才下载的 `.vsix` 文件

6. 安装完成后，在 VS Code 集成浏览器中刷新 GitHub 页面即可生效

### 方案二：从源码构建

#### 环境要求

- [Git](https://git-scm.cn/install) （可选，用于克隆仓库，若不打算安装 Git ，请自行将仓库下载至本地）

- [Node.js](https://nodejs.org)

#### 构建步骤

在 PowerShell 中执行以下代码：

```shell
git clone https://github.com/maboloshi/github-chinese.git # 克隆仓库

# 如果无法通过 Git 克隆，请从 GitHub 下载仓库 ZIP 并解压，再进入对应目录。

cd github-chinese/vscode-extension # 进入扩展目录

npm install # 安装依赖

# 如果下载速度较慢，可使用下面的镜像源安装依赖：

# npm install --registry=https://registry.npmmirror.com

npx @vscode/vsce package # 打包扩展
```

构建完成后，按方案一的第 4-5 步安装生成的 `.vsix` 文件。

> [!NOTE]
> 本扩展尚未上架 [VS Code 市场](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace#_find-and-install-an-extension)，需通过 [源码构建](#方案二从源码构建) 或从 [Actions](https://github.com/maboloshi/github-chinese/actions/workflows/build-vscode-extension) 下载 VSIX 安装。

## 命令

- `GitHub 中文化: 查看注入状态` — 查看浏览器 API 可用性、注入的标签页数与词库加载状态
- `GitHub 中文化: 刷新注入脚本` — 重新拉取词库和主脚本，并更新所有已打开的集成浏览器标签页

## 词库来源

默认从[南大镜像](https://mirror.nju.edu.cn/github-chinese/)加载，可用以下方式覆盖（优先级由高到低）：

1. 环境变量 `GITHUB_CHINESE_LOCALS_URL` / `GITHUB_CHINESE_MAIN_URL`
2. 设置 `github-chinese.localsUrl` / `github-chinese.mainUrl`
3. 内置默认镜像地址

## 本地联调

改动词库或脚本后，无需修改源码即可用工作区的文件验证：

```shell
cd vscode-extension
npm install                # 首次运行需安装依赖
npm test                   # 单元测试（会自动先编译）
npm run preview            # 启动本地服务并打开隔离的 VS Code 窗口
npm run preview -- --no-launch   # 仅启动本地服务，再自行启动 VS Code
```

脚本会把仓库根目录的 `locals.js`、`main.user.js` 通过 `http://127.0.0.1:18765/` 提供给扩展，并以环境变量方式启动带 `--enable-proposed-api` 的 VS Code。在新窗口的集成浏览器打开 `https://cli.github.com/`（或其他 GitHub 页面）即可看到工作区里的最新译文。

> 需先安装包含本机改动的新版扩展（`npm run package` 后安装生成的 VSIX），`preview` 复用的是已安装的扩展。

- 可用 `--port` 指定服务端口
- 未自动找到 VS Code 时，用环境变量 `VSCODE_BIN` 指定可执行文件路径
- 执行 `GitHub 中文化: 刷新注入脚本` 可让改动立即生效，无需重启

## 常见问题

### 为什么 GitHub 页面没有显示中文？

请检查以下几点：

1. **确认已安装集成浏览器扩展**：Integrated Browser Extensions 必须已安装并启用
2. **确认启动参数正确**：VS Code 必须带 `--enable-proposed-api boylett.integrated-browser-extensions` 参数启动
3. **确认扩展已启用**：在扩展面板中确认 `GitHub 中文化` 扩展已启用
4. **刷新页面**：在 VS Code 的集成浏览器中按 `Ctrl+R` 或 `F5` 刷新页面
5. **重启 VS Code**：尝试完全退出并重新启动 VS Code

## 调试

[打开扩展开发宿主窗口](https://code.visualstudio.com/api/get-started/your-first-extension#debugging-the-extension)。
