/**
 * Erros padronizados da camada de serviços (Etapa 3, E2). A interface traduz
 * o código para a tela correspondente (S-01, S-03, S-07 a S-10).
 */
export type CodigoErro =
  | "E-AUT"
  | "E-PERM"
  | "E-VAL"
  | "E-VER"
  | "E-DUP"
  | "E-TMP";

export class ErroServico extends Error {
  readonly codigo: CodigoErro;
  constructor(codigo: CodigoErro, mensagem: string) {
    super(mensagem);
    this.codigo = codigo;
    this.name = "ErroServico";
  }
}

export const erro = (codigo: CodigoErro, mensagem: string) =>
  new ErroServico(codigo, mensagem);
