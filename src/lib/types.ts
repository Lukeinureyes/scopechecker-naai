// Các kiểu dữ liệu dùng chung. Khi chạy thử trên máy (chưa nối Supabase) dữ liệu lấy từ src/lib/mock-data.ts;
// khi đã đăng nhập thật, cùng kiểu dữ liệu này được đọc từ Supabase (src/lib/remote.ts).

export type Role = "leader" | "member";

/** 4 nhãn AI */
export type Kind = "in" | "extra" | "unclear" | "over";
export const KINDS: Kind[] = ["in", "extra", "unclear", "over"];

/** Trạng thái của một yêu cầu */
export type Status = "pending" | "ask" | "quoted" | "accepted" | "free" | "rejected";
export const STATUSES: Status[] = ["pending", "ask", "quoted", "accepted", "free", "rejected"];

export type Client = {
  id: string;
  name: string;
  business: string;
  /** Mã thành viên phụ trách khách này (trống = chưa giao ai) */
  assigneeId?: string | null;
};

export type WorkType = { id: string; name: string; rate: number };

export type ScopeItem = {
  id: string;
  name: string;
  desc: string;
  /** Số lần sửa miễn phí. null = không giới hạn, 0 = không tính lần sửa */
  maxRev: number | null;
  usedRev: number;
};

export type ScopeEvent = { kind: "lock" | "unlock"; at: string; by: string };

export type Project = {
  id: string;
  name: string;
  clientId: string;
  /** Tên khách gõ tay khi tạo dự án mới trong bản thử */
  clientName?: string;
  scopeStatus: "draft" | "locked";
  done: boolean;
  updatedDaysAgo: number;
  items: ScopeItem[];
  history: ScopeEvent[];
  /** Văn bản phạm vi mẫu để dán (chỉ dùng cho bản thử) */
  rawText?: string;
  /** Mã thành viên phụ trách dự án này (trống = chưa giao ai) */
  assigneeId?: string | null;
};

export type Request = {
  id: string;
  projectId: string;
  kind: Kind;
  typeId: string;
  hours: number;
  status: Status;
  request: string;
  quote: string;
  /** Lý do do AI viết – luôn bằng tiếng Việt */
  reason: string;
  item: string;
  sentBy: string;
  daysAgo: number;
  decidedBy?: string;
  /** Lần kiểm tra bằng AI đã tạo ra yêu cầu này (nếu có) */
  checkId?: string;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "locked" | "invited";
  /** Tài khoản chính hoặc tài khoản demo: không ai khóa hay đổi vai được */
  protected?: boolean;
  /** Tài khoản đăng nhập gắn với dòng này (trống với thành viên mẫu) */
  userId?: string | null;
  /** Tài khoản dùng thử */
  demo?: "owner" | "member" | null;
};

/** Kết quả AI trả về khi kiểm tra một tin nhắn (chưa lưu) */
export type CheckResult = Omit<Request, "id" | "projectId" | "status" | "sentBy" | "daysAgo" | "quote"> & {
  quote: string;
};
