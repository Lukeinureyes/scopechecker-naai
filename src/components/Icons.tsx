// Biểu tượng nét đơn giản, dùng chung. Không có chữ hiển thị.
type P = { size?: number; color?: string };
const base = (size: number, color: string, sw: number) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: sw,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const IconLogo = ({ size = 18, color = "#FFFFFF" }: P) => (
  <svg {...base(size, color, 2.5)}><path d="M8 4H5v16h3" /><path d="M16 4h3v16h-3" /><path d="M9 12l2 2 4-4" /></svg>
);
export const IconCheck = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.6)}><path d="M5 12l5 5 9-10" /></svg>
);
export const IconMoney = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M12 3v18" /><path d="M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6" /></svg>
);
export const IconQuestion = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.4)}><path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 1-1 1.7V15" /><path d="M12 19h.01" /></svg>
);
export const IconRepeat = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></svg>
);
export const IconPlus = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconChat = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2)}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M9 12l2 2 4-4" /></svg>
);
export const IconClose = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IconSearch = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const IconBack = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M15 6l-6 6 6 6" /></svg>
);
export const IconNext = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><path d="M9 6l6 6-6 6" /></svg>
);
export const IconLock = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2.2)}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
export const IconTrash = ({ size = 18, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const IconSplit = ({ size = 20, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2)}><path d="M4 6h16M4 12h10M4 18h7" /><path d="M17 15l2 2 3-4" /></svg>
);
export const IconMail = ({ size = 30, color = "#166534" }: P) => (
  <svg {...base(size, color, 2)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
);
export const IconCircle = ({ size = 18, color = "#6B7280" }: P) => (
  <svg {...base(size, color, 2)}><circle cx="12" cy="12" r="8" /></svg>
);
export const IconEdit = ({ size = 16, color = "currentColor" }: P) => (
  <svg {...base(size, color, 2)}><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13 7l4 4" /></svg>
);
