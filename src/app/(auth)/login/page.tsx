import { Suspense } from "react";
import { demoMode, supabaseConfigured } from "@/lib/supabase/config";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm configured={supabaseConfigured} demo={demoMode} />
    </Suspense>
  );
}
