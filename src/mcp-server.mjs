#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  studio3dStatus,
  studio3dOpenLogin,
  studio3dImageToGlb,
  studio3dMixamoOpen,
  studio3dOptimizeGlb,
  studio3dUiStep,
} from './studio3d-automation.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '..');

const rawStdoutWrite = process.stdout.write.bind(process.stdout);
console.log = (...args) => {
  try {
    process.stderr.write(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') + '\n');
  } catch {}
};

function readVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'package.json'), 'utf8'));
    if (typeof pkg?.version === 'string' && pkg.version.trim()) return pkg.version.trim();
  } catch {}
  return '1.0.0';
}

export const SERVER_INFO = {
  name: 'agy-3d-studio',
  version: readVersion(),
};

export const TOOLS = [
  {
    name: 'studio3d_status',
    description:
      'Check whether the persistent agy-3d-studio Chrome profile (CDP 9424) is running and ready for Tripo Web, Tencent Hunyuan3D-2, and Adobe Mixamo.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'studio3d_open_login',
    description:
      'Open the persistent Chrome window to Tripo Web (https://studio.tripo3d.ai), Tencent Hunyuan3D-2, or Adobe Mixamo so the user signs in ONCE across all projects.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: ['tripo', 'hunyuan', 'mixamo'],
          description: 'Target free web 3D studio (default "tripo").',
        },
        waitSeconds: {
          type: 'integer',
          description: 'Optional brief wait seconds after opening the window.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'studio3d_image_to_glb',
    description:
      'Upload a local 2D character image (e.g. from Google Flow) to Tencent Hunyuan3D-2 (100% free unlimited) or Tripo Web (free monthly credits) via persistent Chrome and save the generated 3D .glb model to outputPath.',
    inputSchema: {
      type: 'object',
      properties: {
        imagePath: { type: 'string', description: 'Absolute path to local 2D character PNG/JPG.' },
        outputPath: { type: 'string', description: 'Absolute path where the .glb model will be saved.' },
        provider: {
          type: 'string',
          enum: ['hunyuan', 'tripo'],
          description: 'Free web 3D generator ("hunyuan" unlimited free or "tripo" free monthly web credits).',
        },
        timeoutMs: { type: 'integer', description: 'Max generation wait in ms (default 240000).' },
      },
      required: ['imagePath', 'outputPath'],
      additionalProperties: false,
    },
  },
  {
    name: 'studio3d_mixamo_open',
    description:
      'Open Adobe Mixamo in the persistent Chrome profile so the user/agent can auto-rig and download free 3D character animations.',
    inputSchema: {
      type: 'object',
      properties: {
        modelPath: { type: 'string', description: 'Optional local .glb/.fbx model path to reference.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'studio3d_optimize_glb',
    description:
      'Validate a binary glTF (.glb) header and optionally optimize it with gltf-transform for 60 FPS Three.js games.',
    inputSchema: {
      type: 'object',
      properties: {
        inputPath: { type: 'string', description: 'Absolute path to source .glb file.' },
        outputPath: { type: 'string', description: 'Optional output .glb path.' },
      },
      required: ['inputPath'],
      additionalProperties: false,
    },
  },
  {
    name: 'studio3d_ui_step',
    description:
      'Safe persistent-Chrome helper (inspect, goto, click, upload, screenshot) for adapting to web 3D studio UI updates. Stops immediately on any CAPTCHA.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['inspect', 'goto', 'click', 'upload', 'screenshot'] },
        url: { type: 'string' },
        selector: { type: 'string' },
        value: { type: 'string' },
        screenshotPath: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
];

async function executeTool(name, args) {
  switch (name) {
    case 'studio3d_status':
      return studio3dStatus();
    case 'studio3d_open_login':
      return studio3dOpenLogin(args);
    case 'studio3d_image_to_glb':
      return studio3dImageToGlb(args);
    case 'studio3d_mixamo_open':
      return studio3dMixamoOpen(args);
    case 'studio3d_optimize_glb':
      return studio3dOptimizeGlb(args);
    case 'studio3d_ui_step':
      return studio3dUiStep(args);
    default:
      return { ok: false, code: 'UNKNOWN_TOOL', error: `Unknown tool: ${name}` };
  }
}

function sendFrame(obj) {
  rawStdoutWrite(JSON.stringify(obj) + '\n');
}

function sendResult(id, result) {
  sendFrame({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message) {
  sendFrame({ jsonrpc: '2.0', id, error: { code, message } });
}

async function dispatchMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params = {} } = msg;
  if (id === undefined || id === null) return;

  if (method === 'initialize') {
    const requestedVersion =
      typeof params.protocolVersion === 'string' ? params.protocolVersion : '2024-11-05';
    sendResult(id, {
      protocolVersion: requestedVersion,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
    });
    return;
  }
  if (method === 'ping') {
    sendResult(id, {});
    return;
  }
  if (method === 'tools/list') {
    sendResult(id, { tools: TOOLS });
    return;
  }
  if (method === 'tools/call') {
    const name = typeof params.name === 'string' ? params.name : '';
    const args =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? params.arguments
        : {};
    try {
      const payload = await executeTool(name, args);
      sendResult(id, {
        isError: payload?.ok === false,
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      });
    } catch (err) {
      sendResult(id, {
        isError: true,
        content: [
          {
            type: 'text',
            text: JSON.stringify({ ok: false, code: 'TOOL_EXCEPTION', error: err?.message || String(err) }, null, 2),
          },
        ],
      });
    }
    return;
  }
  sendError(id, -32601, `Method not found: ${method}`);
}

process.stdout.on('error', () => {});
let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      sendError(null, -32700, 'Parse error');
      continue;
    }
    dispatchMessage(parsed).catch((err) => {
      if (parsed && Object.hasOwn(parsed, 'id')) {
        sendError(parsed.id, -32603, err?.message || 'Internal error');
      }
    });
  }
});
process.stdin.on('end', () => process.exit(0));
