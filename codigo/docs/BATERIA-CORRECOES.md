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
| | | | | |

### 4.2 Coordenação (`corretor-coordenacao`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| | | | | |

### 4.3 Professor (`corretor-professor`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| | | | | |

### 4.4 Compartilhado: acesso, telas S, Formação, componentes (`corretor-compartilhado`)

| ID | Tela | Relato (quem viu e como) | Esperado (fonte) | Situação |
| --- | --- | --- | --- | --- |
| | | | | |

## 5. Rodadas

| Rodada | Data | Itens | Aprovados | Recusados | Bloqueados | Verificação completa |
| --- | --- | --- | --- | --- | --- | --- |
