# Plano de fechamento residual do Atlas da Aurora

Base auditada: `rpg` em `d6f8ef657d700a901900c3373f34f4367b15122b`, igual a `origin/rpg` na abertura. Este documento complementa o [plano de finalização anterior](PLANO_FINALIZACAO_AURORA.md). Trabalhar somente no Atlas da Aurora, na pasta existente do projeto. Preservar as rotas, a entrada de estudo em até dois toques, os backups, o histórico, o uso offline e os 283 arquivos de arte protegidos.

## O que já foi fechado

| Frente anterior | Resultado da reauditoria |
|---|---|
| F01–F02. Fila e domínio | Repetida a sonda de duas cópias idênticas. A origem vencida entrou nas duas ordens de importação. A projeção de domínio ativo expira no dia e a campanha acompanha. A métrica legada de baús e combate mantém a tolerância anterior, separada da exibição de domínio ativo. |
| F03. Prêmio de atividade em branco | Reproduzi a entrega do minissimulado em branco e a conciliação posterior que antes pagava 20 moedas. O saldo ficou 0. Sobrou uma falha distinta em Recuperação, detalhada em R01. |
| F04–F05. Resultado e jornada | O teste de navegador passou por sessão mista, revisão e missões de Contabilidade Pública e Direito, com retorno ao território de origem. A continuação após estudo por disciplina tem a lacuna R03. |
| F06. Marcações e movimento | Os seis destinos passaram no teste de sobreposição e hit test nos quatro tamanhos de tela. A emulação com movimento reduzido passou. A saída de foco na câmera expandida é R02. |
| F07–F08. Offline, dados e testes | A suíte Node passou com **78/78**. Os testes de navegador de jornada, enquadramento, duas abas, toques nas duas orientações e atualização do worker com sessão aberta passaram em localhost. Em Chromium local, preparei Rota e Vale, desliguei a rede, recuperei a correção aberta e avancei. O cenário de preparação parcial e a validação física têm verificação residual em R04. |
| F09. Acabamento e expansão | O Vale e a segunda região estão navegáveis com os mesmos componentes. A integridade das artes passou na suíte. Conservar os cenários atuais durante o fechamento residual. |

O navegador serviu o `dist/` local em modo Preview, worker `6c2340192b04731e`. Os 33 módulos empacotados coincidiam com o código na abertura. A auditoria usou perfis descartáveis, o baralho de demonstração e fixtures sintéticas. As medições em aparelho físico continuam pendentes, conforme a [entrega do executor](ENTREGA_FINALIZACAO_AURORA.md).

## Ordem de execução

| Etapa | Prioridade | Entrega |
|---|---|---|
| R01 | P0 | Corrigir evidência diária de Recuperação e alinhar o nome e o critério da missão semanal. |
| R02 | P1 | Garantir controle por teclado no mapa ampliado. |
| R03 | P1 | Tornar explícito ou preservar o escopo ao continuar a partir do resultado. |
| R04 | P1 | Fechar os cenários de preparação offline e medir desempenho com gesto que realmente desloca o mapa. |

### R01 · Recompensas devem refletir o que o aluno fez na janela da missão

**Reproduzido no motor real.** Três cartões distintos tinham o sinal histórico de recuperação. As três tentativas do dia eram erros. `Campaign.missions` retornou Recuperação **3/3**. `StudyPlan.settle` gravou `mission:recovery:<dia>` e somou **20 moedas**. A regra cruza qualquer tentativa do dia com `atlas.recovered[rewardKey]`, que guarda uma marca sem data. Ela não prova que houve recuperação hoje. Também conferi que dez primeiros acertos em cartões novos completam **Revisão semanal 10/10**, pois a missão filtra somente acertos da semana.

**Fazer.** Registrar ou derivar uma evidência de recuperação ligada à tentativa que realmente cumpriu a regra, com dia lógico, identidade e edição. Usar três recuperações distintas da janela atual para conceder o prêmio diário. Na missão semanal, contar revisões elegíveis que cumpram o objetivo. Se a intenção do jogo for premiar simplesmente dez acertos distintos, fazer o rótulo e a explicação dizerem isso. Conservar os recibos, métricas históricas e dados anteriores. O histórico sem data pode permanecer como histórico sem autorizar recompensa futura. Não inferir a edição antiga com o conteúdo atual do cartão.

**Aceite.** Três erros após recuperações antigas deixam o contador em 0/3 e não pagam. Três recuperações distintas concluídas hoje pagam uma vez. Repetição no mesmo dia, cópia idêntica, troca de edição, recarga, duas abas e backup restaurado não duplicam recibo. Prova em branco continua com zero, inclusive após outro flashcard. Dez primeiros acertos obedecem à semântica final da missão semanal.

Locais: `src/atlas/campaign.js` (`missions`, `claim`), `src/atlas/rules.js` (`apply`), `src/atlas/study-plan.js` (`settle`), `test/aurora-finalizacao.test.mjs`.

### R02 · Foco e Escape no mapa ampliado

**Reproduzido em 1280 × 720.** Abrir Cidade, acionar **Ampliar mapa**, focar **Centralizar** e pressionar Tab. O foco passa para **Mapa de territórios**, atrás da camada fixa. Escape deixa o mapa ampliado aberto. A classe visual cobre a tela, mas a navegação de teclado fica disponível fora da câmera. O listener de Escape só recebe eventos disparados dentro da cena. [Mapa ampliado no estado observado](evidencias/reauditoria-retorno-auditoria-camera-foco.jpg)

