# Plano de finalização do Atlas da Aurora

Reauditoria do commit `15aeab7b294b65f795410904fc4894f668c1612f`, branch `rpg`. A referência local e `origin/rpg` coincidiam na abertura. Este documento é a ordem de trabalho para fechar a fatia do Vale prevista no [plano anterior](../PLANO.md) e nos [critérios A1–A12](CRITERIOS_DE_ACEITACAO.md). A conclusão vale para o Atlas da Aurora e para os modos de estudo associados. Preservar as carreiras acadêmicas, a biblioteca, o histórico, as sessões, a PWA e a compatibilidade com backup. Conservar os bytes dos 283 assets de personagens, formas, fusões e chefões protegidos.

## O que já funciona

A cidade dispõe de seis destinos, ação direta de estudo e acesso por disciplina. Demonstração iniciada em um toque em 390 × 844, primeira pergunta em y≈240 px. A retomada reabriu a mesma correção pendente. Com sessão ativa, escolher outra disciplina fez a confirmação esperada. A rota do território abriu a prévia de missão, iniciou a fila do tópico e manteve o fluxo de correção. Na sessão mista, as duas tentativas apareceram no resultado e **Revisar erros** reabriu os dois cartões. A câmera respondeu ao botão de zoom e Escape devolveu foco ao controle de expansão. A arte existente do Aurora e a ausência dos outros universos na distribuição estão cobertas pela suíte.

A suíte executada na base, `npm test`, aprovou **70/70**. O `test/pwa_consolidation_smoke.py` passou em localhost: atualização do worker, preservação da sessão pendente e abertura do mapa. A verificação visual usou Chromium local com perfis descartáveis, o baralho de demonstração e duas cópias sintéticas de um cartão objetivo, com matérias e enunciados distintos. O `dist` inicial correspondia aos 33 módulos da base e estava em modo Preview, worker `d5720b13ff7a63aa`. Durante a auditoria surgiram alterações locais concorrentes no espelhamento de sprites. O escopo deste relatório é o commit indicado e as sondas que o reproduzem. Preservar essas alterações locais na retomada.

| Evidência visual | Observação |
|---|---|
| [Sessão 390 × 844](evidencias/reauditoria-estudo-mobile.jpg) | Pergunta, alternativas e ação de revelar cabem na composição observada. |
| [Cidade 390 × 844](evidencias/reauditoria-cidade-mobile.jpg) | Mapa e câmera com navegação inferior. Captura após rolar para a cena. |
| [Cidade 1280 × 720](evidencias/reauditoria-cidade-1280.jpg) | Os rótulos da Academia Arcana e da Caça aos Inimigos se sobrepõem. |
| [Resultado misto](evidencias/reauditoria-resultado-misto.jpg) | O resultado inclui os dois cartões, mas leva o nome do primeiro baralho. |

## Ordem de execução

| Ordem | Entrega | Dependência | Fechamento |
|---|---|---|---|
| 1 | F01–F03. Corrigir escolha da fila, estados de domínio e elegibilidade de recompensas. | Fixtures reproduzíveis e data controlada. | Mesmo resultado com importação em ordens diferentes, nenhum prêmio por prova em branco e estados conciliados. |
| 2 | F04–F06. Preservar escopo no resultado, fechar o percurso do Vale e calibrar câmera e acessibilidade. | Contratos acadêmicos da etapa 1. | Um percurso do Início e um da cidade até o retorno de uma missão, com teclado e toque. |
| 3 | F07–F08. Fechar preparação offline, atualização e matriz de evidências. | Build de teste da mesma revisão. | Restauração e atualização com sessão pendente, testes de navegador atualizados e perfil de desempenho documentado. |
| 4 | F09. Acabamento visual e expansão por território. | Aceite da fatia e limites medidos. | Cena responde a evidência de estudo e uma nova região funciona com os mesmos componentes. |

### F01 · P0 · A fila deve respeitar a evidência, independentemente da ordem de importação

**Reproduzido.** Duas cópias idênticas do mesmo cartão. A memória pertence ao baralho Original e está vencida. A cidade mostra um vencido. Com a cópia nova importada primeiro, a fila seleciona `copia/new`; invertendo a ordem, seleciona `original/due`. `Learning.queue` marca a identidade canônica como vista antes de avaliar a memória. O escopo também é recortado por assunto em `StudyPlan`, enquanto o mapa usa `Atlas.territoryKey`, que conhece a exceção do baralho de demonstração. Conferir essa exceção e o filtro por edital como casos de compatibilidade.

