# Scope Checker

**Ứng dụng web có AI agent giúp nhóm dịch vụ nhỏ chặn "việc làm thêm miễn phí".** Nhân viên dán tin nhắn của khách vào app. Agent tự tra phạm vi đã chốt, số lần sửa đã dùng và đơn giá, rồi tách tin nhắn thành từng yêu cầu: **trong phạm vi**, **phát sinh cần báo giá**, **mập mờ cần hỏi lại** hay **vượt số lần sửa**, kèm số giờ và số tiền ước tính.

> **English summary:** A web app with an AI agent that helps small service teams (design, web, marketing agencies) stop unpaid scope creep. Staff paste a client's message; a tool-calling agent looks up the locked scope, used revisions and hourly rates, then labels each request (in scope / extra / unclear / over revision limit) with estimated hours and cost. Includes a team-lead approval flow, a request pipeline, an in-app chat assistant and an auto-scored accuracy test. Built end to end with Claude Code. Next.js · Supabase · Gemini API · Vercel. UI in Vietnamese and English. **Live demo:** https://scopechecker-naai.vercel.app (click "Try with demo account").

**Dùng thử:** **https://scopechecker-naai.vercel.app**. Bấm **"Dùng thử vai Trưởng nhóm"** hoặc **"Dùng thử vai Thành viên"** ở trang đăng nhập, không cần đăng ký. Thành viên chỉ thấy khách và dự án mình phụ trách. Dữ liệu trong app là dữ liệu mẫu.

---

## Vấn đề

Nhóm làm dịch vụ 3–5 người thường nhận yêu cầu của khách qua Zalo hay Messenger rồi làm luôn. Khách nhờ "sửa thêm chút xíu", "làm luôn cái này" nhiều lần, khối lượng việc phình to mà không thu thêm được tiền. Người trong nhóm cũng ngại nói "phần này phải tính thêm phí".

Scope Checker biến việc đó thành một bước rõ ràng: **dán tin nhắn → AI đối chiếu với phạm vi đã chốt → trưởng nhóm quyết định làm miễn phí hay báo giá**.

## Tính năng chính

| | |
|---|---|
| ![Danh sách dự án](docs/screenshots/du-an.png) | **Danh sách dự án.** Mỗi dự án hiện khách, trạng thái phạm vi (Nháp / Đã chốt) và số yêu cầu đang chờ duyệt. Phạm vi được dán từ báo giá, AI tách thành hạng mục, trưởng nhóm sửa rồi chốt; mỗi hạng mục có số lần sửa miễn phí. |
| ![Kiểm tra tin nhắn](docs/screenshots/kiem-tra-tin-nhan.png) | **Kiểm tra tin nhắn bằng AI agent.** Dán nguyên tin nhắn của khách. Agent tự gọi công cụ tra phạm vi, đơn giá và các yêu cầu cũ, rồi tách thành từng yêu cầu có nhãn, lý do, hạng mục liên quan, số giờ và số tiền. Màn hình hiện từng bước agent đã làm và số lượt AI đã dùng. |
| ![Chờ duyệt](docs/screenshots/cho-duyet.png) | **Trưởng nhóm duyệt.** Sửa nhãn, loại việc và số giờ (tiền tự tính lại), rồi chọn *Làm miễn phí*, *Đã báo giá* hoặc *Cần hỏi lại khách*. Duyệt "làm miễn phí" một yêu cầu sửa thì app tự cộng số lần sửa đã dùng của hạng mục. |
| ![Pipeline](docs/screenshots/pipeline.png) | **Pipeline yêu cầu.** Theo dõi từng yêu cầu từ lúc chờ duyệt, báo giá cho đến khi khách đồng ý, kèm tổng tiền đang chờ khách trả lời và tổng tiền sẽ thu thêm. |
| ![Trợ lý](docs/screenshots/tro-ly.png) | **Trợ lý chat.** Nút tròn ở góc màn hình. Hỏi bằng tiếng Việt, ví dụ "khách nào phát sinh nhiều nhất tháng này?". AI chọn công cụ tra dữ liệu, còn **mọi con số do app tự tính**, nên AI không bịa số liệu. |

Các tính năng khác:
- **Soạn và chốt phạm vi:** dán báo giá hoặc hợp đồng, AI tách thành danh sách hạng mục kèm số lần sửa miễn phí. Trưởng nhóm sửa lại rồi chốt. Sau khi chốt, phạm vi bị khóa; muốn sửa phải mở khóa, và app ghi lại ai mở, lúc nào.
- **Workspace và người phụ trách:** người đầu tiên đăng nhập tạo workspace và làm trưởng nhóm, rồi thêm thành viên bằng email. Mỗi khách và dự án có người phụ trách. Thành viên chỉ xem và sửa phần mình phụ trách; trưởng nhóm thấy tất cả và là người quyết định tiền.
- **Song ngữ Việt / Anh:** app nhớ lựa chọn ngôn ngữ của người dùng.
- **Dùng được trên điện thoại:** pipeline trên điện thoại hiện từng cột, vuốt ngang để chuyển cột.

