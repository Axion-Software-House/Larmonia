import { Suspense } from "react";
import { PageLoading } from "@/components/molecules/page-loading";
import { ScreenPage } from "@/components/templates/screen-page";
// S-01 · Acesso ao Portal (entrada do sistema).
export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ScreenPage screen="S-01" />
    </Suspense>
  );
}