**Fazer.** Escolher o representante canônico depois de avaliar origem elegível, edição, vencimento e prioridade. Usar desempate estável. No recorte de disciplina ou tópico, preservar os cartões, IDs e vínculos do recorte. Resolver de forma explícita o que se compartilha entre cópias do mesmo conteúdo e o que permanece memória local por edição. Não reescrever avaliações. Garantir que a porcentagem reservada a novos ou fracos obedeça à política da sessão escolhida, com preferência por vencidos quando o usuário chama a revisão.

**Aceite.** Executar as duas ordens de importação, duplicata em outra disciplina, mesma identidade com edição diferente e arquivo arquivado. A fila recomendada aponta para o mesmo cartão vencido elegível nas duas ordens. A sessão de revisão estrita contém somente o que venceu. Registrar regras de revisão antecipada: após duas revisões espaçadas, uma avaliação “Difícil” antes do prazo antecipou o vencimento de dois dias depois para o dia seguinte. Se essa recuperação for intencional, refletir isso no texto e conservar a regra para erros. Se o modo adiantado tiver promessa de preservar a agenda, especificar os efeitos por resultado e testar antes de alterar o motor. Atualizar o teste atual, que mede apenas a leitura da fila sem avaliar uma resposta.

Locais: `src/atlas/learning.js` (`queue`, `record`), `src/atlas/study-plan.js`, `src/atlas/rules.js`, `test/aurora-study.test.mjs`.

### F02 · P0 · Um contrato para cobertura, domínio ativo e estado histórico

**Reproduzido.** Um cartão objetivo com duas revisões elegíveis e vencido há um dia aparece com **0 de domínio ativo e 1 vencido** na projeção da cidade. O mapa retorna **100% de domínio** e a campanha conta **1 dominado**. `StudyPlan.summary` exige vencimento futuro. `Atlas.territory` tem tolerância de oito dias com créditos, e `Campaign.heat` usa estágio e a tolerância. Isso permite que telas aparentem discordar sobre o mesmo progresso.

**Fazer.** Extrair projeção sem efeitos colaterais para cidade, território e assunto, com o mesmo relógio, unidade canônica e denominador identificável. Expor vencidos, evidência objetiva, domínio ativo e conquista histórica como informações com nomes distintos. Preservar a tolerância onde já governa regras de combate ou prêmios até revisar o contrato. Um mapa que exiba esse indicador legado deve identificá-lo como tal. Não recalcular a conquista antiga como se fosse nova.

**Aceite.** O mesmo escopo mostra a mesma contagem de domínio ativo na cidade, mapa e campanha antes, no dia e depois do vencimento. A conquista histórica continua visível. A data limite, a revisão objetiva versus recordação, os cartões arquivados, a alteração de edição e o edital sem material têm testes dirigidos. A pontuação do simulado permanece independente da memória de flashcards.

Locais: `src/atlas/study-plan.js`, `src/atlas/rules.js` (`territory`), `src/atlas/campaign.js` (`heat`, `observe`), `src/atlas/views.js`, `src/atlas/rpg-views.js`.

### F03 · P0 · Crédito automático na ação elegível e sem recompensa de prova em branco

**Reproduzido.** Importar `test/fixtures/activities/mini-exemplo.arena-activity.json`, iniciar e entregar com todas em branco deixa saldo 0. Em seguida, chamar a conciliação usada depois de avaliar um flashcard credita **20 moedas** pelo recibo semanal `mission:mini_simulado:…`. A conclusão acadêmica recusa o bônus de conclusão para lista vazia, mas a missão semanal olha apenas o estado `completed`. O teste anterior de prova em branco observa o saldo logo após `Activities.submit`; o caminho indireto passa fora do teste.

**Verificado no código.** A conciliação automática atual é chamada de `src/actions.js` ao avaliar flashcards. As entregas de atividades têm o próprio crédito, mas a recompensa de missão elegível pode ficar pendente até outro estudo ou coleta manual. `settle` reenumera eventos e missões e chama `claim` mesmo para elegíveis já pagos.

