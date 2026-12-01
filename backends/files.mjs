// 这些工具由本机服务执行：读材料，或把学习笔记存进 files/；不提供命令执行。
import fs from 'node:fs';
import path from 'node:path';

const MAX = 512 * 1024;
const inside = (root, file) => { const rel = path.relative(root, file); return rel === '' || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel)); };
const schema = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
const string = { type: 'string' };
export function learningFiles({ cwd, sources = [], wide = false, writable = false }) {
  const root = fs.realpathSync(cwd);
  const roots = [root, ...sources.map((p) => fs.realpathSync(p))];
  const readPath = (name) => {
    const file = fs.realpathSync(path.resolve(root, name || '.'));
    if (!wide && !roots.some((r) => inside(r, file))) throw new Error('只能读取当前学习项目和指定的资料目录。');
    return file;
  };
  const tools = [
    { type: 'function', name: 'read_learning_file', description: '以 UTF-8 读取学习项目或指定资料中的文本文件，最多 512 KB。', inputSchema: schema({ path: string }, ['path']) },
    { type: 'function', name: 'list_learning_files', description: '列出学习项目或指定资料目录中的文件。', inputSchema: schema({ path: string }, ['path']) },
  ];
  if (writable) tools.push({ type: 'function', name: 'save_learning_note', description: '将 UTF-8 学习笔记存到当前项目的 files/ 下。path 是 files/ 内的相对路径。', inputSchema: schema({ path: string, content: string }, ['path', 'content']) });
  function call(name, args) {
    if (name === 'read_learning_file') {
      const file = readPath(args.path);
      if (!fs.statSync(file).isFile() || fs.statSync(file).size > MAX) throw new Error('只支持不超过 512 KB 的文本文件。');
      return fs.readFileSync(file, 'utf8');
    }
    if (name === 'list_learning_files') {
      return JSON.stringify(fs.readdirSync(readPath(args.path), { withFileTypes: true }).slice(0, 300).map((e) => ({ name: e.name, directory: e.isDirectory() })));
    }
    if (name === 'save_learning_note' && writable) {
      if (typeof args.path !== 'string' || !args.path || typeof args.content !== 'string' || Buffer.byteLength(args.content) > MAX) throw new Error('笔记路径或内容无效。');
      const base = path.join(root, 'files');
      fs.mkdirSync(base, { recursive: true });
      if (fs.lstatSync(base).isSymbolicLink() || !inside(root, fs.realpathSync(base))) throw new Error('files/ 不能是链接。');
      const file = path.resolve(base, args.path);
      if (file === base || !inside(base, file)) throw new Error('笔记只能写进 files/。');
      // 创建目录前逐层检查链接，不能通过 junction/symlink 绕到项目外。
      let cursor = base;
      for (const part of path.relative(base, file).split(path.sep)) {
        cursor = path.join(cursor, part);
        try { if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error('笔记路径不能经过链接。'); }
        catch (e) { if (e.code !== 'ENOENT') throw e; }
        try { if (!inside(fs.realpathSync(base), fs.realpathSync(cursor))) throw new Error('笔记路径不能经过项目外的链接。'); }
        catch (e) { if (e.code !== 'ENOENT') throw e; }
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, args.content, 'utf8');
      return JSON.stringify({ path: 'files/' + path.relative(base, file).split(path.sep).join('/') });
    }
    throw new Error('没有开放这个工具。');
  }
  return { tools, call };
}
