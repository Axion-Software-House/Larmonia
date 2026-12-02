# Conector Emusys (INT-01) · implementação completa, ativação travada

Situação em 02/12/2026: **o INT-01 está implementado e testado só com simulador e dados sintéticos** (E8 v1.6, F-06). **Nada conecta ao Emusys real.** O conector real só é criado em produção, com referência de autorização da Direção e credencial no cofre (ver "Ativação"). Não declara fase nem homologação (AGENTS.md, regras 6 e 12; INT-01 §14).

O responsável pelo projeto pediu, em 02/12/2026, para implementar a integração. A implementação foi feita até o limite permitido: **o uso real continua dependendo de C-03, E-01 a E-03, do ato G-03 e de procedimento autorizado pela Direção.** O Emusys não tem ambiente de homologação: qualquer chamada com credencial lê dados reais da escola.

Fontes: `CT_CONTRATOS_FUNCIONAIS_V1.6.md` (INT-01), `INT_EMUSYS_ADENDO_TECNICO_V1.6.md`, `INT_EMUSYS_RESPOSTA_OFICIAL.md`, `E5_MATRIZ_PERMISSOES_V1.6.md`, `E7A_MODELO_DADOS_ESTADOS_V1.6.md` (§2), `E8_PENDENCIAS_V1.6.md` (C-03, E-01 a E-05, G-03) e `CA_CRITERIOS_ACEITE_V1.6.md`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/server/servicos/emusys/tipos.ts` | Modelo minimizado e estados (evento: recebido, processado, duplicado, falha reprocessável; sincronização: em dia, em reconciliação, limitada por 429) |
| `src/server/servicos/emusys/minimizacao.ts` | Lista de permissão de campos. CPF, endereço, financeiro, contatos, `lead_id` e campos desconhecidos são descartados |
| `src/server/servicos/emusys/cliente.ts` | Único ponto de contato com a API. Só consultas, cabeçalho `token`, tratamento de 429 e `X-RateLimit-*` |
| `src/server/servicos/emusys/ativacao.ts` | Trava de ativação e transporte HTTP real (GET padrão, sem corpo, HTTPS, sem seguir redirecionamento, com tempo-limite) |
| `src/server/servicos/emusys/webhooks.ts` | Comparação da URL secreta em tempo constante, idempotência por hash, efeitos minimizados, reprocessamento |
| `src/server/servicos/emusys/webhook-http.ts` | Fachada HTTP dos webhooks: 404 sem ativação, com segredo errado ou com tipo desconhecido; limite de 64 KB |
| `src/server/servicos/emusys/persistencia.ts` | Registro técnico dos eventos no banco, efeitos do webhook (só sinal de releitura e data efetiva de encerramento), divergências, leitura do Portal para a conciliação |
| `src/server/servicos/emusys/reconciliacao.ts` | Comparação por releitura (não grava) |
| `src/server/servicos/emusys/sincronizacao.ts` | Execução da conciliação: matrícula minimizada, situação dos vínculos, divergências, registro e auditoria da execução |
| `src/server/servicos/emusys/configuracao.ts` | Vínculos (EN-34), mapeamento disciplina → núcleo e etapa (EN-37) e ligação da Jornada à disciplina, decididos pela Direção |
| `src/server/servicos/emusys/divergencias.ts` | Fachada das divergências para a C-10, com autorização (Direção: todas; Coordenação: as dos seus núcleos) |
| `src/app/api/integracao/emusys/[segredo]/[tipo]/route.ts` | POST dos webhooks |
| `src/app/api/integracao/divergencias/route.ts` | GET das divergências (sessão com segundo fator) |
| `prisma/migrations/20261202200000_int01_conector/` | Tabelas, restrições, histórico protegido e permissões (sem DELETE) |
| `tools/emusys.mts` | Comando técnico: `situacao`, `vincular`, `mapear`, `ligar-jornada` e `reconciliar` (travado) |
| `tests/fixtures/emusys-simulador.ts` | Simulador sintético |
| `tests/emusys-conector.test.ts` | Testes de contrato (critério de aceite do INT-01) |
| `tests/fase1/emusys-integracao.test.ts` | Persistência, conciliação, webhooks, C-10, permissões do banco e transporte HTTP contra servidor local falso |

## Ativação

O conector real (`criarConectorAutorizado`) e as rotas de webhook só funcionam quando as três condições valem juntas. Faltando qualquer uma, a criação é recusada (E-PERM) e a rota de webhook responde 404:

1. `NODE_ENV=production`. Pelo adendo técnico (§5), nenhuma credencial real é usada em desenvolvimento com IA.
2. `LARMONIA_EMUSYS_AUTORIZACAO` com a referência do procedimento autorizado pela Direção.
3. `LARMONIA_EMUSYS_TOKEN` no cofre do servidor, lida a cada chamada para permitir a rotação.

Nenhum outro nome de variável é lido. Uma credencial colocada num `.env` de desenvolvimento com outro nome **não é usada**. Mesmo assim, ela não deve ficar ali (adendo, §5).

## Decisões de implementação (técnicas, da AXION)

- **Transporte:** não define método nem corpo, então não há como fazer escrita por ele. Também não segue redirecionamento, para a credencial não ir para outro endereço.
- **Registro técnico dos eventos:** guarda o hash do corpo, o tipo, a situação e o efeito minimizado, **sem payload**. Observações em texto livre são descartadas.
- **Webhook é gatilho, não verdade:**
  - marca a matrícula para releitura;
  - o único dado gravado direto é a **data efetiva de encerramento**, que só existe no webhook de finalização;
  - titularidade nunca muda;
  - pessoa sem vínculo gera a divergência `evento_sem_vinculo`, nunca um cadastro automático.
- **Matrícula gravada (EN-03):** só para pessoas com vínculo. Guarda disciplinas (id, tipo e professor como indício), contagem de contratos, motivo de encerramento e data **prevista**. **Não grava** o nome do aluno nem o nome ou os contatos do responsável, porque a análise jurídica C-02 está pendente.
- **Vínculo ausente no Emusys:** vira `sem_correspondente`, e o histórico do Portal é preservado.
- **Divergências:** só identificadores. São idempotentes por chave, e repetir a conciliação não duplica. A conferência pela C-10 (mudar para "conferida") fica para a ligação da tela.
- **Configuração:** vínculo, mapeamento e ligação de Jornada exigem decisor com Direção vigente, chave de operação e auditoria na categoria A. O mapeamento é versionado (a versão anterior é encerrada, não sobrescrita). A ligação da Jornada avança a versão dela.
- **Execuções:** registradas em `execucao_conector` e auditadas sem ator humano e sem conteúdo pessoal (EN-32).
- **Data e hora:** sempre do servidor do banco.

## Teste de contrato refinado (02/12/2026)

O teste "nenhum outro módulo de `src` importa o conector" era da fase de protótipo, quando não havia rota. O INT-01 exige receber webhooks e mostrar divergências na C-10. **Com autorização do responsável pelo projeto**, o teste passou a aceitar uma lista fechada de entradas:

- as 2 rotas, importando só as fachadas `webhook-http` e `divergencias`;
- o cliente da API e a ativação continuam proibidos fora da pasta.

A prova está feita: um arquivo fora da lista que importava o cliente foi recusado pelo teste.

## Itens a conferir antes de qualquer uso real

1. Nomes de campos que a resposta oficial não detalha, marcados com `CONFERIR` no código: envelope e paginação das coleções, caminho de aulas, campo de data da aula e campos dos webhooks.
2. Pendências do fornecedor E-01 a E-05 e obrigação jurídica C-03.
3. Ato G-03: autorizar a configuração inicial do mapeamento e a carga inicial.
4. Agendamento da conciliação: depende da hospedagem, que ainda não foi contratada. Hoje a execução é pelo comando.
5. Ligar a C-10 à rota de divergências (tela aprovada; regressão visual).
6. **Segredo dos webhooks (pendente).** O Emusys não documenta assinatura nem autenticação dos webhooks (E-01), então o segredo é criado pela escola, não pelo fornecedor (adendo técnico: URL secreta, sem presumir mecanismo inexistente). Na ativação em produção, a gestão técnica:
   - gera o valor no próprio servidor (`openssl rand -hex 32`), nunca em ambiente de desenvolvimento;
   - guarda no cofre como `LARMONIA_EMUSYS_WEBHOOK_SEGREDO`;
   - cadastra no painel do Emusys uma URL por evento, com barra final: `https://<domínio>/nova/api/integracao/emusys/<segredo>/<tipo>/`, com `<tipo>` em `matricula_alterada`, `matricula_finalizacao` e `matricula_renovacao`;
   - confere se os logs do proxy ou da hospedagem gravam o caminho e, se gravarem, mascara o segmento secreto;
   - em caso de vazamento, gera outro valor, troca no cofre e atualiza as 3 URLs.

   Se o Emusys passar a oferecer assinatura (resposta a E-01), o código deve ser ajustado para conferi-la.
