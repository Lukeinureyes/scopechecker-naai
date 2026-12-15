// Các kiểu dữ liệu dùng chung. Ở bước này dữ liệu là dữ liệu giả (src/lib/mock-data.ts);
// các bước sau sẽ lấy cùng kiểu dữ liệu này từ kho dữ liệu thật.

export type Role = "leader" | "member";

/** 4 nhãn AI */
export type Kind = "in" | "extra" | "unclear" | "over";
export const KINDS: Kind[] = ["in", "extra", "unclear", "over"];

/** Trạng thái của một yêu cầu */
export type Status = "pending" | "ask" | "quoted" | "accepted" | "free" | "rejected";
export const STATUSES: Status[] = ["pending", "ask", "quoted", "accepted", "free", "rejected"];

export type Client = { id: string; name: string; business: string };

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
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "locked" | "invited";
};

/** Kết quả AI trả về khi kiểm tra một tin nhắn (chưa lưu) */
export type CheckResult = Omit<Request, "id" | "projectId" | "status" | "sentBy" | "daysAgo" | "quote"> & {
  quote: string;
};