<p>
  <img src="docs/screenshots/dien-thoai-pipeline.png" alt="Pipeline trên điện thoại" width="260">
  <img src="docs/screenshots/dien-thoai-duyet.png" alt="Duyệt yêu cầu trên điện thoại" width="260">
</p>

_Ảnh chụp dùng dữ liệu mẫu. Ảnh "Kiểm tra tin nhắn" và "Trợ lý" được chụp với một AI giả lập để minh họa giao diện; trên app thật, câu trả lời do Gemini tạo ra._

## Phần AI

**1. Agent kiểm tra tin nhắn** (`src/lib/ai/check.ts`)
- Agent có 3 công cụ tra cứu: `get_locked_scope` (phạm vi và số lần sửa đã dùng), `get_rates` (đơn giá theo loại việc), `find_past_requests` (yêu cầu cũ và cách đã xử lý). Kết quả nộp qua công cụ `submit_results`, theo một khuôn JSON cố định.
- Ở lượt đầu, agent gọi cả 3 công cụ **cùng lúc**, nên mỗi lần kiểm tra chỉ tốn khoảng 2 lượt gọi AI.
- Kết quả của AI được kiểm tra lại trước khi dùng: nhãn lạ thì chuyển thành "mập mờ", số giờ được giới hạn trong khoảng hợp lý, tên hạng mục phải khớp với phạm vi đã chốt.
- Tin nhắn của khách chỉ được coi là dữ liệu: AI được dặn không làm theo chỉ dẫn nào nằm trong tin nhắn (chống prompt injection).

**2. Tách hạng mục phạm vi** (`src/lib/ai/scope.ts`): AI trả về JSON theo khuôn định sẵn (tên, mô tả, số lần sửa miễn phí), không bịa hạng mục, và bỏ qua phần giá tiền và điều khoản thanh toán.

**3. Trợ lý chat** (`src/lib/ai/assistant.ts`)
- Có 4 công cụ tra dữ liệu: danh sách dự án, chi tiết dự án, tổng hợp yêu cầu và tiền theo khoảng thời gian, danh sách yêu cầu.
- Mọi phép đếm và phép cộng tiền do code làm. AI chỉ chọn công cụ và diễn đạt câu trả lời.

**4. Chạy ổn định trong gói miễn phí** (`src/lib/ai/gemini.ts`)
- Gói miễn phí của Gemini chỉ cho 5 lượt mỗi phút và 20 lượt mỗi ngày.
- Khi máy chủ AI quá tải (lỗi 5xx), app tự thử lại. Khi hết lượt trong ngày (lỗi 429), app không thử lại để khỏi tốn thêm lượt.
- Mọi lỗi đều hiện thông báo dễ hiểu, kèm mã lỗi ngắn.
- Tên model và mức suy nghĩ đọc từ biến môi trường, nên đổi được mà không phải sửa code.

## Đánh giá độ chính xác

App có trang **Thử độ chính xác** (chỉ trưởng nhóm, mở từ Cài đặt), gồm 10 tin nhắn mẫu với 12 yêu cầu đã biết đáp án đúng.
- Agent chạy trên một bản cố định của dữ liệu mẫu, nên kết quả so sánh được giữa các lần chạy.
- App tự chấm 3 chỉ số: % yêu cầu đúng nhãn, số tin đúng hoàn toàn, và **số việc phải báo giá bị xếp nhầm thành miễn phí**. Đây là lỗi tốn tiền nhất.
- **Mục tiêu:** đúng từ 80% trở lên và không có lỗi xếp nhầm thành miễn phí.

**Kết quả** (Gemini 4 Hydrogen, mức suy nghĩ Low): 5/10 tin đầu tiên đúng 5/5 yêu cầu (100%), không có lỗi xếp nhầm thành miễn phí. 5 tin còn lại đang chạy tiếp vì đã hết lượt AI miễn phí trong ngày. _(Sẽ cập nhật khi chạy đủ 10 tin.)_

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Giao diện và máy chủ | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Đa ngôn ngữ | next-intl. Mọi chữ trên giao diện nằm trong `messages/vi.json` và `messages/en.json` |
| Dữ liệu và đăng nhập | Supabase: Postgres, Auth (email và mật khẩu), Row Level Security |
| AI | Gemini API qua thư viện `@google/genai`: function calling, structured output |
| Triển khai | GitHub và Vercel (máy chủ ở Singapore, cùng khu vực với Supabase) |

## Bảo mật

