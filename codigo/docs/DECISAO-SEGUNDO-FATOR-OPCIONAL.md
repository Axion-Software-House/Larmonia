# Segundo fator opcional para Direção e Coordenação

**Data:** 08/12/2026
**Origem:** manifestação da Direção do projeto, comunicada pelo desenvolvedor responsável pelas telas na AXION.
**Decisão revogada:** D5 (`documentacao/02-decisoes-e-governanca/rodadas/r13/DPD20_E5_REGISTRO_DECISOES.md`), também citada em `rodadas/fase1/encerramento-f1.1/E1_REGISTRO_ENCERRAMENTO_F1.1.md` ("TOTP obrigatório para contas com competências da Direção e da Coordenação").

## O que muda

- Direção e Coordenação entram só com e-mail e senha. O portal não exige mais ativar o autenticador no primeiro acesso (tela "Proteja seu acesso").
- O segundo fator (TOTP com códigos de reserva) continua disponível e **opcional** para qualquer conta. Quem o ativa precisa do código para entrar e pode desativá-lo.
- A redefinição por troca de aparelho (LF-01B) continua igual.

## Onde está no código

- `src/server/identidade/competencias.ts`: `EXIGEM_SEGUNDO_FATOR` ficou vazia. `exigirSessao`, `garantirSessaoApta`, a rota `/api/sessao/` e o bloqueio de `/two-factor/disable` continuam lendo essa lista. Para voltar a exigir, basta recolocar as competências.
- Testes atualizados para a regra nova: `tests/fase1/identidade.test.ts` (D5 revogada), `tests/fase1/autorizacao.test.ts` (RQ-29 MFA) e `tests/fase1/professor-momento.test.ts` (ESC-03).
- O `todo` "RQ-29 MFA" de `tests/fase0/negativos.test.cjs` foi mantido como estava (regra 11 do AGENTS.md); ajustar ou retirar só com autorização.

## Pendência

Anexar a manifestação formal da Direção em `documentacao/` quando ela existir por escrito, para a decisão ficar rastreável pela hierarquia oficial.
