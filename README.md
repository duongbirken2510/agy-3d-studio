# Agy 3D Studio (`agy-3d-studio`)

Plugin **Antigravity MCP** giúp mọi AI Agent tự động chuyển ảnh nhân vật 2D (từ `Google Flow`) thành **mô hình 3D `.glb` chất lượng cao miễn phí (`0đ`)** qua **1 Chrome Profile cố định duy nhất** dùng chung cho mọi dự án:

- **Tencent Hunyuan3D-2** (`https://huggingface.co/spaces/tencent/Hunyuan3D-2`) — Miễn phí 100% không giới hạn lượt.
- **Tripo 3D Web** (`https://studio.tripo3d.ai`) — Tận dụng credit miễn phí hàng tháng + Auto-Rigging.
- **Adobe Mixamo** (`https://www.mixamo.com`) — Gắn xương & tải 100+ chuyển động 3D miễn phí trọn đời.

## Cài đặt vào Antigravity

```bash
npm run install:plugin
npm run test:mcp
```

Sau khi cài xong, chỉ cần nhắn với Agent:
> *"Mở Chrome cố định của agy-3d-studio để anh đăng nhập Tripo Web và Mixamo 1 lần"*

## Công cụ MCP tích hợp (`agy-3d-studio_studio3d`)
- `studio3d_status` — Kiểm tra trạng thái Chrome cố định (CDP port `9424`, tách biệt hoàn toàn với `agy-google-flow` port `9422`).
- `studio3d_open_login` — Mở Chrome cố định để đăng nhập 1 lần duy nhất (`tripo` / `hunyuan` / `mixamo`).
- `studio3d_image_to_glb` — Đẩy ảnh nhân vật 2D lên `Hunyuan3D-2` hoặc `Tripo Web` và tải thẳng file `.glb` về dự án.
- `studio3d_mixamo_open` — Mở Mixamo gắn xương & tải animation miễn phí.
- `studio3d_optimize_glb` — Kiểm tra chuẩn binary `glTF` và tối ưu `.glb` cho Three.js 60 FPS.
- `studio3d_ui_step` — Hỗ trợ thao tác UI an toàn (tự dừng ngay nếu gặp CAPTCHA).

## Tác giả & Ủng hộ
- **Tác giả:** Dương Birken — https://duongbirken.deta.vn | https://www.tik.ap.vn
- **Mời cafe (MBBank — SePay):** STK `537888686` · Chủ TK: `LE THAI BINH DUONG`
- **PayPal:** https://www.paypal.com/ncp/payment/8LQLMDKZAMULA
