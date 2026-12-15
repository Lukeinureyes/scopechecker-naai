import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { StoreProvider } from "@/lib/store";
import { getAuthUser } from "@/lib/supabase/server";
import "./globals.css";

const font = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("title"), description: t("description") };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const role = (await cookies()).get("sc_role")?.value === "member" ? "member" : "leader";
  const authUser = await getAuthUser();
  return (
    <html lang={locale} className={font.variable}>
      <body>
        <NextIntlClientProvider>
          <StoreProvider initialRole={role} authUser={authUser}>{children}</StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