**Fazer.** Aplicar semântica e contenção de foco enquanto a câmera estiver expandida, reaproveitando os controles existentes. Tab e Shift+Tab percorrem somente os elementos visíveis da câmera. Preservar o funcionamento da prévia de destino, da lista alternativa, do botão de fechar e do retorno à região. Restaurar foco ao controle que abriu o mapa. Se um diálogo de destino estiver sobre o mapa, fechar primeiro o diálogo.

**Aceite.** Tab após o último controle e Shift+Tab antes do primeiro mantêm o foco na camada. Escape fecha a camada e restaura foco. Teclado alcança cada ponto, inclusive se o zoom o recortou. Depois de abrir uma prévia, navegar ao destino e voltar, o mapa conserva a escala e o foco do marcador. A lista alternativa permanece disponível no modo embutido.

Locais: `src/atlas/scene-camera.js` (`setExpanded`), `src/atlas/city-views.js` (`sceneCameraMarkup`), `src/atlas/city.css`, `test/aurora_finalizacao_smoke.py`.

### R03 · A próxima sessão precisa ter um destino previsível

**Reproduzido em navegador.** Em um perfil com cartões de Contabilidade Pública e Direito, **Escolher disciplina → Direito** abriu o cartão de Direito em dois toques. Depois de finalizar, o resultado indicou Direito. **Continuar estudando** abriu uma fila de duas questões, começando por Contabilidade Pública. O botão do resultado chama `city-study`, que inicia a recomendação geral e ignora `studyContext.origin`. O retorno ao mapa e o título da sessão mista já passaram na jornada de regressão.

**Fazer.** Fazer a ação de continuação corresponder ao escopo guardado, ou nomear claramente a troca para a fila geral. Para missão ou revisão estrita, conservar tópico, disciplina, edital e filtro de vencidos que estiverem presentes no contexto. Ao esgotar o recorte, oferecer a alternativa geral de forma explícita. Se o baralho foi arquivado ou a disciplina saiu do mapa, mostrar a opção de retornar à cidade ou aos destinos disponíveis. Conservar a retomada de sessão ativa como caminho principal.

**Aceite.** Testar Direito e Contabilidade Pública, tópico de missão, revisão estrita, fila mista e origem arquivada. A ação e a primeira pergunta correspondem ao escopo anunciado. No caso de escopo esgotado, a alternativa geral aparece com rótulo próprio. Sessões e backups antigos sem os novos campos continuam abrindo.

Locais: `src/views.js` (`results`), `src/atlas/city-views.js`, `src/atlas/study-plan.js`, `test/aurora_jornada_smoke.py`.

### R04 · Completar a evidência de offline e desempenho

**Reproduzido.** O teste de desempenho abre a câmera e arrasta a 1×, sem aplicar zoom. Na sonda a 390 × 844, o arraste de 90 × 45 px manteve `translate(0px, 0px) scale(1)`. Depois de fazer zoom a 1,35×, o mesmo arraste mudou para `translate(68.25px, 45px) scale(1.35)`. Portanto, o p95 de 18,5 ms da entrega anterior corresponde à emulação com eventos de gesto, mas a execução do protocolo não demonstra quadros durante deslocamento do plano. A transferência extra observada com o cache aquecido também não fecha o orçamento da primeira cena com cache frio.

**Validação offline.** O caminho principal funcionou na sonda local com Rota e Vale preparados. Um ensaio separado com interrupção controlada nas requisições de Lume mostrou a mensagem de preparação parcial (0/28). O smoke completo offline atingiu o limite de tempo na corrida paralela. A tentativa com cache parcial e rede emulada ficou inconclusiva. Reexecutar em sequência e registrar quanto do pacote já estava em cache, o erro simulado e o que continuou acessível.

**Fazer.** No ensaio de quadros, ampliar a cena, aplicar zoom efetivo, arrastar a partir de um ponto visível e verificar mudança de escala ou translação antes de aceitar a medição. Comparar a versão corrigida com a base sob o mesmo protocolo. Medir transferências do shell, cena fria e cena aquecida. Registrar perfil e volume da biblioteca para o ensaio de gravação. Rodar instalação, preparo parcial, retomada e atualização em Android intermediário e Safari iOS reais, conforme o aceite existente.

**Aceite.** Ensaio registra SHA, aparelho, versão do navegador, fixture, resultados e rastros. Comprova deslocamento durante os 20 s de gesto, primeira cena fria/aquecida, p75/p95 conforme a métrica e memória após dez trocas de rota reais. No offline, completar o cenário com resposta revelada e o cenário de preparação parcial, com mensagem verificável e estudo ainda disponível. Cobrir falta de quota e o caso de asset ausente com injeção de falha controlada. Se o aparelho ainda estiver indisponível, manter A12 explicitamente pendente.

Locais: `test/aurora_performance.py`, `test/aurora_offline_smoke.py`, `test/pwa_consolidation_smoke.py`, `src/sw.template.js`, [orçamentos atuais](ARQUITETURA.md).

## Encerramento

Rodar a suíte e os smokes afetados após cada correção. Guardar uma captura ou log da reprodução corrigida por frente, com a revisão verificada. Conservar os resultados já obtidos para a cidade, jornada, artes e dados. O próximo aceite deve distinguir as correções funcionais comprovadas da validação física ainda pendente.
