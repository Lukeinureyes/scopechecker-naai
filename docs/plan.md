# Kế hoạch app "Scope Checker" — chặn việc phát sinh làm miễn phí

## 1. Bối cảnh & mục tiêu
- **Vấn đề:** nhóm dịch vụ 3–5 người nhận yêu cầu qua Zalo/Messenger rồi làm luôn. Khách nhờ "sửa thêm chút xíu" liên tục, khối lượng phình ra mà không thu thêm tiền, thành viên quá tải.
- **Cách giải:** thành viên dán tin nhắn của khách vào app. AI so tin nhắn với danh sách hạng mục đã chốt, rồi xếp từng yêu cầu vào một trong bốn loại: miễn phí, phát sinh cần báo giá, mập mờ, hoặc vượt số lần sửa. Trưởng nhóm duyệt quyết định cuối.
- **Vì sao không dùng Excel:** Excel kèm hỏi AI thủ công vẫn làm được, nhưng phải copy dán nhiều bước nên dễ bị bỏ qua. Ai cũng sửa được phạm vi đã chốt, và khó giữ lịch sử làm bằng chứng. App làm phần này trong một bước bấm, khóa phạm vi lại và ghi nhật ký đầy đủ.
- **Bản đầu chỉ làm phần kiểm tra phạm vi và nhật ký yêu cầu.** Bảng Kanban để giai đoạn sau, tạm thời dùng Trello hoặc công cụ đang có.
- **Công nghệ:** Next.js (khung làm app web), Supabase (kho dữ liệu và đăng nhập), Vercel (đưa app lên mạng), **Gemini API gói miễn phí, model Gemini 4 Hydrogen, mức suy nghĩ Low** (phần AI; ban đầu chọn High, đổi sang Low ngày 16/12/2026). Ý tưởng ban đầu là Claude API, nhưng đã đổi sang Gemini vì muốn dùng miễn phí.

## 2. Các quyết định đã chốt (từ phỏng vấn)
| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Ai dùng app | Chỉ thành viên nhóm. Khách không đăng nhập |
| 2 | Phân quyền | 2 vai: Trưởng nhóm và Thành viên |
| 3 | Nhập phạm vi | Dán chữ (báo giá, hợp đồng, tin chốt việc), AI tách thành hạng mục, trưởng nhóm sửa rồi Chốt |
| 4 | Nhãn phân loại | ✅ Trong phạm vi · 💰 Phát sinh · ⚠️ Mập mờ (cần hỏi lại khách) · 🔁 Vượt số lần sửa |
| 5 | Sau phân loại | AI ước tính giờ và tiền; trưởng nhóm duyệt quyết định |
| 6 | Quy mô | Chỉ một nhóm dùng |
| 7 | Đếm lần sửa | Tự động: khi trưởng nhóm duyệt một yêu cầu sửa là "Làm miễn phí", app cộng 1 |
| 8 | Đơn giá | Theo loại việc (vd: Thiết kế 300k/giờ, Lập trình 400k/giờ) |
| 9 | Thiết bị | Dùng cả máy tính và điện thoại. Mọi màn, kể cả "Kiểm tra tin nhắn", **ưu tiên máy tính**; trên điện thoại vẫn dùng được (các phần tự xếp chồng) |
| 10 | Đăng nhập | Email và mật khẩu (có quên mật khẩu). Không cho tự đăng ký. Có nút **dùng thử bằng tài khoản demo** cho người xem. Không làm mời qua email (tài khoản mới tạo trong Supabase) |
| 11 | Tin nhắn nhiều ý | AI tách thành từng yêu cầu riêng, mỗi yêu cầu được duyệt riêng |
| 12 | Ảnh chụp | Bản đầu chỉ dán chữ |
| 13 | Khách đồng ý trả thêm | Giữ nguyên phạm vi gốc. Việc đã báo giá chỉ nằm trong nhật ký. AI vẫn được xem các việc "Khách đồng ý" như thông tin tham khảo, để không báo phát sinh trùng lần nữa |
| 14 | Ngôn ngữ | Giao diện có nút chuyển tiếng Việt / tiếng Anh. AI luôn giải thích bằng tiếng Việt |
| 15 | AI dùng | Gemini 4 Hydrogen (`gemini-4-hydrogen`), gói miễn phí của Google AI Studio, mức suy nghĩ Low (đổi từ High ngày 16/12/2026). Gói Gemini Plus đang có **không** kèm API; khóa API tạo riêng trong AI Studio |

