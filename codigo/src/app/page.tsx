import { redirect } from "next/navigation";
import { hrefFor } from "@/domain/navigation";
// A entrada do Portal é o acesso (S-01, /login/). As áreas abrem depois.
export default function Page() {
  redirect(hrefFor("S-01"));
}
