import { Suspense } from "react";
import { PageLoading } from "@/components/molecules/page-loading";
import { ScreenPage } from "@/components/templates/screen-page";
export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ScreenPage screen="C-14" />
    </Suspense>
  );
}
