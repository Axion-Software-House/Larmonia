# Telas S · reconstrução e criação sem referência Stitch

Data: 01/12/2026. Atende `VIS_TAREFAS_AXION_V1.6.md` (VT-01 a VT-09) e o critério visual §3.8: **toda reconstrução sem referência original é identificada como tal.**

Base: decisão VIS-AX (E1 v1.6), que manda criar as telas S "no padrão aprovado" sem referência Stitch. A regra anterior de `CLAUDE.md` e do `DS-LARMONIA.md` §3 ("não criar telas S sem referência Stitch aprovada") foi superada por essa manifestação mais recente da Direção, conforme a hierarquia do Documento Mestre. Nenhuma identidade visual nova: só tokens, classes e componentes existentes.

## S-01 e S-04 (VT-09) · RECONSTRUÇÃO

- As referências A01 a A03 **não foram localizadas** no pacote (`documentacao/`) nem em `codigo/docs/`. Nada é declarado recuperado.
- As telas `LoginScreen` e `RecoveryScreen` (`src/features/access/access.tsx`, `src/styles/access.css`) são **reconstrução** pelos padrões aprovados.
- Ajustes desta entrega:
  - a S-01 passa a ser a entrada do sistema: rota `/login/` (`/nova/login/`); a raiz `/nova/` redireciona para ela;
  - retirado o seletor "Versão de demonstração" (o usuário não escolhe perfil nem privilégios ao entrar, catálogo S-01);
  - oculto o link "Primeiro acesso · Ativar minha conta" (ativação por convite depende da F1.3, LF-01B); o fluxo segue em `?modo=primeiro-acesso` para conferência;
  - sem servidor de identidade, a entrada abre a área docente (P-01). A área real virá do perfil autorizado da conta (F1.3, AU-1);
  - os ícones continuam do `lucide-react`, por decisão do desenvolvedor responsável pelas telas (divergência com a regra do átomo `Icon` registrada para conferência).

## S-02, S-03, S-05 a S-10 (VT-01 a VT-08) · CRIAÇÃO NO PADRÃO APROVADO

Arquivos: `src/features/institutional/system-screens.tsx` e `src/styles/s-estados.css` (prefixo `.sx-`).

- Abrem dentro do shell da área de origem (`?requester=professor|coordenacao|direcao`; padrão professor), mantendo menu, barra e navegação aprovados.
- Reaproveitam `lp-rec`, `lp-rec-card`, `RecordTitle`, `SoftChip`, `Segmented`, `PageLoading`, `lp-pend-*`, `lp-rec-primary` e `lp-rec-soft-button`.

| Tela | Tarefa | Erro | Conteúdo |
|---|---|---|---|
| S-02 Notificações | VT-01 | — | Avisos reais da área: professor = `teacherAttention` (mesma fonte da P-01/P-11); Coordenação = pedidos com "Ação da coordenação" (fila da C-02); Direção = sem fonte no protótipo, estado vazio. Não lidos / Histórico; marcar como lido não resolve a pendência |
| S-03 Sem acesso | VT-02 | E-PERM | Sem revelar conteúdo; sem sugerir autoconcessão; voltar à área ou suporte |
| S-05 Tudo em dia | VT-03 | — | Sem métricas ou alertas de enchimento |
| S-06 Carregamento | VT-04 | — | Estrutura + `PageLoading`, mantido para inspeção |
| S-07 Erro recuperável | VT-05 | E-TMP | Nada enviado; rascunho preservado; tentar de novo volta à origem |
| S-08 Conexão interrompida | VT-06 | E-TMP | Distingue rascunho (guardado) de envio (não confirmado); sem promessa de modo offline |
| S-09 Conflito de versão | VT-07 | E-VER | Versão atual × rascunho; nada sobrescrito; passos para reaplicar |
| S-10 Confirmação e próximo passo | VT-08 | E-DUP | `?situacao=salvo|enviado|aprovado|entregue`; `?repetida=1` mostra o resultado original sem nova gravação |

## Pendente

- Conferência visual e funcional pela Direção antes da homologação (VIS §3.7).
- Ligação real aos erros do servidor (F1.4). A sessão (F1.3) está ligada: ver "Ligação ao servidor de identidade" abaixo.

## Ligação ao servidor de identidade (02/12/2026)

