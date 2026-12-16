import AccessNotice from "@/components/AccessNotice";
import TopBar from "@/components/TopBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar />
      <AccessNotice>{children}</AccessNotice>
    </>
  );
}
