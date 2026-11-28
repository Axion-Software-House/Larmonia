# Guia de reconstrução do Portal Larmonia · pacote de referências oficiais da MIL

Data: 11/11/2026. Para um desenvolvedor que recebe só o pacote `Portal_Larmonia_Completo_Referencias_Oficiais_MIL_2026-11.zip`. Nenhum outro arquivo é necessário. Adaptado de `governanca-oficial-v1.1/GUIA_RECONSTRUCAO_PORTAL_LARMONIA.md`, preservado sem alteração.

## 1. Estrutura do pacote

| Pasta | Conteúdo |
| --- | --- |
| `codigo/` | Código-fonte com o histórico Git completo (commit `e099e59`, tag `stitch-d04-2026-11-10`, 53 commits, 54 tags, sem remotos). **Congelado:** não alterar para a documentação |
| `qa-navegador/` | Scripts de QA de navegador (Python + Playwright) e sementes fictícias `qa-state-*.json` |
| `governanca-oficial-v1.1/` | Governança Oficial v1.1 preservada: fonte normativa, matrizes, inventário, Guia Funcional atualizado, plano de adequação, requisitos de backend, guia de reconstrução original |
| `institucional/` | Documentos institucionais organizados por estado: `mil/oficial/`, `mil/provisorio-aprovado/`, `mil/revisao-em-desenvolvimento/`, `mil/versoes-historicas/`, `mil/apoio-e-formacao/`, `hierarquia/` (com `versoes-historicas/`), `lari/`, `mil-niveis-instrumentos/`, `complementares/` |
| `referencias-oficiais-2026-11/` | Decisões MIL-01 a MIL-12, inventário e índice das fontes, matriz de coerência e matriz de decisões atualizadas, adendo à Governança v1.1, plano final da Etapa A, relatório de consolidação, este guia |
| `auditoria-comparativa-mil/` | Os sete documentos da Auditoria Comparativa da MIL |
| `fase1-mil-etapa-a/` | Complementação da MIL e diagnóstico da Etapa A (histórico) |
| `documentacao/` | Guia Funcional original, consolidações, auditorias, correções, regressões, incorporações, propostas de governança anteriores (histórico) |
| `referencias-visuais/` | Referências do Stitch (P, C, D), Design System e referências D renderizadas |
| `evidencias/` | Capturas, comparações, logs e resultados das etapas anteriores e da auditoria P + C + D |
| `prototipo-clicavel/` | Protótipo clicável histórico do perfil Professor |
| `historico-pacotes/` | Índice dos pacotes entregues anteriormente |

**Dentro de `codigo/`:**

| Caminho | Conteúdo |
| --- | --- |
| `src/app/` | Rotas Next.js (App Router) |
| `src/features/` | Telas por perfil: `professor/`, `coordenacao/`, `institutional/` (D, S, A, T, F), `access/` |
| `src/domain/` | Regras de negócio: `people`, `responsibility`, `records`, `support`, `transitions`, `cycles`, `levelings`, `experiences`, `singular`, `institutional-overview` e outras |
| `src/components/` | Design System (átomos, moléculas, organismos, templates) |
| `src/styles/` | Folhas de estilo por etapa |
| `src/data/` | Catálogo de telas, dados fictícios de demonstração, conteúdo pedagógico |
| `src/infrastructure/` | Sessão (`session-repository.ts`), autoria demonstrativa (`use-acting-author.ts`), rascunhos, exportação CSV |
| `tests/`, `tools/verify_*.cjs` | Testes automatizados e verificações de domínio |
| `docs/` | Documentação técnica versionada (incorporações, correções, Design System, permissões) |
| `dist/` | Arquivos versionados do portal de referência e o Guia Funcional original; o build gera `dist/nova/` |

## 2. Pré-requisitos

- Node.js 22 ou superior (testado com 22.23) e npm.
- Python 3.10+ e Playwright, só para o QA de navegador.
- Acesso ao registro npm para `npm ci`.

## 3. Conferir o pacote

```bash
sha256sum -c Portal_Larmonia_Completo_Referencias_Oficiais_MIL_2026-11.zip.sha256
unzip Portal_Larmonia_Completo_Referencias_Oficiais_MIL_2026-11.zip
cd Portal_Larmonia_Completo_Referencias_Oficiais_MIL_2026-11
sha256sum -c MANIFESTO-SHA256.txt        # não cobre codigo/.git
cd codigo
git log -1 --oneline                      # e099e59
git tag --points-at HEAD                  # stitch-d04-2026-11-10
git fsck
git status --short                        # vazio
```

## 4. Instalar e verificar

```bash
cd codigo
npm ci
npx tsc --noEmit          # typecheck (strict)
npm test                  # testes automatizados e verificações de domínio
npm run test:legacy       # testes legados
npm run build             # exporta para dist/nova
```

Recomenda-se trabalhar numa **cópia** de `codigo/` para não alterar o pacote. O build não altera arquivos versionados.

