# Atividades de questões

Em **Ajustes → Gerenciar atividades**, escolha Importar JSONs. O leitor reconhece atividades `rota-arena.activity` e baralhos `rota-flashcards.deck` pelo conteúdo. As entradas antigas usam o mesmo fluxo. O limite é 40 MiB por arquivo. A prévia mostra destino, modalidade, quantidade e conflitos. Cada arquivo selecionado é gravado separadamente. Uma falha permite tentar novamente. Backups usam Ajustes e dados → Restaurar backup. Os dados ficam no navegador e entram no backup local.

O Mapa e o atalho Estudos abrem as listas de Prática intercalada, Simulados, Mini simulados e Flashcards. As listas mostram o estado da revisão atual. Resultados anteriores ficam no histórico. A revisão de cartões considera o dia lógico do Atlas e informa a quantidade elegível antes do limite por sessão.

Em Gerenciar atividades, a ordem e o nome local acompanham o backup. Editar conteúdo ou a ordem interna cria uma nova revisão. Sessões abertas conservam a edição iniciada. Exportar JSON leva a edição vigente do material. Exportar backup leva o progresso, as preferências e os nomes e posições locais.

O limite de importação de estudos não se aplica ao backup. Consulte [Operação após a reauditoria](OPERACAO-REAUDITORIA.md) para restauração, conversão de PDFs e Preview.

Arquivos idênticos são ignorados. Conteúdos diferentes com o mesmo ID e revisão bloqueiam essa revisão. Para revisões distintas no lote, a prévia sugere a mais recente. Nenhum arquivo é concatenado. Sessões existentes conservam a edição usada.

## Formato

A versão 1 exige `activityId` estável, `revision` positivo, título, estado `ready` ou `draft`, origem, escopo, disciplinas e questões. As modalidades são `simulado` (todas as disciplinas), `mini_simulado` (subconjunto de pelo menos duas) e `pratica_intercalada` (uma disciplina com dois ou mais tópicos principais). Quando o edital não está cadastrado, a cobertura declarada permanece sem verificação. Em detalhes, associe as disciplinas a um edital local para confirmar a cobertura.

Questões usam alternativas A–D, A–E ou Certo/Errado, com gabarito explícito. Textos-base, imagens PNG/JPEG/WebP embutidas e comentários de origem identificada são aceitos. Arquivos com pendências podem ser importados como rascunhos e não podem iniciar. O leitor preserva o documento original, sua ordem e o histórico de cada revisão. Uma alteração exige revisão superior. Exemplos do plugin estão em `test/fixtures/activities/`.

## Sessões

Simulados e minissimulados mostram a correção somente após a entrega ou o fim do prazo. A duração pode ser ajustada antes de iniciar, de 1 a 10.080 minutos. Práticas permitem ordem original ou intercalada e correção imediata ou por bloco. A dificuldade é uma avaliação pessoal da tentativa. A recuperação usa erros, questões em branco e questões difíceis da tentativa escolhida, excluindo as anuladas. Um rascunho pode receber gabarito e classificação pelo editor local, que salva uma revisão nova.

A PWA funciona localmente. O gabarito está no arquivo importado e pode ser inspecionado tecnicamente. A validação estrutural não comprova fidelidade ao PDF de origem. O plugin separado prepara o JSON a partir dos arquivos enviados ao ChatGPT.
