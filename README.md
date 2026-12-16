# Scope Checker

**Một ứng dụng web có trợ lý AI. Nó giúp các nhóm làm dịch vụ nhỏ không bị khách nhờ làm thêm việc miễn phí.**

Bạn dán tin nhắn của khách vào app. AI so tin nhắn với những việc đã thỏa thuận với khách, rồi cho biết từng việc khách nhờ là **được làm miễn phí** hay **phải tính thêm tiền**, kèm số giờ làm và số tiền ước tính.

> **English summary:** A web app with an AI agent that helps small service teams (design, web, marketing agencies) stop unpaid scope creep. Staff paste a client's message; a tool-calling agent looks up the agreed scope, used revisions and hourly rates, then labels each request (in scope / extra / unclear / over revision limit) with estimated hours and cost. The team lead then decides: do it for free, or send a quote. Includes role-based access enforced in the database, a request pipeline, an in-app chat assistant and an auto-scored accuracy test. Built end to end with Claude Code. Next.js · Supabase · Gemini API · Vercel. UI in Vietnamese and English. **Live demo:** https://scopechecker-naai.vercel.app (click "Try as Owner" or "Try as Member").

---

## Dùng thử ngay (khoảng 2 phút, không cần đăng ký)

1. Mở **https://scopechecker-naai.vercel.app** trên máy tính hoặc điện thoại.
2. Ở trang đăng nhập, bấm **"Dùng thử vai Trưởng nhóm"**. Bạn vào app ngay, không cần email hay mật khẩu.
3. Thử 3 việc:
   - Bấm **Kiểm tra tin nhắn** ở thanh trên cùng. Ô tin nhắn đã có sẵn một tin mẫu của khách. Bấm **Kiểm tra** và chờ khoảng 20–60 giây để xem AI chia tin nhắn thành từng việc.
   - Bấm **Chờ duyệt** để đóng vai trưởng nhóm, quyết định việc nào làm miễn phí, việc nào báo giá.
   - Bấm **nút tròn màu xanh** ở góc dưới bên phải, hỏi thử: *"Khách nào phát sinh nhiều nhất tháng này?"*
4. Muốn xem một nhân viên thấy gì: bấm **Đăng xuất**, rồi bấm **"Dùng thử vai Thành viên"**. Bạn sẽ chỉ thấy 3 dự án mà người đó phụ trách.

**Lưu ý:**
- Mọi khách hàng và dự án trong app đều là **dữ liệu mẫu**, không phải khách thật.
- Mọi người dùng thử chung một bộ dữ liệu, nên bạn có thể thấy thay đổi của người khác.
- AI dùng gói miễn phí nên mỗi ngày chỉ có khoảng 20 lượt cho tất cả mọi người. Nếu app báo *"Hết lượt AI hôm nay"* thì app không hỏng, hãy quay lại vào ngày hôm sau.

---

## App giải quyết vấn đề gì?

Hãy hình dung một nhóm 3–5 người nhận làm website, thiết kế hoặc chạy quảng cáo cho khách. Lúc ký hợp đồng, hai bên đã thống nhất: *làm logo, sửa tối đa 2 lần; làm website 5 trang*.

Rồi khách bắt đầu nhắn Zalo:

> "Em đổi màu logo sang xanh lá nhé, thêm giúp chị trang Tuyển dụng, làm luôn cái banner Facebook nha."

Nghe thì nhỏ, nhưng thật ra cả 3 việc đều **nằm ngoài thỏa thuận**:
- logo đã sửa đủ 2 lần;
- trang Tuyển dụng là trang thứ 6;
- banner Facebook chưa từng được nhắc tới.

Vì ngại, nhóm thường làm luôn mà không thu thêm tiền. Việc cứ thế phình ra, mọi người quá tải.

**Scope Checker biến việc này thành 3 bước rõ ràng:**

```
1. Dán tin nhắn của khách  →  2. AI so với thỏa thuận  →  3. Trưởng nhóm quyết định
                                  và phân loại từng việc      làm miễn phí hay báo giá
```

## AI phân loại mỗi việc thành 4 nhóm

| Nhãn | Nghĩa là | Nên làm gì |
|---|---|---|
| ✓ **Trong phạm vi** | Việc này đã có trong thỏa thuận | Làm bình thường, không tính thêm |
| ₫ **Phát sinh** | Việc mới, không có trong thỏa thuận | Báo giá cho khách trước khi làm |
| ? **Mập mờ** | Chưa rõ khách muốn gì | Hỏi lại khách cho rõ |
| ↻ **Vượt số lần sửa** | Đã dùng hết số lần sửa miễn phí | Báo giá phần sửa thêm |

