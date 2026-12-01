import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('Windows shortcut preserves a long PATH and quoted Chinese paths without truncation', { skip: process.platform !== 'win32' }, () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-setup-'));
  const data = path.join(root, "中文 learning's data");
  const desktop = path.join(root, "中文 desktop's folder");
  const fakeCodex = path.join(root, 'codex.mjs');
  const setup = fileURLToPath(new URL('../windows/setup.mjs', import.meta.url));
  const server = fileURLToPath(new URL('../serve.mjs', import.meta.url));
  const launcher = path.join(data, 'launch.ps1');
  const link = path.join(desktop, 'Vibe Learning.lnk');
  const ps = (s) => "'" + s.replaceAll("'", "''") + "'";
  try {
    fs.writeFileSync(fakeCodex, "console.log('codex-cli test');\n");
    const env = {
      ...process.env,
      PATH: (process.env.PATH || process.env.Path || '') + ';' + 'C:\\long-test-path;'.repeat(100),
      VIBE_LEARNING_HOME: data,
      VIBE_LEARNING_DESKTOP: desktop,
      VIBE_LEARNING_CODEX: fakeCodex,
      VIBE_LEARNING_NO_OPEN: '1',
      VIBE_LEARNING_NO_BROWSER: '1',
    };
    for (const port of ['4189', '4190']) {
      execFileSync(process.execPath, [setup], { env: { ...env, VIBE_LEARNING_PORT: port }, windowsHide: true });
      const inspect = [
        "$ErrorActionPreference = 'Stop'",
        '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
        `$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut(${ps(link)})`,
        '$tokens = $null; $parseErrors = $null',
        `[void][Management.Automation.Language.Parser]::ParseFile(${ps(launcher)}, [ref]$tokens, [ref]$parseErrors)`,
        '@{ Arguments = $shortcut.Arguments; Target = $shortcut.TargetPath; ParseErrors = @($parseErrors).Count } | ConvertTo-Json -Compress',
      ].join('\n');
      const saved = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(inspect, 'utf16le').toString('base64')], { encoding: 'utf8', windowsHide: true }));
      assert.equal(saved.Arguments, `-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "${launcher}"`);
      assert.ok(saved.Arguments.length < 1023);
      assert.match(saved.Target, /WindowsPowerShell\\v1\.0\\powershell\.exe$/i);
      assert.equal(saved.ParseErrors, 0);
      const bytes = fs.readFileSync(launcher);
      assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
      const script = bytes.toString('utf8');
      assert.ok(script.includes(`$env:PATH = ${ps(env.PATH)}`));
      assert.ok(script.includes(`$env:VIBE_LEARNING_HOME = ${ps(data)}`));
      assert.ok(script.includes(`$env:VIBE_LEARNING_PORT = '${port}'`));
      assert.ok(script.includes(`& ${ps(process.execPath)} ${ps(server)}`));
      assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')).backend, 'codex');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
