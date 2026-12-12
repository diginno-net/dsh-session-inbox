# dsh-session-inbox

[English](README.md) · **Tiếng Việt** · [中文](README.zh.md)

Trang Inbox cho DeepSeek Harness (DSH): mọi cuộc trò chuyện của mọi dự án trên một trang, xếp theo việc nó cần ở bạn — đang chờ bạn trả lời, đang chạy, xong mà chưa đọc, hay đã xem.

![Demo Inbox: danh sách, tìm dự án theo chữ cái đầu, dự án, bảng, board và tìm kiếm](docs/inbox-demo.gif)

Demo chạy `demo/showcase.html` với dữ liệu bịa (10 dự án, 46 cuộc trò chuyện), đúng tốc độ thật. [Bản MP4](docs/inbox-demo.mp4).

## Vì sao cần

Thanh bên của DSH xếp cuộc trò chuyện theo dự án. Cách đó trả lời được "cuộc trò chuyện kia nằm đâu", nhưng không trả lời "việc gì đang chờ mình". Một phiên đang chờ duyệt, một phiên còn chạy ở dự án khác, một phiên vừa xong lúc bạn đang bận việc khác — nhìn giống hệt nhau cho tới khi bạn mở từng nhóm. Inbox gom chính những cuộc trò chuyện đó theo việc bạn cần làm.

## Tính năng

- **Bốn ô trạng thái**: Cần bạn · Đang chạy · Xong, chưa đọc · Đã xem. Bấm một ô để lọc mọi kiểu xem. Phiên có lượt cuối bị lỗi được tính vào *Cần bạn*, kèm nhãn đỏ `Lỗi`.
- **Bốn kiểu xem**, đổi bằng phím `1`–`4`:
  - **Danh sách**: nhóm theo trạng thái; mỗi dòng có ô chữ cái dự án, nhãn dự án có màu, câu trả lời mới nhất của agent, nhãn trạng thái và thời gian.
  - **Dự án**: mỗi dự án một thẻ, ghi "2 chờ · 1 chạy · 3 mới" và các cuộc trò chuyện gấp nhất; dự án nhiều việc nhất đứng đầu.
  - **Bảng**: trạng thái, dự án, tiêu đề kèm câu trả lời mới nhất, model, lần cập nhật cuối.
  - **Board**: mỗi trạng thái một cột; thẻ có dự án, tiêu đề, câu trả lời, trạng thái và model.
- **Tìm dự án**: bấm `P` rồi gõ tên hoặc chữ cái đầu. `nw` ra `northwind-api`, `bs` ra `billing-service`, `san pham` ra `📦 Sản phẩm` vì không cần gõ dấu. `Enter` chọn kết quả khớp nhất. Quick switch dùng cùng cách tìm này.
- **Thu gọn / mở rộng**: bấm tiêu đề nhóm, thẻ dự án hoặc cột board để gập lại; phím `C` hoặc nút **Thu gọn hết** gập mọi nhóm trong kiểu xem đang mở. Trình duyệt nhớ lựa chọn này.
- **Điện thoại**: 4 ô trạng thái gọn trên một hàng, mỗi cuộc trò chuyện một dòng với trạng thái là biểu tượng, bảng cuộn ngang, board xếp các cột chồng lên nhau.
- **Tìm toàn văn**: bấm `/` để lọc theo tiêu đề, dự án hoặc câu trả lời mới nhất của agent.
- **Bàn phím**: `J`/`K` chọn dòng, `Enter` mở, `E` lưu trữ, `C` thu gọn, `Esc` đóng; `⌘I` trên Desktop (`⌘⌥I` trên Web) mở và đóng trang.
- **Khung chi tiết** (`J`/`K`): yêu cầu cuối, câu trả lời cuối của agent dạng Markdown, nút `Duyệt` / `Từ chối` khi agent đang xin quyền chạy lệnh, và ô **Tiếp tục** để gửi thêm việc vào cuộc trò chuyện mà không cần mở nó.
- **+ Việc mới**: nhập yêu cầu, chọn dự án và agent; mở cuộc trò chuyện mới với yêu cầu đã điền sẵn.
- **Quick switch** (`⌘K` / `Ctrl+K`, hoặc nút ở chân thanh bên): nhảy tới bất kỳ cuộc trò chuyện nào; bấm chip dự án để thu hẹp. Trên điện thoại nó chiếm cả màn hình.
- Màu lấy theo theme của DSH nên sáng, tối hay theme riêng đều hợp. Chữ có tiếng Anh, tiếng Việt, tiếng Trung, theo ngôn ngữ của app.

