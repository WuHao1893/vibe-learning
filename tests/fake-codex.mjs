// 只模拟协议，不调用模型，用于稳定验证流、错误、取消和工具调用。
import readline from 'node:readline';
const send = (value) => process.stdout.write(JSON.stringify(value) + '\n');
const notify = (method, params) => send({ method, params });
let prompt;
function complete(text, deltas = true) {
  notify('item/started', { item: { id: 'comment', type: 'agentMessage', phase: 'commentary' } });
  notify('item/agentMessage/delta', { itemId: 'comment', delta: 'This must not enter the lesson.' });
  notify('item/completed', { item: { id: 'comment', type: 'agentMessage', phase: 'commentary', text: 'This must not enter the lesson.' } });
  notify('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer' } });
  if (deltas) {
    const half = Math.floor(text.length / 2);
    notify('item/agentMessage/delta', { itemId: 'answer', delta: text.slice(0, half) });
    notify('item/agentMessage/delta', { itemId: 'answer', delta: text.slice(half) });
  }
  notify('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text } });
  notify('turn/completed', { threadId: 'thread', turn: { id: 'turn', status: 'completed' } });
}
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const message = JSON.parse(line);
  const reply = (result) => send({ id: message.id, result });
  if (message.method === 'initialize') reply({});
  if (message.method === 'config/read') reply({ config: { model: 'mock-model', mcp_servers: { external: {} } } });
  if (message.method === 'thread/start') {
    if (message.params.config['features.shell_tool'] !== false || message.params.config['mcp_servers.external.enabled'] !== false || message.params.sandbox !== 'read-only') {
      send({ id: message.id, error: { message: 'permissions were not isolated' } });
    } else reply({ thread: { id: 'thread' }, model: 'mock-model' });
  }
  if (message.method === 'turn/start') {
    prompt = message.params.input[0].text;
    reply({ turn: { id: 'turn' } });
    if (prompt === 'hang') return;
    if (prompt === 'rate-limit') {
      notify('turn/completed', { threadId: 'thread', turn: { status: 'failed', error: { message: '429 rate limit' } } });
    } else if (prompt === 'read') {
      send({ id: 'read-call', method: 'item/tool/call', params: { tool: 'read_learning_file', arguments: { path: 'material.txt' } } });
    } else complete('{"t":"text","md":"中文回答"}', prompt !== 'no-deltas');
  }
  if (message.id === 'read-call' && !message.method) {
    if (message.result?.success) complete(message.result.contentItems[0].text);
    else notify('turn/completed', { threadId: 'thread', turn: { status: 'failed', error: { message: 'file tool failed' } } });
  }
});