## 5. Executar localmente

**Build estático (como nos QAs):**

```bash
python3 -m http.server 4180 -d dist
# abrir http://localhost:4180/nova/
```

**Desenvolvimento:**

```bash
npm run dev    # Next.js em http://localhost:4173/nova/
```

## 6. Acessar as telas

| Perfil | Endereço de entrada |
| --- | --- |
| Professor | `/nova/professor/inicio/` |
| Coordenação | `/nova/coordenacao/inicio/` |
| Direção | `/nova/direcao/d-01/` (D-01 a D-05 em `/nova/direcao/d-0N/`) |
| Direção na Coordenação | "Acessar Coordenação" na Direção, ou `/nova/coordenacao/inicio/?acting=direcao` |
| Acesso e estados | `/nova/compartilhado/s-01/` a `s-11/` |
| Atendimento | `/nova/atendimento/a-01/` |
| Técnico | `/nova/tecnico/t-01/` a `t-04/` |
| Formação MIL | `/nova/formacao/` e `/nova/formacao/f-02/` a `f-12/` |

A lista completa de rotas está em `governanca-oficial-v1.1/INVENTARIO_COMPLETO_PORTAL.md` e em `codigo/src/domain/navigation.ts`. Parâmetros comuns: `j=<jornada>` (por exemplo, `helena-v`), `s=<pedido>`.

## 7. Dados fictícios

- Ao abrir o Portal numa sessão nova, ele carrega a base de demonstração (`src/data/legacy-v18.json` e `demo-modalities.ts`).
- O estado fica no `sessionStorage` do navegador, chave `larmonia-integrated-v1`. Fechar a aba apaga a sessão.
- Para carregar uma semente mais completa, abra o Portal, depois o console do navegador:

  ```js
  sessionStorage.setItem('larmonia-integrated-v1', <conteúdo de qa-navegador/qa-state-c14.json>)
  ```

  Depois, recarregue a página.
- Um conteúdo inválido (por exemplo, `{}`) leva à tela de recuperação "Vamos preservar seus registros". É a proteção esperada.
- **Não use dados reais.** O Portal não tem autenticação nem proteção no servidor.

## 8. QA de navegador

```bash
pip install playwright && python3 -m playwright install chromium
# Use uma cópia descartável de qa-navegador ao lado de uma cópia de codigo,
# porque alguns scripts gravam capturas.
python3 -m http.server 4180 -d codigo/dist &
cd qa-navegador
bash executar_qa_completo.sh logs-qa     # 27 scripts; cerca de 25 a 30 minutos
```

- Os scripts esperam o Portal em `http://localhost:4180/nova`.
- O executor não regrava sementes; o texto antigo do `qa-navegador/LEIA.md` que manda gerar `qa-state-c02.json` está superado pela Correção 3.
- **Falha conhecida:** `qa_p04_06` (23 de 24), na verificação "P-04 shows correction mode": o texto aparece em caixa alta pelo CSS e o roteiro compara sem considerar isso.

## 9. Regras funcionais

| Documento | Para quê |
| --- | --- |
| `governanca-oficial-v1.1/GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_OFICIAL_V1.1.md` | Regras aprovadas pela Direção, com o estado atual e o que falta |
| `governanca-oficial-v1.1/GUIA_FUNCIONAL_ATUALIZADO.md` | Cada tela: funcionamento atual e aprovado |
| `governanca-oficial-v1.1/MATRIZ_*` | Decisões, competências, integração, visibilidade |
| `codigo/docs/` | Incorporações, correções e decisões técnicas por tela |

## 10. Limitações do protótipo

- Exportação estática do Next.js, sem servidor.
- Sem autenticação, autorização no servidor, banco de dados, integração Emusys ou auditoria imutável.
- A identidade de quem age vem do endereço (`/direcao/`, `acting=direcao`) e de textos fixos: é só demonstração.
- Restrições de informação só na interface.
- Data operacional fixa em 14/09/2026 (`referenceDate()`); carimbos de gravação pelo relógio do navegador.
- Validação automática só em Chromium headless; sem leitor de tela, Safari/iOS ou dispositivo físico.
- **O Portal não deve operar com dados pessoais reais.**

## 11. Continuar o desenvolvimento

- Criar um branch a partir de `e099e59`. Não reescrever o histórico nem as tags.
- Seguir `PLANO_ADEQUACAO_FUNCIONAL.md` e `REQUISITOS_BACKEND_ATUALIZADOS.md`, conforme a autorização da Direção.
- Toda decisão institucional nova deve ser registrada na Governança antes de virar código.
- Ler a Governança v1.1 junto com `referencias-oficiais-2026-11/ADENDO_GOVERNANCA_V1.1_2026-11-11.md` e as decisões MIL-01 a MIL-12.
- A Etapa A segue `referencias-oficiais-2026-11/PLANO_EXECUCAO_ETAPA_A.md`, só com autorização expressa da Direção.
