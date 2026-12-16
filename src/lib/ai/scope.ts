// AI tách văn bản phạm vi (báo giá, hợp đồng, tin nhắn chốt việc) thành từng hạng mục.
import { generateJson } from "./gemini";

export type ScopeDraft = { name: string; desc: string; maxRev: number | null };

/** Giới hạn độ dài văn bản gửi cho AI, để không tốn quá nhiều lượt */
export const MAX_SCOPE_CHARS = 15000;

const SYSTEM = `Bạn là trợ lý của một nhóm dịch vụ nhỏ (thiết kế, làm web, chạy quảng cáo thuê ngoài).
Nhiệm vụ: đọc văn bản phạm vi công việc đã chốt với khách (báo giá, hợp đồng hoặc tin nhắn) và tách thành danh sách hạng mục.

Quy tắc:
- Mỗi hạng mục là một sản phẩm hoặc đầu việc nhóm phải giao cho khách.
- "name": tên ngắn gọn, tối đa khoảng 8 từ, giữ đúng cách gọi trong văn bản.
- "desc": mô tả những gì đã hứa: số lượng, kích thước, số trang, số phương án, kênh, thời lượng... Chỉ ghi những gì có trong văn bản, không tự thêm.
- "maxRev": số lần sửa miễn phí của hạng mục đó.
  - Ghi số nếu văn bản nói rõ (ví dụ "sửa tối đa 2 lần" là 2).
  - Ghi 0 nếu văn bản nói không sửa hoặc không tính lần sửa.
  - Ghi null nếu văn bản không nhắc tới số lần sửa.
- Không tạo hạng mục cho giá tiền, điều khoản thanh toán, lịch thanh toán hay lời chào, trừ khi đó là một việc phải làm.
- Không bịa thêm hạng mục không có trong văn bản. Nếu văn bản không có hạng mục nào, trả về danh sách rỗng.
- Viết bằng cùng ngôn ngữ với văn bản (thường là tiếng Việt).`;

const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      maxItems: 40,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          desc: { type: "string" },
          maxRev: { type: ["integer", "null"], minimum: 0 },
        },
        required: ["name", "desc", "maxRev"],
      },
    },
  },
  required: ["items"],
};

export async function splitScope(raw: string): Promise<ScopeDraft[]> {
  const { data } = await generateJson<{ items?: unknown }>({
    system: SYSTEM,
    prompt: `Văn bản phạm vi:\n"""\n${raw}\n"""`,
    schema: SCHEMA,
  });
  const list = Array.isArray(data.items) ? data.items : [];
  // Làm sạch kết quả: bỏ dòng trống, cắt chữ quá dài, số lần sửa phải là số nguyên không âm
  return list
    .map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      const rev = typeof o.maxRev === "number" && Number.isFinite(o.maxRev) ? Math.max(0, Math.round(o.maxRev)) : null;
      return { name: String(o.name ?? "").trim().slice(0, 120), desc: String(o.desc ?? "").trim().slice(0, 500), maxRev: rev };
    })
    .filter((x) => x.name)
    .slice(0, 40);
}
