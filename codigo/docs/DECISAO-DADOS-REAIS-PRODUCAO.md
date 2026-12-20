# Decisão: dados reais do Emusys em produção

**Data:** 20/12/2026
**Quem decidiu:** a Direção, na pessoa do responsável técnico autorizado
(João Marcello), em conversa de trabalho registrada nesta data.

## O que foi decidido

1. A pendência C-02 (hospedagem e transferência internacional de dados de alunos,
   banco Supabase nos EUA) está **resolvida pela Direção**. O Portal pode guardar
   e mostrar em produção os dados reais vindos do Emusys.
2. Em produção, os dados administrativos (pessoas, matrículas, rematrículas,
   professor responsável, período) vêm do Emusys e são atualizados
   automaticamente. Nenhuma tela de produção mostra dado de demonstração.
3. A Direção autoriza as correções de código necessárias para isso, inclusive a
   criação automática de alunos, Jornadas e vínculos pela sincronização.

## O que não muda

- O Emusys continua **somente leitura**: o Portal nunca grava nele.
- Credenciais continuam só no cofre do servidor de produção, nunca no repositório.
- Desenvolvimento e testes continuam com dados fictícios e com o simulador.

## O que esta decisão substitui

O trecho "Nenhum dado real pode entrar antes disso" de
`COMPATIBILIDADE-BANCO-GERENCIADO.md` (seção Região) e o item 2 de "O que ainda
impede o uso real" de `IMPLANTACAO-VERCEL.md`.