## 3. Các màn hình
Bản thiết kế bấm thử: https://claude.ai/artifact/STuoTvhMz9oZVGwkCUSbFq

1. **Đăng nhập:** email và mật khẩu, kèm link "Quên mật khẩu". Không có nút đăng ký. Gõ xong bấm **Enter** là đăng nhập, không cần bấm nút; ở màn "Quên mật khẩu", Enter là gửi link.
2. **Đặt mật khẩu:** người được mời bấm link trong email rồi đặt mật khẩu lần đầu. Màn này cũng dùng khi lấy lại mật khẩu. Bấm **Enter** là lưu (khi mật khẩu đã đạt yêu cầu); Enter ở ô thứ nhất khi chưa đạt thì chuyển xuống ô "Nhập lại mật khẩu".
3. **Danh sách dự án (trang chủ):** mỗi dự án hiện tên, khách, trạng thái phạm vi (Nháp / Đã chốt) và số yêu cầu đang chờ duyệt. Nút "Kiểm tra tin nhắn" luôn nổi rõ. Chỉ trưởng nhóm thấy nút "+ Dự án mới".
4. **Chi tiết dự án** có 2 tab:
   - **Phạm vi đã chốt:** danh sách hạng mục, mỗi hạng mục có tên, mô tả và số lần sửa đã dùng (vd "Logo: đã dùng 2/2 lần sửa").
   - **Nhật ký yêu cầu:** mọi yêu cầu của dự án, lọc được theo nhãn và trạng thái. Mỗi dòng hiện tin nhắn gốc, nhãn AI, lý do, giờ và tiền ước tính, trạng thái, người quyết.
5. **Soạn và chốt phạm vi** (chỉ trưởng nhóm): ô dán văn bản, bấm "AI tách hạng mục", ra bảng sửa được (thêm, xóa, sửa dòng, đặt số lần sửa miễn phí cho từng dòng), rồi bấm **Chốt**. Sau khi chốt, phạm vi bị khóa. Muốn sửa thì trưởng nhóm bấm "Mở khóa", app ghi lại ai mở và lúc nào.
6. **Kiểm tra tin nhắn** (màn chính, ưu tiên máy tính): bên trái chọn dự án, dán tin nhắn khách, bấm **Kiểm tra**; bên phải hiện kết quả. Trên điện thoại hai phần xếp chồng lên nhau. App hiện từng yêu cầu được tách ra dưới dạng thẻ, gồm nhãn màu, lý do bằng tiếng Việt, hạng mục liên quan, loại việc, số giờ và số tiền ước tính. Bấm "Lưu vào nhật ký" thì các yêu cầu chuyển sang trạng thái "Chờ duyệt".
7. **Chờ duyệt** (trưởng nhóm làm, thành viên chỉ xem): gom yêu cầu chờ duyệt của mọi dự án. Trưởng nhóm sửa được nhãn, số giờ, loại việc, rồi chọn: Làm miễn phí / Đã báo giá / Cần hỏi lại khách. Với việc đã báo giá, sau đó bấm tiếp: Khách đồng ý / Khách từ chối.
8. **Cài đặt** (chỉ trưởng nhóm):
   - Thành viên: danh sách, thêm bằng email (tài khoản tạo sẵn trong Supabase), đổi tên, đổi vai, khóa tài khoản. Trưởng nhóm đổi được tên mọi người, kể cả mình (16/12/2026). Mời qua email để giai đoạn 2.
   - Loại việc và đơn giá theo giờ.
