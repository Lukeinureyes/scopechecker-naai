import { AI_MODEL, AI_THINKING_LEVEL } from "@/lib/ai/gemini";
import EvalScreen from "./EvalScreen";

export default function EvalPage() {
  return <EvalScreen model={AI_MODEL} level={String(AI_THINKING_LEVEL).toLowerCase()} />;
}
