import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  PROVIDER_URLS,
  fetchCdpVersion,
  launchPersistentChrome,
  resolveCdpPort,
  resolveDownloadsDir,
  resolveProfileDir,
  withPersistentPage,
} from './chrome-session.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function detectCaptchaOnPage(page) {
  try {
    const hit = await page.evaluate(() => {
      const txt = (document.body?.innerText || '').toLowerCase();
      if (
        txt.includes('verify you are human') ||
        txt.includes('checking your browser') ||
        txt.includes('just a moment...')
      ) {
        return true;
      }
      const frames = Array.from(document.querySelectorAll('iframe'));
      return frames.some((f) => /recaptcha|hcaptcha|turnstile|challenges\.cloudflare/i.test(f.src || ''));
    });
    return Boolean(hit);
  } catch {
    return false;
  }
}

export async function studio3dStatus() {
  const cdpPort = resolveCdpPort();
  const profileDir = resolveProfileDir();
  const cdp = await fetchCdpVersion(cdpPort);
  if (!cdp) {
    return {
      ok: true,
      chromeRunning: false,
      cdpPort,
      profileDir,
      hint: 'Call studio3d_open_login({ provider: "tripo" | "hunyuan" | "mixamo" }) to launch the persistent Chrome window and sign in once.',
    };
  }
  return {
    ok: true,
    chromeRunning: true,
    cdpPort,
    profileDir,
    browser: cdp.Browser || 'Chrome',
    providers: PROVIDER_URLS,
  };
}

export async function studio3dOpenLogin({ provider = 'tripo', waitSeconds = 120 } = {}) {
  const url = PROVIDER_URLS[provider] || PROVIDER_URLS.tripo;
  const info = await launchPersistentChrome({ startUrl: url });
  await withPersistentPage(url, async (page) => {
    await page.bringToFront().catch(() => {});
  });

  const maxWait = Math.max(0, Math.min(300, Number(waitSeconds) || 0));
  if (maxWait > 0) {
    await sleep(Math.min(maxWait, 5) * 1000);
  }

  return {
    ok: true,
    provider,
    url,
    cdpPort: info.cdpPort,
    profileDir: info.profileDir,
    message: `Persistent Chrome window opened at ${url}. Please sign in ONCE in that window (cookies persist across all projects).`,
  };
}

export async function studio3dImageToGlb({
  imagePath,
  outputPath,
  provider = 'hunyuan',
  timeoutMs = 240_000,
} = {}) {
  if (!imagePath || !fs.existsSync(imagePath)) {
    return { ok: false, code: 'IMAGE_NOT_FOUND', error: `Image not found: ${imagePath}` };
  }
  if (!outputPath) {
    return { ok: false, code: 'OUTPUT_PATH_REQUIRED', error: 'outputPath is required' };
  }

  const absImg = path.resolve(imagePath);
  const absOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const targetUrl = PROVIDER_URLS[provider] || PROVIDER_URLS.hunyuan;

  return await withPersistentPage(targetUrl, async (page) => {
    await sleep(2500);
    if (await detectCaptchaOnPage(page)) {
      return {
        ok: false,
        code: 'CAPTCHA_CHALLENGE_DETECTED',
        error: `Anti-bot verification detected on ${targetUrl}. Please complete verification manually in the visible Chrome window, then retry.`,
      };
    }

    // Check for Gradio iframe (Hugging Face Spaces embeds Gradio inside iframe)
    let workFrame = page.mainFrame();
    if (provider === 'hunyuan') {
      for (const f of page.frames()) {
        if (/hf\.space|gradio/i.test(f.url())) {
          workFrame = f;
          break;
        }
      }
    }

    // Locate file input for image upload
    const fileInput = workFrame.locator('input[type="file"][accept*="image"], input[type="file"]').first();
    const hasInput = await fileInput.count();
    if (!hasInput) {
      return {
        ok: false,
        code: 'LOGIN_OR_UI_REQUIRED',
        provider,
        currentUrl: page.url(),
        error: `Could not find image upload input on ${page.url()}. If you are not signed in yet, run studio3d_open_login({ provider: "${provider}" }) first.`,
      };
    }

    await fileInput.setInputFiles(absImg);
    await sleep(2000);

    // Click primary Generate button
    const genBtn = workFrame
      .locator(
        'button:has-text("Generate"), button:has-text("Create"), button:has-text("Shape + Texture"), button:has-text("Gen Shape")'
      )
      .first();
    if ((await genBtn.count()) > 0) {
      await genBtn.click({ timeout: 10_000 }).catch(() => {});
    }

    // Poll for generated .glb download link or download event
    const deadline = Date.now() + Math.max(30_000, Math.min(420_000, Number(timeoutMs) || 240_000));
    let downloadSaved = false;

    while (Date.now() < deadline) {
      if (await detectCaptchaOnPage(page)) {
        return {
          ok: false,
          code: 'CAPTCHA_CHALLENGE_DETECTED',
          error: 'CAPTCHA appeared during generation. Please verify manually in the Chrome window.',
        };
      }

      const glbLink = workFrame.locator('a[href*=".glb"], a[download*=".glb"], button:has-text("Download GLB")').first();
      if ((await glbLink.count()) > 0) {
        const href = await glbLink.getAttribute('href').catch(() => null);
        if (href && /^https?:\/\//i.test(href)) {
          const resp = await page.request.get(href);
          if (resp.ok()) {
            const buf = await resp.body();
            if (buf.length > 1024 && buf.slice(0, 4).toString('ascii') === 'glTF') {
              fs.writeFileSync(absOut, buf);
              downloadSaved = true;
              break;
            }
          }
        } else {
          const [dl] = await Promise.all([
            page.waitForEvent('download', { timeout: 15_000 }).catch(() => null),
            glbLink.click().catch(() => {}),
          ]);
          if (dl) {
            await dl.saveAs(absOut);
            downloadSaved = true;
            break;
          }
        }
      }

      // Also check shared downloads directory for newly arrived .glb
      const dlDir = resolveDownloadsDir();
      const recentGlb = fs
        .readdirSync(dlDir)
        .filter((f) => f.toLowerCase().endsWith('.glb'))
        .map((f) => ({ f, stat: fs.statSync(path.join(dlDir, f)) }))
        .filter((x) => Date.now() - x.stat.mtimeMs < 60_000 && x.stat.size > 1024)
        .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)[0];
      if (recentGlb) {
        fs.copyFileSync(path.join(dlDir, recentGlb.f), absOut);
        downloadSaved = true;
        break;
      }

      await sleep(3000);
    }

    if (!downloadSaved) {
      return {
        ok: false,
        code: 'GENERATION_TIMEOUT',
        provider,
        currentUrl: page.url(),
        error:
          '3D generation did not finish within timeoutMs (or UI button label changed). Check the visible Chrome window or use studio3d_ui_step to inspect.',
      };
    }

    const stat = fs.statSync(absOut);
    return {
      ok: true,
      provider,
      outputPath: absOut,
      sizeBytes: stat.size,
      sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
    };
  });
}

