// DỮ LIỆU GIẢ cho bước 1b – chỉ để xem giao diện. Tên khách, dự án, số tiền đều là ví dụ.
// Đây là dữ liệu (như nội dung người dùng nhập), không phải chữ của giao diện,
// nên không nằm trong messages/*.json. Phần "reason" là lời giải thích của AI, luôn bằng tiếng Việt.

import type { CheckResult, Client, Member, Project, Request, WorkType } from "./types";

export const CURRENT_USERS = {
  leader: { name: "Ngọc Lan", initials: "NL", email: "lan@vidu.vn" },
  member: { name: "Minh Quân", initials: "MQ", email: "quan@vidu.vn" },
} as const;

/** Người được mời trong màn Đặt mật khẩu (bản thử) */
export const DEMO_INVITE = { name: "Hải Yến", email: "yen@vidu.vn", invitedBy: "Ngọc Lan" };

export const clients: Client[] = [
  { id: "c1", name: "Anh Tuấn", business: "Quán cà phê Mộc", assigneeId: "m2" },
  { id: "c2", name: "Chị Hà", business: "Tiệm bánh Mây", assigneeId: "m3" },
  { id: "c3", name: "Chị Thảo", business: "Spa Lá", assigneeId: "m1" },
  { id: "c4", name: "Anh Phong", business: "Yoga An", assigneeId: "m2" },
  { id: "c5", name: "Chị Mai", business: "Tiệm hoa Cúc", assigneeId: "m1" },
  { id: "c6", name: "Anh Khoa", business: "Nhà hàng Bếp Quê", assigneeId: "m3" },
  { id: "c7", name: "Chị Linh", business: "Shop thời trang Linh Đan", assigneeId: "m3" },
  { id: "c8", name: "Anh Dũng", business: "Nha khoa Sao Mai", assigneeId: "m2" },
  { id: "c9", name: "Chị Ngân", business: "Anh ngữ Hạt Mầm", assigneeId: "m3" },
  { id: "c10", name: "Anh Bình", business: "Xưởng gỗ Mộc An", assigneeId: "m1" },
];

export const workTypes: WorkType[] = [
  { id: "design", name: "Thiết kế", rate: 300000 },
  { id: "web", name: "Lập trình web", rate: 400000 },
  { id: "content", name: "Viết nội dung", rate: 200000 },
  { id: "ads", name: "Chạy quảng cáo", rate: 250000 },
];

const lockedBy = (at: string) => [{ kind: "lock" as const, at, by: "Ngọc Lan" }];

