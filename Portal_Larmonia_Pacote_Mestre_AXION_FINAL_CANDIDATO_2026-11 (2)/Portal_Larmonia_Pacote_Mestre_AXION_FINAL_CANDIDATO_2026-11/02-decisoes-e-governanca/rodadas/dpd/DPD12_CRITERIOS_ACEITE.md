# D-PD-12 · Critérios de aceite e testes negativos (S1 a S5)

Data: 16/11/2026. Propostos para deliberação. **Cumpri-los é condição para propor o aceite formal da correção de B28-S01; nada aqui resolve a pendência.**

## 1. Critérios de aceite

| Id | Critério | Regra |
| --- | --- | --- |
| AC-S01 | Os papéis aprovados funcionam: professor sinaliza, Coordenação avalia e encaminha, Direção abre, decide e encerra | DI-05 |
| AC-S02 | Toda decisão é versionada, com fundamentação restrita e parte compartilhável separadas | DI-02; DI-08 |
| AC-S03 | O critério é atribuído à situação, nunca à pessoa; nenhum dado de pessoa recebe classificação | DI-05 |
| AC-S04 | O acompanhamento pedagógico da Jornada continua durante e depois do tratamento; titularidade inalterada | Governança, princípios I e V |
| AC-S05 | O professor vê só "Em acompanhamento institucional" ou a comunicação neutra, conforme PS-02 e PS-03 | DI-05 |
| AC-S06 | Todos os atos aparecem na trilha imutável com autor, função, competência e data do servidor | DI-09; DI-10 |
| AC-S07 | Urgência operacional não classifica automaticamente uma situação; o recorte "Atenção institucional" permanece leitura | DI-05 |
| AC-S08 | Nenhum anexo, laudo, parecer externo ou documento jurídico é registrado | Regra declarada na D-02 |

## 2. Testes negativos

| Id | Teste | Vias |
| --- | --- | --- |
| TN-S01 | Professor tenta ver critério, fundamentação ou discussão de uma situação | Interface, endereço, API, busca, exportação |
| TN-S02 | Coordenação tenta ler fundamentação C2 da Direção | Endereço, API |
| TN-S03 | Usuário sem competência tenta abrir situação diretamente | API |
| TN-S04 | Tentativa de alterar ou apagar ato registrado | API; banco (BD-08) |
| TN-S05 | Pessoa em conflito tenta avaliar a própria situação (após PS-06) | API |
| TN-S06 | Professor tenta deduzir a existência de situação por mudança de estado, contagem, ausência de resposta ou ordem de listas | Interface, API |

## 3. Relação com a homologação

- **H1:** regras de domínio e fluxos.
- **H3:** governança (H3-05, aprovado) e comunicação.
- **H4:** H4-03 (testes negativos, aprovado) e H4-05 (restritos, pendente de definição).
- **H5:** P2 = 0 exige o aceite formal de B28-S01.
