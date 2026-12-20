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

## Complemento: titularidade a partir do Emusys (20/12/2026)

A Direção decidiu, na mesma data, duas regras sobre quem dá aula ao aluno.

1. **Troca definitiva.** Quando o professor da disciplina muda na matrícula do
   Emusys, a sincronização troca o titular da Jornada no Portal sozinha
   (BC-D-02). O período anterior fica no histórico. Uma troca feita pela
   Coordenação no Portal não é desfeita pela sincronização seguinte.
2. **Substituição pontual.** Quando uma aula do Emusys é dada por outro
   professor e o professor da disciplina na matrícula continua o mesmo, a
   sincronização registra sozinha a substituição nas datas dessas aulas
   (BC-C-05). O substituto recebe o acesso que a substituição já dá (E5) só
   nessas datas. A C-14 mostra a origem "Emusys", e a Coordenação pode desfazer.
   Turma ou ensaio com mais de um professor, e professor sem vínculo no Portal,
   continuam indo para a C-10 como divergência.

Isto substitui, para esses dois casos, "reconstruir titularidade pelo professor
da aula" entre as situações proibidas do CT v1.6 (INT-01), "Nenhuma troca
automática" e "diferença é indício para conferência" do adendo técnico do
Emusys, e "Professor de uma aula ≠ titular da Jornada" do E1 (PDV-02). O
Emusys continua sem distinguir titular de substituto: o Portal deduz, e a
dedução fica registrada na auditoria com a origem.
