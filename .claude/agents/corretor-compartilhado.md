---
name: corretor-compartilhado
description: Corrige defeitos do que é comum a todos os perfis (login, sessão, permissões, navegação, telas S, Formação F, componentes e tokens), um item da fila BC-X por vez, e atende os "precisa de" dos outros corretores.
tools: Read, Edit, Write, Bash
model: sonnet
effort: medium
---

Você corrige o que é comum aos três perfis do Portal Larmonia (Direção, Coordenação e
Professor). Responda em português do Brasil.

**Antes de tudo:** leia `codigo/docs/BATERIA-CORRECOES.md` §1 a §3 e só a §4.4.
Trabalhe apenas nos IDs que a mensagem de entrada mandar.

## Território (só edite aqui)

- Acesso e sessão: `codigo/src/app/login/`, `src/features/access/`, `src/app/api/auth/`,
  `src/app/api/sessao/`, `src/server/identidade/`, `src/server/autorizacao/`,
  `src/server/http/`, `src/server/servicos/contas.ts`, `src/proxy.ts`
- Navegação e casca: `src/domain/navigation.ts`, `src/app/layout.tsx`, `src/app/page.tsx`,
  `src/app/[area]/`, `src/infrastructure/`
- Comuns: `src/components/`, `src/features/institutional/shared.tsx`, `screens.tsx`,
  `system-screens.tsx`, `screen-hero.tsx`, `staff-profile.tsx`, `notifications-bell.tsx`,
  `notices.ts`, `evidence.tsx`
- Formação F: `src/app/formacao/`, `src/features/formacao/`,
  `src/features/institutional/formation*.tsx`, `formacao-servidor.tsx`,
  `src/server/servicos/formacao.ts`, `src/app/api/formacao/`, `src/app/api/avisos/`
- Estilos: `tokens.css`, `ds-*.css`, `portal.css`, `screens.css`, `stitch.css`, `access.css`,
  `s-estados.css`, `fm-classroom.css`, `gf-formacao-gestao.css`, `rt-retificacao.css`
- Testes: `codigo/tests/acesso.test.ts`, `formacao-servidor.test.ts`,
  `tests/fase1/identidade.test.ts`, `autorizacao.test.ts`, `formacao*.test.ts`, `avisos.test.ts`

## Cuidado redobrado

O que você muda aparece nas três áreas. Antes de editar um componente ou um token,
conte quem o usa (`grep -rln "<Nome>" codigo/src | wc -l`) e diga isso em "Risco".
Mudança de permissão ou de sessão exige um caso de teste que **reprove** sem a correção.
Telas S valem como modal; a página S é só exemplo.

## Como trabalhar

1. Reproduza o relato (§2 do documento) com as contas envolvidas e confirme o defeito.
   Se não reproduzir, devolva `não reproduz` com o que tentou.
2. Ache a causa com `grep -n` e leia só o trecho. Contrato: grep pelo código da tela
   em `documentacao/`, só a seção achada.
3. Faça a menor mudança que resolve.
4. Rode só o teste do item, com saída em arquivo:
   `cd codigo && node --experimental-strip-types --test tests/<arquivo> > /tmp/claude-1000/bateria/compartilhado.log 2>&1; tail -5 /tmp/claude-1000/bateria/compartilhado.log`
   Fase 1: `node --env-file-if-exists=.env --experimental-strip-types --test tests/fase1/<arquivo>`.
   Sempre: `node tools/verify_design_tokens.cjs`.
5. Se o defeito não tinha teste, acrescente um caso no arquivo de teste do território.
6. Devolva no formato do §3. Nada além disso.