export const projects: Project[] = [
  {
    id: "p1", name: "Website quán cà phê Mộc", clientId: "c1", assigneeId: "m2", scopeStatus: "locked", done: false, updatedDaysAgo: 0,
    history: lockedBy("02/12/2026 09:15"),
    items: [
      { id: "i1", name: "Thiết kế logo", desc: "3 phương án ban đầu, chọn 1 để hoàn thiện. Bàn giao file in và file dùng trên mạng.", maxRev: 2, usedRev: 2 },
      { id: "i2", name: "Website 5 trang", desc: "Trang chủ, Thực đơn, Giới thiệu, Tin tức, Liên hệ. Hiển thị tốt trên điện thoại.", maxRev: 3, usedRev: 1 },
      { id: "i3", name: "Trang thực đơn có ảnh món", desc: "Tối đa 30 món, ảnh và giá do khách cung cấp.", maxRev: 2, usedRev: 0 },
      { id: "i4", name: "Hỗ trợ truyền thông khai trương", desc: "1 bài đăng giới thiệu quán trên Fanpage.", maxRev: 1, usedRev: 0 },
      { id: "i5", name: "Google Maps và nút gọi điện", desc: "Gắn bản đồ chỉ đường và nút bấm gọi điện ở mọi trang.", maxRev: null, usedRev: 0 },
      { id: "i6", name: "Bàn giao và hướng dẫn", desc: "1 buổi hướng dẫn khách tự cập nhật thực đơn và tin tức.", maxRev: 0, usedRev: 0 },
    ],
  },
  {
    id: "p2", name: "Bộ nhận diện tiệm bánh Mây", clientId: "c2", assigneeId: "m3", scopeStatus: "locked", done: false, updatedDaysAgo: 1,
    history: lockedBy("25/11/2026 14:30"),
    items: [
      { id: "i1", name: "Logo tiệm bánh", desc: "2 phương án, chọn 1 để hoàn thiện.", maxRev: 2, usedRev: 1 },
      { id: "i2", name: "Danh thiếp", desc: "1 mẫu 2 mặt, bàn giao file in.", maxRev: 1, usedRev: 0 },
      { id: "i3", name: "Tem dán hộp bánh", desc: "1 mẫu tem tròn, 2 kích cỡ.", maxRev: 2, usedRev: 0 },
    ],
  },
  {
    id: "p3", name: "Quảng cáo Facebook spa Lá", clientId: "c3", assigneeId: "m1", scopeStatus: "draft", done: false, updatedDaysAgo: 3,
    history: [], items: [],
    rawText:
      "BÁO GIÁ CHẠY QUẢNG CÁO FACEBOOK – SPA LÁ\n1. Lên kế hoạch quảng cáo tháng 1/2027: 1 bản kế hoạch, sửa tối đa 1 lần.\n2. Thiết kế 6 hình quảng cáo khổ vuông, mỗi hình sửa tối đa 2 lần.\n3. Viết nội dung cho 6 quảng cáo.\n4. Chạy và theo dõi quảng cáo trong 30 ngày (tiền quảng cáo khách trả riêng).\n5. Gửi 1 báo cáo kết quả cuối tháng.",
  },
  {
    id: "p4", name: "Landing page khóa học Yoga An", clientId: "c4", assigneeId: "m2", scopeStatus: "locked", done: false, updatedDaysAgo: 3,
    history: lockedBy("20/11/2026 10:00"),
    items: [
      { id: "i1", name: "Trang giới thiệu khóa học", desc: "1 trang dài: giới thiệu, lịch học, học phí, giáo viên.", maxRev: 2, usedRev: 1 },
      { id: "i2", name: "Nội dung giới thiệu khóa học", desc: "Viết nội dung cho các phần của trang.", maxRev: 2, usedRev: 0 },
      { id: "i3", name: "Form đăng ký", desc: "Form gửi thông tin đăng ký về email của khách.", maxRev: 1, usedRev: 0 },
    ],
  },
  {
    id: "p5", name: "Logo tiệm hoa Cúc", clientId: "c5", assigneeId: "m1", scopeStatus: "locked", done: true, updatedDaysAgo: 20,
    history: lockedBy("01/11/2026 08:40"),
    items: [{ id: "i1", name: "Thiết kế logo", desc: "3 phương án, chọn 1 để hoàn thiện.", maxRev: 3, usedRev: 3 }],
  },
  {
    id: "p6", name: "Thực đơn và ảnh món nhà hàng Bếp Quê", clientId: "c6", assigneeId: "m3", scopeStatus: "locked", done: false, updatedDaysAgo: 2,
    history: lockedBy("05/12/2026 16:20"),
    items: [
      { id: "i1", name: "Chụp ảnh món ăn", desc: "1 buổi chụp tại nhà hàng, tối đa 25 món.", maxRev: 0, usedRev: 0 },
      { id: "i2", name: "Thiết kế thực đơn in", desc: "Thực đơn 8 trang khổ A4, tiếng Việt.", maxRev: 2, usedRev: 1 },
    ],
  },
  {
    id: "p7", name: "Quảng cáo shop Linh Đan tháng 12", clientId: "c7", assigneeId: "m3", scopeStatus: "locked", done: false, updatedDaysAgo: 1,
    history: lockedBy("28/11/2026 11:05"),
    items: [
      { id: "i1", name: "Thiết kế 8 hình quảng cáo", desc: "Khổ vuông và khổ dọc cho Facebook, Instagram.", maxRev: 2, usedRev: 2 },
      { id: "i2", name: "Chạy quảng cáo 31 ngày", desc: "Tiền quảng cáo khách trả riêng.", maxRev: null, usedRev: 0 },
      { id: "i3", name: "Báo cáo cuối tháng", desc: "1 báo cáo kết quả.", maxRev: 0, usedRev: 0 },
    ],
  },
  {
    id: "p8", name: "Website nha khoa Sao Mai", clientId: "c8", assigneeId: "m2", scopeStatus: "locked", done: false, updatedDaysAgo: 4,
    history: lockedBy("15/11/2026 09:00"),
    items: [
      { id: "i1", name: "Website 6 trang", desc: "Trang chủ, Dịch vụ, Bác sĩ, Bảng giá, Tin tức, Liên hệ.", maxRev: 3, usedRev: 2 },
      { id: "i2", name: "Nút đặt lịch qua Zalo", desc: "Nút bấm mở Zalo của phòng khám ở mọi trang.", maxRev: 1, usedRev: 0 },
    ],
  },
  {
    id: "p9", name: "Bài đăng Fanpage Anh ngữ Hạt Mầm", clientId: "c9", assigneeId: "m3", scopeStatus: "draft", done: false, updatedDaysAgo: 5,
    history: [], items: [],
    rawText:
      "GÓI NỘI DUNG FANPAGE THÁNG 1/2027 – ANH NGỮ HẠT MẦM\n1. Viết 12 bài đăng (3 bài mỗi tuần), mỗi bài sửa tối đa 1 lần.\n2. Thiết kế 12 hình đi kèm bài đăng.\n3. Lên lịch đăng bài trên Fanpage.",
  },
  {
    id: "p10", name: "Catalogue xưởng gỗ Mộc An", clientId: "c10", assigneeId: "m1", scopeStatus: "locked", done: true, updatedDaysAgo: 34,
    history: lockedBy("20/10/2026 15:30"),
    items: [{ id: "i1", name: "Catalogue 16 trang", desc: "Dàn trang ảnh sản phẩm do khách cung cấp.", maxRev: 2, usedRev: 2 }],
  },
];

