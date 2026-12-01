---
name: vibe-learning
description: 在本机浏览器里用文字和 AI 图解辅助学习，支持追问、复述和保存思维模型。当用户要求打开 Vibe Learning、用 Vibe Learning 学习某主题、更新或排查这个程序时使用。
---

# Vibe Learning

这个 skill 的目录就是程序目录，下面记作 `$VL`。学习在本机浏览器里进行，全程文字输入，不需要语音识别。Windows 版目前使用 Codex CLI；Mac 保留上游 Claude Code 后端。不要把 Claude Code、DeepSeek Harness 描述成已经实现的 Windows 后端。

## 打开或学习一个主题

在 PowerShell 中运行 `node "$VL/serve.mjs"`。它会隐藏启动本机服务，打开 `http://127.0.0.1:4178/`。不要使用 Mac 的 `open -a` 命令。用户也可以点击桌面上的 Vibe Learning 快捷方式。

用户要求学某个主题时，先打开服务，再用 PowerShell 发 UTF-8 JSON：

```powershell
$base = 'http://127.0.0.1:4178'
$body = @{ q = '<用户想学的内容>' } | ConvertTo-Json -Compress
$project = Invoke-RestMethod -Uri "$base/api/new" -Method Post -ContentType 'application/json; charset=utf-8' -Headers @{ Origin = $base } -Body ([Text.Encoding]::UTF8.GetBytes($body))
$query = [Uri]::EscapeDataString('<用户想学的内容>')
Start-Process "$base/$($project.slug)/?ask=$query"
```

如果设置了 `VIBE_LEARNING_PORT`，使用该端口。Mac 用户可使用 `node serve.mjs`，开题时使用同一个 HTTP 接口。

初次使用时简要说明：在首页输入主题；没懂的文字选中后点「问 AI」；点回答右上角的复述图标，打字写出自己的理解；复述得到的图可以收进首页的思维模型。用的是本机 Codex 的模型、服务商、登录和额度，不需要额外填写密钥。每个新主题会产生开题和回答两次模型调用。

## 设置与资料

学习记录存在 `~/.vibe-learning/`，或 `VIBE_LEARNING_HOME` 指定的位置。`settings.json` 可包含：

```json
{"backend":"codex","codex":{"effort":"medium"}}
```

默认沿用 Codex 的模型。只有用户要求更换模型时才设置 `codex.model`；不改用户全局 Codex 配置。文件工具只读当前学习项目及 `topic.json` 中 `sources[].path` 指定的资料目录，只能通过 `save_learning_note` 将笔记写入项目的 `files/`，没有命令执行工具。

用户要求读取其他资料时，优先把所需文件或目录加入该项目的 `sources`。只有用户明确要求全盘读取并知晓会扩大读取范围时，才在 `settings.json` 合并 `"readAnywhere": true`；不要覆盖其他设置。

## 更新

Windows 中运行 `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$VL/install.ps1"`。默认更新来自 `WuHao1893/vibe-learning`，不要直接覆盖为上游 Mac 版。只替换程序文件，学习数据不放在技能目录里。

要合并上游，先读程序目录的 `AGENTS.md`，在维护用 Git checkout 中 fetch/merge `upstream/main` 并测试；不要在已安装目录里直接覆盖文件。Mac 的旧安装流程仍是 `bash "$VL/install.sh"`。

## 排错与卸载

- 找不到 Codex：在终端运行 `codex --version`；需要时安装 Codex CLI。特殊安装路径可通过 `VIBE_LEARNING_CODEX` 指向 `codex.exe` 或 npm 包中的 `bin/codex.js`。
- 未登录：运行 `codex login`，然后 `node "$VL/setup.mjs"`。
- 打不开：运行 `node "$VL/serve.mjs" run` 看报错，日志在数据目录的 `server.log`。
- 回答报错：先检查用户的 Codex 是否能正常使用，再检查模型服务商、网络和额度。网页显示的连接错误不一定是未安装。
- 停止服务：`node "$VL/serve.mjs" stop`。
- 卸载：先停止服务，再删除这个技能目录和桌面的 `Vibe Learning.lnk`。数据目录另行保留，只有用户明确要求时才删除学习记录。

修改程序前阅读 `AGENTS.md`；Windows/Codex 的实现和验证见 `docs/windows-codex.md`。
