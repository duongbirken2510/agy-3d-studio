#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, '..', 'src', 'mcp-server.mjs');

const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'inherit'] });

let out = '';
child.stdout.setEncoding('utf8');
child.stdout.on('data', (d) => {
  out += d;
  const lines = out.split(/\r?\n/);
  out = lines.pop() ?? '';
  for (const l of lines) {
    if (!l.trim()) continue;
    const msg = JSON.parse(l);
    if (msg.id === 1) {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
    } else if (msg.id === 2) {
      const names = (msg.result?.tools || []).map((t) => t.name);
      console.log('MCP_SMOKE_OK tools=' + names.join(','));
      child.kill();
      process.exit(0);
    }
  }
});

child.stdin.write(
  JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'smoke', version: '1.0' } },
  }) + '\n'
);

setTimeout(() => {
  console.error('MCP_SMOKE_TIMEOUT');
  child.kill();
  process.exit(1);
}, 8000);
