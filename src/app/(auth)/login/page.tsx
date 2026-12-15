import { Suspense } from "react";
import { demoMode, supabaseConfigured } from "@/lib/supabase/config";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm configured={supabaseConfigured} demo={demoMode} demoReady={demoMode || (supabaseConfigured && Boolean(process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD))} />
    </Suspense>
  );
}
