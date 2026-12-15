import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

// Ngôn ngữ mặc định là tiếng Việt; lựa chọn VI / EN được nhớ trong cookie "sc_lang".
export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export default getRequestConfig(async () => {
  const store = await cookies();
  const saved = store.get("sc_lang")?.value;
  const locale: Locale = saved === "en" ? "en" : "vi";
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
