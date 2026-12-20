# Bateria de correções por perfil

Branch: `feature/profile-correction-battery` (criada da `develop` em `c601521`, 20/12/2026).

Este documento é a **fila única** da bateria. Só a sessão principal o edita;
os agentes leem a regra comum (§1), o roteiro de acesso (§2) e **apenas a
seção do próprio perfil** (§4), e devolvem o resultado no formato do §3.

## 1. Regras comuns a todos os agentes

1. **Um defeito por vez**, do relato à correção mínima. Nada de refatorar,
   reformatar ou "aproveitar para melhorar" fora do item.
2. **Território fechado.** Cada agente só edita os caminhos que o seu arquivo
   em `.claude/agents/` lista. Se a causa estiver fora, para e devolve
   `precisa de: <agente>` com o arquivo e a linha.
3. **Leitura econômica:** `grep -n` para localizar e `sed -n 'A,Bp'` para ler
   um trecho; nunca abrir inteiro um arquivo com mais de 300 linhas. Em
   `documentacao/`, ler só o contrato citado no item (grep pelo código da tela).
4. **Saída de comando em arquivo** (`/tmp/claude-1000/bateria/<agente>-*.log`)
   e só o resumo na conversa (`tail`, `grep -E 'pass|fail|erro'`).
5. **Proibido:** commit, troca de branch, `git stash`, `npm install`,
   migração, carga (`db:*`), subir outro `next dev`, rodar `prettier` em
   arquivo inteiro, mexer em `tools/verify_*.cjs` ou `AGENTS.md`, credencial
   real, dado real de aluno, chamada ao Emusys.
6. **Mudança de schema Prisma ou migração:** não fazer; devolver `bloqueado:
   schema`.
7. **Regra que depende de decisão pendente** (`E8_PENDENCIAS_V1.6.md`, Direção,
   Coordenação ou jurídico): não decidir; devolver `bloqueado: decisão`.
8. **Visual aprovado** (Stitch, `VIS_TAREFAS_AXION_V1.6.md`): só muda se o item
   pedir. Preferências do cliente: sem cinza, sem caixa em volta de botão, sem
   informação repetida, sem índice A–Z nem ícone de gênero. Catraca de tokens:
   sem sombra literal, sem `border-radius:0`, espaçamento só `--space-1..7`.
9. **Teste do próprio item:** o arquivo de teste do perfil e o verificador de
   tokens. A bateria completa é do revisor, uma vez por rodada.

## 2. Contas de teste e reprodução

Servidor de desenvolvimento único em `http://localhost:4173` (já rodando; não
subir outro). Banco local `larmonia_dev` (Docker, porta 54329), só dados
fictícios. Senha fictícia comum: `Larmonia@Teste2026` (sem segundo fator).

| Conta | Perfil | Área | Usada no navegador |
| --- | --- | --- | --- |
| `direcao@larmonia.test` | Direção Fictícia | D-01 a D-05, decisões de A, T e F-10 | 6 sessões, 06 a 09/12 |
| `coordenacao@larmonia.test` | Coordenação Fictícia A (Kids, Base Musical, Formação Musical 7+) | C-01 a C-14 | 5 sessões, 09 a 10/12 |
| `professor@larmonia.test` | Prof(a) Marina Alves | P-01 a P-19, Formação F | 12 sessões, 06 a 09/12 |

Login por HTTP, um arquivo de cookies por agente:

```bash
J=/tmp/claude-1000/bateria/cj-<perfil>
curl -s -c $J -H 'Content-Type: application/json' -H 'Origin: http://localhost:4173' \
  -X POST http://localhost:4173/api/auth/sign-in/email/ \
  -d '{"email":"<perfil>@larmonia.test","password":"Larmonia@Teste2026"}' >/dev/null
curl -s -b $J http://localhost:4173/<rota>/ -o /tmp/claude-1000/bateria/<perfil>.html
```

As telas ainda leem o estado fictício do `portal-provider` (sessionStorage);
as rotas `src/app/api/<perfil>/` exigem sessão. Reproduzir pela rota de API ou
pelo HTML do servidor; conferência visual fica com a sessão principal.

## 3. Formato de devolução (máximo 15 linhas por item)

