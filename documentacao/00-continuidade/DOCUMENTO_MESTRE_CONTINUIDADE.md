# Portal Larmonia · Documento Mestre de Continuidade

**Versão 5** (23/11/2026, Consolidação final para transferência). Substitui a versão 4, preservada no histórico Git e no pacote `FECHAMENTO_INSTITUCIONAL`.

Pacote: **FINAL_CANDIDATO**, candidato até a aprovação expressa da Direção. A etapa de definição funcional e institucional está documentada por completo. O que resta são atos institucionais, validações e trabalho técnico.

Este documento é a porta de entrada para quem continuar o projeto. Ele indica onde estão as regras, mas **não substitui** os documentos que as contêm.

## 1. Onde está cada coisa

**Índices:**

- E4C v1.4: todas as regras vigentes até a v1.4;
- E4D v1.5: Ato A-01 e decisão A-02;
- E4E v1.6: Emusys, Núcleo Singular, MISA, CT-20 e tarefas visuais.

| Tema                                               | Documento vigente                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Decisões                                           | E1 v1.6 → v1.5 → v1.4 → v1.3 → v1.2 → v1.1 (da mais recente para a mais antiga)                                           |
| Contratos novos e modificados                      | **CT v1.6**; contratos das 42 operações em `rodadas/r11` e `rodadas/fase0/F6`                                             |
| Critérios de aceite                                | **CA v1.6**; matriz negativa da Fase 0; testes históricos de navegador como referência (`09-testes-historicos-navegador`) |
| Permissões                                         | **E5 v1.6**                                                                                                               |
| Modelo de dados e estados                          | E7A v1.4, v1.5 e **E7A v1.6**; modelo lógico em `rodadas/r11`                                                             |
| Compatibilidade                                    | **E2 v1.6**; E2 v1.5; E2 v1.4; E2 v1.3 (estados do relatório); E2 v1.2 (CF-01 a CF-21)                                    |
| Reconciliação final                                | `08-reconciliacao-rfd-01`; correções executadas em `REGISTRO_CORRECOES_RFD01.md`                                          |
| Pendências e prontidão                             | **E8 v1.6**, **E9 v1.6**                                                                                                  |
| Telas                                              | E3 v1.2 (inventário), E3 v1.3 e v1.4 (reclassificações)                                                                   |
| Visual                                             | **VIS v1.6 (tarefas VT-01 a VT-20 da AXION)**; E6 v1.2; RFD-01.4                                                          |
| Técnico                                            | E7 v1.2                                                                                                                   |
| Governança, MIL, institucional, Stitch, DS, código | Pastas `02` a `06`                                                                                                        |

## 2. Hierarquia

1. Manifestações da Direção, da mais recente para a mais antiga.
2. Governança Oficial v1.1 e MIL, onde não foram modificadas.
3. CT v1.6 sobre os contratos anteriores, onde os modifica.
4. Stitch para a aparência; base funcional para o comportamento.
5. Protótipo e testes históricos só onde não contrariam as decisões.
6. **Obrigações legais prevalecem sobre normas internas** (A-01, art. 14).

## 3. Estado atual

| Item                                | Estado                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------- |
| Definição funcional e institucional | Completa e rastreável                                                                     |
| Decisões institucionais pendentes   | Nenhuma                                                                                   |
| Contradições entre regras vigentes  | Nenhuma                                                                                   |
| Ato A-01                            | Versão final para assinatura preparada; **não assinado**; anexo A-01.1 **não preenchido** |
| Telas                               | 17 verdes, 29 amarelas, 0 vermelhas, 19 fora da V1.0                                      |
| Implementação                       | Protótipo no navegador; nenhuma funcionalidade da V1.0 implementada operacionalmente      |
| F1.2                                | **Não validada** pela AXION                                                               |
| F1.3                                | Não autorizada                                                                            |
| Homologação                         | Não declarada                                                                             |

## 4. Decisões vigentes (resumo)

- **Direção:**
  - GOV-01 a GOV-06;
  - acesso integral e equivalente (GOV-02; A-01, art. 4º);
  - PS-06 e A-01;
  - CF-24.
- **Núcleos e Coordenação:**
  - GOV-03;
  - D-PD-25, com mapeamento institucional controlado para o Emusys (atualizada pelo adendo da Direção de 03/12/2026: classificação inicial por matrícula, pela etapa IM ou pela idade, e transição curricular decidida pela Coordenação; `01-auditoria-afi-01/v1.6/ADENDO_D-PD-25_CLASSIFICACAO_TRANSICAO_2026-12-03.md`);
  - CF-04, D3, P-R4, D7.
- **Singular (definição final):**
  - Nível 1: Coordenação organiza; professor regular;
  - Nível 2: Conselho colaborativo; professor regular;
  - Nível 3: troca efetiva pela C-14; registros pela P-04; C-11 acompanha.
  - O vínculo do especializado sem titularidade (D4) e o cenário B foram substituídos.
- **Conselho:** GOV-04 e A-02 (abrir, contribuir, síntese, encaminhamentos, encerrar). Reabertura fora da V1.0, sem proibição institucional.
- **Pedagógico:**
  - MISA confirmado pela Direção;
  - MIL-04;
  - LT-1 e CF-23;
  - DV-10 e P-R7.
- **Experiências:** D1; D-PD-26; D2 e P-R3; D5 e P-R1; D6 e P-R2.
- **Dados e integração:**
  - D-PD-15 e D-PD-16;
  - D-PD-18 (leitura apenas, por restrição da aplicação);
  - PDV-02 (titularidade oficial do Portal);
  - PDV-03 (responsável financeiro ≠ legal);
  - PDV-06.
- **Visual:** telas aprovadas preservadas; telas e composições pendentes são tarefas da AXION (VIS v1.6).
- **Fora da V1.0:** D-PD-11, D-PD-23, D-PD-24, EF-01 a EF-10.

## 5. Pendências (E8 v1.6)

| Classe                                              | Itens |
| --------------------------------------------------- | ----- |
| Decisões funcionais pendentes                       | 0     |
| Validações formais da Coordenação, sem nova escolha | 2     |
| Jurídicas e de dados                                | 3     |
| Tarefas visuais da AXION                            | 20    |
| Fornecedores                                        | 5     |
| Técnicas da AXION                                   | 7     |
| Atos da Larmonia                                    | 5     |

## 6. Limites

A AXION implementa e escolhe a técnica. **Não redefine:**

- regras pedagógicas, institucionais ou funcionais;
- permissões;
- segurança obrigatória;
- identidade visual;
- escopo;
- custos.

**A AXION também não:**

- ativa fluxos sensíveis antes da validação jurídica;
- usa em definitivo o Nível 3 e o MISA antes da homologação formal da Coordenação;
- escreve no Emusys ou expõe funções de escrita no conector;
- usa credencial real ou dados reais em desenvolvimento;
- cria layout por inferência;
- usa dados pessoais reais;
- precisa conhecer a pessoa designada pelo A-01;
- inicia fase sem autorização.

## 7. Ordem recomendada

1. **Direção:** conferir e aprovar ou não o pacote; assinar o A-01.
2. **AXION:** recebimento (Checklist v5) e validação da F1.2.
3. **Direção:** autorizar a F1.3.
4. **AXION:**
   - F1.3;
   - F1.4, com a política de acesso, o impedimento e a designação excepcional;
   - F2;
   - Fase 3 (Singular e Conselho), depois da validação pedagógica.
5. **Em paralelo:** validações jurídica, pedagógica e visual; Emusys; anexo A-01.1 quando a Direção decidir.
6. **Homologação:** só a Direção homologa.
