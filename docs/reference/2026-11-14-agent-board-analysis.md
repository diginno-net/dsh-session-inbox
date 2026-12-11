---
created: 2026-11-14
tags: [dsh, inbox, reference, design]
related: ["[[DESIGN]]", "[[README]]"]
---

# Agent inbox board (growthflo, Threads) — phân tích để nâng cấp dsh-session-inbox

Nguồn: bài Threads của @growthflo "Agent inbox board screen" (video 19s, xem ngày 14/11/2026).
Bản tải local, không commit (nội dung bên thứ ba): `2026-11-14-growthflo-board.mp4`, ảnh ghép khung hình `2026-11-14-growthflo-board-{1,2}.png` cùng thư mục.

## Màn hình trong video

- **Thanh trên:** tab lọc có đếm `All tasks 7 · Needs you 2 · Running 3 · Done 2`; nút `Agents` (lọc theo agent); công tắc **Board / List**; nút `+ New task`.
- **Board:** 3 cột `NEEDS YOU · RUNNING · DONE`, mỗi cột có đếm. Thẻ gồm: icon màu theo agent, tiêu đề, 2 dòng mô tả việc đang làm, chân thẻ = trạng thái (⚠ chờ 6m13s / ⏱ đang chạy 3m41s / ✓ xong 4m12s / ● Failed) + số nguồn đã đọc + số lần gọi tool.
- **Failed nằm trong Needs you**, không chìm vào Done.
- **List:** cùng dữ liệu, gom theo nhóm, mỗi task một dòng (icon · tiêu đề · mô tả cắt · trạng thái · đếm).
- **Panel chi tiết bên phải (gập được):** tiêu đề, tóm tắt; `Approve / Reject` ngay tại chỗ nếu đang chờ, ngược lại `Open`; Status / Agent / Sources / Tools; **What it did** = dòng thời gian các bước có giờ tương đối.
- **Duyệt ngay trên bảng:** bấm Approve → toast `Approved "Migrate users table"` → thẻ chuyển sang Running, timeline thêm "You approved – continuing".
- **New task:** modal "What should it do?" + chọn agent (Builder / Reviewer / Ops / Writer) → `Start task`, chạy nền, hiện ở Running.

## So với inbox hiện tại

| Video | dsh-session-inbox hiện tại | Làm được trong DSH? |
| --- | --- | --- |
| Tab lọc có đếm | 4 section dọc, có đếm | Có, client thuần |
| Board 3 cột + List | Chỉ list | Có, client thuần |
| Panel chi tiết | Không, bấm là mở conversation | Có, client thuần |
| Approve / Reject tại chỗ | Không | **Có**: `SessionStatus.pendingInteraction` là chính object `PendingApproval` (ui-approval) với `answer(outcome)`; question / plan-review vẫn phải `Open` vì cần form |
| Thẻ có mô tả việc đang làm | Chỉ tiêu đề | Cần Host route đọc session log (tin nhắn / tool call cuối) |
| Đếm Sources / Tools, What it did | Không | Cần Host route (session-query) |
| Failed | Không phân biệt (DESIGN.md: outcome không có trên client summary) | Cần Host route suy từ sự kiện kết thúc turn |
| Agent + lọc Agents | Không | Agent ≈ preset của session; cần xác định field preset trên summary hoặc qua Host route |
| New task chạy nền | Không | Có thể: tạo session trong workspace + gửi prompt + chọn preset; cần kiểm API tạo session của ui-workspace |

## Đề xuất chia giai đoạn

1. **Giai đoạn 1 — client thuần, không đổi Host:** tab lọc, công tắc Board/List, panel chi tiết, Approve/Reject tại chỗ cho `approval`, toast. Dùng đúng các hook đang dùng (`useSessions`, `useSessionStatus`, `useWorkspaces`).
2. **Giai đoạn 2 — Host route chỉ đọc:** mỗi session trả về mô tả việc cuối, số tool call / file đã đọc, 5 bước gần nhất, cờ failed. Mẫu đã có: route `/api` của plugin dsh-omnibox.
3. **Giai đoạn 3 — New task + Agents:** modal tạo session chạy nền theo preset, lọc theo preset.

Rủi ro vận hành: plugin đang cài vào profile desktop đang chạy; đổi bundle client cần tải lại tab, đổi host.js cần restart app (xem `DSH-PLUGIN-RULES.md`).
