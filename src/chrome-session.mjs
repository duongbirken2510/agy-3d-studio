import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

export const PROVIDER_URLS = {
  tripo: 'https://studio.tripo3d.ai',
  hunyuan: 'https://huggingface.co/spaces/tencent/Hunyuan3D-2',
  mixamo: 'https://www.mixamo.com',
};

export const DEFAULT_CDP_PORT = 9424;

export function resolveDataDir() {
  const customDir = (process.env.AGY_3D_DATA_DIR || '').trim();
  if (customDir && !customDir.includes('${')) return path.resolve(customDir);
  const pluginData = (process.env.PLUGIN_DATA || '').trim();
  if (pluginData && !pluginData.includes('${')) return path.resolve(pluginData);
  return path.join(os.homedir(), '.gemini', 'antigravity', 'plugin_data', 'agy-3d-studio');
}

export function resolveProfileDir() {
  const custom = (process.env.AGY_3D_PROFILE_DIR || '').trim();
  if (custom && !custom.includes('${')) return path.resolve(custom);
  return path.join(resolveDataDir(), 'chrome-profile');
}

export function resolveDownloadsDir() {
  const dir = path.join(resolveDataDir(), 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function resolveCdpPort() {
  const raw = Number(process.env.AGY_3D_CDP_PORT);
  if (Number.isInteger(raw) && raw >= 1024 && raw <= 65535) return raw;
  return DEFAULT_CDP_PORT;
}

export function findChromeExecutable() {
  const envPath = (process.env.AGY_3D_CHROME_PATH || '').trim();
  if (envPath && fs.existsSync(envPath)) return envPath;

  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env['PROGRAMFILES'] || 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const lad = process.env['LOCALAPPDATA'] || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(lad, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      path.join(os.homedir(), 'Applications', 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'),
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium');
  }

  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }

  if (process.platform !== 'win32') {
    for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium-browser', 'chromium']) {
      try {
        const hit = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        if (hit && fs.existsSync(hit)) return hit;
      } catch {}
    }
  }
  throw new Error('Google Chrome executable not found. Install Chrome or set AGY_3D_CHROME_PATH.');
}

export async function fetchCdpVersion(port = resolveCdpPort()) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launchPersistentChrome({
  startUrl = PROVIDER_URLS.tripo,
  cdpPort = resolveCdpPort(),
  profileDir = resolveProfileDir(),
} = {}) {
  const existing = await fetchCdpVersion(cdpPort);
  if (existing) return { alreadyRunning: true, cdpPort, profileDir, versionInfo: existing };

  const chromePath = findChromeExecutable();
  fs.mkdirSync(profileDir, { recursive: true });
  resolveDownloadsDir();

  const args = [
    `--remote-debugging-port=${cdpPort}`,
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,960',
    startUrl,
  ];

  const child = spawn(chromePath, args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.unref();

  for (let i = 0; i < 40; i++) {
    await sleep(300);
    const v = await fetchCdpVersion(cdpPort);
    if (v) return { alreadyRunning: false, cdpPort, profileDir, versionInfo: v };
  }
  throw new Error(`Timed out waiting for persistent Chrome CDP on 127.0.0.1:${cdpPort}`);
}

export async function withPersistentPage(targetUrl, fn) {
  const cdpPort = resolveCdpPort();
  await launchPersistentChrome({ startUrl: targetUrl, cdpPort });
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${cdpPort}`);
  try {
    const ctx = browser.contexts()[0] || (await browser.newContext({ acceptDownloads: true }));
    const targetHost = new URL(targetUrl).hostname;
    let page = ctx.pages().find((p) => {
      try {
        return new URL(p.url()).hostname.includes(targetHost);
      } catch {
        return false;
      }
    });
    if (!page) {
      page = await ctx.newPage();
    }
    if (!page.url().includes(targetHost)) {
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    }
    await page.bringToFront().catch(() => {});
    return await fn(page, ctx);
  } finally {
    await browser.close().catch(() => {});
  }
}