Với mỗi việc, AI ghi **lý do** bằng tiếng Việt, **việc đó thuộc hạng mục nào** trong thỏa thuận, **ước tính mấy giờ làm** và **bao nhiêu tiền** (số giờ × đơn giá của nhóm).

AI chỉ **gợi ý**. Người quyết định cuối cùng luôn là trưởng nhóm.

## Các màn hình chính

| | |
|---|---|
| ![Danh sách dự án](docs/screenshots/du-an.png) | **Danh sách dự án.** Mỗi dự án ghi tên khách, người phụ trách, đã chốt thỏa thuận hay chưa, và có bao nhiêu việc đang chờ duyệt. |
| ![Kiểm tra tin nhắn](docs/screenshots/kiem-tra-tin-nhan.png) | **Kiểm tra tin nhắn.** Dán tin nhắn của khách và bấm Kiểm tra. AI tự tra lại thỏa thuận, đơn giá và các yêu cầu cũ, rồi trả về từng việc kèm nhãn, lý do, số giờ và số tiền. Màn hình cũng ghi AI đã tra những gì. |
| ![Chờ duyệt](docs/screenshots/cho-duyet.png) | **Chờ duyệt.** Trưởng nhóm xem lại, sửa nếu AI đoán chưa đúng, rồi chọn *Làm miễn phí*, *Đã báo giá* hoặc *Cần hỏi lại khách*. Khi chọn làm miễn phí một lần sửa, app tự trừ vào số lần sửa còn lại. |
| ![Pipeline](docs/screenshots/pipeline.png) | **Pipeline.** Bảng theo dõi mỗi việc đang ở đâu: chờ duyệt → đã báo giá → khách đồng ý hoặc từ chối. Có tổng số tiền đang chờ khách trả lời và số tiền sẽ thu thêm. |
| ![Trợ lý](docs/screenshots/tro-ly.png) | **Trợ lý chat.** Nút tròn ở góc màn hình. Hỏi bằng tiếng Việt về dự án và tiền. Các con số do app tự tính từ dữ liệu thật, AI chỉ diễn đạt lại, nên không bịa số. |

**Các chức năng khác:**
- **Chốt thỏa thuận (phạm vi):** dán báo giá hoặc hợp đồng vào app, AI tự tách thành danh sách hạng mục, kèm số lần sửa miễn phí của từng hạng mục. Trưởng nhóm sửa lại rồi bấm **Chốt**. Sau khi chốt, danh sách bị khóa. Muốn sửa phải mở khóa, và app ghi lại ai mở, lúc nào.
- **Tiếng Việt và tiếng Anh:** bấm **VI / EN** ở góc trên để đổi ngôn ngữ. App nhớ lựa chọn của bạn.
- **Dùng tốt trên điện thoại:** bảng Pipeline hiện từng cột, vuốt ngang để chuyển cột.

<p>
  <img src="docs/screenshots/dien-thoai-pipeline.png" alt="Pipeline trên điện thoại" width="260">
  <img src="docs/screenshots/dien-thoai-duyet.png" alt="Duyệt yêu cầu trên điện thoại" width="260">
</p>

_Ảnh chụp dùng dữ liệu mẫu. Ảnh "Kiểm tra tin nhắn" và "Trợ lý" được chụp với một AI giả lập để minh họa giao diện. Trên app thật, câu trả lời do AI Gemini của Google tạo ra._

## Ai được làm gì?

Mỗi nhóm có một **workspace** (không gian làm việc chung). Trong đó có 2 vai:

| Việc | Trưởng nhóm | Thành viên |
|---|:---:|:---:|
| Xem khách và dự án | Tất cả | Chỉ phần mình phụ trách |
| Dán tin nhắn cho AI kiểm tra | ✓ | ✓ (dự án của mình) |
| Tạo khách, dự án mới | ✓ | ✓ (tự thành người phụ trách) |
| Đổi tên dự án, đánh dấu dự án đã xong | ✓ | ✓ (dự án của mình) |
| Giao người phụ trách | ✓ | |
| Chốt hoặc mở khóa thỏa thuận | ✓ | |
| Quyết định làm miễn phí hay báo giá | ✓ | |
| Sửa đơn giá, thêm, đổi tên, khóa thành viên | ✓ | |

- Người đầu tiên đăng nhập sẽ tạo workspace và trở thành trưởng nhóm.
- App **không có trang tự đăng ký**. Tài khoản do trưởng nhóm tạo, rồi thêm vào workspace bằng email.
- Những giới hạn trên được kiểm tra ngay trong kho dữ liệu, không chỉ ẩn nút trên màn hình. Vì vậy dù cố tình, một thành viên cũng không xem được dự án của người khác.

## Giải thích vài từ trong app

