"use client";

import ScopeEditor from "@/components/ScopeEditor";
import NewProjectForm from "@/components/NewProjectForm";
import { useStore } from "@/lib/store";

/** Trưởng nhóm: tạo dự án và chốt phạm vi luôn. Thành viên: tạo dự án nháp, trưởng nhóm chốt phạm vi sau. */
export default function NewProjectPage() {
  const { role } = useStore();
  return role === "leader" ? <ScopeEditor /> : <NewProjectForm />;
}