export async function studio3dMixamoOpen({ modelPath } = {}) {
  const url = PROVIDER_URLS.mixamo;
  return await withPersistentPage(url, async (page) => {
    await page.bringToFront().catch(() => {});
    return {
      ok: true,
      url,
      modelPath: modelPath ? path.resolve(modelPath) : null,
      message:
        'Opened Adobe Mixamo in persistent Chrome. Click "Upload Character" to rig and download free Walk/Run/Celebrate animations.',
    };
  });
}

export async function studio3dOptimizeGlb({ inputPath, outputPath } = {}) {
  if (!inputPath || !fs.existsSync(inputPath)) {
    return { ok: false, code: 'FILE_NOT_FOUND', error: `GLB not found: ${inputPath}` };
  }
  const absIn = path.resolve(inputPath);
  const absOut = path.resolve(outputPath || absIn);
  const header = fs.readFileSync(absIn).subarray(0, 4).toString('ascii');
  if (header !== 'glTF') {
    return { ok: false, code: 'INVALID_GLB', error: `File does not have valid glTF binary magic header: ${absIn}` };
  }
  const beforeBytes = fs.statSync(absIn).size;

  // Optional gltf-transform optimization if installed globally
  try {
    execFileSync('npx', ['--no-install', '@gltf-transform/cli', 'optimize', absIn, absOut], {
      stdio: 'ignore',
      timeout: 30_000,
    });
    const afterBytes = fs.statSync(absOut).size;
    return { ok: true, optimized: true, outputPath: absOut, beforeBytes, afterBytes };
  } catch {
    if (absIn !== absOut) fs.copyFileSync(absIn, absOut);
    return {
      ok: true,
      optimized: false,
      validatedGlb: true,
      outputPath: absOut,
      sizeBytes: beforeBytes,
      note: 'Validated genuine glTF binary (.glb). Install @gltf-transform/cli for Draco/WebP compression if >5MB.',
    };
  }
}

export async function studio3dUiStep({ action = 'inspect', url, selector, value, screenshotPath } = {}) {
  const target = url || PROVIDER_URLS.tripo;
  return await withPersistentPage(target, async (page) => {
    if (await detectCaptchaOnPage(page)) {
      return {
        ok: false,
        code: 'CAPTCHA_CHALLENGE_DETECTED',
        error: 'CAPTCHA detected — please complete verification manually in Chrome.',
      };
    }
    if (action === 'goto' && url) {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    } else if (action === 'click' && selector) {
      await page.locator(selector).first().click({ timeout: 10_000 });
    } else if (action === 'upload' && selector && value) {
      await page.locator(selector).first().setInputFiles(path.resolve(value));
    } else if (action === 'screenshot' && screenshotPath) {
      fs.mkdirSync(path.dirname(path.resolve(screenshotPath)), { recursive: true });
      await page.screenshot({ path: path.resolve(screenshotPath) });
    }
    return {
      ok: true,
      url: page.url(),
      title: await page.title().catch(() => ''),
      screenshotPath: screenshotPath ? path.resolve(screenshotPath) : undefined,
    };
  });
}