| Từ | Nghĩa |
|---|---|
| **Phạm vi** | Danh sách những việc đã thỏa thuận làm cho khách, thường lấy từ báo giá hoặc hợp đồng |
| **Phát sinh** | Việc khách nhờ thêm, không có trong phạm vi |
| **Chốt phạm vi** | Khóa danh sách đã thỏa thuận để làm mốc so sánh |
| **Workspace** | Không gian làm việc chung của cả nhóm |
| **Người phụ trách** | Người trong nhóm lo một khách hoặc một dự án |
| **AI agent** | AI có thể tự tra cứu thông tin (thỏa thuận, đơn giá, việc cũ) trước khi trả lời, thay vì chỉ đoán |
| **Lượt AI** | Mỗi lần app hỏi AI. Gói miễn phí có khoảng 20 lượt mỗi ngày |

---

## Cách làm ra app này

App được làm từ đầu đến cuối **bằng AI** (công cụ Claude Code viết code), theo một quy trình rõ ràng. Mọi tài liệu của quy trình đều được giữ lại trong kho này:

1. **Hỏi cho rõ trước khi làm.** AI hỏi từng câu một: ai dùng app, ai được làm gì, xử lý tin nhắn có nhiều yêu cầu thế nào, đếm lần sửa ra sao. Trước đó cũng có so sánh xem app có thật sự tốt hơn dùng file Excel không.
2. **Viết kế hoạch** ([`docs/plan.md`](docs/plan.md)): gồm các màn hình, dữ liệu cần lưu, ai được làm gì, chi phí, rủi ro, và chia việc thành hơn 10 bước nhỏ. Mỗi bước đều ghi rõ cách kiểm tra.
3. **Thiết kế giao diện trước** ([`design/`](design/)): bản mẫu bấm thử được trên máy tính và điện thoại, được góp ý và sửa trước khi làm thật.
4. **Đặt quy tắc cho AI** ([`CLAUDE.md`](CLAUDE.md)):
   - làm từng bước nhỏ, dừng lại để kiểm tra;
   - không bao giờ để mật khẩu hay key trong code;
   - mọi chữ trên giao diện nằm trong file ngôn ngữ;
   - giải thích trước mỗi thay đổi lớn.
5. **Làm và kiểm tra từng bước.** Mỗi bước được tự kiểm tra bằng trình duyệt tự động, rồi kiểm tra lại trên link thật, sau đó mới lưu một bản và sang bước sau. Lịch sử lưu (commit) của kho cho thấy từng bước.
6. **Điều chỉnh theo thực tế trong lúc làm**, ví dụ:
   - chuyển sang **gói AI miễn phí của Google Gemini** và thiết kế lại để vừa 20 lượt mỗi ngày;
   - giảm mức suy nghĩ của AI khi thấy trả lời chậm;
   - thêm tự thử lại khi AI báo "máy chủ đang bận";
   - đặt máy chủ ở **Singapore** khi thấy chuyển trang trên điện thoại chậm;
   - chuyển trợ lý chat thành nút tròn nổi theo góp ý về giao diện;
   - nút Lưu đổi màu rõ ràng, và chỉ lưu khi người dùng bấm.

**Công cụ đã dùng:** Claude Code, Claude (thiết kế giao diện mẫu), GitHub (lưu code), Vercel (đưa app lên mạng), Supabase (lưu dữ liệu và đăng nhập), Google AI Studio (lấy key AI).

---

## Dành cho người làm kỹ thuật

### Công nghệ

| Phần | Công nghệ |
|---|---|
| Giao diện và máy chủ | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Đa ngôn ngữ | next-intl. Mọi chữ trên giao diện nằm trong `messages/vi.json` và `messages/en.json` |
| Dữ liệu và đăng nhập | Supabase: Postgres, Auth (email và mật khẩu), Row Level Security |
| AI | Gemini API qua thư viện `@google/genai`: function calling, structured output |
| Triển khai | GitHub và Vercel (máy chủ ở Singapore, cùng khu vực với Supabase) |

### Phần AI

**1. Agent kiểm tra tin nhắn** (`src/lib/ai/check.ts`)
- 3 công cụ tra cứu:
  - `get_locked_scope`: phạm vi và số lần sửa đã dùng;
  - `get_rates`: đơn giá theo loại việc;
  - `find_past_requests`: yêu cầu cũ và cách đã xử lý.
- Agent nộp kết quả qua công cụ `submit_results`, theo khuôn JSON cố định.
- Lượt đầu gọi cả 3 công cụ **cùng lúc**, nên mỗi lần kiểm tra chỉ tốn khoảng 2 lượt AI.
- Kết quả được kiểm tra lại trước khi dùng:
  - nhãn lạ thì chuyển thành "mập mờ";
  - số giờ được giới hạn trong khoảng hợp lý;
  - tên hạng mục phải khớp với phạm vi đã chốt.