Phiên của agent con và phiên trống chưa gõ gì không hiện trong Inbox: phiên con thuộc về cuộc trò chuyện cha, phiên trống không có gì mới.

## Cài đặt

Cần bản DeepSeek Harness có profile bundle (đã thử trên `0.2.1`).

```sh
git clone https://github.com/diginno-net/dsh-session-inbox.git
cd dsh-session-inbox
npm install
npm run build
dsh plugin --profile desktop add link:$(pwd)
```

Gói có sẵn `cordis.patch.yml` để thêm mục `session-inbox`; lệnh `plugin add` cũng thêm gói vào danh sách bundle của profile. Tải lại cửa sổ (`⌘R`) là thấy trang. Route phía Host (mục dưới) cần khởi động lại app (thoát hẳn rồi mở lại) sau khi cài hoặc sau khi sửa `src/host.js`; trước đó trang vẫn chạy nhưng chỉ có tiêu đề và trạng thái.

Gỡ:

```sh
dsh plugin --profile desktop remove dsh-session-inbox
```

## Cách hoạt động

Trang đọc các hook chuẩn mà app đã có: `useSessions`, `useSessionStatus`, `useWorkspaces`. Câu trả lời mới nhất của agent, cờ lỗi, các bước, preset agent và model không có trong các hook đó, nên phía Host mở một route chỉ đọc:

```
GET /api/session-inbox.details?id=<session>&v=<updatedAt>[&id=…&v=…]   →  { items: { <id>: details }, ready }
```

Route đọc log từng phiên (`foldDetails` trong `src/inbox/details.js`), nhớ kết quả theo `updatedAt` trình duyệt gửi lên, đọc tối đa 4 log cùng lúc và trả tối đa 60 phiên mỗi lần gọi. Route nằm sau lớp đăng nhập của app. Phiên đang chạy được đọc lại tối đa mỗi 2,5 giây; phiên khác chỉ đọc lại khi `updatedAt` đổi.

Lưu ý:

- Đồng hồ "Đang chạy 3 phút" bắt đầu khi trang thấy phiên bắt đầu chạy. DSH chỉ ghi lần thay đổi cuối, không ghi lúc lượt chạy hiện tại bắt đầu, nên phiên đã chạy từ trước khi mở trang chỉ hiện `Đang chạy`, không có thời gian.
- Không lưu trữ được phiên đang chạy; dòng đó báo lý do ngay tại chỗ.
- Nhóm dài được gập sau nút **Xem thêm**, để một năm hội thoại không vẽ hàng trăm dòng một lúc.

## Phát triển

```sh
npm run build   # esbuild → lib/client.js và lib/host.js
npm test        # node --test: luật gom nhóm, tìm dự án, đọc log phía Host, render thử trang đã build
```

- `src/inbox/model.js`: luật gom nhóm và tìm kiếm, viết dạng hàm thuần.
- `src/inbox/details.js`: phần đọc log phiên cho route Host.
- `src/client.jsx`: trang, Quick switch và phần đăng ký vào giao diện.
- `demo/showcase.html`: chạy trang offline với dữ liệu bịa. Mở server ở thư mục chứa repo này (`cd .. && python3 -m http.server 8766`) rồi vào `http://127.0.0.1:8766/dsh-session-inbox/demo/showcase.html`. `demo/record-gif.mjs` quay GIF demo từ trang này.
- `demo/mockup.html`: mockup cũ của các chế độ thanh bên; một file, mở thẳng bằng `file://`.

Mọi ảnh và video trong repo đều dùng dữ liệu bịa; không có cuộc trò chuyện, đường dẫn hay tên khách hàng thật nào.

## Giấy phép

MIT
