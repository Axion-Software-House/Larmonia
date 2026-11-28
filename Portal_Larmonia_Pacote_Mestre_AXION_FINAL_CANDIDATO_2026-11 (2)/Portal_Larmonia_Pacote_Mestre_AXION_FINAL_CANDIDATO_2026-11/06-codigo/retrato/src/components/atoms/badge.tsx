import type { ReactNode } from "react";
export function Badge({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "amber" | "neutral" | "red";
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