9. **Pipeline yêu cầu:** theo dõi mọi yêu cầu của mọi dự án theo 5 cột: Chờ duyệt → Cần hỏi lại khách → Đã báo giá → Khách đồng ý → Đã đóng (làm miễn phí hoặc khách từ chối). Mỗi cột ghi số yêu cầu và tổng tiền; lọc được theo dự án; bấm thẻ để xem chi tiết.
   - Trên máy tính: thấy cả 5 cột cùng lúc.
   - Trên điện thoại: mỗi lần một cột, **vuốt ngang** để sang cột khác; có hàng tên cột và nút ‹ › để nhảy cột. Bấm một thẻ thì mở màn duyệt gọn cho điện thoại (trưởng nhóm sửa nhãn, loại việc, số giờ bằng nút − / +, rồi chọn quyết định; thành viên chỉ xem).
10. **Trợ lý chat** (thêm ngày 15/12/2026, chưa có trong bản thiết kế): khung chat để hỏi về dự án bằng tiếng Việt, ví dụ "khách nào phát sinh nhiều nhất tháng này?". AI tự tra dữ liệu rồi trả lời, kèm các bước đã tra. Từ 16/12/2026: không nằm trên thanh trên cùng nữa mà là **nút tròn ở góc dưới bên phải** mọi trang trong app; bấm vào mở khung chat ngay trên trang đang xem (trên điện thoại khung chat phủ cả màn hình). Ẩn ở màn duyệt yêu cầu để không che nút quyết định.
- **Trên mọi màn:** thanh trên cùng có tên người dùng, nút **VI / EN** (app nhớ lựa chọn) và nút đăng xuất.

## 4. Dữ liệu cần lưu (nói đơn giản: các "bảng tính" trong kho dữ liệu)
- **Thành viên:** họ tên, email, vai (Trưởng nhóm / Thành viên), còn hoạt động hay đã khóa. Mật khẩu do Supabase giữ và đã mã hóa, app không thấy được.
- **Loại việc:** tên (vd Thiết kế), đơn giá mỗi giờ (VNĐ).
- **Dự án:** tên, tên khách, ghi chú, trạng thái (Đang làm / Đã xong), văn bản phạm vi gốc mà trưởng nhóm đã dán, thời điểm chốt và người chốt.
- **Hạng mục phạm vi:** thuộc dự án nào, tên, mô tả, số lần sửa miễn phí (để trống nghĩa là không giới hạn), số lần sửa đã dùng, thứ tự hiển thị.
- **Lần kiểm tra:** thuộc dự án nào, tin nhắn gốc đã dán, ai dán, lúc nào, model và mức suy nghĩ đã dùng, tốn bao nhiêu lượng chữ (để theo dõi hạn mức).
- **Yêu cầu:** thuộc lần kiểm tra nào, nội dung yêu cầu, nhãn AI đề xuất, lý do của AI, hạng mục liên quan, có phải "sửa lại" một hạng mục không, loại việc, giờ AI ước tính, giờ chốt, đơn giá, thành tiền, trạng thái, người quyết, thời điểm quyết, ghi chú.
  - Trạng thái đi theo thứ tự: Chờ duyệt → Làm miễn phí / Cần hỏi lại khách / Đã báo giá → (nếu đã báo giá) Khách đồng ý / Khách từ chối.
- **Nhật ký thay đổi:** ai chốt hoặc mở khóa phạm vi, ai đổi quyết định, lúc nào. Đây là bằng chứng khi cần đối chiếu với khách.

**Quy tắc đếm lần sửa:** khi trưởng nhóm duyệt "Làm miễn phí" cho một yêu cầu có đánh dấu "sửa lại hạng mục X", số lần sửa đã dùng của X tự tăng 1. Lần kiểm tra sau, nếu đã dùng hết lượt thì AI gắn nhãn 🔁 Vượt số lần sửa.

## 5. Ai được làm gì
Cập nhật 16/12/2026 (bước 11): có **workspace** và **người phụ trách**. Trưởng nhóm là owner của workspace.

