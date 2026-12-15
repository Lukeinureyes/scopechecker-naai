import type { Status } from "./types";

/** 5 cột của Pipeline và trạng thái nằm trong mỗi cột */
export const COLUMNS: { id: "pending" | "ask" | "quoted" | "accepted" | "closed"; accent: string; sts: Status[]; total: "totalIfQuoted" | "totalQuoted" | "totalAccepted" | null }[] = [
  { id: "pending", accent: "#1D4ED8", sts: ["pending"], total: "totalIfQuoted" },
  { id: "ask", accent: "#CA8A04", sts: ["ask"], total: "totalIfQuoted" },
  { id: "quoted", accent: "#C2410C", sts: ["quoted"], total: "totalQuoted" },
  { id: "accepted", accent: "#15803D", sts: ["accepted"], total: "totalAccepted" },
  { id: "closed", accent: "#6B7280", sts: ["free", "rejected"], total: null },
];

export const colOf = (st: Status) => Math.max(0, COLUMNS.findIndex((c) => c.sts.includes(st)));
