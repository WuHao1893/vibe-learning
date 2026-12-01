# Vibe Learning

想学什么，写一句话。AI 回答你的时候，会一边讲一边把背后的道理画成一张图：有哪几样东西、它们怎么连、背后是哪条规律。看懂了图，你就能自己往下推。

这是 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 的兼容性分支。现在可在 **Windows + Codex CLI** 上运行，保留上游的 Mac + Claude Code。全程文字输入，不需要麦克风或语音识别。

## Windows 安装与使用

先安装 Node.js 18 或更新版本、Git 和 Codex CLI，并运行 `codex login` 完成登录。在 PowerShell 中执行：

```powershell
git clone https://github.com/WuHao1893/vibe-learning.git
cd vibe-learning
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

程序会安装到 `$CODEX_HOME/skills/vibe-learning`（未设置时为 `~/.codex/skills/vibe-learning`），创建桌面上的 **Vibe Learning** 快捷方式，并打开浏览器。也可以在 Codex 中使用 `$vibe-learning`，或说「用 Vibe Learning 学习 TCP」。技能安装后在下一个回合可用。

使用现有 Codex 的登录、模型和服务商配置，不额外保存密钥，也不改全局 Codex 配置。新主题会调用一次开题、一次回答。默认学习会话的思考力度为 medium，可在 `~/.vibe-learning/settings.json` 中配置。

Windows 本轮只支持 Codex。Claude Code 和 DeepSeek Harness 是后续接入目标，当前选择它们会明确报未支持。Mac 仍使用下方的上游安装方式。安装、更新、配置、测试和同步上游的方法见 [Windows/Codex 说明](docs/windows-codex.md)。

![首页：写一句想学的](docs/images/home.png)

![一步步翻的图：每页出一个变化，讲它的话就画在旁边](docs/images/step.png)

![翻到最后，整张图连起来](docs/images/answer.png)

## 能做什么

- **每个回答一张 AI 自己画的图**。图上写真名字（术语），每个跟一句大白话。讲的是有先后的事，图会一页一页翻：每页出一个变化，讲它的那句话就画在旁边，像老师在白板上边讲边画。
- **哪段没看懂，选中它接着问**。问答挂在旁边的备注里，备注还能展开成一整页，里面再选中再问。
- **记着你一路是怎么问下来的**。左边的目录、顶上的地图，重点的页可以标颜色。
- **复述**：想看看自己是不是真懂了，用自己的话讲一遍。AI 把你讲的画出来，和正确的对比，改掉想错的地方。改好的图可以收进首页的「思维模型」。
- **学习记录存在本机**：提问使用当前 AI 后端已有的登录、模型和额度。

## Mac 安装（上游流程）

需要一台 Mac，装好并登录了 [Claude Code](https://claude.com/claude-code)。

**方法一（推荐）**：打开 Claude Code，把这句话发给它：

```
帮我安装 Vibe Learning：https://github.com/Tasihi89/vibe-learning
```

一两分钟就装好。装好后浏览器会自己打开首页，桌面上多一个「Vibe Learning」图标，Claude 会告诉你怎么用。

**方法二**：打开「终端」，粘贴这一行，按回车：

```
curl -fsSL https://raw.githubusercontent.com/Tasihi89/vibe-learning/main/install.sh | bash
```

### 给 Claude 看：帮用户安装时照这个做

1. 在终端运行 `curl -fsSL https://raw.githubusercontent.com/Tasihi89/vibe-learning/main/install.sh | bash`。它会确认装了 Claude Code，把程序放到 `~/.claude/skills/vibe-learning/`（同时是一个 skill，以后用户打 `/vibe-learning` 就能用），没有 18 版以上的 Node 就下载一份只给它用的（放在 `~/.vibe-learning/_node/`），再在「应用程序」里做图标、桌面放快捷方式、打开首页。不需要管理员密码。
2. 中途出错，照报错的话处理。多半是网络：上 GitHub 或 nodejs.org 要开代理的，请用户打开代理再运行一次。
3. 跑完，把最后「装好了」那一段原样转告用户。

## 怎么用

- **打开**：点桌面上的「Vibe Learning」，或在 Codex 中使用 `$vibe-learning`；Mac 的 Claude Code 用户仍可使用 `/vibe-learning`。
- **学**：在首页写一句想学的东西，按回车。有先后的事，图会分几页，点「下一步」往下翻。
- **追问**：哪一段没看懂，用鼠标选中它，点「问 AI」。
- **复述**：鼠标移到回答上，点右上角的复述图标，用自己的话讲一遍。

## 要知道的

- **使用当前 AI 后端的额度**。Codex 默认沿用现有模型，学习会话的思考力度为 medium；Mac 的 Claude Code 后端仍使用 Opus。回答耗时和额度消耗取决于模型与资料长度。
- **学习记录**存在 `~/.vibe-learning/`，只在你的电脑上。
- **学习文件工具**：能上网查资料，读取项目和指定的资料目录，只向项目的 `files/` 保存笔记，不提供命令执行。需要读取自己的代码或材料时，将对应路径加入项目的 `sources`；详细边界见 Windows/Codex 说明。
- 此分支支持 Windows + Codex，以及上游已有的 Mac + Claude Code；页面和回答都是中文。

## 更新和卸载

- **更新**：在 Codex 中说「更新 Vibe Learning」，或执行 Windows 安装目录里的 `install.ps1`；Mac 仍使用 `install.sh`。学习记录不动。
- **卸载**：在使用的 AI 客户端中说「卸载 Vibe Learning」，默认保留学习记录。

## 想用 Codex 或别的 AI

`serve.mjs` 的 `startAgent()` 根据后端设置分发调用。Windows 的 Codex 实现在 `backends/codex.mjs`，通过 `codex app-server` 接收流式回答；Mac 的 Claude Code 保留在 `startClaude()`。其他后端应遵守同一个 `{ done, kill }` 接口及文件权限，不改页面或学习数据格式。

## 它是怎么运转的

```
浏览器里的页面  ⇄  serve.mjs（本机的小服务，127.0.0.1:4178）  ⇄  Codex app-server / claude -p
                         │
                  ~/.vibe-learning/<项目>/：问答、资料
```

页面把问题和这一页的来龙去脉发给本机服务，服务调用选定的 AI 后端，回答边写边传回页面，页面边收边画。回答的格式和画图的规矩在 `answer-spec.md`，设计为什么是现在这样在 `docs/design.md`，改它之前先读 `AGENTS.md`。

## 协议

[MIT](LICENSE)。页面用到的开源库（marked、DOMPurify、KaTeX）和它们的协议见 [`vendor/`](vendor/README.md)。
