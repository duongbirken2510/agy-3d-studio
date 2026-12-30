---
name: 3d-character-studio
description: >-
  End-to-end free workflow for creating studio-grade 3D .glb game characters and
  animations using Google Flow (2D A-pose concept) + agy-3d-studio persistent Chrome
  MCP (Tripo Web Free, Tencent Hunyuan3D-2 on Hugging Face, and Adobe Mixamo) with
  one shared Chrome login across all projects.
---

# 3D Character Studio (`agy-3d-studio`)

## 3-Step Zero-Cost 3D Character Pipeline

1. **Generate Clean 2D Reference (`agy-google-flow`)**:
   - Prompt for a **full-body front-facing A-pose**, stylized 3D Pixar/Chibi proportion, clean studio lighting, solid white/light-gray background, no floor shadows, no text.
2. **Convert Image -> 3D `.glb` (`agy-3d-studio_studio3d`)**:
   - Call `studio3d_status` to verify the persistent Chrome session (CDP `9424`).
   - For **unlimited 0đ generation**, call `studio3d_image_to_glb` with `provider: "hunyuan"` (`https://huggingface.co/spaces/tencent/Hunyuan3D-2`).
   - For **free monthly Tripo Web credits + rigging**, call `studio3d_open_login({ provider: "tripo" })` once, then `studio3d_image_to_glb` with `provider: "tripo"`.
   - Always validate output via `studio3d_optimize_glb` before importing into Three.js (`GLTFLoader`).
3. **Optional Free Animation (`Mixamo`)**:
   - Call `studio3d_mixamo_open` to upload the `.glb`/`.fbx` to `https://www.mixamo.com` (free Adobe account), pick animations (Idle, Walk, Run, Celebrate), and export for `THREE.AnimationMixer`.