**Fazer.** Definir a evidência mínima por missão em um único lugar, usando correções válidas e elegibilidade da política existente. Integrar o crédito automático na transação que completa a condição, com o mesmo instante lógico e a mesma chave de recibo histórica. Diferenciar conclusão do documento, participação com respostas válidas e prêmio. Deixar contratos, aceitação inicial de eventos e abertura cosmética como ações opcionais. Exibir prêmio efetivamente salvo no resultado. Evitar reprocessar recibos que já foram pagos. Especificar a meta pessoal e o requisito econômico de 20 cartões em campos e rótulos claros.

**Aceite.** Em branco, anuladas ou entrega por prazo com zero respostas elegíveis não geram bônus acadêmico nem bônus semanal, inclusive após o próximo flashcard. Uma atividade elegível recebe o prêmio no momento correto. Duas abas e round trip de backup mantêm um pagamento por chave, sem retirar créditos legítimos históricos. Meta pessoal diferente de 20 tem expectativa explícita na interface e teste.

Locais: `src/activities.js` (`submit`), `src/atlas/economy.js`, `src/atlas/campaign.js` (`missions`, `claim`), `src/atlas/study-plan.js` (`settle`), `src/actions.js`, `src/atlas/rpg-views.js`.

### F04 · P1 · Resultado, recuperação e retorno preservam o escopo de estudo

**Reproduzido em 390 × 844.** Importe dois cartões, um de Contabilidade Pública e outro de Direito. Inicie pelo Início, revele os dois sem responder e termine. O resultado declara “Fixture Contabilidade Pública”, apesar de conter dois assuntos. **Voltar ao mapa** abre apenas o Vale, embora a sessão também tenha alterado Direito. **Revisar erros** preserva os dois cartões, comportamento a conservar.

**Verificado no código.** `beginMixed` define `deckId` pelo primeiro item. `results` usa esse campo para título e retorno. A cobertura do resultado subtrai um retrato global inicial da projeção global atual, mesmo ao abrir um resultado antigo depois de outras sessões. O modo automático inclui o mesmo tipo `review` para missão, recomendação e recuperação, sem gravar origem de navegação nesse ponto.

**Fazer.** Registrar no snapshot um escopo opcional e versionado: origem, território, tópico, fontes e resumo de mudanças da própria sessão. Para missão, voltar à região selecionada. Para treino misto, titular como sessão mista e oferecer mapa geral ou destinos afetados. Persistir o delta no encerramento ou derivá-lo de eventos pertencentes à sessão. Ao revisar erros, validar edição e disponibilizar orientação quando o material foi arquivado ou mudou após o resultado. Aceitar backups anteriores que não tenham os campos.

**Aceite.** Exercitar dois territórios, resultado aberto depois de novas importações e sessões, retorno após recarga e recuperação após arquivar uma origem. O resultado histórico continua estável. O retorno não atribui toda a mudança ao primeiro baralho. Revisão efetiva, agenda e pontuação mantêm os valores atuais.

Locais: `src/model.js` (`beginMixed`, `grade`, `validateSession`), `src/atlas/actions.js` (`startSagaSession`), `src/atlas/city-views.js`, `src/views.js` (`results`), `src/actions.js` (recuperação).

### F05 · P1 · Fechar a jornada do Vale e a recuperação com menos etapas

**Parcial.** Cidade, lista, mapa territorial e missão funcionam. A Campanha continua como formulário de edital/baralho, atalhos e grupos de tópicos. O mapa desenha a trilha de edifícios fixos, enquanto a seleção de assunto ocorre na lista. Na sonda, o prédio de revisão da cidade abre Procurados, e os vencidos por território ficam pela rota de revisão no mapa. A aprovação do percurso depende de o aluno distinguir vencidos, erros e missão opcional.

**Fazer.** No piloto, conectar **Vale → Contabilidade Pública → tópico → prévia → sessão → resultado → ponto de origem** em uma jornada coerente. Dar acesso claro aos vencidos e aos erros, com contagens correspondentes às filas. Oferecer na prévia as ações que fazem sentido no estado atual. Estado sem material deve oferecer biblioteca/importação. Preservar aliases, navegação direta de Estudar e Continuar e o fallback por lista. Usar dois prédios funcionais para validar as ações e seus estados antes de estender o mesmo desenho a todos os biomas.

