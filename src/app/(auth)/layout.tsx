import TopBar from "@/components/TopBar";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar minimal />
      {children}
    </>
  );
}
