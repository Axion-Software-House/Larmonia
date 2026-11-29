# Revisão visual 4

Escopo: preservar as decisões pedagógicas já aprovadas e reorganizar o protótipo publicado. CSS comum aplicado às 63 telas; composição específica refeita em P-01 a P-08, nas listas e formulários conectados e na gestão de Recital.

## Problemas identificados no código da revisão 3

- Perfil Professor era automaticamente forçado ao modo estreito ao mudar de tela, mesmo no computador.
- Agenda, atenção e Mural formavam uma coluna longa sem prioridade espacial.
- Registros e comunicados usavam cartões azuis repetidos dentro de outros cartões.
- Metadados da demonstração e regras de implementação disputavam atenção com o conteúdo pedagógico.
- Formulários extensos não agrupavam contexto, conteúdo e ação final.
- Botões de navegação e ação tinham o mesmo destaque e faltava espaçamento em rodapés.

## Correções

- Computador usa a largura disponível; celular responde ao tamanho da tela. O seletor explícito de visualização continua disponível.
- Início com agenda e atenção na coluna principal; Mural com Avisos, Calendário e Recital.
- Agenda compacta, participantes sob expansão e cancelamento legível.
- Carteira com resumo único, busca e filtros alinhados, listagem por dia.
- Ficha com identidade compacta, última aula e acesso ao histórico; Momento Atual recolhido e ações secundárias separadas.
- Registro da aula com Trabalho, Continuidade e Participantes; mantém observações individuais opcionais.
- Momento Atual com três grupos; apoio com necessidade e contexto; indicação com escolhas claras e conteúdo condicional.
- Recital com repertório, preparação e participantes; Coordenação com filtros compactos, relatórios e duas listas distintas.
- Nivelamento mantém duas dimensões, critérios e confirmação docente. Explicações de demonstração centralizadas em Sobre a revisão.
- Tipografia, espaçamentos, bordas, estados e botões padronizados em todas as telas.
- Checklist recebe visualV4 independente de visualV3, preservando os dados anteriores e sem aprovar a nova aparência pelo usuário.

## Verificação

- Sintaxe JavaScript, renderização de HTML das 63 rotas, referências internas e arquivos de entrada.
- Nenhum ID duplicado ou botão sem nome acessível no HTML emitido das 63 telas.
- Fluxos simulados: registro compartilhado e ausência; privacidade de observações; revisão sem mudança e nova versão; apoio, orientação e retorno; confirmação do recital e preparação; mapa independente; persistência da sessão.
- Checklist: validação visual independente, salvamento e recarga preservados.

Limite: não houve inspeção visual em navegador ou screenshots. O projeto é de arquivos estáticos, sem servidor compatível com a prévia supervisionada oferecida neste ambiente. Aprovação visual do usuário permanece pendente. Integração Emusys e sugestões curriculares continuam demonstrativas.