- Tin nhắn của khách chỉ được coi là dữ liệu. AI được dặn không làm theo chỉ dẫn nào nằm trong tin nhắn (chống prompt injection).

**2. Tách hạng mục phạm vi** (`src/lib/ai/scope.ts`): AI trả về JSON theo khuôn định sẵn (tên, mô tả, số lần sửa miễn phí). Nó không bịa hạng mục và bỏ qua phần giá tiền, điều khoản thanh toán.

**3. Trợ lý chat** (`src/lib/ai/assistant.ts`): 4 công cụ tra dữ liệu (danh sách dự án, chi tiết dự án, tổng hợp yêu cầu và tiền theo thời gian, danh sách yêu cầu). Mọi phép đếm và phép cộng tiền do code làm. AI chỉ chọn công cụ và diễn đạt câu trả lời.

**4. Chạy ổn định trong gói miễn phí** (`src/lib/ai/gemini.ts`)
- Gói miễn phí giới hạn 5 lượt mỗi phút và 20 lượt mỗi ngày.
- Khi máy chủ AI quá tải (lỗi 5xx), app tự thử lại. Khi hết lượt trong ngày (lỗi 429), app không thử lại.
- Lỗi được hiện bằng lời dễ hiểu, kèm mã lỗi ngắn.
- Tên model và mức suy nghĩ đọc từ biến môi trường.

### Đánh giá độ chính xác

App có trang **Thử độ chính xác** (chỉ trưởng nhóm, mở từ Cài đặt), gồm 10 tin nhắn mẫu với 12 yêu cầu đã biết đáp án.
- Agent chạy trên một bản cố định của dữ liệu mẫu, nên kết quả so sánh được giữa các lần chạy.
- App tự chấm 3 chỉ số:
  - % yêu cầu đúng nhãn;
  - số tin đúng hoàn toàn;
  - **số việc phải báo giá bị xếp nhầm thành miễn phí**, là lỗi tốn tiền nhất.
- **Mục tiêu:** đúng từ 80% trở lên và không có lỗi xếp nhầm thành miễn phí.

**Kết quả** (Gemini 4 Hydrogen, mức suy nghĩ Low): 5/10 tin đầu tiên đúng 5/5 yêu cầu (100%), không có lỗi xếp nhầm thành miễn phí. 5 tin còn lại sẽ chạy tiếp khi có lượt AI mới. _(Sẽ cập nhật khi chạy đủ 10 tin.)_

### Bảo mật

- **Phân quyền nằm trong kho dữ liệu** (Row Level Security, file `supabase/setup.sql`), không chỉ ẩn nút trên giao diện.
  - Thành viên chỉ đọc được khách, dự án, phạm vi và yêu cầu thuộc phần mình phụ trách.
  - Chỉ trưởng nhóm được giao người phụ trách, chốt phạm vi, duyệt, sửa đơn giá, thêm, đổi tên và khóa thành viên.
  - Tài khoản chưa được thêm vào workspace và người chưa đăng nhập không đọc được bảng nào.
  - Bộ kiểm tra tự động gồm 67 tình huống chạy trên Postgres: đăng nhập bằng từng vai rồi thử đọc và ghi.
- **Trợ lý AI dùng quyền của người đang hỏi.** Agent tra dữ liệu qua phiên đăng nhập của người hỏi, không bao giờ dùng key quản trị.
- **Key chỉ nằm trong biến môi trường**, không có trong code. Key AI, key quản trị Supabase và mật khẩu tài khoản dùng thử chỉ dùng ở máy chủ, không gửi xuống trình duyệt.
- Mỗi lần gọi AI đều kiểm tra người dùng đã đăng nhập và đang hoạt động trong nhóm, để người lạ không dùng hết lượt AI.

### Chạy trên máy

Cần Node.js 20 trở lên.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở http://localhost:3000.
- **Không điền key nào:** app chạy ở chế độ bản thử, với dữ liệu mẫu và kết quả AI mẫu, lưu trên trình duyệt.
- **Chạy đầy đủ:**
  1. Tạo một project Supabase và chạy file `supabase/setup.sql` trong SQL Editor.
  2. Điền các biến trong `.env.local` theo hướng dẫn trong `.env.example`: địa chỉ và key Supabase, key Gemini (lấy ở Google AI Studio), tài khoản dùng thử.
  3. Đăng nhập lần đầu bằng tài khoản của bạn để tạo workspace.
- Kho dữ liệu đã cài từ trước thì chạy thêm các file trong `supabase/updates/`.

### Hướng phát triển

Đã có trong kế hoạch nhưng chưa làm:
- bảng công việc (giao việc, hạn chót);
- AI soạn sẵn tin trả lời khách;
- mời thành viên qua email;
- thống kê theo tháng;
- đọc ảnh chụp tin nhắn và file hợp đồng PDF hoặc Word.
