# Formação MIL na V1.0, anexos (VJ-15) e reabertura da Área do ministrante (F-12)

**Data:** 11/12/2026
**Origem:** manifestação da Direção do projeto, comunicada pelo responsável pelo projeto na AXION.
**O que muda em relação à documentação:**
- a Formação MIL (F-01 a F-11), classificada no E3 v1.2 como "C (posterior)" (PDV-04), entra na V1.0, com dados no banco do Portal;
- a política de anexos (VJ-15) é liberada pela Direção para a Formação MIL: o ESC-49 deixa de ser POS-V1 nesse módulo;
- a Área do ministrante (F-12), retirada em 09/12/2026 (`DECISAO-RETIRADA-AREA-MINISTRANTE.md`), volta, com o ministrante designado por oferta.

## Decisões

| Ponto | Decisão |
| --- | --- |
| Modelo de dados (EN-36 "a levantar quando autorizado") | Registro versionado por tipo, oferta e professor (`formacao_registro`), com os estados do guia funcional como tipos próprios: interesse (inscrição), presença, conclusão e devolutiva; estados de cada tipo restritos também no banco |
| Anexos (VJ-15) | Guardados no próprio banco (`formacao_anexo`): PDF, PNG, JPG ou TXT de até 2 MB, como no protótipo; só inclusão; leitura com a mesma permissão do registro a que pertencem; nenhum serviço novo |
| Ministrante (F-12) | Profissional com conta ativa no Portal, designado pela Coordenação ou pela Direção na F-11; o acesso vale só para a oferta designada e só enquanto a designação estiver aberta; sem acesso às Jornadas dos alunos nem a informações restritas da Coordenação |
| Tela F-12 | Sem referência visual aprovada: composição no padrão leve da F-11, a validar na conferência visual da Direção |

## Pendência

Anexar a manifestação formal da Direção em `documentacao/` quando existir por escrito, para que a decisão fique rastreável pela hierarquia oficial.