| Việc | Trưởng nhóm (owner) | Thành viên (member) |
|---|---|---|
| Xem khách, dự án, phạm vi, nhật ký | ✅ tất cả | ✅ chỉ khách và dự án mình phụ trách |
| Dán tin nhắn cho AI kiểm tra và lưu nhật ký | ✅ | ✅ cho dự án mình phụ trách |
| Tạo khách, tạo dự án | ✅ | ✅ dự án ở trạng thái Nháp, tự đứng tên phụ trách |
| Đổi tên dự án, đánh dấu đã xong | ✅ | ✅ dự án mình phụ trách |
| Giao người phụ trách khách và dự án | ✅ | ❌ |
| Soạn, chốt, mở khóa phạm vi | ✅ | ❌ |
| Duyệt quyết định (miễn phí, báo giá…), sửa giờ và tiền | ✅ | ❌ (chỉ xem) |
| Thêm thành viên bằng email, khóa, đổi vai | ✅ | ❌ |
| Sửa loại việc và đơn giá | ✅ | ❌ |

- Không có trang tự đăng ký: tài khoản được tạo tay trong Supabase. Người đầu tiên đăng nhập tạo workspace và là trưởng nhóm; người khác phải được trưởng nhóm thêm bằng email mới vào được.
- Phụ trách một khách thì thấy mọi dự án của khách đó. Phụ trách một dự án thì thấy dự án đó và tên khách của nó.
- Trợ lý AI và màn Kiểm tra tin nhắn đọc dữ liệu bằng phiên đăng nhập của người đang dùng, không bao giờ dùng key quản trị, nên chỉ thấy đúng phần người đó được xem.
- 2 tài khoản dùng thử: demo Trưởng nhóm và demo Thành viên. Tài khoản dùng thử không thêm, khóa hay đổi vai được tài khoản thật.

Quyền được kiểm tra ở **kho dữ liệu**, không chỉ bằng cách ẩn nút trên giao diện. Vì vậy dù thành viên có cố tình gọi trực tiếp vào hệ thống thì cũng không sửa được. Supabase gọi cơ chế này là Row Level Security.

## 6. Cách AI hoạt động (giải thích đơn giản)
- Model: **Gemini 4 Hydrogen**, gói miễn phí. Tên model và mức suy nghĩ (low / medium / high / xhigh, mặc định low) là **cài đặt**, không viết cứng trong code. Phần gọi AI được viết gọn ở một chỗ, để sau này muốn đổi sang Gemini trả phí hoặc Claude thì chỉ sửa chỗ đó.
- Khóa bí mật dùng để gọi AI **chỉ nằm trên máy chủ** (Vercel), không bao giờ gửi xuống trình duyệt.
- Mỗi lần kiểm tra, app gửi cho AI: danh sách hạng mục đã chốt (kèm số lần sửa còn lại), danh sách loại việc, các việc "Khách đồng ý" trước đó và tin nhắn mới. AI trả về theo **mẫu cố định** (tách yêu cầu, gắn nhãn, nêu lý do, ước tính giờ). App tự tính tiền bằng giờ nhân đơn giá, không để AI làm phép tính.
- AI được dặn: **nếu không chắc chắn thì chọn ⚠️ Mập mờ, không được đoán là miễn phí**.
- **Giới hạn của gói miễn phí:** có số lượt mỗi phút và mỗi ngày (hết lượt thì phải chờ đến khoảng 14–15 giờ chiều giờ Việt Nam hôm sau mới dùng lại). Số lượt chính xác xem trong AI Studio. Khi hết lượt, app báo rõ "Đã hết lượt AI hôm nay, thử lại sau" chứ không báo lỗi khó hiểu.
- Mức càng cao càng tốn lượng chữ và chạy lâu hơn. Đang dùng Low. Ở bước 9 sẽ so Low với Medium và High trên cùng bộ đề; nếu mức cao hơn đúng hơn rõ rệt thì cân nhắc nâng mức.
- App lưu lại số lượng chữ mỗi lần kiểm tra tốn, để biết lúc nào sắp chạm giới hạn.
- **Riêng tư:** theo trang của Google, nội dung gửi qua gói miễn phí có thể được Google dùng để cải thiện sản phẩm. Nên báo cho nhóm biết, và tránh dán thông tin nhạy cảm như số tài khoản hay CCCD. Muốn tránh hẳn thì chuyển sang gói trả phí.

