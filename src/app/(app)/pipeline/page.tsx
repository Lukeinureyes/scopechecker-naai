import { Suspense } from "react";
import PipelineScreen from "./PipelineScreen";

export default function PipelinePage() {
  return (
    <Suspense>
      <PipelineScreen />
    </Suspense>
  );
}
