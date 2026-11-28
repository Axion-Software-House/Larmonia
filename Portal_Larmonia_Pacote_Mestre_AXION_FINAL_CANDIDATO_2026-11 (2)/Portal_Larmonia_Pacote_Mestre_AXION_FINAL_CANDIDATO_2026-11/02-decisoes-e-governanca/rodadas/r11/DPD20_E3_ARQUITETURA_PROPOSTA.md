# D-PD-20 · Etapa 3 · Arquitetura proposta (E1)

Data: 17/11/2026. **Proposta para avaliação. A+C é referência preferencial do estudo, não arquitetura aprovada.** Nenhuma tecnologia, fornecedor ou infraestrutura foi escolhido; nada foi implementado.

## 1. Visão geral

O Portal deixa de ser um site estático com dados na sessão do navegador. Passa a ser uma **aplicação com servidor**, no mesmo projeto do protótipo. Tem uma camada de serviços que aplica as regras aprovadas e um banco relacional gerenciado, acessível só pelo servidor.

```
 Navegador (telas Stitch)                Servidor da aplicação                         Serviços gerenciados
┌──────────────────────────┐  HTTPS   ┌──────────────────────────────────────┐      ┌──────────────────────────┐
│ Apresentação             │────────► │ Identidade e sessões                 │      │ Banco relacional         │
│ · telas P, C, D, S       │          │ Política de acesso (autorização)     │─────►│ (só o servidor acessa)   │
│ · navegação              │ ◄────────│ Serviços por módulo (M2 a M10)       │      │ Cópias gerenciadas       │
│ · rascunhos locais (B)   │ resultado│ Transversais: auditoria, versões,    │      └──────────────────────────┘
│ · sem regra de segurança │ ou erro  │   tempo, idempotência                │      ┌──────────────────────────┐
└──────────────────────────┘ padrão   │ Conector Emusys (isolado, leitura)   │─────►│ API Emusys (externa)     │
                                      │ Rotinas: sincronização, cópias       │      └──────────────────────────┘
                                      └──────────────────────────────────────┘      ┌──────────────────────────┐
                                                                                    │ Armazenamento das cópias │
                                                                                    │ externas (cifradas)      │
                                                                                    └──────────────────────────┘
```

## 2. Camadas

| Camada | Responsabilidades | Não faz |
| --- | --- | --- |
| **Apresentação** | Telas Stitch aprovadas; navegação; estados transitórios; rascunhos locais permitidos (6 operações da classe B); chamadas aos serviços; exibição dos erros padronizados (S-03, S-07 a S-10) | Autorizar, validar de forma definitiva ou guardar registros oficiais |
| **Aplicação e serviços** | Autenticação e sessões; política de acesso; regras de negócio (as de `src/domain`, portadas); validação; versão esperada; auditoria; versionamento; data e hora institucionais; transação por operação; orquestração da integração | Confiar em dados de identidade vindos do navegador |
| **Persistência** | Armazenamento relacional; integridade referencial; transações; versões e auditoria só por inclusão; privilégio mínimo; cópias | Ser acessada pelo navegador |
| **Integração** | Conector Emusys isolado, só leitura, com área de preparação e conciliação | Alterar registros pedagógicos; ser chamado pelas telas |

## 3. Fluxos principais

### 3.1 Operação de escrita (as 42 operações institucionais)

```
Tela ──(comando + versão esperada + chave da operação)──► Serviço
  1. Sessão válida?                         não → E-AUT (S-01)
  2. Política de acesso permite?            não → E-PERM (S-03), evento de acesso negado se restrito
  3. Chave da operação já processada?       sim → resultado anterior (E-DUP)
  4. Regras de negócio                      falha → E-VAL
  5. Versão esperada = atual?               não → E-VER (S-09)
  6. Transação: nova versão/registro + auditoria (data do servidor)
  7. Resultado com identificador e versão ──► Tela (S-10)
```

### 3.2 Leitura de informação restrita (C1, C3, D)

Política de acesso → finalidade declarada, quando exigida (C3, D) → registro de leitura (EN-33) → conteúdo. O C2 só é lido pela Direção não impedida.

### 3.3 Comunicação institucional e R5

- Ramo ordinário: C1, para a Coordenação não impedida.
- Ramo direto: C2, para a Direção.
- Encaminhamento imediato (R5): o acionamento acontece **fora do Portal**; o registro posterior entra em C2 e nunca é rebaixado.

Nenhuma notificação automática de situação sensível. Nenhuma marca ao professor da Jornada.

### 3.4 Sincronização com o Emusys

Rotina agendada → leitura paginada com limite de requisições → descarte de campos excedentes → área de preparação → conciliação → atualização das referências (VP-4) ou divergência para a C-10 → registro da execução. Em falha, vale a última leitura válida, com indicação de defasagem.

### 3.5 Cópias e restauração

Cópia diária gerenciada + exportação lógica horária cifrada (RR-2, candidata) → verificação automática → ensaio periódico de restauração em ambiente isolado (E5).

## 4. O que muda e o que se preserva

| Preserva | Muda |
| --- | --- |
| Telas Stitch, componentes, navegação | Publicação estática vira aplicação com servidor |
| Regras de `src/domain` e testes como especificação | Gravações saem dos componentes e viram comandos no servidor |
| Contrato de versão esperada (36 operações) | Estado na sessão vira banco relacional |
| Fontes únicas (titular, Momento, data de referência) | Autoria em texto vira identidade autenticada; data do navegador vira data do servidor |
| Rascunhos locais | Auditoria demonstrativa vira trilha transversal sem conteúdo restrito |

## 5. Elementos condicionados

| Elemento | Condição |
| --- | --- |
| Infraestrutura (IN-1 ou IN-2) e identidade gerenciada (AU-2) | VJ-14 e VJ-07 |
| Vínculos com o Emusys | Respostas do fornecedor |
| Contatos dos responsáveis; exportações | PDV-03; D-PD-15 |
| Retenção e eliminação | VJ-05; D-PD-16 |
| Configurações | PDV-06 |
| Competências e designações | PS-06 C1 e C2 |
| Atributos de Jornada e experiências | D-PD-04, 08, 09, 19 |
| RPO e RTO | Direção |
| Ciclo de vida das contas | LF-01 (E2) |

## 6. Documentos do pacote

- E2: módulos e contratos das 42 operações.
- E3: modelo lógico das 38 entidades.
- E4: segurança e governança.
- E5: integração, infraestrutura e recuperação.
- E6: os 14 casos pendentes.
- E7: transição, classificação da V1.0 e testes.
- E8: relatório executivo.
