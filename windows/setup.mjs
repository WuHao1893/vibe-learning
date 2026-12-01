// Windows 安装收尾：检查现有 Codex，创建隐藏启动的快捷方式，打开本机学习页。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { codexCommand } from '../runtime.mjs';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.resolve(process.env.VIBE_LEARNING_HOME || path.join(os.homedir(), '.vibe-learning'));
const PORT = process.env.VIBE_LEARNING_PORT || '4178';
const codex = codexCommand();
const version = execFileSync(codex.file, [...codex.args, '--version'], { encoding: 'utf8', windowsHide: true, timeout: 20000 }).trim();
console.log(`找到了 ${version}`);
try {
  execFileSync(codex.file, [...codex.args, 'login', 'status'], { stdio: 'pipe', windowsHide: true, timeout: 20000 });
} catch {
  throw new Error('Codex 还没有登录。请先在终端运行 codex login，再运行 setup.mjs。');
}
fs.mkdirSync(DATA, { recursive: true });
const settingsFile = path.join(DATA, 'settings.json');
let settings = {};
if (fs.existsSync(settingsFile)) settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8').replace(/^\uFEFF/, ''));
if (settings.backend && settings.backend !== 'codex') throw new Error('Windows 版本目前只支持 Codex，请把 settings.json 的 backend 改为 codex。');
fs.writeFileSync(settingsFile, JSON.stringify({ ...settings, backend: 'codex' }, null, 2) + '\n');

const ps = (s) => "'" + s.replaceAll("'", "''") + "'";
const encode = (s) => Buffer.from(s, 'utf16le').toString('base64');
const runPowerShell = (code) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encode("$ProgressPreference = 'SilentlyContinue'\n[Console]::OutputEncoding = [Text.Encoding]::UTF8\n" + code)], { encoding: 'utf8', windowsHide: true, timeout: 20000 });
const desktop = process.env.VIBE_LEARNING_DESKTOP || runPowerShell("[Console]::OutputEncoding = [Text.Encoding]::UTF8; [Environment]::GetFolderPath('DesktopDirectory')").trim();
fs.mkdirSync(desktop, { recursive: true });
const link = path.join(desktop, 'Vibe Learning.lnk');
const launchFile = path.join(DATA, 'launch.ps1');
const launch = [
  "$ErrorActionPreference = 'Stop'",
  `$env:PATH = ${ps(process.env.PATH || process.env.Path || '')}`,
  `$env:VIBE_LEARNING_HOME = ${ps(DATA)}`,
  `$env:VIBE_LEARNING_PORT = ${ps(PORT)}`,
  "$env:VIBE_LEARNING_BACKEND = 'codex'",
  ...(process.env.VIBE_LEARNING_CODEX ? [`$env:VIBE_LEARNING_CODEX = ${ps(process.env.VIBE_LEARNING_CODEX)}`] : []),
  ...(process.env.VIBE_LEARNING_NO_BROWSER ? ["$env:VIBE_LEARNING_NO_BROWSER = '1'"] : []),
  `& ${ps(process.execPath)} ${ps(path.join(HERE, 'serve.mjs'))}`,
].join('\n');
// .lnk 的 Arguments 会截断长命令。启动内容单独存盘，BOM 兼容 PowerShell 5.1 中文路径。
fs.writeFileSync(launchFile, '\uFEFF' + launch + '\n', 'utf8');
const shortcutArgs = `-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "${launchFile}"`;
runPowerShell([
  "$ErrorActionPreference = 'Stop'",
  "$shell = New-Object -ComObject WScript.Shell",
  `$link = $shell.CreateShortcut(${ps(link)})`,
  "$link.TargetPath = Join-Path $env:SystemRoot 'System32\\WindowsPowerShell\\v1.0\\powershell.exe'",
  `$expectedArguments = ${ps(shortcutArgs)}`,
  '$link.Arguments = $expectedArguments',
  `$link.WorkingDirectory = ${ps(HERE)}`,
  "$link.Description = 'Vibe Learning'",
  '$link.WindowStyle = 7',
  '$link.Save()',
  `$saved = $shell.CreateShortcut(${ps(link)})`,
  "if ($saved.Arguments -ne $expectedArguments) { throw 'Windows truncated the shortcut arguments. Use a shorter VIBE_LEARNING_HOME path.' }",
].join('\n'));
console.log(`桌面快捷方式：${link}`);
if (!process.env.VIBE_LEARNING_NO_OPEN) execFileSync(process.execPath, [path.join(HERE, 'serve.mjs')], { stdio: 'inherit', windowsHide: true });
console.log(`\nVibe Learning 已装好，后端是 Codex。\n在 Codex 中使用 $vibe-learning，或点击桌面上的 Vibe Learning。\n学习记录：${DATA}\n首页：http://127.0.0.1:${PORT}/\n全程文字输入，不需要麦克风。`);