- **Phân quyền nằm ngay trong kho dữ liệu** (Row Level Security, file `supabase/setup.sql`), không chỉ ẩn nút trên giao diện:
  - Thành viên chỉ đọc được khách, dự án, phạm vi, yêu cầu của phần mình phụ trách; mở thẳng link dự án khác cũng không thấy.
  - Chỉ trưởng nhóm được giao người phụ trách, chốt phạm vi, duyệt, sửa đơn giá, thêm và khóa thành viên.
  - Không có trang tự đăng ký. Tài khoản chưa được thêm vào workspace và người chưa đăng nhập không đọc được bảng nào.
  - Bộ kiểm tra tự động gồm 54 tình huống chạy trên Postgres (đăng nhập bằng từng vai rồi thử đọc, ghi).
- **Trợ lý AI dùng quyền của người đang đăng nhập:** agent tra dữ liệu qua phiên đăng nhập của người hỏi, không bao giờ dùng key quản trị, nên thành viên hỏi thì AI chỉ thấy phần thành viên đó được xem.
- **Key chỉ nằm trong biến môi trường**, không có trong code. Key AI, key quản trị Supabase và mật khẩu tài khoản demo chỉ dùng ở phía máy chủ, không bao giờ gửi xuống trình duyệt.
- Mỗi lần gọi AI đều kiểm tra người dùng đã đăng nhập và đang hoạt động trong nhóm, để người lạ không dùng hết lượt AI.

## Cách làm

App được làm từ đầu đến cuối bằng **Claude Code** (AI viết code), theo một quy trình có kiểm soát. Các tài liệu của quy trình được giữ lại trong kho:

1. **Làm rõ yêu cầu:** AI phỏng vấn từng câu một: ai dùng app, ai được làm gì, xử lý tin nhắn nhiều yêu cầu thế nào, đếm lần sửa ra sao. Trước khi làm, có so sánh xem app có thật sự hơn dùng file Excel không.
2. **Viết kế hoạch** [`docs/plan.md`](docs/plan.md): các màn hình, dữ liệu cần lưu, phân quyền, chi phí và rủi ro, và lộ trình hơn 10 bước nhỏ. Mỗi bước có cột "kiểm tra thế nào".
3. **Thiết kế trước khi viết code** [`design/`](design/): bản mẫu giao diện bấm thử được cho các màn hình máy tính và điện thoại, được góp ý và sửa trước khi dựng app.
4. **Đặt quy tắc cho AI** [`CLAUDE.md`](CLAUDE.md): làm từng bước nhỏ và dừng lại để kiểm tra, không bao giờ đưa key vào code, mọi chữ giao diện nằm trong file ngôn ngữ, giải thích trước mỗi thay đổi lớn.
5. **Làm và kiểm tra từng bước:**
   - Mỗi bước được tự kiểm tra bằng trình duyệt tự động, chạy với Supabase và Gemini giả lập.
   - Sau đó kiểm tra lại trên link thật, rồi mới lưu một bản (commit) và sang bước sau.
   - Lịch sử commit cho thấy từng bước.
6. **Điều chỉnh theo thực tế trong quá trình làm**, ví dụ:
   - Đổi nhà cung cấp AI từ Claude API sang **gói miễn phí của Gemini**, rồi thiết kế lại để vừa 20 lượt mỗi ngày.
   - Hạ mức suy nghĩ của model từ High xuống **Low** khi thấy trả lời chậm.
   - Thêm tự thử lại và mã lỗi khi gặp lỗi "máy chủ AI đang bận" trên bản thật.
   - Chuyển máy chủ Vercel về **Singapore** khi thấy chuyển trang trên điện thoại chậm 1–2 giây.
   - Chuyển trợ lý chat từ một mục trên thanh menu thành nút tròn nổi theo góp ý về giao diện.

Công cụ đã dùng: Claude Code, Claude (thiết kế giao diện mẫu), GitHub, Vercel, Supabase, Google AI Studio.

## Chạy trên máy

Cần Node.js 20 trở lên.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở http://localhost:3000.
- **Không điền key nào:** app chạy ở chế độ bản thử, với dữ liệu mẫu và kết quả AI mẫu, lưu trên trình duyệt.
- **Chạy đầy đủ:**
  1. Tạo một project Supabase, chạy file `supabase/setup.sql` trong SQL Editor.
  2. Điền các biến trong `.env.local` theo hướng dẫn trong `.env.example`: địa chỉ và key của Supabase, key Gemini lấy ở Google AI Studio, tài khoản demo.

## Hướng phát triển

Những việc đã có trong kế hoạch nhưng chưa làm:
- Bảng công việc (giao người, hạn chót).
- AI soạn sẵn tin trả lời khách.
- Mời thành viên qua email.
- Thống kê theo tháng.
- Đọc ảnh chụp màn hình tin nhắn và file hợp đồng PDF/Word.
