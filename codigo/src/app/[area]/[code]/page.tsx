import { Suspense } from "react";
import { PageLoading } from "@/components/molecules/page-loading";
import { notFound } from "next/navigation";
import { screenRoutes } from "@/domain/navigation";
import { ScreenPage } from "@/components/templates/screen-page";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.entries(screenRoutes)
    // F-01 (/formacao/) e S-01 (/login/) têm rota própria.
    .filter(([id]) => /^[DATFS]-/.test(id) && id !== "F-01" && id !== "S-01")
    .map(([, path]) => {
      const [area, code] = path.split("/").filter(Boolean);
      return { area, code };
    });
}
export default async function Page({
  params,
}: {
  params: Promise<{ area: string; code: string }>;
}) {
  const { area, code } = await params;
  const screen = code.toUpperCase();
  if (screenRoutes[screen] !== `/${area}/${code}/`) notFound();
  return (
    <Suspense fallback={<PageLoading />}>
      <ScreenPage screen={screen} />
    </Suspense>
  );
}
