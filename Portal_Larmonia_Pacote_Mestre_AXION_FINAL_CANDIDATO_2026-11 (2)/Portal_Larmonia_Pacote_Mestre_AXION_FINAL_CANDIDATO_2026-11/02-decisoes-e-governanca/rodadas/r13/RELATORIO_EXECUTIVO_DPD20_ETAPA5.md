# Relatório executivo · D-PD-20 · Etapa 5 (E5)

Data: 17/11/2026. Para a Direção e a Lari. **Nada foi implementado.** O plano está pronto para autorização específica.

## 1. O que já está definido?

- **Arquitetura A+C** como direção técnica preferencial. Detalhes no E1.
- **Decisões desta etapa** (E2):
  - D1: os 7 casos técnicos.
  - D2: gestão de contas por procedimento administrativo auditado (LF-01B).
  - D3: linha do tempo LT-1 ampliada.
  - D4: telas A01 a A03 confirmadas para S-01 e S-04 (após verificar a versão final) e produção autorizada das referências Stitch pendentes.
  - D5: **segundo fator obrigatório para Direção e Coordenação**.
  - Metas de projeto: **RPO de 1 h e RTO de 4 h**, a comprovar.
- **Esclarecimentos financeiros:** desenvolvimento coberto pelo contrato existente; API do Emusys incluída na mensalidade; infraestrutura a escolher depois, com o desenvolvedor. As estimativas da Etapa 4 ficam só como referência técnica de esforço.
- **Emusys:** mensagem enviada (confirmação da Direção); aguardando resposta.

## 2. O que permanece pendente?

Ver o E3:

- PS-06 C1 e C2;
- PDV-03, PDV-04 e PDV-06;
- D-PD-04, 08, 09, 15, 16, 18 e 19;
- canais da R5;
- H3-06;
- avaliação da Coordenação sobre a linha do tempo;
- verificação das telas A01 a A03 e produção das demais telas S;
- VJ específicas quando influenciarem decisões concretas;
- escolhas de autenticação e infraestrutura.

**Nenhuma é impedimento global.**

## 3. O que pode começar a ser desenvolvido?

Com autorização específica:

- **Fase 0 inteira.**
- **Fase 1**, com ambientes de desenvolvimento e dados fictícios (mecanismos de identidade, política, auditoria, versões e cópias).
- **Produção das referências Stitch das telas S**, em paralelo.

As fases 2 a 4 podem seguir nas partes que não dependem de atributos pendentes.

## 4. O que precisa ser decidido antes de cada fase?

| Fase | Antes de começar | Antes de concluir |
| --- | --- | --- |
| 0 | Autorização; conferência do contrato | Nenhuma |
| 1 | Escolha mínima de AU e de ambiente com o desenvolvedor | PS-06 C1 (competências reais); PDV-06 (valores) |
| 2 | Fase 1 aceita | D-PD-04, D-PD-19 (atributos) |
| 3 | Fase 2 aceita | Lista da linha do tempo (Coordenação); telas S aprovadas |
| 4 | Fase 3 aceita | D-PD-08, 09, 15; PDV-03; PS-06 C2 |
| 5 | Respostas do Emusys | VJ-07, VJ-14, D-PD-16; avaliação de segurança; canais da R5; H3-06 |

## 5. O que ainda depende do Emusys?

- Correspondência de identificadores (pessoa, aluno, professor, matrícula, instrumento).
- Histórico de professor e matrícula (verificação da PDV-02).
- Identificação dos responsáveis legais.
- Frequência e estratégia de sincronização.
- Permissões do token.
- Limite por IP ou por token.
- Ambiente de testes.

Isso afeta a fase 5a e a parte final da fase 2. **Os módulos pedagógicos seguem sem esperar.**

## 6. O que definir com o desenvolvedor sobre infraestrutura?

1. **O que o contrato de desenvolvimento cobre.** Não presumir cobertura de:
   - manutenção mensal;
   - configuração de infraestrutura e monitoramento;
   - ensaios de restauração;
   - produção das referências Stitch;
   - integração com o Emusys;
   - apoio à homologação;
   - avaliação de segurança independente.
2. **AU-1 ou AU-2**, com segundo fator para Direção e Coordenação.
3. **IN-1 ou IN-2**, ou outra opção que atenda aos requisitos do E1, seção 3.
4. **Como as metas de 1 h e 4 h serão atingidas e ensaiadas.**
5. **Titularidade das contas, das credenciais e da documentação em nome da escola.**
6. **IP de saída próprio para o conector**, se necessário.

## 7. Qual é a próxima autorização necessária?

**Autorização de implementação da Fase 0 (Preparação e testes)**, depois de conferir com o desenvolvedor a cobertura contratual.

Opcionalmente, na mesma autorização:

- a fase 1 com dados fictícios, condicionada às escolhas técnicas mínimas;
- o início da produção das referências Stitch das telas S.

## 8. Escopo preservado

- Código só lido (marco `71796a1`).
- Nenhuma alteração de código, telas, banco, SQL, dados reais, conexão com credenciais, contratação, despesa, implantação, homologação ou envio.
- Mantidos: 38 entidades; 62 operações; matriz das 24 D-PD (sem mudança de estado); Governança v1.1; Requisitos de backend v1.1; MIL; telas Stitch; B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; parecer B; H1 a H5 não homologados.
