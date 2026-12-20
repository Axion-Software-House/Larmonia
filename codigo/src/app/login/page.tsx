import { LoginScreen } from "@/features/access/access";
// S-01 · Acesso ao Portal (entrada do sistema). O formulário sai pronto do
// servidor: o `modo` é lido aqui e a tela não espera os registros do
// navegador (o PortalProvider não bloqueia as rotas de acesso).
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { modo, voltar } = await searchParams;
  return (
    <LoginScreen
      modo={typeof modo === "string" ? modo : undefined}
      voltar={typeof voltar === "string" ? voltar : undefined}
    />
  );
}
