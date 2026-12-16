// Gọi AI (Gemini). Mọi lời gọi AI của app đều đi qua file này, và CHỈ chạy ở phía máy chủ,
// nên key AI không bao giờ xuống trình duyệt. Chỉ import file này từ server action hoặc route.
// Cài đặt (trong .env.local hoặc Vercel): GEMINI_API_KEY, AI_MODEL, AI_THINKING_LEVEL.
import { ApiError, type Content, FunctionCallingConfigMode, GoogleGenAI, type Part, ThinkingLevel } from "@google/genai";

export const AI_MODEL = process.env.AI_MODEL || "gemini-4-hydrogen";
const LEVELS: Record<string, ThinkingLevel> = {
  minimal: ThinkingLevel.MINIMAL,
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
  xhigh: ThinkingLevel.XHIGH,
};
/** Mức suy nghĩ của AI: minimal / low / medium / high / xhigh (mặc định low) */
export const AI_THINKING_LEVEL: ThinkingLevel = LEVELS[(process.env.AI_THINKING_LEVEL ?? "").toLowerCase()] ?? ThinkingLevel.LOW;

export const aiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

/** Các kiểu lỗi đã được dịch sang lời dễ hiểu trên giao diện (khóa trong messages/*.json) */
export type AiErrorCode = "noKey" | "quota" | "rate" | "busy" | "bad" | "generic";

export class AiError extends Error {
  /** Mã lỗi ngắn của Google để hiện trên màn hình, ví dụ "503 UNAVAILABLE" (không chứa key hay nội dung khách dán) */
  public ref: string;
  constructor(public code: AiErrorCode, detail?: string, ref?: string) {
    super(detail ?? code);
    this.ref = ref ?? "";
  }
}

let client: GoogleGenAI | null = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("noKey");
  // Máy chủ AI bận hoặc lỗi tạm thời (500, 502, 503, 504): tự thử lại tối đa 2 lần, cách nhau vài giây.
  // Không tự thử lại khi hết lượt (429), để không tốn thêm lượt.
  client ??= new GoogleGenAI({
    apiKey,
    httpOptions: { retryOptions: { attempts: 3, initialDelay: 2, maxDelay: 8, httpStatusCodes: [500, 502, 503, 504] } },
  });
  return client;
}

function toAiError(e: unknown): AiError {
  if (e instanceof AiError) return e;
  if (e instanceof ApiError) {
    const msg = e.message ?? "";
    const ref = [e.status, msg.match(/"status":\s*"([A-Z_]+)"/)?.[1]].filter(Boolean).join(" ");
    if (e.status === 429) return new AiError(/per.?day|PerDay|daily/i.test(msg) ? "quota" : "rate", msg, ref);
    // Key sai: Google trả 400 "API key not valid"; key bị chặn hoặc thiếu quyền: 401 / 403
    if (e.status === 401 || e.status === 403 || (e.status === 400 && /api.?key/i.test(msg))) return new AiError("noKey", msg, ref);
    if (e.status >= 500) return new AiError("busy", msg, ref);
    return new AiError("generic", msg, ref);
  }
  const msg = e instanceof Error ? e.message : String(e);
  return new AiError("generic", msg, /timeout|timed out|abort/i.test(msg) ? "timeout" : "");
}

/**
 * Hỏi AI và nhận về dữ liệu đúng khuôn (JSON) đã định trước.
 * Trả về dữ liệu đã đọc và số token đã dùng.
 */
export async function generateJson<T>(opts: { system: string; prompt: string; schema: object }): Promise<{ data: T; tokens: number | null }> {
  try {
    const res = await getClient().models.generateContent({
      model: AI_MODEL,
      contents: opts.prompt,
      config: {
        systemInstruction: opts.system,
        responseMimeType: "application/json",
        responseJsonSchema: opts.schema,
        thinkingConfig: { thinkingLevel: AI_THINKING_LEVEL },
      },
    });
    const text = res.text;
    if (!text) throw new AiError("bad", "empty response");
    let data: T;
    try {
      data = JSON.parse(text) as T;
    } catch {
      throw new AiError("bad", "not JSON");
    }
    return { data, tokens: res.usageMetadata?.totalTokenCount ?? null };
  } catch (e) {
    const err = toAiError(e);
    // Chỉ ghi loại lỗi và lời nhắn của Google, không ghi key hay nội dung khách dán.
    console.error(`Lỗi khi gọi AI (${err.code}):`, err.message.slice(0, 300));
    throw err;
  }
}

