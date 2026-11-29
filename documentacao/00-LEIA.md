# Portal Larmonia · Pacote Mestre para a AXION (FINAL CANDIDATO)

Data: 23/11/2026. **Candidato até a aprovação expressa da Direção.** Incorpora a resposta oficial do Emusys, a definição pedagógica final do Núcleo Singular, a confirmação do MISA, a correção do CT-20 e as tarefas visuais da AXION. **O sistema não está implementado nem homologado.**

Os pacotes anteriores continuam preservados como histórico.

## Estado

| Item | Situação |
| --- | --- |
| Definição funcional e institucional | Completa e rastreável (`01-auditoria-afi-01/v1.6/E9`) |
| Decisões funcionais pendentes | Nenhuma |
| Contradições entre regras vigentes | Nenhuma |
| Emusys | Resposta oficial registrada; conector especificado (INT-01); integração só de leitura por restrição da aplicação; sem credencial no pacote |
| Ato A-01 | Versão final para assinatura; **não assinado**; ato e anexo fora deste pacote |
| Restam | 2 homologações formais da Coordenação (sem nova escolha); 3 obrigações jurídicas e de dados; 5 dependências de fornecedor; 20 tarefas visuais e 7 técnicas da AXION; 5 atos da Larmonia |
| Telas | 17 verdes, 29 amarelas, 0 vermelhas, 19 fora da V1.0 |
| Implementação | Protótipo no navegador. F1.2 **não validada** pela AXION. F1.3 não autorizada |

## Ordem de leitura

1. `00-continuidade/DOCUMENTO_MESTRE_CONTINUIDADE.md` (versão 5)
2. `01-auditoria-afi-01/v1.6/E9_RELATORIO_PRONTIDAO_V1.6.md`
3. `01-auditoria-afi-01/v1.6`: E1, E2, CT, CA, E5, E7A, E4E, E8
4. `01-auditoria-afi-01/v1.6/INT_EMUSYS_RESPOSTA_OFICIAL.md` e `INT_EMUSYS_ADENDO_TECNICO_V1.6.md`
5. `01-auditoria-afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md`
6. Versões anteriores em `01-auditoria-afi-01`, pelos índices E4C (v1.4), E4D (v1.5) e E4E (v1.6)
7. `02-decisoes-e-governanca`, `03-pedagogico-mil`, `05-visual`, `../codigo/CLAUDE.md`, `07-conferencia-cff-01`, `08-reconciliacao-rfd-01`, `09-testes-historicos-navegador`
8. `00-continuidade/CHECKLIST_RECEBIMENTO_AXION.md` (versão 5; preencher e devolver)

## Código

| Item | Valor |
| --- | --- |
| Código de trabalho | `../codigo/` (antigo `06-codigo/retrato`) |
| Bundle | `06-codigo/portal-larmonia.bundle` (todos os ramos e marcas) |
| Marcos | `71796a1` (original), `592f6ad` (Fase 0) |
| Commit final | `29ae7e3968fa12738d921cc702647e6067e008c3` (ramo `fase1-fundacoes`; só documentação depois da F1.2) |

Para clonar: `git clone -b fase1-fundacoes 06-codigo/portal-larmonia.bundle portal`.

## Autonomia da AXION

A AXION implementa e escolhe a técnica. **Não redefine** regras pedagógicas, institucionais ou funcionais. Também não resolve conflitos por inferência nem por hierarquia.

## Dados

- Sem segredos, credenciais, backups ou registros identificáveis de alunos.
- O alerta continua: os nomes da fixture não têm comprovação de serem fictícios, e o rótulo demonstrativo da Direção usa o primeiro nome de uma diretora. A substituição depende de alteração autorizada.

## Integridade

- Nomes só em ASCII no `.zip` (`MAPA-NOMES-ARQUIVOS.md`).
- Para conferir: `sha256sum -c MANIFESTO-SHA256.txt`.
