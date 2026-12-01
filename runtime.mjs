// 系统差异集中放在这里，页面和学习数据不区分操作系统。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';

export function codexCommand(env = process.env, platform = process.platform) {
  const dirs = (env.PATH || env.Path || '').split(platform === 'win32' ? ';' : ':').filter(Boolean);
  const explicit = env.VIBE_LEARNING_CODEX;
  if (explicit) {
    if (/\.[cm]?js$/i.test(explicit) && fs.existsSync(explicit)) return { file: process.execPath, args: [explicit] };
    if (platform === 'win32' && /\.(cmd|bat|ps1)$/i.test(explicit)) throw new Error('VIBE_LEARNING_CODEX 请指向 codex.exe 或 codex.js。');
    return { file: explicit, args: [] };
  }
  for (const dir of dirs) {
    const exe = path.join(dir, platform === 'win32' ? 'codex.exe' : 'codex');
    if (fs.existsSync(exe) && (platform !== 'win32' || exe.endsWith('.exe'))) return { file: exe, args: [] };
    // npm 在 Windows 上的 .cmd/.ps1 不能直接 spawn；调用同一包的 JS 入口，避免 shell 转义。
    const js = path.join(dir, 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
    if (fs.existsSync(js)) return { file: process.execPath, args: [js] };
  }
  const local = path.join(os.homedir(), '.local', 'bin', platform === 'win32' ? 'codex.exe' : 'codex');
  if (fs.existsSync(local)) return { file: local, args: [] };
  const error = new Error('找不到 Codex CLI。请先安装 Codex CLI 并运行 codex login。');
  error.code = 'ENOENT';
  throw error;
}

export function openBrowser(url) {
  if (process.env.VIBE_LEARNING_NO_BROWSER) return;
  const [file, args] = process.platform === 'win32'
    ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  execFile(file, args, { windowsHide: true }, () => {});
}

export function killTree(child) {
  if (!child?.pid) return;
  if (process.platform === 'win32') {
    // npm 的 JS 入口还会启动原生 codex.exe，停止回答时必须一起退出。
    const task = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    task.on('error', () => child.kill());
  } else {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  }
}

export function findBrowser() {
  return process.env.CHROME || [
    path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.LOCALAPPDATA || os.homedir(), 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find((p) => fs.existsSync(p));
}
