# Windows + Codex

此 fork 保留上游的图解、划选追问、复述、思维模型及学习数据格式。新增 Windows 安装和 Codex 后端，没有语音相关依赖。

| 系统与后端 | 状态 |
| --- | --- |
| Windows + Codex CLI | 本轮实现；通过 app-server 调用 |
| Mac + Claude Code | 保留上游原有实现 |
| Mac/Linux + Codex | 后端代码可用；未在本轮验证安装 |
| Windows + Claude Code | 尚未实现 |
| DeepSeek Harness | 尚未实现 |

## 安装、打开、更新

需要 Node.js 18+、Git 和支持 app-server 动态工具的 Codex CLI。本轮本机验证版本是 Codex CLI 0.160.1。先运行 `codex login`，再在 checkout 中执行：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

默认安装到 `$CODEX_HOME/skills/vibe-learning`，没有设置时为 `~/.codex/skills/vibe-learning`。开发者可用 `-Source <checkout>` 从本地复制；`-Destination <目录>` 可指定安装目录，`-NoOpen` 不启动服务或浏览器。只创建本程序的桌面快捷方式，学习数据放在独立目录中。

点击桌面上的 Vibe Learning，或在 Codex 使用 `$vibe-learning`。命令行也可以执行 `node <安装目录>/serve.mjs`；停止用 `node <安装目录>/serve.mjs stop`。

更新时执行安装目录里的 `install.ps1`。它默认从此 fork 的 main 分支更新程序，保留 `~/.vibe-learning/` 的学习记录和设置。Git checkout 的更新只允许 fast-forward；普通安装会复制新文件，不删除学习数据。不要把上游 Mac 安装脚本作为 Windows 更新入口。

特殊 CLI 路径用 `VIBE_LEARNING_CODEX` 指向 `codex.exe` 或 npm 包的 `bin/codex.js`，不使用 `.cmd` 或 `.ps1` 作为子进程。npm 的普通安装会自动找到 JS 入口，不经过 shell。桌面快捷方式指向数据目录里的 `launch.ps1`，其中记录安装时的 Node 和 PATH；脚本采用 UTF-8 BOM，兼容 PowerShell 5.1 的中文路径，也避免长 PATH 导致快捷方式参数截断。迁移程序或 CLI 后重新执行 `node setup.mjs`。

## 设置

`~/.vibe-learning/settings.json`，或 `VIBE_LEARNING_HOME` 指定的数据目录中的同名文件：

```json
{
  "backend": "codex",
  "codex": {
    "effort": "medium",
    "timeoutMs": 300000
  }
}
```

不填 `codex.model` 就使用现有 Codex 配置中的模型，认证和自定义服务商也沿用现有配置。需要时才加 `"model": "模型名"`。本地服务默认是 `127.0.0.1:4178`，可通过 `VIBE_LEARNING_PORT` 修改；运行期间改了会话设置，下一次提问生效。

文件工具可读当前项目及 `topic.json` 的 `sources[].path` 指定目录；默认不能读其他资料。`readAnywhere: true` 仅放宽文件工具的读取范围，不能放宽写入范围。保存笔记使用 `save_learning_note`，相对路径不含 `files/` 前缀，服务只向 `files/` 写入 UTF-8 文本。

Codex 学习会话使用只读沙箱，关闭 shell、补丁、MCP、插件和子智能体等工具；笔记由受限的宿主文件工具写入。它不是运行不可信程序的隔离容器。配置中 MCP 服务器名需由字母、数字、下划线或连字符组成；不能安全覆盖的名称会中止调用。

## 验证

```powershell
npm test
node check.mjs <测试项目目录>
node e2e.mjs http://127.0.0.1:4188 '<学习问题>' <截图目录> 180
```

`npm test` 不花模型额度，验证增量文本、完成兜底、工具调用、错误、取消、超时和文件边界；Windows 上还检查长 PATH、中文及单引号路径下的快捷方式参数和启动脚本完整性。`check.mjs` 自动寻找 Chrome 或 Edge，并验证四种窗口尺寸的图解与交互。`e2e.mjs` 会调用真实 Codex，使用独立的数据目录和端口，避免写入日常学习记录。

安装测试示例：先设置 `VIBE_LEARNING_HOME` 为临时数据目录、`VIBE_LEARNING_DESKTOP` 为临时桌面目录，然后运行 `install.ps1 -Source <checkout> -Destination <临时技能目录> -NoOpen`。测试完成后只删除这次创建的临时目录。

## 同步上游

此 fork 的上游是 `Tasihi89/vibe-learning`。维护 checkout 中保留两个 remote：`origin` 指向此 fork，`upstream` 指向原仓库。

```powershell
git fetch upstream
git switch main
git merge upstream/main
npm test
```

合并后核对 `serve.mjs` 的后端入口、`template.html` 的文字和 `check.mjs` 的浏览器启动逻辑，再验证真实提问。测试通过后推送到自己的 fork，再更新已安装的技能。不要直接用上游文件覆盖安装目录。