/* ---------- Agent: AI tự gọi công cụ để tra dữ liệu ---------- */

export type AgentTool = {
  name: string;
  description: string;
  /** Khuôn tham số (JSON Schema) */
  parameters: object;
  /** Chạy công cụ ở máy chủ và trả kết quả cho AI. Công cụ kết thúc thì không cần run. */
  run?: (args: Record<string, unknown>) => unknown;
};

export type AgentStep = { tool: string; args: Record<string, unknown>; result: unknown };

/**
 * Cho AI làm việc theo kiểu agent: AI chọn công cụ để tra dữ liệu, app chạy công cụ và gửi kết quả lại,
 * lặp lại cho đến khi AI gọi công cụ kết thúc (finalTool). Mỗi vòng là một lượt gọi AI.
 * Vòng cuối cùng bắt buộc AI gọi công cụ kết thúc, để không tốn quá maxTurns lượt.
 */
export async function runAgent(opts: {
  system: string;
  prompt: string;
  tools: AgentTool[];
  finalTool: string;
  maxTurns?: number;
}): Promise<{ final: Record<string, unknown>; steps: AgentStep[]; calls: number; tokens: number | null }> {
  const maxTurns = opts.maxTurns ?? 3;
  const steps: AgentStep[] = [];
  const contents: Content[] = [{ role: "user", parts: [{ text: opts.prompt }] }];
  const declarations = opts.tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.parameters }));
  let calls = 0;
  let tokens: number | null = null;
  try {
    for (let turn = 1; turn <= maxTurns; turn++) {
      const last = turn === maxTurns;
      const res = await getClient().models.generateContent({
        model: AI_MODEL,
        contents,
        config: {
          systemInstruction: opts.system,
          tools: [{ functionDeclarations: declarations }],
          toolConfig: {
            functionCallingConfig: { mode: FunctionCallingConfigMode.ANY, ...(last ? { allowedFunctionNames: [opts.finalTool] } : {}) },
          },
          thinkingConfig: { thinkingLevel: AI_THINKING_LEVEL },
        },
      });
      calls++;
      const used = res.usageMetadata?.totalTokenCount;
      if (typeof used === "number") tokens = (tokens ?? 0) + used;

      const fcs = res.functionCalls ?? [];
      const modelTurn = res.candidates?.[0]?.content;
      if (!fcs.length || !modelTurn) throw new AiError("bad", "no tool call");
      // Gửi lại nguyên lượt trả lời của AI (kể cả phần "chữ ký suy nghĩ") để AI nhớ mạch.
      contents.push(modelTurn);

      const final = fcs.find((fc) => fc.name === opts.finalTool);
      if (final) return { final: (final.args ?? {}) as Record<string, unknown>, steps, calls, tokens };

      const parts: Part[] = fcs.map((fc) => {
        const tool = opts.tools.find((t) => t.name === fc.name);
        const args = (fc.args ?? {}) as Record<string, unknown>;
        let result: unknown;
        try {
          result = tool?.run ? tool.run(args) : { error: "Không có công cụ này" };
        } catch {
          result = { error: "Công cụ bị lỗi" };
        }
        steps.push({ tool: fc.name ?? "?", args, result });
        return { functionResponse: { id: fc.id, name: fc.name, response: { result } } };
      });
      contents.push({ role: "user", parts });
    }
    throw new AiError("bad", "agent did not finish");
  } catch (e) {
    const err = toAiError(e);
    console.error(`Lỗi khi chạy agent (${err.code}) sau ${calls} lượt:`, err.message.slice(0, 300));
    throw err;
  }
}
