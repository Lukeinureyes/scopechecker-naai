import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="container">
      <p>{t("notFound")}</p>
      <Link href="/">{t("toHome")}</Link>
    </main>
  );
}
