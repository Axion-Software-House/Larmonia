# Revisão da entrega Stitch e Mural dinâmico

Status: Jornada reaberta para revisão; não declarar pacote finalizado.

Base preservada: v30, commit 27d6c85891b53ee68a3dcfed9c87310880d1683b. Aplicado o patch da Entrega 2 Stitch, seguido das correções abaixo.

## Implementado no protótipo

- P19: nova validação ao salvar (data, situação, participantes e vínculo docente demonstrativo); preservação de versões e consulta de planos de aulas passadas/encerradas; retorno com ocorrência correta; referências individuais em atendimento coletivo; continuidade restrita ao mesmo atendimento; seleção compacta de próximas aulas.
- Mural P01: publicações ativas por público, prioridade e ordem; seção ocultada sem itens; não há quatro cartões obrigatórios.
- Gestão integrada em C06, também pelo acesso da Direção à Coordenação: criar, editar, publicar, programar e retirar com histórico. Datas inclusivas em UTC−03:00; CTA opcional, protocolo e rota interna validados.
- Comunicados legados preservados e editáveis na nova gestão.
- Programação, repertório confirmado e resposta de disponibilidade preservados em P07, fora do Mural editorial.

## Limitações obrigatórias na entrega ao desenvolvedor

- O portal continua demonstrativo: identidade fixa, armazenamento e controle de acesso no cliente NÃO garantem privacidade, persistência multiusuário nem autorização real.
- Backend deve usar IDs estáveis de usuário, filtrar publicações e planos no servidor, aplicar titularidade, auditoria sem conteúdo privado e controle concorrente. Nunca entregar planos privados a outros perfis na resposta da API.
- O modelo demonstrativo ainda indexa planos por ocorrência. Antes de produção, migrar para autoria + ocorrência, preservando versões; não transferir planos privados automaticamente ao novo titular. Política de acesso do antigo titular após transferência ainda requer decisão institucional.
- Agendamento do Mural é avaliado ao renderizar a tela. Backend deve fornecer relógio oficial, publicação programada e atualização de telas abertas. Restrições de público devem ser consultáveis por IDs, inclusive docentes futuros, e não nomes.
- URLs externas precisam de conferência editorial; validação sintática não garante disponibilidade. Formação MIL não está concluída: não publicar CTA prometendo um módulo pronto.
- Integração Emusys, permissões reais, persistência, carga multiusuário e testes completos de navegador continuam pendências. Testes em memória não substituem homologação.
- Revisão visual e de acessibilidade em navegador não realizada neste ambiente. Não tratar as imagens de QA externas como validação independente.

As regras pedagógicas não foram substituídas pelo pacote visual. Base Musical permanece núcleo, não modalidade.
