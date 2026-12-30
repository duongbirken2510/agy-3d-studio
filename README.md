<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Agy 3D Studio Logo" />
</p>

<h1 align="center">Agy 3D Studio (<code>agy-3d-studio</code>)</h1>

<p align="center">
  <strong>Zero-Cost Persistent Chrome MCP Plugin for Google Antigravity — Generate Game-Ready 3D <code>.glb</code> Characters & Animations via Free Web Studios</strong>
</p>

<p align="center">
  <a href="https://github.com/duongbirken2510/agy-3d-studio/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/protocol-MCP%20JSON--RPC%202.0-8b5cf6.svg" alt="MCP Protocol" />
  <img src="https://img.shields.io/badge/format-glTF%20%2F%20.glb-f59e0b.svg" alt="glTF / GLB" />
  <img src="https://img.shields.io/badge/cost-%240%20Free%20Web%20Credits-10b981.svg" alt="Zero API Cost" />
</p>

---

## Why `agy-3d-studio`?

Building 3D web/mobile games (Three.js, WebGL, React Three Fiber, PixiJS) with AI coding agents usually hits two walls:
1. **Procedural primitives look blocky** (`BoxGeometry` / `SphereGeometry` characters feel amateurish).
2. **Paid 3D APIs burn credits quickly**, while built-in sandboxed browser subagents lose cookies across workspaces and Antigravity accounts.

