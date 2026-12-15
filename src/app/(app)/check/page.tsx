import { Suspense } from "react";
import CheckScreen from "./CheckScreen";

export default function CheckPage() {
  return (
    <Suspense>
      <CheckScreen />
    </Suspense>
  );
}