```
ID: BC-<P>-NN
Situação: corrigido | bloqueado: <motivo> | precisa de: <agente> | não reproduz
Causa: <arquivo:linha> — <uma frase>
Mudança: <arquivos alterados, uma frase cada>
Teste: <comando> → <n passaram / n falharam>
Risco: <o que pode ter sido afetado, ou "nenhum fora da tela">
```

## 4. Fila

Situações: `aberto` → `em correção` → `corrigido` (espera revisão) →
`aprovado` | `recusado` | `bloqueado`.

### 4.1 Direção (`corretor-direcao`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| BC-D-01 | D-01 (e C-01 depois, por `corretor-coordenacao`) | Usuários (20/12): querem atualizar o Emusys dentro do Portal por um botão na primeira página da Direção e da Coordenação, e que por padrão atualize sozinho. Hoje só existe o cron diário de 09:00 UTC. | Botão "Sincronizar com o Emusys" que dispara a reconciliação já existente; ao abrir a D-01/C-01, sincroniza sozinho se a última execução tiver mais de 15 min; mostra quando foi a última. Só Direção e Coordenação. Fora de produção o conector não existe: o botão diz que a integração está inativa neste ambiente. | aprovado (`158da0a`, `84dc3be`, `7143c52`) |
| BC-D-02 | Sincronização Emusys (todas as telas) | Usuários (20/12): rematrículas feitas no Emusys não aparecem no Portal; querem tudo puxado do Emusys em produção. Causa: webhook e cron só gravam a cópia técnica; só a carga G-03 (manual) cria aluno, Jornada e titular. | Reconciliação (cron, botão e automática) cria o que falta, aplica troca de professor, encerra Jornada de matrícula inativa e aponta disciplina sem mapeamento. Decisão: `DECISAO-DADOS-REAIS-PRODUCAO.md`. | aprovado (rodada 2) |
| BC-D-03 | D-01 Visão e D-05 Configurações | Levantamento (20/12): D-01 conta todas as Jornadas sem filtro de ativa (`direcao/visao.ts:67-80`); D-05 diz "Valores de demonstração" quando não há configuração salva. | D-01 só com Jornadas ativas (regra única de BC-D-02); D-05 chama de "valores padrão" o que é padrão. | aprovado (rodada 2) |
| BC-D-04 | Sincronia com o Emusys a cada mudança | Usuário (20/12): quer que toda modificação no Emusys chegue ao Portal. | Cada webhook do Emusys dispara na hora a sincronização da matrícula (cadastro, professor, substituição); `aula_cancelada` passa a ter rota; o que não tem webhook (agenda) é lido com a frequência que o plano da Vercel permitir. | aprovado (rodada 3): migração `20261227120000_substituicao_emusys` |

### 4.2 Coordenação (`corretor-coordenacao`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| BC-C-01 | C-01 | Depende de BC-D-01: colocar o mesmo componente de sincronização na primeira página da Coordenação. | Igual à D-01. | aprovado (`2fcad86`) |
| BC-C-02 | C-13 Encontros e Sessões | Usuários (20/12): querem criar tipos novos de oferta, e só a Direção pode criar. Hoje o banco aceita só "Encontro Musical" e "Sessão Musical" (`oferta_tipo_check`). Decisão do responsável técnico em 20/12: **a Direção cadastra tipos novos**; a Coordenação passa a usá-los. | Tabela de tipos de oferta com os dois atuais como semente; Direção cria tipo (nome, finalidade) na C-13; Coordenação escolhe entre os tipos ativos ao criar oferta; Coordenação não cria tipo (403). | aprovado (`0f59664`): migração `20261225120000_tipos_de_oferta`, aplicada só no banco local; indicações seguem com os dois tipos fixos |
| BC-C-03 | C-07 Relatórios (e C-04) | Usuários (20/12): "98 em elaboração" não é real. Causa: `relatorio.ts:91` chama de "Em elaboração" toda Jornada sem relatório. | Separar "Não iniciado" (sem relatório) de "Em elaboração" (rascunho do professor). | aprovado (rodada 2) |
| BC-C-04 | C-01, C-04, C-05, C-07 e listas da Coordenação | Levantamento (20/12): contagens e listas usam todas as Jornadas (`coordenacao/jornadas.ts:98`, `relatorio.ts:514-575`). | Só Jornadas ativas (regra única de BC-D-02). | aprovado (rodada 2) |
| BC-C-05 | Trocas e substituições (Coordenação) | Usuário (20/12): substituição acontece no Emusys (muda a agenda do professor); hoje a Coordenação precisa registrar à mão. | Ao sincronizar, o Portal reconhece a substituição pela agenda do Emusys (aluno, titular, professor da aula) e a registra sozinho. | aprovado (rodada 3): migração `20261227120000_substituicao_emusys` |

