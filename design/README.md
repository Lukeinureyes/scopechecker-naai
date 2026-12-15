# Bản thiết kế giao diện Scope Checker

Bản bấm thử (chỉ chủ dự án xem được): https://claude.ai/artifact/STuoTvhMz9oZVGwkCUSbFq

Thư mục này là bản sao các file của bản thiết kế, để các bước làm app đọc lại khi dựng giao diện thật.
Đây là **hình mẫu**, không phải code của app: khi làm thật, mọi chữ trên giao diện vẫn phải để trong
`messages/vi.json` và `messages/en.json` (xem CLAUDE.md). Tên khách, dự án, số tiền trong các file đều là dữ liệu mẫu.

## File nào là màn nào

| File | Màn hình (theo docs/plan.md mục 3) |
|---|---|
| `Main.dc.html` | 1. Đăng nhập (có "Quên mật khẩu", bấm Enter để đăng nhập) |
| `SetPassword.dc.html` | 2. Đặt mật khẩu (lời mời lần đầu / lấy lại mật khẩu, bấm Enter để lưu) |
| `Home.dc.html` | 3. Danh sách dự án (trang chủ) |
| `Project.dc.html` | 4. Chi tiết dự án: tab Phạm vi đã chốt, tab Nhật ký yêu cầu |
| `Scope.dc.html` | 5. Soạn và chốt phạm vi (Dán → AI tách → sửa bảng → Chốt → Mở khóa) |
| `Check.dc.html` | 6. Kiểm tra tin nhắn (máy tính: trái dán tin, phải kết quả) |
| `Approvals.dc.html` | 7. Chờ duyệt |
| `Settings.dc.html` | 8. Cài đặt: Thành viên, Loại việc & đơn giá |
| `TopBar.dc.html` | Thanh trên cùng dùng chung (tên người dùng, VI / EN, Đăng xuất, menu) |
| `Pipeline.dc.html` | 9. Pipeline yêu cầu trên máy tính (5 cột) — *chưa có trong plan* |
| `PipelinePhone.dc.html` | 10. Pipeline trên điện thoại (một cột một lần, vuốt ngang) và màn duyệt trên điện thoại — *chưa có trong plan* |
| `ApprovePhone.dc.html` | 11. Màn duyệt trên điện thoại mở sẵn (dùng lại `PipelinePhone.dc.html`) |
| `canvas.json` | Vị trí các khung trên trang thiết kế |

Dải vàng "Bản thử – xem như: Trưởng nhóm / Thành viên" trên mỗi màn chỉ có trong bản mẫu, app thật không có.

## Phong cách

- Chữ: **Be Vietnam Pro**. Chữ thường 15–16px, tiêu đề 24–32px. Nút cao ít nhất 44px.
- Màu:
  - nền `#F6F7F9`, thẻ `#FFFFFF`
  - chữ `#16181D`, chữ phụ `#5B6170` / `#3A3F4B`
  - viền `#E3E6EB` / `#C9CED6`
  - màu chính `#1D4ED8`
- 4 nhãn AI, mỗi nhãn có màu, ký hiệu và chữ riêng, không chỉ phân biệt bằng màu:

  | Nhãn | Nền | Chữ |
  |---|---|---|
  | ✓ Trong phạm vi | `#E7F6EC` | `#166534` |
  | ₫ Phát sinh | `#FFF1E6` | `#9A3412` |
  | ? Mập mờ | `#FEF7D7` | `#854D0E` |
  | ↻ Vượt số lần sửa | `#F3E8FF` | `#6B21A8` |