**Aceite.** Dois percursos completos, um desde o Início sem etapas de jogo e outro desde a cidade. Tema com conteúdo vencido abre a revisão correspondente. Tema sem material informa como avançar. Tocar um destino, usar lista ou acionar por teclado abre o mesmo destino e preserva foco no retorno.

Locais: `src/atlas/city-views.js`, `src/atlas/views.js`, `src/atlas/rpg-views.js`, `src/atlas/campaign.js`.

### F06 · P1 · Sobreposição de rótulos, foco, câmera e movimento reduzido

**Reproduzido.** Em 1280 × 720, Academia Arcana sobrepôs Caça aos Inimigos em 23 × 104 px nas caixas clicáveis e Observatório em 15 × 94 px. Em 1440 × 900 apareceu contato de 1 px entre as duas primeiras caixas. Em 1920 × 1080 as caixas da amostra ficaram separadas. O centro dos seis destinos foi clicável em todos esses tamanhos. Em 390 × 844 o zoom de botão e a saída por Escape funcionaram. Com o navegador em `prefers-reduced-motion: reduce`, a arena ainda marcava `data-motion="on"`; `motionOK()` consulta só a preferência salva. O CSS desliga parte dos efeitos, porém os gatilhos em JavaScript usam `motionOK()`.

**Fazer.** Ajustar as âncoras e a reserva de espaço para rótulos e contadores. Tratar zoom expandido como estado do mapa, preservar escala e foco ao abrir e voltar da missão, revisar gestos com Pointer Events e impedir que a câmera engula o foco de regiões fora da janela. Refazer a prova em orientação horizontal. Respeitar a preferência de movimento do sistema nos efeitos JavaScript e CSS. Suspender animações decorativas fora da área visível e quando a aba fica oculta. Preservar o palco recolhível e o espaço da pergunta.

**Aceite.** Sem texto ou alvos encobertos em 390 × 844, 1280 × 720, 1440 × 900 e 1920 × 1080, inclusive com texto ampliado. Medir caixa e hit test em mais de um ponto por marcador. Navegar em teclado, pinça, arraste e rotação e retornar à mesma região. Em modo reduzido, o progresso continua legível e sem efeitos de impacto ou movimento imposto. Verificar 5 alternativas, figura, tabela, recordação e controles de dificuldade.

Locais: `src/atlas/city.css`, `src/atlas/city-views.js`, `src/atlas/scene-camera.js`, `src/arena.css`, `src/effects.js`, `src/app-state.js`.

### F07 · P1 · Offline por cena e personagem com escopo verificável

**Verificado no código.** **Preparar para uso offline** de personagem pede quatro retratos `atlas/<id>-N.webp`. A arena usa poses `poses/<id>-N-*.webp`. O preparo de território pede cenário horizontal, vertical e retrato do guardião. A confirmação mede a presença desses arquivos, então não prova que a batalha e suas reações ficaram disponíveis. A espera inicial pelo worker ocorre antes do timeout do canal que prepara os arquivos.

**Fazer.** Escolher e documentar o contrato do botão: retratos/cenário básicos ou pacote que inclui as poses essenciais. Se o botão prometer arena, incluir guarda e fallback do adversário pertinente. Preservar o estudo na ausência de pose. Tratar worker indisponível, falta de quota e preparação parcial com retorno recuperável e estado explícito. Validar com bytes e hashes esperados, preservar IndexedDB e conservar o shell já utilizável se uma atualização falhar. Medir quantidade e bytes extras antes de ampliar o pacote.

**Aceite.** Perfil limpo, instalar, preparar personagem/território, ficar offline e abrir a sessão pela primeira vez. Repetir sem preparo, com pose ausente, rede interrompida durante a preparação, quota insuficiente e atualização com resposta revelada. Em todos os casos a função acadêmica permanece operável ou retorna uma mensagem recuperável. O estado “pronto” corresponde ao contrato declarado.

Locais: `src/atlas/offline.js`, `src/sw.template.js`, `scripts/build.mjs`, `src/atlas/views.js`.

### F08 · P1 · Atualizar smokes e fechar o registro de aceite

