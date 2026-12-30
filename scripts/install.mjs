#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_ROOT = path.resolve(__dirname, '..');

const homeDir = os.homedir();
const targetPluginDir = path.join(homeDir, '.gemini', 'config', 'plugins', 'agy-3d-studio');
const pluginDataDir = path.join(homeDir, '.gemini', 'antigravity', 'plugin_data', 'agy-3d-studio');
const chromeProfileDir = path.join(pluginDataDir, 'chrome-profile');
const downloadsDir = path.join(pluginDataDir, 'downloads');

const ITEMS_TO_COPY = [
  'plugin.json',
  'mcp_config.json',
  'package.json',
  'README.md',
  'assets',
  'rules',
  'skills',
  'scripts',
  'src',
];

fs.mkdirSync(targetPluginDir, { recursive: true });
fs.mkdirSync(chromeProfileDir, { recursive: true });
fs.mkdirSync(downloadsDir, { recursive: true });

for (const item of ITEMS_TO_COPY) {
  const srcPath = path.join(SOURCE_ROOT, item);
  if (!fs.existsSync(srcPath)) continue;
  const dstPath = path.join(targetPluginDir, item);
  if (path.resolve(srcPath) === path.resolve(dstPath)) continue;
  fs.rmSync(dstPath, { recursive: true, force: true });
  fs.cpSync(srcPath, dstPath, { recursive: true });
}

execSync('npm install --omit=dev --no-audit --no-fund', {
  cwd: targetPluginDir,
  stdio: 'inherit',
});

console.log(`\nInstalled Agy 3D Studio v1.0.0`);
console.log(`  Plugin directory : ${targetPluginDir}`);
console.log(`  Chrome profile   : ${chromeProfileDir}`);
