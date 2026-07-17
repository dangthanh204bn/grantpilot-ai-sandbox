# GrantPilot AI

GrantPilot AI là giao diện demo cho đề bài **Policy & Grant Navigator** tại Vietnam AI Innovation Challenge 2026. Ứng dụng giúp doanh nghiệp nhập hồ sơ, nhận đề xuất chính sách, xem điều kiện, checklist và nguồn pháp lý.

## Chạy trên máy

Yêu cầu Node.js 24 LTS.

```bash
npm install
npm run dev
```

Mở URL được hiển thị trong terminal.

## Kiểm thử và build

```bash
npm test
```

Lệnh trên tạo production build và kiểm tra giao diện render cùng tính hợp lệ của dữ liệu demo.

## Dữ liệu

- `public/data/policies.json`: danh mục chính sách và checklist.
- `public/data/corpus.json`: các đoạn nguồn dùng cho RAG/citation.
- `public/data/policy_watch.json`: tín hiệu cập nhật chính sách.
- `public/data/sample_profiles.json`: hồ sơ doanh nghiệp tổng hợp.
- `public/samples/*.txt`: hồ sơ TXT dùng cho luồng tự điền.

Tất cả hồ sơ trong bản demo là dữ liệu tổng hợp. Kết quả không thay thế tư vấn pháp lý và phải được đối chiếu với văn bản gốc.

## Kết nối backend

Sao chép `.env.example` thành `.env.local` và đặt:

```text
NEXT_PUBLIC_API_URL=https://api.example.com
```

Frontend sẽ gọi `POST /api/recommend`. Không đặt API key hoặc bí mật vào biến có tiền tố `NEXT_PUBLIC_`.

## Triển khai

Nhánh production là `main`. Dự án hỗ trợ hai quy trình:

- Sites: `npm run build`
- Vercel: `npm run build:vercel` (được khai báo trong `vercel.json`)

Sau khi import repository vào Vercel, không cần đổi Build Command. Hãy kiểm tra URL triển khai trong cửa sổ ẩn danh trước khi nộp.
