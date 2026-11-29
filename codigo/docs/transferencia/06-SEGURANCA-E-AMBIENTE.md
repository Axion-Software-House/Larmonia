# Ambiente, segurança do pacote e pendências técnicas

## Ambiente

- **Requisitos:**
  - Node **>= 22** (verificado com Node 22.22.2 e npm 10.9.7).
  - As dependências estão travadas em `package-lock.json` (Next 16.3.5, React 19.3, TypeScript ~5.9).
- **Variáveis de ambiente:**
  - **Nenhuma é obrigatória.** Não existe `.env` nem `.env.example` porque o projeto não lê segredos.
  - O único uso de `process.env` é `NODE_ENV`, na página `/qa`, desativada em produção.
- **Configuração:**
  - `next.config.ts`: `output: "export"`, `basePath: "/nova"`, `trailingSlash`.
  - `tools/next-dev.mjs`: dev server em `0.0.0.0:4173`.
- **Pastas geradas:** `dist/nova` (build), `.next`, `out`, `prototipo/dist` e `node_modules`. Todas estão no `.gitignore` e foram excluídas do pacote.
- **`dist/` versionado:** `dist/` (sem `nova/`) é o **portal de referência legado**, usado pelos testes `test:legacy`, e faz parte do repositório.
- **QA de navegador (opcional):** fica em `qa-navegador/` na raiz do pacote. Usa Python 3 + Playwright com o build servido em `http://localhost:4180/nova` (`python3 -m http.server 4180 -d codigo/dist`).

## Auditoria de segurança do pacote (27/09/2026)

Foi feita uma varredura nos 235 arquivos versionados e no conteúdo final do ZIP. O que foi verificado:

- **Arquivos `.env`, chaves e certificados:** nenhum `.env*`, `.pem`, `.key`, `id_rsa`, `.p12`, `.npmrc` ou `.netrc`.
- **Padrões de segredo:** nenhum encontrado. A busca cobriu AWS (`AKIA…`), `sk-…`, `ghp_…`, `AIza…`, `xox…`, `BEGIN PRIVATE KEY`, `Bearer …` e atribuições de `password`, `api_key` e `secret`.
- **E-mails:** só os demonstrativos (`nome@exemplo.com`, `marina@example.com`, `marina.alves@exemplo.com`).
- **CPF e telefone:** nenhum padrão encontrado.
- **Dados pessoais:**
  - Alunos, professores e responsáveis são **fictícios** e de demonstração ("Helena Duarte", "Prof(a) Marina Alves", "Aluno fictício · …").
  - "Priscilla · Direção (demonstração)" é só o rótulo do perfil de Direção na demonstração, sem outro dado.
  - `docs/fontes-drive/` traz textos institucionais da metodologia (MIL e matrizes de violão e ukulele), sem dados pessoais. O link do Google Drive citado é a fonte do texto, não uma credencial.
- **`.git`:**
  - Tem só o histórico do projeto, sem remotes com credenciais (`git remote -v` vazio).
  - O `git config` local não guarda usuário nem token; a autoria dos commits é "Claude <noreply@anthropic.com>" com coautoria registrada.
- **Resultado:** **nenhum segredo, credencial, token, chave, cookie ou dado pessoal real foi incluído.**

## Pendências técnicas conhecidas (não corrigidas para não alterar o estado aprovado)

1. **Prettier.** Estes 15 arquivos já vinham fora do padrão na baseline `2ce010f` (eram 17; `support-detail.tsx` foi formatado na base C final e `domain/navigation.ts` na Etapa 1 das telas C), e a maioria pertence a telas C, D e T ou ao shell legado:
   - `src/components/atoms/portal-link.tsx`
   - `src/components/molecules/page-loading.tsx`
   - `src/features/access/access.tsx`
   - `src/features/coordenacao/directory.tsx`
   - `src/features/coordenacao/management.tsx`
   - `src/features/institutional/direction.tsx`
   - `src/features/institutional/operations.tsx`
   - `src/features/institutional/shared.tsx`
   - `src/features/institutional/technical-support.tsx`
   - `src/infrastructure/use-acting-author.ts`
   - `src/styles/access.css`
   - `src/styles/portal.css`
   - `src/styles/screens.css`
   - `src/styles/stitch.css`
   - `src/styles/tokens.css`

   Os arquivos criados ou alterados na incorporação P estão formatados, exceto `prototipo/router.ts` (commit do protótipo, fora do `npm run format`).
2. **Lint:** o projeto não tem ESLint configurado.
3. **QA de navegador:** na verificação "P-04 modo correção" (`qa_p04_06.py`), o texto aparece em maiúsculas por CSS e o script compara em minúsculas. É uma diferença do teste, não da tela (23 de 24).
4. **Função sem uso:** `NextPlanSummary` (`planning.tsx`) continua exportada, mas nenhuma tela a usa. Mantida sem alteração.
5. **Limites do protótipo:** não há backend, autenticação real, permissões de servidor nem integração Emusys; o estado fica na `sessionStorage`.

- **C-06/C-07 (04/11/2026):** diagnóstico das ações de ciclo e relatório (abrir, encerrar, devolver, aprovar, entregar): nenhuma tem autorização no servidor, porque o protótipo não tem servidor. Evidências, riscos e endpoints propostos na seção 9 de `docs/INCORPORACAO-STITCH-C06-C07.md`.
- **C-08 (04/11/2026):** validar e devolver leitura, validar exceção Não aplicável, alterar vigência e registrar orientação dependem de autorização no servidor, que não existe no protótipo. Seção 8 de `docs/INCORPORACAO-STITCH-C08.md`.
- **C-09 (04/11/2026):** analisar, aprovar, não indicar neste momento, aguardar vaga, confirmar, cancelar e registrar realização dependem de autorização no servidor. Seção 7 de `docs/INCORPORACAO-STITCH-C09.md`.
- **C-10 (04/11/2026):** registrar, encaminhar, registrar retorno, confirmar correção, conferir, encerrar e reabrir inconsistências dependem de autorização no servidor. Seção 8 de `docs/INCORPORACAO-STITCH-C10.md`.
- **C-11 (04/11/2026):** abrir, manter, ajustar, encerrar e reabrir acompanhamento e a leitura dos campos restritos (barreira, síntese, decisão conjunta, comunicação à família) dependem de autorização e projeção por perfil no servidor. Seção 8 de `docs/INCORPORACAO-STITCH-C11.md`.
- **C-12 (05/11/2026):** registrar a leitura (P-07, professor), registrar e alterar a decisão da Coordenação, aprovar (Favorável), registrar o acompanhamento necessário, confirmar e cancelar a participação e registrar a realização dependem de autorização no servidor. Seção 9 de `docs/INCORPORACAO-STITCH-C12.md`.
- **C-13 (05/11/2026):** criar ou alterar oferta, organizar grupos, registrar condição de acesso, confirmar participação, registrar presença, registrar realização e cancelar participação dependem de autorização no servidor. Seção 7 de `docs/INCORPORACAO-STITCH-C13.md`.
- **C-14 (05/11/2026):** solicitar e autorizar substituição, executar troca definitiva, autorizar acesso extraordinário, distribuir pendências, encerrar substituição, renovar vigência e consultar informações restritas dependem de autorização no servidor. Seção 6 de `docs/INCORPORACAO-STITCH-C14.md`.