**Verificado no código.** `test/map_smoke.py` e `test/map_touch_smoke.py` aguardam a mudança de hash no primeiro clique. O fluxo atual abre uma prévia e muda de rota em **Abrir destino**. A suíte Node cobre a função geométrica da câmera e a presença de recursos, mas não fecha o percurso com toque real, foco e aba concorrente.

**Fazer.** Atualizar os smokes da cidade e mapa para interagir com a prévia ou a lista, com asserções de foco e rota. Reaproveitar as suítes de dados, backups, atividade, imagem e cache. Acrescentar apenas as regressões F01–F07 e critérios que a suíte não mede. Evitar considerar navegação concluída só porque um seletor desapareceu. Em cada aceitação registrar SHA, viewport, browser, fixture, resultado e evidência. Atualizar o bloco de entrega para indicar o que é teste de máquina, emulação ou dispositivo físico. O [relato anterior](ENTREGA.md) já registra que Android físico, Safari iOS e p75/p95 continuam pendentes.

**Aceite.** A1 em todos os modos com perfil vazio/preenchido/pendente. A3 com duas abas e falha de persistência recuperável. A9 com os formatos legados e atuais, anexos, preferências, recibos e sessão em aberto. A10 com atualização do worker e retomada offline. A12 com o protocolo e orçamentos do [plano de arquitetura](ARQUITETURA.md), inclusive cinco medições, gesto prolongado e memória após dez trocas. Quando faltar aparelho, marcar a medição como pendente e registrar o comparativo emulado separadamente.

### F09 · P2 · Acabamento do Vale e expansão depois da fatia

**Parcial.** O cenário da cidade já combina fundo e sprites. Academia e Caça aos Inimigos reagem com brilho e contagens. O retorno do resultado mostra um banner e a cobertura move o marcador do território. Os demais prédios funcionam como destinos com estado visual fixo. A arte ambiental adicional e a aprovação do piloto ficaram pendentes no relato da entrega. Isso é trabalho de acabamento e expansão, separado dos defeitos de dados.

**Fazer.** Mostrar avanço em um prédio e uma rota já existentes por dados, com camada de ambiente leve que tenha função visual real. Diferenciar progresso, vencido, erro e conquista com cor, forma e rótulo. Usar os originais do Aurora, mantendo mapa, cenário de sessão e resultado coerentes. Só então levar o mesmo fluxo para outro bioma. Antes de cada lote, medir bytes, renderização e leitura. Conferir os hashes do inventário, inclusive em eventual processamento de arte.

**Aceite.** Capturar antes/depois de um ciclo real de estudo, incluindo retorno de revisão e uma conquista histórica. Validar o mesmo ciclo offline com fallback e movimento reduzido. Nenhum arquivo protegido muda. O segundo território entra por dados e configuração, reaproveitando o fluxo validado.

## Portas para encerrar

| Critério original | Estado desta auditoria | Entrega que fecha |
|---|---|---|
| A1, A3 | Entrada e retomada passaram na amostra. Matriz de intensidades, seleção sem sessão e cenários de falha precisam de cobertura. | F05, F08 |
| A2, A7 | Divergências de prioridade, prazos e leitura de domínio reproduzidas. | F01, F02 |
| A4, A5 | Destinos e prévia funcionais. Sobreposição e navegação espacial incompleta. | F05, F06 |
| A6 | Resultado e revisão abrem. Escopo misto perde contexto. Recompensa indireta indevida reproduzida. | F03, F04 |
| A8 | Primeira pergunta dentro da meta no exemplo. Movimento reduzido e matriz de conteúdo longo ainda abertos. | F06, F08 |
| A9 | Suíte de base passa com fixtures. Cobrir origem e deltas novos na restauração. | F03, F04, F08 |
| A10 | Atualização e estudo offline têm cobertura parcial. O preparo da galeria tem escopo menor que o da arena. | F07, F08 |
| A11 | Proteção por hash passou na suíte. Repetir antes de fechar a fase de arte. | F09 |
| A12 | Sem aceite em aparelho físico nem percentis de desempenho nesta rodada. | F06, F08, F09 |

Antes da execução, conferir alterações locais e usar a pasta existente. Priorizar os defeitos reproduzidos, preservar as rotas, IDs e contratos de origem e retestar no navegador após cada correção de interface. O limite desta rodada foi a auditoria e este plano de finalização.