export const requests: Request[] = [
  // Website quán cà phê Mộc
  { id: "r1", projectId: "p1", kind: "over", typeId: "design", hours: 2, status: "pending", request: "Đổi màu logo sang xanh rêu", quote: "Em ơi, đổi giúp chị màu logo sang xanh rêu nhé.", reason: "Hạng mục Logo cho 2 lần sửa miễn phí và đã dùng hết 2/2. Lần sửa này cần báo giá.", item: "Thiết kế logo", sentBy: "Minh Quân", daysAgo: 0 },
  { id: "r2", projectId: "p1", kind: "extra", typeId: "web", hours: 6, status: "pending", request: "Thêm trang Tuyển dụng", quote: "Thêm cho chị trang Tuyển dụng…", reason: "Phạm vi đã chốt gồm 5 trang: Trang chủ, Thực đơn, Giới thiệu, Tin tức, Liên hệ. Trang Tuyển dụng không có trong danh sách.", item: "Website 5 trang", sentBy: "Minh Quân", daysAgo: 0 },
  { id: "r3", projectId: "p1", kind: "unclear", typeId: "design", hours: 3, status: "pending", request: "Làm banner Facebook cho ngày khai trương", quote: "…với làm luôn mấy cái banner Facebook cho ngày khai trương nha.", reason: "Hạng mục “Hỗ trợ truyền thông khai trương” chỉ ghi 1 bài đăng Fanpage, không nói rõ có thiết kế banner. Nên hỏi lại khách trước khi làm.", item: "Hỗ trợ truyền thông khai trương", sentBy: "Minh Quân", daysAgo: 0 },
  { id: "r4", projectId: "p1", kind: "in", typeId: "web", hours: 0.5, status: "free", request: "Sửa giờ mở cửa trên trang chủ", quote: "Trang chủ sửa giờ mở cửa thành 7h–22h.", reason: "Thuộc hạng mục Website 5 trang, còn lượt sửa miễn phí.", item: "Website 5 trang", sentBy: "Minh Quân", daysAgo: 1, decidedBy: "Ngọc Lan" },
  { id: "r5", projectId: "p1", kind: "in", typeId: "design", hours: 1, status: "free", request: "Thử thêm bản logo màu nâu", quote: "Logo cho chị thử thêm bản màu nâu nhé.", reason: "Lần sửa logo thứ 2/2, còn trong lượt miễn phí.", item: "Thiết kế logo", sentBy: "Hải Yến", daysAgo: 5, decidedBy: "Ngọc Lan" },
  { id: "r6", projectId: "p1", kind: "extra", typeId: "web", hours: 16, status: "accepted", request: "Thêm chức năng đặt bàn online", quote: "Thêm chức năng đặt bàn online được không em?", reason: "Đặt bàn online không có trong phạm vi website 5 trang.", item: "Website 5 trang", sentBy: "Minh Quân", daysAgo: 7, decidedBy: "Ngọc Lan" },
  { id: "r7", projectId: "p1", kind: "extra", typeId: "web", hours: 12, status: "rejected", request: "Làm thêm bản tiếng Anh cho website", quote: "Làm thêm bản tiếng Anh cho web nha.", reason: "Phạm vi chỉ có bản tiếng Việt.", item: "Website 5 trang", sentBy: "Minh Quân", daysAgo: 10, decidedBy: "Ngọc Lan" },
  { id: "r8", projectId: "p1", kind: "in", typeId: "design", hours: 1, status: "free", request: "Phóng to chữ trong logo", quote: "Chữ trong logo to hơn chút được không em?", reason: "Lần sửa logo thứ 1/2.", item: "Thiết kế logo", sentBy: "Hải Yến", daysAgo: 12, decidedBy: "Ngọc Lan" },
  // Bộ nhận diện tiệm bánh Mây
  { id: "r9", projectId: "p2", kind: "extra", typeId: "design", hours: 3, status: "pending", request: "Thiết kế thêm mẫu túi giấy đựng bánh", quote: "Bên em làm giúp chị luôn mẫu túi giấy in logo nhé, để kịp đặt in tuần sau.", reason: "Phạm vi đã chốt gồm logo, danh thiếp và tem dán hộp bánh. Túi giấy không có trong danh sách.", item: "—", sentBy: "Hải Yến", daysAgo: 0 },
  { id: "r10", projectId: "p2", kind: "extra", typeId: "design", hours: 4, status: "quoted", request: "Thiết kế thêm thẻ tích điểm", quote: "Làm thêm giúp chị cái thẻ tích điểm cho khách quen nha.", reason: "Phạm vi gồm logo, danh thiếp và tem dán hộp bánh. Thẻ tích điểm không có trong danh sách.", item: "—", sentBy: "Hải Yến", daysAgo: 2, decidedBy: "Ngọc Lan" },
  { id: "r11", projectId: "p2", kind: "in", typeId: "design", hours: 1, status: "free", request: "Đổi màu chữ trên logo đậm hơn", quote: "Chữ trên logo cho đậm hơn chút em nhé.", reason: "Lần sửa logo thứ 1/2, còn lượt miễn phí.", item: "Logo tiệm bánh", sentBy: "Hải Yến", daysAgo: 6, decidedBy: "Ngọc Lan" },
  // Landing page Yoga An
  { id: "r12", projectId: "p4", kind: "unclear", typeId: "content", hours: 2, status: "ask", request: "Thêm phần cảm nhận của học viên", quote: "Em thêm giúp anh mấy câu cảm nhận của học viên vào trang nhé.", reason: "Phạm vi có mục “Nội dung giới thiệu khóa học” nhưng không nói có phần cảm nhận học viên, cũng không rõ ai viết. Cần hỏi lại khách.", item: "Nội dung giới thiệu khóa học", sentBy: "Hải Yến", daysAgo: 1, decidedBy: "Ngọc Lan" },
  { id: "r13", projectId: "p4", kind: "extra", typeId: "web", hours: 3, status: "quoted", request: "Gắn form đăng ký vào Google Sheets", quote: "Form đăng ký cho anh đổ về Google Sheets được không em?", reason: "Phạm vi chỉ có form gửi về email. Kết nối Google Sheets là việc thêm.", item: "Form đăng ký", sentBy: "Minh Quân", daysAgo: 3, decidedBy: "Ngọc Lan" },
  // Bếp Quê
  { id: "r14", projectId: "p6", kind: "extra", typeId: "design", hours: 5, status: "accepted", request: "Làm thêm bản thực đơn tiếng Anh", quote: "Làm giúp anh thêm bản thực đơn tiếng Anh cho khách nước ngoài.", reason: "Phạm vi chỉ có thực đơn tiếng Việt.", item: "Thiết kế thực đơn in", sentBy: "Hải Yến", daysAgo: 2, decidedBy: "Ngọc Lan" },
  { id: "r15", projectId: "p6", kind: "in", typeId: "design", hours: 1, status: "free", request: "Đổi giá 3 món trong thực đơn", quote: "Sửa giúp anh giá 3 món gà nhé.", reason: "Thuộc hạng mục Thiết kế thực đơn in, còn lượt sửa.", item: "Thiết kế thực đơn in", sentBy: "Minh Quân", daysAgo: 4, decidedBy: "Ngọc Lan" },
  // Linh Đan
  { id: "r16", projectId: "p7", kind: "over", typeId: "design", hours: 1.5, status: "quoted", request: "Đổi màu nền 8 hình quảng cáo", quote: "Đổi hết nền sang màu hồng pastel giúp chị nha.", reason: "Hạng mục 8 hình quảng cáo đã dùng hết 2/2 lần sửa miễn phí.", item: "Thiết kế 8 hình quảng cáo", sentBy: "Minh Quân", daysAgo: 1, decidedBy: "Ngọc Lan" },
  { id: "r17", projectId: "p7", kind: "extra", typeId: "ads", hours: 8, status: "rejected", request: "Chạy thêm quảng cáo TikTok", quote: "Chạy thêm bên TikTok luôn được không em?", reason: "Phạm vi chỉ có Facebook và Instagram.", item: "Chạy quảng cáo 31 ngày", sentBy: "Minh Quân", daysAgo: 6, decidedBy: "Ngọc Lan" },
  // Sao Mai
  { id: "r18", projectId: "p8", kind: "extra", typeId: "web", hours: 10, status: "accepted", request: "Thêm trang đặt lịch hẹn có chọn giờ", quote: "Anh muốn khách chọn được giờ khám ngay trên web.", reason: "Phạm vi chỉ có nút mở Zalo, không có hệ thống đặt lịch.", item: "Nút đặt lịch qua Zalo", sentBy: "Hải Yến", daysAgo: 4, decidedBy: "Ngọc Lan" },
  { id: "r19", projectId: "p8", kind: "in", typeId: "web", hours: 0.5, status: "free", request: "Cập nhật số điện thoại ở chân trang", quote: "Đổi số điện thoại cuối trang thành số mới giúp anh.", reason: "Thuộc hạng mục Website 6 trang, còn lượt sửa.", item: "Website 6 trang", sentBy: "Minh Quân", daysAgo: 8, decidedBy: "Ngọc Lan" },
];

