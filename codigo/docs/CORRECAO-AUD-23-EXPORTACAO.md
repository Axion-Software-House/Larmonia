# Correção 1 · AUD-23 · Exportação integral da sessão

Data: 07/11/2026. Base: commit `966507d` (tag `stitch-c14-2026-11-05`), preservado como marco da consolidação P + C. Origem: Auditoria Integrada Final, Professor + Coordenação (achado AUD-23, categoria B, prioridade P1).

## 1. Problema original

A faixa de desenvolvimento "Versão de teste", presente no rodapé de todas as telas que usam o `PortalShell` (P, C, D, A, T, F e S-11), oferecia a ação **Exportar registros**. A ação baixava `larmonia-registros-da-sessao.json` com o estado completo da sessão do navegador. Isso incluía, entre outros:

- barreira observada, decisão conjunta, comunicação à família e síntese restrita do Núcleo Singular (C-11);
- justificativas restritas das decisões de apoio (C-03);
- justificativas restritas das concessões da Direção (D-03).

A ação estava disponível também nas telas do Professor. Na auditoria, a exportação feita a partir da P-01 com a semente `qa-state-c14.json` continha todos os marcadores restritos da semente (`evidencias/resultados/exportacao.json` do pacote de auditoria).

## 2. Causa

Em `src/components/templates/portal-shell.tsx`, a função `exportData` lia `sessionStorage.getItem(STORAGE_KEY)` (ou o estado em memória) e o gravava inteiro num arquivo para download, sem nenhuma relação com o perfil da tela. O botão ficava dentro do `<details className="preview-note">` da faixa de teste.

A T-04 orientava a usar essa ação para guardar uma cópia da sessão.

## 3. Arquivos envolvidos

| Arquivo | Alteração |
| --- | --- |
| `src/components/templates/portal-shell.tsx` | Removidos a função `exportData`, o botão "Exportar registros" e as importações que só ela usava (`Download`, `STORAGE_KEY`, `notice`). Comentário indica a retirada. |
| `src/features/institutional/operations.tsx` | Texto da T-04 deixa de orientar a exportação e informa que a cópia integral não está disponível na interface. |
| `tests/aud23-export.test.ts` | Novo teste: nenhum arquivo de `src/` menciona a ação nem gera o arquivo da sessão; o `PortalShell` não lê o estado completo; a única geração de download continua sendo a exportação CSV do Recital (`infrastructure/export-csv.ts`). |
| `docs/CORRECAO-AUD-23-EXPORTACAO.md` | Este documento. |
| `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` | Situação dos achados da auditoria. |

Nenhum CSS, componente do Design System, rota, regra de negócio, modelo de dados ou teste existente foi alterado.

## 4. Correção aplicada

A ação foi **removida do código**, e não apenas escondida. Não há botão oculto, condição por perfil, consulta ao `acting`, atalho ou evento alternativo. O código de exportação integral não existe mais no build: a busca por "Exportar registros" e por "larmonia-registros-da-sessao" em `dist/nova` não encontra nada.

A faixa "Versão de teste" continua com:

- o texto explicativo;
- os links de troca de área ("Ver Professor", "Ver Coordenação" etc.);
- o catálogo de telas.

**QA e sementes:** não dependiam da ação. Nenhum script de `qa-navegador/` nem teste de `tests/` e `tools/` acionava o botão. Os scripts leem e gravam a sessão diretamente pelo Playwright, numa sessão isolada do navegador de teste, e as sementes são geradas pelos `mk_*.py`. Essa leitura direta é a ferramenta técnica de QA para obter o estado completo, fora da interface comum. Nenhuma exportação alternativa foi criada.

**Exportações específicas preservadas sem alteração:** CSV do Recital na P-07 e na C-12.

## 5. Comportamento anterior e posterior

| | Antes (`966507d`) | Depois |
| --- | --- | --- |
| Faixa "Versão de teste" | Texto, links de área, **Exportar registros**, catálogo | Texto, links de área, catálogo |
| Acionar a faixa em P-01, C-11, D-03 e outras | Baixava o JSON completo da sessão, com os restritos | Nenhum download |
| T-04 | "Use 'Exportar registros' … para guardar uma cópia da sessão." | "A cópia integral da sessão não está disponível na interface: ela incluiria registros restritos. Cópias para teste são feitas por ferramenta técnica de QA, em ambiente isolado." |
| Faixa fechada (estado normal das telas) | · | Idêntica pixel a pixel |

## 6. Testes executados

| Teste | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Sem erros |
| `npm test` | 17 de 17 testes unitários (15 anteriores + 2 do AUD-23); verificações de rotas e base C final aprovadas |
| `npm run test:legacy` | Aprovado |
| `npm run build` | Concluído |
| QA de navegador existente (19 scripts) | 1183 de 1184 (falha conhecida da P-04, "texto em maiúsculas por CSS", não tratada nesta etapa) |
| `qa_aud23.py` (novo, 1280 e 390 px) | Build corrigido: 134 de 134. Build `966507d`: 50 de 134 (a ação aparecia em 20 rotas por largura e disparava 20 downloads), o que confirma que o teste detecta o problema |
| Regressão de pixels, faixa fechada (49 rotas × 2 larguras) | 98 de 98 idênticas |
| Regressão de pixels, faixa aberta (10 rotas × 2 larguras) | 20 de 20 com diferença só na área do botão retirado |

O `qa_aud23.py` abre P-01, P-03, P-07, P-11, P-13, P-19, C-01, C-03, C-11, C-14, D-01, D-03, D-04, A-01, T-01, T-04, F-01, F-11, S-01, S-04, S-11 e C-01 com `acting=direcao`. A semente fictícia contém:

- barreira observada;
- comunicação com a família;
- decisão conjunta;
- justificativa restrita da Direção;
- uma justificativa interna de apoio.

Em cada tela, o script confere:

- a ausência da ação;
- que nenhum controle da faixa dispara download;
- a presença da troca de área e do catálogo;
- que a navegação pelos links da faixa funciona;
- o novo texto da T-04;
- a ausência de erros de página.

S-01 e S-04 não usam a faixa de teste.

## 7. Limitações restantes

- **Sessão não protegida:** o estado completo, com os campos restritos, continua em texto puro no `sessionStorage` da aba, legível pelas ferramentas do navegador. Esta correção **não protege** esses dados; retira apenas a exportação pela interface.
- **Restrições só na interface:** rotas abertas pelo endereço, perfil escolhido pelo endereço (`acting`) e autoria declarada pelo navegador continuam como antes (AUD-15).
- **CSV do Recital:** as exportações da P-07 e da C-12 não foram avaliadas campo a campo quanto a permissões; ficam para etapa própria.

## 8. Dependências do backend

Confidencialidade real exige:

- autenticação;
- autorização por perfil e por Jornada no servidor;
- entrega dos campos restritos só ao perfil autorizado;
- exportações geradas pelo servidor conforme a permissão de quem pede.

Ver `AUDITORIA_INTEGRADA_P_C_SEGURANCA_E_BACKEND.md`.