## 7. Thứ tự làm: từng bước nhỏ, bước nào cũng kiểm tra được
Mỗi bước xong đều đưa lên mạng (Vercel) để bạn tự mở và thử.

**Đổi hướng ngày 15/12/2026:** app là **bản mẫu công khai để giới thiệu**, người xem tự dùng thử. Vì vậy bỏ phần mời qua email (cần dịch vụ gửi email và tên miền riêng), thêm tài khoản demo, và làm phần AI sớm hơn: agent kiểm tra tin nhắn và trợ lý chat. Các bước 0–3 đã xong.

| Bước | Làm gì | Bạn kiểm tra thế nào |
|---|---|---|
| 0 | Tạo tài khoản: GitHub, Supabase, Vercel, Google AI Studio (tạo khóa API miễn phí, **không** gắn thẻ thanh toán). Mình hướng dẫn từng cú bấm | Đăng nhập được cả 4 trang; trong AI Studio thấy khóa API và trang giới hạn lượt của Gemini 4 Hydrogen |
| 1 | Khung app trống, đưa lên Vercel | Mở link thấy trang "Xin chào", trên điện thoại cũng mở được |
| 1b | Giao diện đủ các màn (1–9) theo bản thiết kế trong thư mục `design/`, dùng **dữ liệu giả** tiếng Việt (khoảng 10 khách hàng). Chưa có kho dữ liệu, chưa có AI: bấm "Kiểm tra" hay "AI tách hạng mục" thì hiện kết quả mẫu. Các bước sau thay dần dữ liệu giả bằng dữ liệu thật | Mở app, bấm qua lại hết các màn giống bản thiết kế; bấm EN thì chữ đổi sang tiếng Anh |
| 2 | Thanh trên cùng và nút VI / EN | Bấm EN thì chữ đổi sang tiếng Anh; tải lại trang vẫn giữ lựa chọn |
| 3 | Đăng nhập bằng email và mật khẩu, quên mật khẩu, chặn người chưa đăng nhập. Tài khoản trưởng nhóm đầu tiên tạo tay | Sai mật khẩu thì bị từ chối; đúng thì thấy tên mình; bấm Enter thay cho nút Đăng nhập cũng vào được; ở màn đặt mật khẩu, Enter cũng lưu được; mở link trang trong khi chưa đăng nhập thì bị đẩy về trang đăng nhập; "Quên mật khẩu" gửi được email |
| 4 | Nút **"Dùng thử với tài khoản demo"** trên trang Đăng nhập: người xem bấm là vào, không cần xin tài khoản. Tài khoản demo có vai Trưởng nhóm, nếu ai đổi mật khẩu thì app tự đặt lại. **Không** làm mời qua email | Mở link trong cửa sổ ẩn danh, bấm nút demo là vào được; đăng nhập thường vẫn dùng được |
| 5 | Chuyển dữ liệu (thành viên và vai, loại việc và đơn giá, dự án, hạng mục phạm vi, yêu cầu, nhật ký) vào Supabase, có dữ liệu mẫu tiếng Việt. Phân quyền kiểm tra trong kho dữ liệu (Row Level Security) | Thêm hoặc sửa dữ liệu, tải lại trang vẫn còn; tài khoản thành viên không sửa được phần của trưởng nhóm |
| 6 | AI thật: tách hạng mục từ văn bản phạm vi dán vào (Gemini) | Dán 2–3 báo giá mẫu; AI tách đúng phần lớn hạng mục, sửa được trước khi chốt |
| 7 | **Agent kiểm tra tin nhắn:** AI tự dùng công cụ để tra phạm vi đã chốt, số lần sửa đã dùng, đơn giá, các yêu cầu đã báo giá trước đó, rồi mới phân loại và ước tính tiền. Màn hình hiện từng bước agent đã làm. Lưu vào nhật ký, đếm lần sửa, nhãn 🔁 | Dán tin nhắn mẫu: thấy các bước tra cứu và kết quả 4 nhãn; lưu xong thấy trong Chờ duyệt và Nhật ký |
| 8 | **Trợ lý chat** về dự án: hỏi bằng tiếng Việt, AI tự tra dữ liệu (dự án, yêu cầu, tiền) rồi trả lời | Hỏi "khách nào phát sinh nhiều nhất tháng này?", "tổng tiền đã báo giá?"; câu trả lời khớp dữ liệu |
| 9 | Thử độ chính xác: trang **"Thử độ chính xác"** (chỉ trưởng nhóm) chạy bộ 10 tin nhắn mẫu đã biết đáp án và tự chấm điểm. Chỉ thử mức Low (đổi ngày 16/12/2026: mỗi tin tốn khoảng 2 lượt AI, 20 lượt/ngày chỉ đủ 1 mức/ngày). Kết quả được lưu, hết lượt thì hôm sau chạy tiếp | Đúng từ 80% trở lên, không có tin "phát sinh" nào bị xếp nhầm thành "miễn phí" |
| 10 | Hoàn thiện: README giới thiệu (app làm gì, ảnh chụp, link dùng thử, công nghệ, mục "Cách làm" kể quy trình làm app cùng Claude Code), báo rõ khi hết lượt AI, rà bảo mật key | Mở GitHub thấy trang giới thiệu đầy đủ; xác nhận không có key nào trong code |
| 11 | Workspace và người phụ trách: người đầu tiên đăng nhập tạo workspace (owner); owner thêm thành viên bằng email; mỗi khách và dự án có người phụ trách; thành viên chỉ xem, sửa phần mình phụ trách. Quyền đặt trong kho dữ liệu (Row Level Security). Trợ lý AI dùng quyền người đăng nhập. 2 nút dùng thử: Trưởng nhóm và Thành viên | Đăng nhập bằng 2 tài khoản: thành viên chỉ thấy dự án mình phụ trách, mở thẳng link dự án khác thì không thấy; trưởng nhóm thấy tất cả, giao lại người phụ trách được |

