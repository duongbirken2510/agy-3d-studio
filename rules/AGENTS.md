# Free Web 3D Character Studio Persistent Session Routing (`agy-3d-studio`)

Whenever the user asks to create high-quality 3D `.glb` characters, mascots, or rigged animations for Three.js / WebGL games without paying per-call 3D API fees:

1. **Always Prefer the Two-Step `Google Flow -> agy-3d-studio` Pipeline**:
   - **Step 1 (2D Master Concept)**: Generate a clean front-facing full-body A-pose / T-pose character portrait on a solid neutral studio background using `agy-google-flow_flow` (`flow_generate_image`).
   - **Step 2 (Image-to-3D `.glb`)**: Call `agy-3d-studio_studio3d` (`studio3d_status`, `studio3d_open_login`, `studio3d_image_to_glb`, `studio3d_mixamo_open`, `studio3d_optimize_glb`, `studio3d_ui_step`), which shares **one persistent real Google Chrome profile** at `~/.gemini/antigravity/plugin_data/agy-3d-studio/chrome-profile` (CDP port `9424`, isolated from `agy-google-flow`'s `9422`).
2. **Provider Selection**:
   - Use `provider: "tripo"` (`https://studio.tripo3d.ai`) when the user has free monthly web credits and wants built-in auto-rigging.
   - Use `provider: "hunyuan"` (`https://huggingface.co/spaces/tencent/Hunyuan3D-2`) for **100% free unlimited Image-to-3D `.glb` generation** with zero credit cost.
   - Use `studio3d_mixamo_open` (`https://www.mixamo.com`) to rig and export free Adobe Mixamo animations (Walk, Run, Celebrate, Wave).
3. **One-Time Sign-In & Strict Anti-Bot Compliance**:
   - Call `studio3d_status` first. If login is required on Tripo Web or Mixamo, call `studio3d_open_login` so the user signs in ONCE in the visible Chrome window.
   - Never automate password entry or attempt to solve/bypass any CAPTCHA or Cloudflare Turnstile challenge. If `CAPTCHA_CHALLENGE_DETECTED` is returned, stop immediately and ask the user to verify manually in the Chrome window.
