# Conferência visual · F-12 Área do ministrante

**Data:** 11/12/2026
**Situação:** composição sem referência visual aprovada (Stitch), feita no padrão leve da F-11 por decisão da Direção (`DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md`). **Aguarda a conferência visual da Direção** (VIS §3.7). Esta página não aprova a tela.

**Como as capturas foram feitas:** servidor de desenvolvimento local, banco com dados fictícios (conta `ministrante@exemplo.invalid`, designada ministrante de uma oferta fictícia; participante "Prof(a) Marina Alves" com interesse, reflexão, aplicação, presença e devolutiva fictícias), navegador Edge sem interface, larguras de 1440 px (computador) e 390 px (celular). Não é a regressão visual automática (`npm run test:visual` exige o Playwright, ausente do projeto).

## Capturas

| Computador (1440 px) | Celular (390 px) |
| --- | --- |
| ![F-12 no computador](conferencia/f-12/f12-computador.png) | ![F-12 no celular](conferencia/f-12/f12-celular.png) |

## O que cada bloco faz

| Bloco | Conteúdo | Regra |
| --- | --- | --- |
| Cabeçalho | Título, data do servidor e número de ofertas ministradas | Só as ofertas com designação aberta para a conta |
| Seletor de oferta | Ofertas sob responsabilidade da conta | Nenhuma outra oferta aparece |
| Aviso | "Presença não é aprendizagem" | Guia funcional F-03 e F-05; sem nota, ranking ou selo |
| Material da oferta | Título, orientação, referência no Classroom e anexos | Lido por qualquer professor no mural da oferta (F-05) |
| Participantes | Seletor de participante | Interesse "Tenho interesse"/"Preciso de informações", encaminhamento ou presença na oferta |
| Reflexão e aplicação | Versão vigente, campos preenchidos, histórico e anexos do participante | Categoria D, livre na oferta ministrada (DI-08); só leitura |
| Presença | Presente, Ausente ou Dispensado; justificativa obrigatória na ausência ou dispensa | Uma por oferta e professor (o guia fala em presença por edição) |
| Conclusão | Concluída ou Não concluída, com os critérios observados | Decisão humana pelos critérios da oferta |
| Devolutiva | Devolutiva e próximo passo, com versões | Só o ministrante vigente; o professor a vê na F-07 |

## Perguntas para a Direção

1. A ordem dos blocos (material antes dos participantes) está adequada?
2. Presença, conclusão e devolutiva devem ficar empilhadas ao lado da reflexão (como está) ou em abas por participante?
3. Com muitos participantes, a Direção prefere o seletor (como está) ou uma lista com a situação de cada um (presença e devolutiva) antes de abrir o detalhe?
4. Os textos dos campos e do aviso estão adequados?

## Registro da decisão

| Data | Decisão da Direção | Ajustes pedidos |
| --- | --- | --- |
| — | Pendente | — |