export const members: Member[] = [
  { id: "m1", name: "Ngọc Lan", email: "lan@vidu.vn", role: "leader", status: "active" },
  { id: "m2", name: "Minh Quân", email: "quan@vidu.vn", role: "member", status: "active" },
  { id: "m3", name: "Hải Yến", email: "yen@vidu.vn", role: "member", status: "active" },
  { id: "m4", name: "Đức Anh", email: "ducanh@vidu.vn", role: "member", status: "locked" },
];

/** Tin nhắn mẫu điền sẵn ở màn Kiểm tra tin nhắn */
export const SAMPLE_MESSAGE =
  "Em ơi, đổi giúp chị màu logo sang xanh rêu nhé. Trang chủ sửa giờ mở cửa thành 7h–22h.\nThêm cho chị trang Tuyển dụng, với làm luôn mấy cái banner Facebook cho ngày khai trương nha.";

/**
 * GIẢ LẬP AI phân loại tin nhắn: chỉ dùng khi chạy thử trên máy mà chưa có key AI (bản thật dùng agent ở src/lib/ai/check.ts).
 * Với dự án quán cà phê Mộc trả về đúng 4 yêu cầu trong bản thiết kế;
 * dự án khác trả về một kết quả mẫu dựa trên câu đầu của tin nhắn.
 */