## 8. Giai đoạn 2 (chưa làm, chỉ ghi lại)
- Bảng Kanban hoặc danh sách việc: giao người, hạn chót, kéo thả trạng thái.
- AI soạn sẵn tin trả lời khách để copy gửi.
- Mời thành viên qua email (cần dịch vụ gửi email riêng và tên miền).
- Thống kê theo tháng: tổng phát sinh, tổng đã báo giá, tổng đã thu.
- Dán ảnh chụp màn hình tin nhắn, tải file PDF/Word hợp đồng.

## 9. Lưu ý chi phí và rủi ro
- Supabase và Vercel có gói miễn phí đủ cho nhóm 5 người. Tuy vậy, gói miễn phí của Supabase có thể **tạm ngưng dự án nếu lâu không dùng**, và gói miễn phí của Vercel có giới hạn khi dùng cho mục đích thương mại. Đến bước 0 sẽ kiểm tra lại điều khoản để chọn gói phù hợp.
- AI miễn phí (Gemini 4 Hydrogen) nhưng có giới hạn lượt. **Đã kiểm tra ngày 15/12/2026 trong AI Studio:** gói miễn phí cho 5 lần mỗi phút, 250 nghìn chữ (token) mỗi phút và **20 lần mỗi ngày cho cả nhóm**; số lượt mỗi ngày làm mới lúc nửa đêm giờ California (khoảng 14–15 giờ chiều giờ Việt Nam). Các model Gemini khác trong gói miễn phí đều ghi 0 lượt. Chủ dự án chọn **giữ gói miễn phí để bắt đầu**. Hệ quả: bước 9 cần chia ra 2 ngày; khi hết lượt, app báo rõ "hết lượt AI hôm nay" để người dùng tự phân loại. Nếu nhóm dùng nhiều hơn hạn mức, hoặc cần riêng tư hơn, thì chuyển sang gói trả phí (khoảng 1,5 USD mỗi triệu chữ đưa vào và 7,5 USD mỗi triệu chữ trả ra, theo nguồn bên thứ ba, sẽ kiểm tra lại lúc chuyển).
- Rủi ro lớn nhất là **thói quen**, không phải kỹ thuật: nhóm phải thật sự dán tin nhắn vào trước khi làm. Nên thống nhất quy tắc "chưa kiểm tra thì chưa làm".