**`agy-3d-studio`** solves both by exposing a lightweight **Model Context Protocol (MCP)** server backed by **one persistent real Google Chrome profile** (`~/.gemini/antigravity/plugin_data/agy-3d-studio/chrome-profile`, CDP port `9424` — completely isolated from [`agy-google-flow`](https://github.com/duongbirken2510/agy-google-flow) on port `9422`). Sign in **once**, and every AI Agent across all your projects can convert clean 2D character art into textured, game-ready **`.glb`** models and rigged animations for **$0**.

---

## Architecture: Two-Step Zero-Cost 3D Pipeline

```mermaid
flowchart LR
  A["1. 2D A-Pose Concept<br/>(agy-google-flow / Nano Banana Pro)"] --> B["2. Persistent Chrome MCP<br/>(agy-3d-studio · CDP 9424)"]
  B --> C1["Tencent Hunyuan3D-2<br/>(100% Free Unlimited .glb)"]
  B --> C2["Tripo 3D Web<br/>(Free Monthly Credits + Auto-Rig)"]
  C1 --> D["3. Adobe Mixamo<br/>(100% Free Walk / Run / Celebrate)"]
  C2 --> E["4. GLB Validation & Optimization<br/>(Three.js GLTFLoader · 60 FPS)"]
  D --> E
```

---

## Supported Free Web 3D Studios

| Provider | URL | Cost | Best Use Case |
| :--- | :--- | :--- | :--- |
| **Tencent Hunyuan3D-2** | `https://huggingface.co/spaces/tencent/Hunyuan3D-2` | **100% Free (Unlimited)** | Unlimited textured Image-to-3D `.glb` generation with zero monthly credit limits. |
| **Tripo 3D Web** | `https://studio.tripo3d.ai` | **Free Monthly Web Credits** | High-craft Stylized/Pixar characters with built-in web auto-rigging. |
| **Adobe Mixamo** | `https://www.mixamo.com` | **100% Free Forever** | Auto-rigging humanoid characters + 100+ free animations (Idle, Walk, Run, Dance, Celebrate). |

---

## Quick Installation

### 1. Clone & Install into Antigravity
```bash
git clone https://github.com/duongbirken2510/agy-3d-studio.git
cd agy-3d-studio
npm run install:plugin
npm run test:mcp
```

The installer automatically:
- Copies the plugin manifest (`plugin.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/3d-character-studio/SKILL.md`, and `src/`) to `~/.gemini/config/plugins/agy-3d-studio`.
- Installs `playwright-core` (connecting to your real installed Google Chrome / Edge — zero bloated browser downloads).
- Creates the shared persistent profile directory at `~/.gemini/antigravity/plugin_data/agy-3d-studio/chrome-profile`.

### 2. One-Time Sign-In
Restart Antigravity (or open a new chat) and tell your agent:
> *"Open agy-3d-studio persistent Chrome so I can sign in to Tripo Web and Mixamo once."*

### 3. Generate 3D `.glb` Characters From Any Project
> *"Use Google Flow to draw a front-facing A-pose stylized office worker character, then convert it to a 3D `.glb` model with agy-3d-studio and load it into my Three.js scene."*

---

## MCP Tool Reference (`agy-3d-studio_studio3d`)

| Tool | Description |
| :--- | :--- |
| `studio3d_status` | Checks whether the persistent Chrome session (CDP `9424`) is running and lists configured 3D studios. |
| `studio3d_open_login` | Brings the persistent Chrome window to `tripo`, `hunyuan`, or `mixamo` so the user can sign in once. |
| `studio3d_image_to_glb` | Uploads a local 2D character PNG/JPG to `hunyuan` (unlimited free) or `tripo` (free web credits) and saves the resulting `.glb` file directly to `outputPath`. |
| `studio3d_mixamo_open` | Opens Adobe Mixamo in the persistent Chrome profile to rig and download free character animations. |
| `studio3d_optimize_glb` | Validates binary `glTF` magic headers and optionally compresses meshes/textures via `@gltf-transform/cli` for 60 FPS WebGL/mobile performance. |
| `studio3d_ui_step` | Safe persistent-Chrome helper (`inspect`, `goto`, `click`, `upload`, `screenshot`) for adapting to web UI changes. |

---

## Security & Anti-Bot Compliance

- **Genuine User Chrome Process:** Launches Chrome without `--enable-automation` or `--headless` flags, keeping cookies strictly local inside `~/.gemini/antigravity/plugin_data/agy-3d-studio/chrome-profile`.
- **Zero Credential Automation:** Never enters passwords or automates authentication flows; you sign in manually once in the visible window.
- **Strict CAPTCHA Respect:** Automatically detects Cloudflare Turnstile / reCAPTCHA / hCaptcha (`CAPTCHA_CHALLENGE_DETECTED`), halts immediately, and asks you to verify manually — never attempts to solve or bypass anti-bot checks.

---

## Configuration (Optional Environment Variables)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `AGY_3D_CDP_PORT` | `9424` | Localhost CDP port (isolated from `agy-google-flow` on `9422`). |
| `AGY_3D_DATA_DIR` | `~/.gemini/antigravity/plugin_data/agy-3d-studio` | Root directory for persistent Chrome profile & downloads. |
| `AGY_3D_CHROME_PATH` | Auto-detected | Custom path to Chrome / Edge / Chromium binary. |

---

## Author & Community Support

Built by **Duong Birken** (Creator of [TikApp Live](https://www.tik.ap.vn) & [`agy-google-flow`](https://github.com/duongbirken2510/agy-google-flow)).

- **Website:** https://duongbirken.deta.vn
- **TikTok LIVE Game Ecosystem:** https://www.tik.ap.vn
- **GitHub:** https://github.com/duongbirken2510

If this free open-source plugin saves you 3D API fees and speeds up your game development, feel free to buy me a coffee:

| Vietnam — MBBank VietQR | International — PayPal / Apple Pay / Card |
| :---: | :---: |
| <img src="assets/donate-mbbank-qr.png" width="210" alt="MBBank Donate QR" /><br/>**MBBank:** `537888686`<br/>**Account Name:** `LE THAI BINH DUONG` | <a href="https://www.paypal.com/ncp/payment/8LQLMDKZAMULA"><img src="assets/donate-paypal-qr.png" width="210" alt="PayPal Donate QR" /></a><br/>**[Donate via PayPal](https://www.paypal.com/ncp/payment/8LQLMDKZAMULA)** |

## License

Released under the [MIT License](LICENSE).
