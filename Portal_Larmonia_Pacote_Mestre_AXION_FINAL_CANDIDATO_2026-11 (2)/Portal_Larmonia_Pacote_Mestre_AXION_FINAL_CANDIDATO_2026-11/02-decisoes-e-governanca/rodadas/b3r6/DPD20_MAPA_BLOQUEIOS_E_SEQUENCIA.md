# Caminho até a D-PD-20 · Mapa de bloqueios (E5) e sequência recomendada (E6)

Data: 17/11/2026. **Preparação documental; não autoriza iniciar a D-PD-20.** A D-PD-20 continua "Dependente de outra decisão" e não foi iniciada. Base: `DPD20_PREPARACAO_ARQUITETURA.md` (pacote `5f698ef5…`), preservado.

## E5 · Mapa de bloqueios

### 1. Condições de início (vigentes desde 16/11/2026)

| Condição | Situação em 17/11/2026 |
| --- | --- |
| Autorização expressa da Direção | **Pendente** |
| D-PD-21 decidida (teto financeiro) | **Pendente** |
| Bloco B2 (acessos e exportações) decidido | **Parcial:** D-PD-14 aprovada; **D-PD-15 e PDV-03 pendentes** |
| Bloco B3 (S1 a S5) decidido | **Atendida.** S1 a S5 deliberadas; PS-06 com condicionantes que não impedem o estudo |
| Respostas do Emusys | Recomendável, não obrigatória |
| Respostas jurídicas VJ-19 e VJ-17 | Recomendável |

### 2. Mapa

```
D-PD-21 (teto) ──────────────────────────────┐
D-PD-15 + PDV-03 (resto do B2) ──────────────┼──► INÍCIO da D-PD-20 (com autorização expressa)
Autorização expressa da Direção ─────────────┘
                                                       │
                                                       ▼
Respostas do Emusys ──► D-PD-18, PDV-02, D-PD-22 ─┐
Respostas do advogado ──► D-PD-16, RI-S4-02 ──────┤
Atos C1 e C2 da PS-06 ──► D-PD-13 ────────────────┼──► APROVAÇÃO DEFINITIVA da arquitetura
PDV-06 (configurações no servidor) ───────────────┤
D-PD-04, 08, 09, 19 (B1) ──► modelo lógico ───────┴──► BANCO DE DADOS definitivo
```

## E6 · Sequência recomendada

### Primeiro · Decisão imediata da Direção

Itens que destravam o caminho crítico ou dependem só da Direção:

| Item | Por que agora |
| --- | --- |
| **Autorizar o envio da mensagem ao Emusys** (e indicar os campos de remetente) | A resposta externa é a espera mais longa. Alimenta D-PD-18, PDV-02 e D-PD-22 |
| **Autorizar o envio do documento ao advogado** (V2, com VJ-16) | Alimenta D-PD-16, RI-S4-02 e, de forma recomendável, D-PD-15 e PDV-03 |
| **D-PD-21 · Teto financeiro** | Condição de início; restringe todas as alternativas de hospedagem e serviços |
| **PS-06 C1 · Ato de identificação da Direção** | Não depende de terceiros; a C2 depende dele |

### Segundo · Pode avançar enquanto aguardamos o Emusys e o advogado

- **Bloco B1 · Frente A** (D-PD-03 a 09, 11, 19), com parecer da Coordenação nas pedagógicas (04, 08, 19). Quatro delas destravam o modelo lógico.
- **PS-06 C2 · Ato do mecanismo de designação**, depois da C1.
- **Preparação da D-PD-15 e da PDV-03**: alternativas e impactos podem ser preparados; a decisão final se beneficia da VJ-13 e da VJ-17.
- **PDV-04, PDV-05 e PDV-06** (escopo da V1.0).
- **H3-06 · Tom de voz**, para os textos neutros e de continuidade.

### Terceiro · Depende da D-PD-21

- Escolha de hospedagem, banco de dados e serviço de autenticação.
- Modelo de contratação (equipe, fornecedor ou combinação).
- Dimensionamento de ambientes (testes, homologação, produção), monitoramento, cópias e guarda de segredos.

Nada disso é escolhido neste pacote.

### Quarto · Indispensável para iniciar formalmente a D-PD-20

1. Autorização expressa da Direção.
2. D-PD-21 decidida.
3. Bloco B2 decidido (falta D-PD-15 e PDV-03), **ou** decisão da Direção que altere essa condição (ver proposta abaixo).

O bloco B3 já está atendido.

**[Proposta] para decisão da Direção:** permitir que D-PD-15 e PDV-03 fiquem abertas durante o estudo arquitetural, desde que decididas antes da aprovação definitiva. Fundamento: as duas definem regras de autorização, que a arquitetura precisa suportar, mas não a escolha de infraestrutura. Risco: retrabalho no desenho da autorização se a decisão final divergir do previsto. **Esta proposta não altera a condição vigente.**

### Quinto · Pode ficar aberto durante o estudo, mas precisa ser resolvido antes da aprovação definitiva

| Item | Motivo |
| --- | --- |
| Respostas do Emusys (D-PD-18, PDV-02, validação da D-PD-22, token só de leitura) | Titularidade, integração e risco residual de escrita |
| Respostas jurídicas (D-PD-16; VJ-19, VJ-17, VJ-01, VJ-02, VJ-05, VJ-16) | Minimização, retenção, responsáveis, registros de conduta |
| PS-06 C1 e C2 (D-PD-13) | Configuração de competências e designação substituta |
| RI-S4-02 · Operacionalização | Encaminhamento prioritário (MIL 16.8) |
| PDV-06 · Configurações indispensáveis | Data de referência operacional e fuso no servidor |
| D-PD-04, 08, 09, 19 | Antes do banco de dados definitivo |
| D-PD-15 e PDV-03, se a proposta do item Quarto for aprovada | Regras de autorização |

### Não bloqueiam a V1.0

D-PD-10, D-PD-23 e D-PD-24 (bloco B7, depois da V1.0).

## Distinção necessária

Preparar documentação da arquitetura **não é** iniciar a D-PD-20. O início exige autorização expressa, mesmo com todas as condições atendidas.
