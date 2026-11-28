# 01 — MATRIZ DE TELAS E PROVENIÊNCIA

| Tela | Nome | Origem Stitch | Desktop | Mobile | Situação |
|---|---|---|---|---|---|
| D-01 | Visão Institucional | `(4)(3)` | `Telas/D-01/Desktop` | `Telas/D-01/Mobile` | Composição aprovada |
| D-02 | Situações Sensíveis | `(4)(3)` | `Telas/D-02/Desktop` | `Telas/D-02/Mobile` | Composição aprovada |
| D-03 | Governança de Acessos | `(5)(3)` | `Telas/D-03/Desktop` | `Telas/D-03/Mobile` | Composição aprovada |
| D-04 | Auditoria Institucional | `(6)(3)` | `Telas/D-04/Desktop` | `Telas/D-04/Mobile` | Composição aprovada |

## Dimensões reais das capturas fornecidas

| Tela | Desktop screen.png | Mobile screen.png |
|---|---:|---:|
| D-01 | 1280 × 2466 | 390 × 1892 |
| D-02 | 1280 × 2580 | 390 × 2924 |
| D-03 | 993 × 1600 | 231 × 1600 |
| D-04 | 1018 × 1600 | 273 × 1600 |

**Cuidado:** D-03 e D-04 não possuem `screen.png` nativo em 1280/390; são capturas fornecidas pelo Stitch em dimensões diferentes. Não esticar e usar como verdade pixel a pixel. Usar `code.html` e renderizar com viewport 1280/390 para comparações de implementação, registrando eventuais dependências externas do HTML. As capturas originais permanecem imutáveis.

`DESIGN.md` é o mesmo nas três fontes, confirmado por SHA-256.

## Decisões de escopo

- Foram aprovadas composições visuais, não fidelidade literal dos dados, nem funcionamento dos botões do Stitch.
- O shell dos HTMLs não está rigorosamente uniforme entre telas D. Implementar com um **único shell compartilhado** derivado do Portal existente; preservar composições internas de cada D.
- O botão **Acessar Coordenação** e o retorno contextual à Direção são requisitos. Não criar uma cópia das telas C.
- A D-05 continua no catálogo funcional; não remover rota nem funcionalidade.
