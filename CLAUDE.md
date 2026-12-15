# Quy tắc dự án Scope Checker

Kế hoạch chi tiết: [docs/plan.md](docs/plan.md). Luôn đọc file này trước khi bắt đầu một bước.

## 1. Ngôn ngữ giao diện
- Giao diện mặc định là **tiếng Việt**. Thanh trên cùng có nút **VI / EN** để chuyển sang tiếng Anh, app nhớ lựa chọn của người dùng.
- **Mọi chữ hiển thị trên giao diện phải nằm trong file ngôn ngữ**, không viết thẳng vào code. Quy tắc này áp dụng cho nút, tiêu đề, thông báo lỗi, chữ gợi ý trong ô nhập và nhãn phân loại.
  - File ngôn ngữ: `messages/vi.json` và `messages/en.json`.
  - Thêm chữ mới thì phải thêm vào **cả hai file**, cùng một khóa (key).
  - Ngoại lệ duy nhất: phần giải thích do AI tạo ra, vì phần này luôn bằng tiếng Việt (xem docs/plan.md).

## 2. Giao tiếp với chủ dự án
- Chủ dự án không rành kỹ thuật, nên giải thích bằng **lời đơn giản bằng tiếng Việt** và tránh thuật ngữ. Nếu phải dùng thuật ngữ thì giải thích ngay bên cạnh.
- **Trước mỗi thay đổi lớn**, nói rõ sắp làm gì, vì sao, và ảnh hưởng gì đến app, rồi mới làm. Thay đổi lớn gồm: thêm hoặc sửa bảng dữ liệu, thay đổi phân quyền, cài thêm thư viện, đổi cách đăng nhập, đổi nhà cung cấp AI, xóa dữ liệu.

## 3. Bảo mật: key và mật khẩu
- **Không bao giờ** đưa key, mật khẩu hay token vào code, vào file được lưu lên GitHub, vào tin nhắn commit, hoặc in ra màn hình hay log.
- Key chỉ để trong biến môi trường: file `.env.local` trên máy (đã khai báo trong `.gitignore`) và phần Environment Variables trên Vercel. Trong code chỉ ghi **tên** biến, ví dụ `GEMINI_API_KEY`.
- Cần key thì hướng dẫn chủ dự án tự dán vào đúng chỗ. Không yêu cầu dán key vào khung chat.
- Key của AI và key quản trị của Supabase (service role) chỉ dùng ở phía máy chủ. Không bao giờ gửi xuống trình duyệt.
- Khi kiểm tra key đã được cài hay chưa, chỉ báo "đã có" hoặc "chưa có", không in giá trị.

## 4. Cách làm việc: từng bước nhỏ
- Làm **đúng thứ tự các bước trong docs/plan.md** (mục 7), **mỗi lần chỉ một bước**.
- Xong mỗi bước:
  1. Tự kiểm tra trước (chạy thử, build không lỗi).
  2. Tóm tắt bằng lời đơn giản: đã làm gì, và bạn kiểm tra thế nào, lấy theo cột "Bạn kiểm tra thế nào" trong plan.
  3. **Dừng lại, chờ chủ dự án xác nhận "OK"** rồi mới sang bước sau.
- Không tự làm trước tính năng của bước sau hay của giai đoạn 2.
- Nếu phát hiện kế hoạch cần sửa thì hỏi trước, được đồng ý mới cập nhật docs/plan.md.