S-01 e S-04 usam o servidor da F1.3 (commit `8ad17c5`, mesclado na `develop` em `5fba5d4`). Prova de navegador com banco descartável e contas fictícias (`@exemplo.invalid`), sem dado real:

1. Convite da Direção abre o primeiro acesso; senha fraca é recusada; a conta fica pronta.
2. Senha errada mostra "E-mail ou senha incorretos."; a Direção sem segundo fator é levada à ativação (chave em grupos), código errado é recusado, 10 códigos de reserva são exibidos e a área D-01 abre. Cookie de sessão HttpOnly e SameSite=Lax; `get-session` por HTTP responde 404.
3. Nova entrada pede o código do aplicativo; o código de reserva também entra.
4. Professor cria a senha pela S-04 (`?token`) e entra direto na P-01.
5. Recuperação responde de forma genérica; link já usado é recusado ("O link expirou ou já foi usado.").

Regressão visual das 13 rotas em 2 tamanhos contra a `develop` anterior: 26/26 capturas com 0% de diferença (`docs/fase1/f12-evidencias/regressao-visual-telas-acesso.json`). As capturas S-01 e S-04 ficam fora do repositório.
- Inclusão destas telas na regressão visual (E8 v1.6, F-03).

## Renovação visual com a logo oficial (06/12/2026)

Pedido do responsável pelo projeto, em 06/12/2026: aplicar nas telas de acesso as cores da logo oficial (`public/logo-larmonia.jpg`), com um visual mais moderno e movimento cinematográfico sutil, e criar o favicon a partir da logo. Como S-01 e S-04 não têm referência Stitch, a renovação não diverge de tela aprovada. As demais telas não mudam.

- **Cores da logo** em `tokens.css`: `--brand-logo-blue` (#5f7fba), `--brand-logo-coral` (#cd5556) e `--brand-logo-yellow` (#edcc5b), além de `--depth-brand`, `--ring-focus`, `--type-display`, `--duration-slow` e `--ease-cinema`. Os papéis Stitch existentes não mudam.
- **Layout:** palco da marca à esquerda (símbolo da logo em camadas sobre placa clara, aurora nas cores da logo, pauta musical e pequenas estrelas) e o cartão do formulário à direita, com o fio nas três cores da logo. Em telas de até 960 px, o palco vira uma faixa no topo e o cartão sobe sobre ela. O palco é decorativo (`aria-hidden`); o nome acessível continua no logotipo do cartão.
- **Movimento:** entrada encadeada (palco, símbolo, cartão e campos, também a cada etapa nova) e ambiente lento (aurora de 26 a 38 s, flutuação do símbolo, brilho da estrela). Tudo é desligado com `prefers-reduced-motion`.
- **Textos do palco** ("Portal Larmonia", "Jornada Musical" e a frase de apoio) são de interface e não criam regra.
- **Ícones:** `src/app/favicon.ico` (16, 32 e 48 px), `icon.png` (512 px) e `apple-icon.png` (180 px), pela convenção de arquivos do Next. Saem de `tools/marca/gerar_marca.py`, que também gera as camadas do símbolo em `public/marca/`. O `public/favicon.svg` antigo (letra "L") foi removido.
- `access.css` passou a usar só tokens: os literais do arquivo (16 tamanhos de fonte, 3 cores, 2 sombras e 1 raio) saíram, e as classes sem uso (`access-alt`, `access-area(s)`, `access-demo`, `access-log`, `access-module`) foram removidas.
- **Placeholders (06/12/2026):** todos os campos das telas de acesso têm uma instrução curta na mesma voz ("Digite seu e-mail institucional", "Digite sua senha", "Crie uma nova senha", "Repita a nova senha", "Digite os 6 números", "Digite um código de reserva", "Digite o e-mail da sua conta"). O placeholder complementa o rótulo e não o substitui. O e-mail da S-04 passou a usar o mesmo componente do login.

## Entrada imediata depois do login (22/12/2026)

Pedido do responsável pelo projeto: com o login certo, a pessoa via só o formulário até a área abrir. Agora, assim que o servidor aceita o acesso (senha ou segundo fator), o formulário dá lugar ao carregamento padrão do portal (`PageLoading`), com o texto "Acesso confirmado. Abrindo o portal…". A situação da sessão passa a ser lida uma vez, e não duas. Senha errada continua no formulário, com a mensagem de erro. A sessão continua conferida no servidor antes de cada tela.
