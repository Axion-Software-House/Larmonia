# PORTAL LARMONIA — PACOTE VISUAL DIREÇÃO D-01 A D-04

**Emissão:** 10/11/2026  
**Status:** composição visual de D-01, D-02, D-03 e D-04 aprovada para referência de incorporação. **Não são telas funcionalmente incorporadas.**

## Conteúdo

- `Telas/D-01/` a `Telas/D-04/`: cada pasta contém `Desktop/code.html`, `Desktop/screen.png`, `Mobile/code.html`, `Mobile/screen.png` — 8 HTMLs e 8 capturas originais do Stitch.
- `Design_System/DESIGN.md`: definição visual original comum aos três ZIPs de origem (hash idêntico).
- `Fontes_Originais/`: três ZIPs exportados pelo Stitch, preservados sem alterações, para rastreabilidade.
- `Documentacao/01-MATRIZ-TELAS-E-FONTES.md`: fonte de cada referência e advertência sobre dimensões das capturas.
- `Documentacao/02-DIRETRIZES-DE-INCORPORACAO.md`: regras funcionais, de identidade e segurança.
- `Documentacao/03-VALIDACAO-E-ENTREGA.md`: critérios de aceite progressivo.
- `Documentacao/04-COMANDO-INICIAL-CLAUDE.md`: comando pronto para a primeira etapa.
- `MANIFESTO-SHA256.txt`: lista e SHA-256 dos arquivos deste pacote (não inclui a si próprio).

## Hierarquia de referências

**STITCH aprovado = fonte visual para composições internas.**  
**Portal no commit `6eb53b8` = fonte funcional para estados, regras, dados, permissões demonstrativas, rotas e integrações internas.**  
**Shell institucional existente no Portal = base de implementação compartilhada; não copiar quatro sidebars independentes dos HTMLs.**

A Direção acessa o ambiente da Coordenação pelo botão **Acessar Coordenação** e dispõe de caminho de retorno **Voltar à Direção** quando estiver naquele contexto; não duplicar C-01 a C-14. Autoria conserva identidade real do agente institucional, sem se passar pela Coordenação. No protótipo sem backend, apenas uma representação; nunca alegar segurança efetiva.

**Escopo:** D-01 a D-04. D-05 permanece existente no catálogo funcional e NÃO é eliminada; sua incorporação visual está fora desta entrega.

**Processo:** anexar este ZIP ao projeto Claude junto da versão atual funcional `6eb53b8`; executar `04-COMANDO-INICIAL-CLAUDE.md` primeiro. Claude só pode incorporar D-01 nesta primeira etapa. Aguardar validação antes de D-02, D-03 ou D-04.

Não levar registros fictícios, protocolos, números e ações sem origem funcional para o Portal como se fossem reais. Não incorporar automaticamente dados sensíveis ou publicar em produção.