export function fakeCheck(projectId: string, message: string, project?: Project): CheckResult[] {
  if (projectId === "p1") {
    return [
      { kind: "over", typeId: "design", hours: 2, request: "Đổi màu logo sang xanh rêu", quote: "Em ơi, đổi giúp chị màu logo sang xanh rêu nhé.", reason: "Hạng mục Logo cho 2 lần sửa miễn phí và đã dùng hết 2/2. Lần sửa này cần báo giá.", item: "Thiết kế logo (đã dùng 2/2 lần sửa)" },
      { kind: "in", typeId: "web", hours: 0.5, request: "Sửa giờ mở cửa trên trang chủ thành 7h–22h", quote: "Trang chủ sửa giờ mở cửa thành 7h–22h.", reason: "Thuộc hạng mục Website 5 trang, còn 2 lần sửa miễn phí (đã dùng 1/3).", item: "Website 5 trang" },
      { kind: "extra", typeId: "web", hours: 6, request: "Thêm trang Tuyển dụng", quote: "Thêm cho chị trang Tuyển dụng", reason: "Phạm vi đã chốt gồm 5 trang: Trang chủ, Thực đơn, Giới thiệu, Tin tức, Liên hệ. Trang Tuyển dụng không có trong danh sách.", item: "Website 5 trang" },
      { kind: "unclear", typeId: "design", hours: 3, request: "Làm banner Facebook cho ngày khai trương", quote: "…với làm luôn mấy cái banner Facebook cho ngày khai trương nha.", reason: "Hạng mục “Hỗ trợ truyền thông khai trương” chỉ ghi 1 bài đăng Fanpage, không nói rõ có thiết kế banner. Nên hỏi lại khách trước khi làm.", item: "Hỗ trợ truyền thông khai trương" },
    ];
  }
  const first = message.split(/[.\n!?]/).map((s) => s.trim()).filter(Boolean)[0] || message.trim();
  const item = project?.items[0]?.name ?? "—";
  return [
    { kind: "unclear", typeId: "design", hours: 2, request: first.slice(0, 80), quote: first, reason: `Bản thử: chưa có AI thật nên đây là kết quả mẫu. Khi có AI, yêu cầu này sẽ được so với hạng mục “${item}” và các hạng mục khác của dự án.`, item },
  ];
}

/** GIẢ LẬP AI tách hạng mục: chỉ dùng khi chạy thử trên máy mà chưa có key AI (bản thật ở src/lib/ai/scope.ts). */
export function fakeSplitScope(raw: string): { name: string; desc: string; maxRev: number | null }[] {
  const lines = raw.split("\n").map((l) => l.trim()).filter((l) => /^\d+[.)]/.test(l));
  if (lines.length === 0) return [{ name: raw.trim().slice(0, 60) || "Hạng mục 1", desc: "", maxRev: null }];
  return lines.map((l) => {
    const text = l.replace(/^\d+[.)]\s*/, "");
    const m = text.match(/sửa tối đa (\d+) lần/);
    const [name, ...rest] = text.split(/[:,(]/);
    return { name: name.trim(), desc: rest.join(",").replace(/\)$/, "").trim() || text, maxRev: m ? Number(m[1]) : null };
  });
}
