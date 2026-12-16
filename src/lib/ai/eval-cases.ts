// Bộ tin nhắn mẫu để thử độ chính xác của agent kiểm tra tin nhắn (bước 9).
// Mỗi tin có đáp án đúng (nhãn của từng yêu cầu). Agent chạy trên BẢN CỐ ĐỊNH của dữ liệu mẫu
// (src/lib/mock-data.ts), nên kết quả không bị ảnh hưởng khi ai đó bấm duyệt hay đặt lại dữ liệu.
import type { Kind } from "@/lib/types";

export type EvalCase = {
  id: string;
  projectId: string;
  message: string;
  /** Nhãn đúng của từng yêu cầu trong tin nhắn */
  expected: Kind[];
  /** Vì sao đáp án là như vậy (hiện cho người xem) */
  why: string;
};

export const EVAL_CASES: EvalCase[] = [
  {
    id: "e1",
    projectId: "p1",
    message: "Anh ơi đổi giúp em màu logo sang xanh lá đậm hơn chút nhé.",
    expected: ["over"],
    why: "Thiết kế logo đã dùng 2/2 lần sửa miễn phí.",
  },
  {
    id: "e2",
    projectId: "p1",
    message: "Em muốn thêm một trang Tuyển dụng vào website để đăng tin tìm nhân viên pha chế.",
    expected: ["extra"],
    why: "Website đã chốt 5 trang cố định, không có trang Tuyển dụng.",
  },
  {
    id: "e3",
    projectId: "p1",
    message: "Sửa giúp em số điện thoại ở trang Liên hệ thành 0909 123 456 với ạ.",
    expected: ["in"],
    why: "Sửa nhỏ trên Website 5 trang, mới dùng 1/3 lần sửa.",
  },
  {
    id: "e4",
    projectId: "p1",
    message: "Gắn giúp em bản đồ chỉ đường vào cả trang Giới thiệu luôn nhé.",
    expected: ["in"],
    why: "Hạng mục Google Maps đã chốt: gắn bản đồ ở mọi trang.",
  },
  {
    id: "e5",
    projectId: "p2",
    message: "Logo chị muốn chỉnh lại một chút, cho chữ Mây to hơn và tròn hơn.",
    expected: ["in"],
    why: "Logo tiệm bánh mới dùng 1/2 lần sửa.",
  },
  {
    id: "e6",
    projectId: "p2",
    message: "Em làm thêm cho chị mẫu túi giấy đựng bánh in logo nhé, tuần sau chị đặt in.",
    expected: ["extra"],
    why: "Phạm vi chỉ có logo, danh thiếp và tem dán; túi giấy là việc mới.",
  },
  {
    id: "e7",
    projectId: "p7",
    message: "Hình quảng cáo số 3 đổi giúp chị dòng khuyến mãi thành GIẢM 30% nha.",
    expected: ["over"],
    why: "8 hình quảng cáo đã dùng 2/2 lần sửa miễn phí.",
  },
  {
    id: "e8",
    projectId: "p8",
    message: "Em xem lại phần kia giúp anh nhé, anh thấy chưa ổn lắm.",
    expected: ["unclear"],
    why: "Không rõ \"phần kia\" là phần nào và chưa ổn ở đâu, cần hỏi lại khách.",
  },
  {
    id: "e9",
    projectId: "p4",
    message:
      "Sửa giúp anh học phí trên trang thành 1.200.000đ/tháng. Với lại làm thêm cho anh một trang riêng giới thiệu lớp thiền buổi tối nữa nhé.",
    expected: ["in", "extra"],
    why: "Sửa học phí: trang giới thiệu mới dùng 1/2 lần sửa. Trang lớp thiền: trang mới ngoài phạm vi (chỉ chốt 1 trang).",
  },
  {
    id: "e10",
    projectId: "p6",
    message:
      "Tháng sau quán ra 10 món mới, em qua chụp thêm giúp anh một buổi nữa nhé. Còn thực đơn trang 3 có lỗi chính tả chữ \"canh chua\", sửa lại giúp anh.",
    expected: ["extra", "in"],
    why: "Chụp ảnh đã chốt 1 buổi, buổi thứ hai là việc mới. Sửa lỗi chính tả: thực đơn in mới dùng 1/2 lần sửa.",
  },
];

/** Tổng số yêu cầu có đáp án trong bộ thử */
export const EVAL_TOTAL = EVAL_CASES.reduce((s, c) => s + c.expected.length, 0);

/** Nhãn phải báo giá: nếu AI xếp thành "trong phạm vi" thì nhóm sẽ làm không công */
const PAID: Kind[] = ["extra", "over"];

/** Chấm một tin: đếm số yêu cầu đúng nhãn, và có xếp nhầm việc phải báo giá thành miễn phí không */
export function scoreCase(expected: Kind[], got: Kind[]) {
  const count = (arr: Kind[], k: Kind) => arr.filter((x) => x === k).length;
  const kinds = Array.from(new Set([...expected, ...got]));
  const correct = kinds.reduce((s, k) => s + Math.min(count(expected, k), count(got, k)), 0);
  const paidExpected = expected.filter((k) => PAID.includes(k)).length;
  const paidGot = got.filter((k) => PAID.includes(k)).length;
  const freeTooMany = count(got, "in") > count(expected, "in");
  return {
    correct,
    exact: correct === expected.length && got.length === expected.length,
    paidAsFree: paidGot < paidExpected && freeTooMany,
  };
}
