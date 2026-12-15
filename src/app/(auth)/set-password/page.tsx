import { Suspense } from "react";
import { demoMode, supabaseConfigured } from "@/lib/supabase/config";
import { getAuthUser } from "@/lib/supabase/server";
import SetPasswordForm from "./SetPasswordForm";

export default async function SetPasswordPage() {
  const user = await getAuthUser();
  return (
    <Suspense>
      <SetPasswordForm demo={demoMode} configured={supabaseConfigured} user={user} />
    </Suspense>
  );
}