### 4.3 Professor (`corretor-professor`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| | | | | |
| BC-P-01 | P-05 Momento Atual | Levantamento (20/12): o bloco "Todos os registros da jornada" lê aulas, apoios e mapas do estado de demonstração (`record-views.tsx:914`, `journey-history.tsx:227-413`). | Ler do servidor, como já faz a versão da Coordenação. | aprovado (rodada 2) |

### 4.4 Compartilhado: acesso, telas S, Formação, componentes (`corretor-compartilhado`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| BC-X-01 | Menu lateral (todas as telas da Coordenação abertas pela Direção) | Usuários (20/12): na Direção existe "Acessar Coordenação"; na Coordenação não há botão para voltar à Direção. | Quando a sessão tem competência de Direção (inclusive com `acting=direcao`), o menu da Coordenação mostra "Voltar para a Direção" levando à D-01. Coordenação sem competência de Direção não vê o botão. | aprovado (`2784dff`): grupo "Acesso à Direção" na barra lateral; falta decidir se o aviso "Voltar à Direção" do topo sai |
| BC-X-02 | Navegação entre telas (todos os perfis) | Usuários (20/12): trocar de uma tela para outra demora demais. | Navegação com resposta imediata (indicação de carregamento na hora) e menos idas ao banco por troca de tela; medir antes e depois. | aprovado (`4ef030d`): cache de 30 s nas leituras; ganho em produção ainda não medido |
| BC-X-03 | S-01 Login (Professor, produção) | Usuários (20/12): no banco de produção o professor não consegue entrar; Direção e Coordenação, sim (a confirmar). | Professor com conta ativa entra. Sem acesso à produção daqui: achar no código o que difere no login do Professor e reproduzir localmente. | adiado a pedido do usuário; diagnóstico: provável conta sem senha ou sem competência `professor` em produção (convite por e-mail responde E-TMP) |
| BC-X-04 | Menu e visão institucional | Semestre sempre "2º semestre · 2026": `today` vem de `DEMO_REFERENCE_DATE = 2026-09-14` (`domain/records.ts`). | Em execução real, a data e o semestre vêm do servidor; os testes continuam com data fixa injetada. | aprovado (rodada 2) |
| BC-X-05 | Barra lateral, S-11, P-01, Formação F-01 a F-09 | Levantamento (20/12): sem nome na sessão aparecem "Priscilla · Direção (demonstração)" e "Marina Alves" (`portal-shell.tsx:517-523`, `staff-profile.tsx:47,138`); P-01 diz "Olá, Prof(a) Marina." a todo professor (`screen-page.tsx:38`); ofertas com id do protótipo mostram vídeo e material de demonstração (`classroom.tsx:68-69,274-310`). | Nome da própria conta; sem nome, rótulo neutro da área; nada de material de demonstração em oferta real. | aprovado (rodada 2) |
| BC-X-06 | Data de "hoje" no servidor | Revisão do BC-X-04 (20/12): o banco de produção está em UTC; entre 21h e 24h de Fortaleza o servidor achava que já era o dia seguinte. | Todo "hoje" do servidor no dia de Fortaleza, inclusive atrás do pooler (função `larmonia_hoje()`, migração `20261226120000_dia_de_fortaleza`). | aprovado (rodada 2) |

## 5. Rodadas

| Rodada | Data | Itens | Aprovados | Recusados | Bloqueados | Verificação completa |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 20/12/2026 | BC-X-01, BC-X-02, BC-X-03, BC-D-01, BC-C-01, BC-C-02 | 5 | 0 (3 recusas corrigidas na própria rodada) | 1 adiado (BC-X-03) | tsc 0 · npm test 230 + verificadores + fase0 96 · fase1 173/173 · build não rodado |
| 3 | 20/12/2026 | BC-C-05, BC-D-04 |
| 2 | 20/12/2026 | BC-D-02, BC-D-03, BC-C-03, BC-C-04, BC-P-01, BC-X-04, BC-X-05, BC-X-06 | | | | |
