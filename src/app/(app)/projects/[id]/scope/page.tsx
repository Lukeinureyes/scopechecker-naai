"use client";

import { useParams } from "next/navigation";
import ScopeEditor from "@/components/ScopeEditor";

export default function EditScopePage() {
  const { id } = useParams<{ id: string }>();
  return <ScopeEditor projectId={id} />;
}
