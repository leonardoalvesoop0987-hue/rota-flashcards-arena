# Plano de execução · Atlas da Aurora

## Retomada para o executor · somente Atlas da Aurora

**Objetivo.** Entregar o Vale da Aurora como uma cidade de RPG de estudos. O aluno inicia ou retoma flashcards em até dois toques pela tela inicial. Cidade, campanha, personagens, chefes e inventário ficam no caminho opcional. Cobertura, revisão, domínio ativo e recompensas mudam automaticamente a partir dos registros de estudo.

**Ponto de partida.** Use a pasta existente do repositório e confirme o remote e a branch rpg. Confira as mudanças locais antes de editar. A remoção de Código Fiscal e Operação Rota está no código da cópia de trabalho. A distribuição local só inclui o Aurora. Os arquivos-fonte dos temas anteriores ficam como acervo, fora da distribuição. Preserve tudo que já estiver em andamento. A carreira acadêmica continua independente da ambientação, inclusive nas áreas Fiscal e Policial.

| Ordem | Entrega | Quando considerar concluída |
|---|---|---|
| 1 | Conferir o Início, o caminho direto de estudo e a cidade já presentes na cópia de trabalho. Reusar a fila, o snapshot da sessão e os destinos existentes. | Medir início, retomada, seleção de disciplina e demonstração. O primeiro cartão aceita resposta em até dois toques. Trocar de rota ou recarregar conserva a pergunta e a dificuldade pendente. |
| 2 | Completar a fatia do Vale em Contabilidade Pública. Usar dois prédios funcionais na cidade, uma região, painel de missão, sessão, resultado e retorno ao mapa. | Percurso completo em 390 × 844 e desktop. O jogador pode chegar ao estudo pelo Início ou pelo mapa. O mapa comunica cobertura, revisão e domínio de forma distinta, em cima dos dados acadêmicos reais. |
| 3 | Fazer a progressão aparecer no cenário. Usar os recibos de recompensa existentes para crédito automático. Apresentar no conjunto inicial um prédio que muda de estado e uma rota de revisão. | O mapa responde à gravação do estudo. Repetir, recarregar, restaurar ou abrir outra aba mantém um único recibo por benefício. A fila e a agenda de revisão ficam equivalentes às da base. |
| 4 | Fechar a fatia antes de expandir. Medir toque, teclado, tempo de resposta, uso offline e atualização da PWA. Em seguida completar os seis destinos do Vale e levar o mesmo fluxo aos demais territórios do Aurora. | Passar pelos [critérios de aceitação](upgrade/CRITERIOS_DE_ACEITACAO.md) aplicáveis. Comparar o build com uma sessão em aberto e perfis das três versões de backup. Ampliar a arte só depois de medir o piloto. |

**Proteções.** Preserve os arquivos atuais de personagens, formas, fusões, inimigos protegidos e chefões do Aurora. Confira os 283 hashes marcados no [inventário](upgrade/INVENTARIO.csv). A apresentação pode mudar com escala, enquadramento, sombra, iluminação e efeitos externos. Backups e perfis dos temas anteriores devem abrir no Aurora com baralhos, histórico, estatísticas, conquistas, configurações e sessões preservados. Mantenha a PWA, o armazenamento local e os modos de intensidade do estudo. Energia, itens e conquistas jamais condicionam o acesso ao conteúdo acadêmico.

**Material de execução.** Use o [roadmap](upgrade/ROADMAP.md), os [mapas](upgrade/MAPAS.md), os [fluxos de interface](upgrade/UX_UI.md), a [arquitetura](upgrade/ARQUITETURA.md) e a [prancha da fatia Aurora](upgrade/evidencias/conceito-fatia.jpg). As seções históricas abaixo e a [auditoria comparativa](upgrade/AUDITORIA.md) registram a evolução do projeto. Este bloco prevalece para o próximo trabalho. A publicação é uma etapa separada e depende de autorização.

---

**Gate atual:** aprovar as sete fichas refeitas, quatro poses de ação por personagem. Os documentos descrevem o projeto e o fluxo da Vercel. Nesta etapa as alterações são restritas a `docs/rpg/`. A implementação e o Preview funcional começam depois da aprovação das fichas. Cada fase só está concluída quando o fluxo da fase estiver funcional em Preview e os testes de aceitação tiverem evidência.

## 12. Contrato técnico

### Base confirmada

A produção foi usada para abrir a home, retomar uma sessão no cartão 2/30, voltar ao baralho de Contabilidade Pública, inspecionar módulos e abrir a Coleção. Na revisão `97c9763`, `views.js` e `actions.js` usam rotas por hash e delegação de ações; `model.js` normaliza baralhos v1, calcula formas e registra avaliações; `storage.js` mantém banco `rota-flashcards` v1, objeto `profile/data` e fallback `rota-flashcards-portatil-v1`; `scripts/build.mjs` insere JS/CSS no HTML e `src/sw.template.js` faz cache do shell. A UI usa atualmente o início gamificado direto e a nota de dificuldade em toque único. O projeto Vercel verificado está publicado por deploy direto, sem vínculo Git detectado. [Código-base](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/tree/97c9763871664d0d306e64e69fe6b3ed66e135fa)

### Branch, Preview, aprovação e produção

1. Ao iniciar a execução aprovada, usar **exclusivamente a branch `rpg`**. Se existir, atualizar a leitura dos commits dela e preservar divergências; se não, criá-la a partir do último commit de produção confirmado. Criar worktree separado para ela. Antes de alterações, registrar SHA de `refs/heads/main` e ID e hostname da produção em uma evidência local. Antes de cada push, verificar `git branch --show-current` = `rpg`. Fazer push explícito apenas para `origin rpg`. 
2. Empacotar exatamente o SHA da branch, sem dados de teste pessoais ou backups. Usar a conexão autorizada da Vercel para **Preview Deployment** no projeto existente. Na API `create_deployment`, enviar arquivos da `rpg` e omitir `target` de produção; se a CLI estiver disponível e autorizada, o comando equivalente é `vercel deploy --yes`. Pré-condição: `git diff --quiet` e código em `rpg`. Não usar `vercel --prod`, promoção, merge ou push em `main`. 
3. O **link fixo escolhido** é `rota-flashcards-arena-rpg.vercel.app`, alias manual exclusivo para a branch. Após o Preview estar `READY`, atribuir o alias só àquele deployment Preview com `assign_alias` da Vercel, ou `vercel alias set <url-do-preview> rota-flashcards-arena-rpg.vercel.app` se estiver usando CLI autenticada. Manter Deployment Protection da equipe. Verificar disponibilidade e proprietário do hostname antes da primeira atribuição; se estiver reservado a terceiro, registrar conflito e reservar, na mesma equipe, `rota-flashcards-arena-rpg-preview.vercel.app`, que então passa a ser fixo para todas as rodadas. Webhooks e vínculo Git ficam fora da fase 1; o alias manual é necessário no projeto atual, pois URLs automáticas de branch dependem do deploy associado ao Git. Links temporários e URL específica de commit servem para diagnóstico. [Alias de deploy](https://vercel.com/docs/cli/alias) · [URLs automáticas de branch](https://vercel.com/docs/deployments/generated-urls)
4. Validar pelo conector que o Preview é da branch/commit informado no relatório, `target` diferente de produção, e que o alias retorna **Atlas · Preview** e o SHA da versão. Confirmar ao final que o SHA de `main`, ID e hostname de produção são os mesmos do início. Entregar o URL fixo somente depois de validado. Em regressão, voltar **só** o alias de Preview para o Preview anterior verificado. O banco local desse hostname permanece separado da produção.
5. A transição futura para produção exige a frase escrita **“pode subir pra produção”**. Aprovação das fichas, aprovação de um Preview ou a palavra “aprovado” isolada autoriza só a etapa descrita. Após a frase, abrir uma etapa de publicação separada, conferir o SHA aprovado e testar uma cópia atual do backup. Esta etapa de desenho não publica Preview, não cria vínculo Git e não dispara deploy nem merge.

### Passo a passo para testar uma cópia do backup

1. Abra a **Arena em produção**, no aparelho e navegador em que seu progresso está salvo.
2. Entre em **Ajustes e dados → Exportar backup**. Guarde o arquivo `rota-flashcards.backup.json` original. No gerenciador de arquivos, use **Copiar** e chame a cópia de `rota-flashcards-preview.backup.json`. O conteúdo permanece idêntico.
3. Depois de receber o URL fixo do Preview, abra-o no mesmo navegador. Confirme o banner **Atlas · Preview** e o hostname terminado em `-rpg.vercel.app` (ou no alias fixo informado se o nome primário estiver indisponível). Se a Vercel pedir autenticação da equipe, use a conta que já tem acesso ao projeto.
4. No Preview, entre em **Ajustes e dados → Restaurar backup**. Selecione **a cópia**, confira as contagens da prévia e escolha **Substituir e restaurar**. Essa substituição só atinge os dados locais do endereço do Preview. Se já tiver testes que quer guardar nesse ambiente, exporte um backup do próprio Preview antes.
5. Confira 1 baralho conhecido, o total de avaliações, uma forma já conquistada e se uma sessão pendente volta ao mesmo cartão. Em **Atlas**, confira os territórios e as conquistas; o relatório de migração distingue itens importados e evidência indisponível. Recarregue e compare os números. Exporte um backup v2 do Preview se quiser guardar os testes.
6. De volta à URL original, verifique que sua sessão e sua coleção estão no estado anterior. Durante a avaliação do RPG, mantenha o backup de produção original como fonte de retorno. O backup v2 do Preview destina-se ao Preview enquanto a produção só conhece v1.

**Verificação do implementador antes de enviar o link:** gerar um backup v1 sintético pelo fluxo Exportar do app original ou por fixture serializada idêntica ao exportador, manter cópia byte a byte e restaurar **a cópia** em perfil descartável no Preview. Fixture com dois baralhos, 20 cartões, 22 tentativas, uma forma legada, um baralho arquivado e resposta revelada pendente em sessão ativa. Medir contagens, hashes dos cartões, XP legado, preferências, data/resultado, resposta ativa e backup v2 antes/depois. Testar importação idempotente, exportação e restauração v2 no Preview com nova cópia, rede desligada após instalação, comparação de origem e proteção contra preview de arquivo inválido. O backup pessoal continua no dispositivo do aluno e é importado ali, salvo se ele fornecer uma cópia de forma explícita para QA. Nunca incluir backup em repositório, logs, captura compartilhada ou upload à hospedagem.

### Renderização, rotas e desempenho

- **Stack.** Continuar com PWA estática, HTML semântico de componentes, CSS, Canvas 2D só para partículas e planos de fundo recortados, SVG para caminhos/indicadores e Web Animations API para poses e transições. O mapa interativo tem botões HTML com posicionamento lógico. Canvas decorativo tem `aria-hidden`; reducers de XP, equipagem ou migração nunca acionam animação antes do commit. Áudio Web Audio com formatos em [ARTE.md](ARTE.md). Atender `prefers-reduced-motion` e o controle de efeitos já existente.
- **Rotas.** `#atlas/<campanha>`, `#territorio/<id>`, `#desafio/<runId>`, `#personagens/<id>`, `#conquistas/<categoria>` e `#resultado/<id>`. `#inicio`, `#baralhos`, `#baralho/<id>`, `#estudo`, `#estatisticas`, `#colecao` e `#ajustes` continuam compatíveis. `#colecao` abre a guia legado e indica a nova galeria. Resultado de chefe e de treino têm IDs de sessão distintos e resolvem para sua fonte. Profundidade dinâmica não requer URL no servidor.
- **Assets e offline.** Core de mapa Vale, Rota, uma arena e os seis gestos estáticos necessários ficam no shell da fatia, junto de fontes e ficheiros essenciais. Os demais pacotes são baixados ao preparar campanha/personagem, pináveis em cache, sem chamadas obrigatórias para estudar. Se faltar cenário, usar gradiente com o mesmo layout e retrato já embutido; se faltar áudio, ícones e textos permanecem ativos. O build gera manifesto de hashes e precache. Download é confirmado antes de marcar “Disponível offline”. Atualização de service worker oferece **Atualizar depois da sessão**; reload preserva a sessão gravada. Após instalação, desligar rede, fechar, reabrir, estudar, finalizar, avançar mapa e exportar backup.
- **Meta mensurável.** Android intermediário de referência Galaxy A35, 6 GB, Chrome estável, viewport 390×844. Release: primeiro mapa offline utilizável ≤1,5 s (p75 em 10 relançamentos após instalação), resposta de toque para feedback/abertura DOM ≤100 ms p95, 95% dos quadros de 5 s de rolagem de 30 territórios ≤20 ms, animações direcionadas a 60 fps, sem tarefa acima de 50 ms em 5 s de scroll e pacote core compactado ≤1,8 MiB. Testar 320 e 390 px a 100% e 200%, iOS Safari, desktop 1440×900, teclado e contraste. Medir em aparelho real e anotar modelo/versão/traço; um preview em desktop verifica layout, não substitui a medição no Android.

### IndexedDB v2 e backup

O banco continua `rota-flashcards`. Criar stores vazios em `onupgradeneeded`; preservar `profile/data` (inclui baralhos, tentativas, sessões, revisão e preferências). Gravar ação do Atlas e ação da sessão numa única transação readwrite nos stores envolvidos. ID estável para operação de resposta = `sessionId|pos|cardKey`; chefe usa `runId|pos|cardKey`. Repetição do ID devolve o recibo anterior. `BroadcastChannel` propaga só a revisão e refaz a leitura após commit. Usar Web Locks no fallback local já existente; gravar a extensão Atlas no mesmo blob, evitando escrita parcial. Se o ambiente não tiver transação IndexedDB nem lock disponível, disponibilizar leitura e exportação Atlas; a interface explicita que gravação Atlas depende de armazenamento transacional.

| Store | Chave · índices | Campos mínimos |
|---|---|---|
| `profile` já existente | `"data"` | `revision,decks,sessions,attempts,active,prefs`; adicionar `sessionMetaById` com `territoryId, campaignId, equippedCharacterId` no início e por avaliação em ledger. `prefs.atlasEnabled` e escolha de movimento, sem retirar campos antigos. |
| `atlasMeta` | `"state"` | `schemaVersion, dayMax, activeCampaign, equippedCharacterId, equippedForm, migrationCursor, sourceRevision, lastAnnouncementSeq`. XP e sequência são agregados deriváveis, podem ter snapshot versionado para primeira pintura. |
| `atlasCampaigns` | `id` | `name, territoryIds[], lastFocusTerritoryId, scrollOffset, createdAt, updatedAt`. |
| `atlasTerritories` | `id` · `biomeId` | `name, normalizedName, biomeId, manualBiome, order, redirectTo, createdAt`. Vínculo canônico `deckId→territoryId` indexado no objeto meta, sem duplicar histórico quando campanha compartilha. |
| `atlasMemory` | `[deckId, cardId]` · `dueDay`, `rewardKey` | `edition, rewardKey, firstDay, lastEligibleDay, lastOutcome, lastDifficulty, successDays[], recoveryAt, dueDay, stage, pendingArchive`. Contar dias suficientes para domínio; amostras completas ficam no histórico. |
| `atlasLedger` | `id` · `day`, `rewardKey`, `characterId`, `type` | `attemptId, day, cardKey, rewardKey, edition, outcome, difficulty, eligible, xp, countsAsAnswered, characterId, formHit, closesSession`. Chaves lógicas únicas: `xp|day|rewardKey`, `answered|day|rewardKey`, `formHit|day|rewardKey`. Ledgers de compra, recibo e consumo seguem o mesmo esquema de idempotência. |
| `atlasDaily` | `day` | `answersCount, eligibleCount, campaignAtMissionStart, frozenMissionKeys[], missionGoal, missionProgress, validReachedAt, weeklyIso, protectionUsedForDay`. Semana consolidada em `atlasRewards`. |
| `atlasRewards` | `id` · `type` | IDs `char:<id>`, `form:<id>:<n>`, `achievement:<id>`, `territoryChest:<id>`, `weekly:<iso>`, `bossfirst:<territoryId>`, `shop:<id>`. `earnedAt, grantReason, grantSnapshot, seals, claimedAt, announcedAt`. Nunca revogar flag conquistada numa restauração do mesmo perfil. |
| `atlasBossRuns` | `runId` · `territoryId`, `state` | `biomeId, campaignId, deckCardSnapshot[], optionOrder[], seed, cursor, bossHp, hearts, state, startedAt, endedAt, responseLog[], equippedCharacterId`. Snapshot do chefe congela edição e gabarito, preservando progresso se o baralho atualizar. |

**Migração.** Item por tentativa antiga, em ordem de `at,id`; janela de 250 registros e cursor persistido sob ID da migração. Alinhar relógio pelo ordinal calculado na zona do Atlas e preservar timestamps originais. Tentativas antigas confirmam data de resposta por gabarito `hit/miss` ou `recall` com flag booleana. O histórico disponível não informa o personagem equipado por tentativa: conceder as formas legadas da Rota conforme `rank/equipped` e o contador de 3/6/9 já conquistado, sem atribuir a outras formas acertos inferidos. Dias completos de 20 cartões distintos rendem desbloqueios do elenco retroativamente. XP Atlas histórico aplica o replay da seção 6 com histórico reconstruível; se a edição de uma resposta antiga for desconhecida após mudança de conteúdo, conta para o histórico e dia distinto com `cardKey`, mas não comprova domínio atual daquela edição. Informar o total de eventos sem edição verificável no relatório.

**Backups.** `rota-flashcards.backup` v1 continua legível. A exportação Atlas usa `schemaVersion:2` com `data` original e `atlas` contendo os stores serializados, checksum e `algorithmVersion`. V1 restaura para v2 mediante migração; V2 valida formato, tamanho, monotonicidade e referências antes de escrita. Restauração é atômica, prepara em cópia, calcula contagens e gravar só após confirmação. Unir IDs de concessões permanentes do perfil corrente e da cópia; preserva conquistas sem fundir duas histórias de cartões. Restauração interrompida mantém os dados anteriores e é reiniciável. Modo de recuperação exporta o snapshot original quando uma mudança de versão não realiza commit.

### Arquivos

| Criar | Alterar na execução |
|---|---|
| `src/atlas/model.js`, `src/atlas/day.js`, `src/atlas/progression.js`, `src/atlas/characters.js`, `src/atlas/catalog.js`, `src/atlas/quests.js`, `src/atlas/boss.js` | `src/model.js` para integrar nota e XP mantendo o cálculo legado |
| `src/atlas/storage.js`, `src/atlas/migration.js`, `src/atlas/backup.js` | `src/storage.js`, `src/app-state.js` |
| `src/atlas/views/{map,territory,characters,boss,result,achievements}.js`, `src/atlas/map-renderer.js`, `src/atlas/animation.js`, `src/atlas/audio.js`, `src/atlas/atlas.css` | `src/shell.html`, `src/views.js`, `src/actions.js`, `src/arena.css`, `src/effects.js` |
| `assets/atlas/` conforme ARTE, `test/atlas/`, `test/fixtures/backup-v1-atlas.json`, `docs/rpg/QA.md` | `scripts/build.mjs`, `src/sw.template.js`, `README.md` para instalação e teste, `vercel.json` só se necessário ajuste de cache já testado |

## 13. Ordem de entrega

A linha de base dos testes é `npm run build && npm test`. Acrescentar testes de regras e migração por fase com Node `node:test`, testes de navegação com Playwright no CI/Preview e teste de dispositivo real antes do aceite de desempenho. QA anota caminho usado, configuração, capturas, SHAs, tamanho do core e número de quadro.

### Fase 1 · Fatia completa com arte final

| Tarefa | O que fazer · arquivos | Depende | Como testar · pronto quando |
|---|---|---|---|
| 1.01 | Criar worktree/branch `rpg`, rubricar SHA de produção, checklist de Preview em `docs/rpg/QA.md`. | Aprovação das fichas | Ref remota e branch do worktree verificadas; `main` intacta. |
| 1.02 | Aprovar cenário Vale, guardião Balanço, Rota em 4 formas, ligações, ponto e 10 ícones F1. Exportar assets otimizados conforme ARTE. | 1.01 | Folha final assinada no Preview, quatro silhuetas reconhecíveis; tamanhos validados, core dentro do teto. |
| 1.03 | Criar dia de estudo, ledger, classe de regras 20/100/300, catálogo de uma personagem e 10 conquistas F1. `day.js`, `progression.js`, `characters.js`, `catalog.js`, testes. | 1.01 | Dias intercalados liberam Rota só após 20 distintos; repetição dia/chave e dupla abertura não progridem duas vezes. XP segue sua regra própria. |
| 1.04 | Implementar stores, schema e migração v1→v2. `storage.js`, `atlas/{storage,migration,backup}.js`, fixture. | 1.03 | Cópia do backup restaurada; contagens, flags legadas, sessão pendente e preferências verificadas; processo pode repetir sem duplicar. |
| 1.05 | Implementar mapa de um território, associação dos decks de Contabilidade Pública, painel de pontos e home com Continuar/Revisar. `map-renderer.js`, `views/{map,territory}.js`, roteamento. | 1.02, 1.04 | Caso sem deck e caso importação visíveis; mapa→território→estudo abre em até 3 toques; Voltar preserva foco. |
| 1.06 | Reusar Arena de estudo com equipagem e evolução de Rota, dieta de efeitos e resultado com próximo desbloqueio. `views/result.js`, `animation.js`, `views.js`, `effects.js`. | 1.02, 1.03, 1.05 | Alternativa e recordação seguem nota rápida; forma dispara cena de 2.400 ms pulável; no movimento reduzido, flag e texto são suficientes. |
| 1.07 | Implementar chefe Vale, baú de território e fluxo de derrota e retomar. `boss.js`, `views/boss.js`, `quests.js`. | 1.04–1.06 | Disputar 8 perguntas, vitória 6+, erro desconta coração, recompensa 1 vez e revisão dos erros libera retomada conforme regra. |
| 1.08 | Gerar precache, testar instalação/reabertura, restaurar cópia v1, exportar e reimportar v2, testar mobile/desktop e publicar **Preview** no alias fixo; anexar evidência de código e origem. | 1.02–1.07 | Build e testes verdes, fluxo completo do mapa à tela de resultado e cache funcional; alias responde ao commit aprovado; produção intacta. **Concluir fase somente após aprovação da fatia.** |

### Fase 2 · Mapa parametrizado e migração plena

| Tarefa | O que fazer · arquivos | Depende | Como testar · pronto quando |
|---|---|---|---|
| 2.01 | Campanha Estudo livre e personalizadas, agrupamento automático, revisão manual, merge e redirecionamento. `catalog.js`, `territory.js`, importador. | Aprovação da fase 1 | Baralhos v1, renomeados, de disciplinas novas, importados mais de uma vez e compartilhados mantêm IDs e estudo. |
| 2.02 | Produzir os oito ambientes, normalizar classes de estado no mapa, virtualização e variante em lista. `map-renderer.js`, `atlas.css` e arte. | 2.01 | 1, 5, 30 territórios sem overlap ou overflow a 320/390, painel desktop em 1440, pesquisa e acessibilidade verificadas. |
| 2.03 | Revisão agendada, domínio, retorno após ausências e agenda por perfil. `memory.js` integrado em `progression.js`, `views/result.js`, testes. | 2.01 | Relógio/datas, edição de gabarito, atraso de oito dias, recordação e revisão recuperada seguem GDD. |
| 2.04 | Testar cópias de backup e instalar pacotes por campanha. Atualizar Preview estável e release notes. | 2.02–2.03 | Fluxo de mapa/estudo funciona offline em cada bioma instalado; restauração preserva associações e regra de XP. |

### Fase 3 · Galeria, universos e retenção

| Tarefa | O que fazer · arquivos | Depende | Como testar · pronto quando |
|---|---|---|---|
| 3.01 | Produzir rigs dos 7, 28 formas e três cenários/famílias de evolução de 2.400 ms. `assets/atlas/characters`, cenas e FX. | Fase 2, fichas aprovadas | Comparar âncoras e silhuetas a 96 px, invariantes de traje e esquemas de cor. Dificuldade idêntica em fixtures com cada personagem. |
| 3.02 | Montar galeria/legado e notificações de personagem/forma. `views/characters.js`, `views/result.js`, `animation.js`. | 3.01 | Simular 18 dias não seguidos, crédito de forma 20/100/300, personagem equipado correto, próximo desbloqueio em todo resultado e modal pulável. |
| 3.03 | Habilitar as 60 conquistas, missões, rotina semanal, proteção e banca cosmética. `quests.js`, `catalog.js`, `views/achievements.js`, ícones. | 3.02 | Todos IDs validados, exatamente um prêmio por regra, calendário e restauração de conquistas permanentes; nenhuma conquista repetida por reload. |
| 3.04 | Atualizar Preview com core leve e download seletivo de personagens. | 3.01–3.03 | Teste físico Android e redução de movimento, backup v1/v2, sem regresso da fase anterior. Gerar build publicável. |

### Fase 4 · Guardiões restantes e fechamento da campanha

| Tarefa | O que fazer · arquivos | Depende | Como testar · pronto quando |
|---|---|---|---|
| 4.01 | Integrar 7 guardiões restantes, seleção por módulos, vitórias distintas e conciliações. `boss.js`, arte e testes. | Fase 3 | Q, vida, derrota, recuperação, repetir e baralhos só de recordação verificados em todos biomas. |
| 4.02 | Fechar pacote de manutenção: validação de assets, inspeção de quota, integração opcional do gerador com classificação que o importador já aceita, origem dos sons e licenças. | 4.01 | Decks v1 continuam aceitos e a classificação nova é opcional. Build e cache sem dados de alunos. |
| 4.03 | Publicar candidato no mesmo alias Preview e registrar matriz de aceitação completa. | 4.01–4.02 | Produção continua no SHA inicial, candidato instalável e testado com cópia do backup. Esperar a frase de autorização para abrir uma etapa independente de produção. |

## 14. Saga de estudo no Preview

Primeiro, conter a arte do personagem no palco e cobrir a sessão antiga. Depois, publicar seis commits independentes, na ordem de GDD §11. O Atlas guarda os novos campos no snapshot local e conserva o esquema v2. Backups anteriores recebem valores-padrão e a lista de procurados é reconstruída do histórico. Sessões combinadas preservam o par baralho/cartão por posição.

Testes cobrem níveis e queda de vilão, escopo e vida do chefão, XP do ataque e disponibilidade da fusão. Executar verificações visuais em 390×844. A build Preview ativa um painel de simulação. A simulação só utiliza uma cópia volátil do perfil e sair dela preserva o IndexedDB. A saída publicável padrão omite o atalho para esse painel.

Deploy direto restrito à branch rpg. O alias fixo muda apenas depois da validação do novo deployment Preview. Conferir o ID inalterado da produção e a referência de main após publicar.

## 15. Sessão, recompensas e territórios por disciplina

Base publicada: branch `rpg` no commit `3fe986a`. Preview fixo `rota-flashcards-arena-rpg.vercel.app`. A produção continua em seu deployment atual. Os arquivos e dados do aluno ficam separados por origem. As mudanças abaixo são realizadas em três blocos, com verificação e publicação de Preview ao fim de cada um.

| Ordem | Tarefa | Arquivos principais | Critério de pronto |
|---|---|---|---|
| 1.1 | Ajustar palco e painel de estudo à altura disponível. Compactar ações, reportar rolagem restante e isolar o rodapé de avaliação. | `src/views.js`, `src/atlas/atlas.css` | Em 390×750, quatro alternativas curtas e uma pergunta de quatro linhas ficam visíveis. Questão longa mantém rolagem sinalizada. Após resposta, explicação e cinco dificuldades ficam acessíveis. Repetir em 390×844. |
| 1.2 | Equipar Rota no início, baixar segunda forma para 10 e migrar crédito. | `src/atlas/rules.js`, `src/atlas/backup.js`, `src/actions.js`, `test/atlas*.test.mjs` | Perfil novo ganha Chama Dourada ao décimo acerto distinto. Migração idempotente inclui acertos da Rota ou sem personagem comprovado e preserva os demais. Backup v1 e v2 legível. |
| 1.3 | Mostrar o anel diário, aviso de dia válido, plurais e XP da aposta. | `src/atlas/views.js`, `src/views.js`, `src/atlas/rules.js`, `src/effects.js` | Anel usa o dia do Atlas. Aviso informa próximo personagem. XP exibido usa as mesmas regras do crédito real. Busca mantém campo legível. |
| 2.1 | Mostrar rival, vida e reações no treino. | `src/atlas/saga.js`, `src/atlas/views.js`, `src/views.js`, `src/actions.js`, `src/effects.js` | Vida inicial = teto de 70% da sessão. Respostas reagem sem bloquear. A derrota deixa o treino seguir. O resultado oferece revisão de dificuldades se o inimigo foge. |
| 2.2 | Creditar selos do dia, caixas a cada cinco selos e equipagem cosmética. | `src/atlas/rules.js`, `src/atlas/backup.js`, `src/atlas/views.js`, `src/atlas/actions.js`, `test/atlas*.test.mjs` | Uma chave por data e por marco. Recarregar ou restaurar conserva conquistas sem duplicar a entrega. Aura, pose e cenário podem ser equipados. |
| 2.3 | Exibir barras e próximos marcos e ampliar o painel de teste. | `src/atlas/views.js`, `src/atlas/preview.js`, `src/atlas/atlas.css` | Progredindo ou concluída é distinguível. Próxima forma, guardião e caixa mostram a distância. Avisos de novos marcos duram menos de 800 ms e o Preview simula inimigo e selos. |
| 3.1 | Transformar disciplinas em territórios jogáveis. | `src/atlas/saga.js`, `src/atlas/rules.js`, `src/atlas/boss.js`, `src/atlas/backup.js`, `assets/atlas/` | Importar Direito Tributário identifica disciplina, cenário, guardião, baú e requisitos sem editar código. Mantém links, desafios, conquistas e backups do Vale. |
| 3.2 | Reconstruir o caminho ilustrado, separar os atalhos e melhorar a galeria bloqueada. | `src/atlas/views.js`, `src/atlas/atlas.css`, `src/views.js`, `src/atlas/preview.js`, `assets/atlas/` | Castelo, mural e portal são destinos na trilha. Certeza fica em Estatísticas e simulação em Ajustes. Seletor troca cenário. Personagem acompanha cobertura. Silhueta, cadeado e progresso mostram bloqueio. |
| 3.3 | Validar, registrar mudanças e entregar evidências. | `docs/rpg/{GDD,ARTE,PLANO}.md`, manual, testes, capturas e gravação | `npm test`, sessões mobile nos dois tamanhos com baralho externo de quatro alternativas, restauração v1/v2, Preview confirmado e produção e `main` inalteradas. |

Decisões de compatibilidade: conservar as formas clássicas conquistadas, contar apenas um crédito por cartão canônico e dia e manter o equipamento que já foi escolhido. Ausência de disciplina segue a associação antiga. Contabilidade Pública mantém o Vale. Chaves antigas usadas por prova e fusão continuam legíveis. O painel de teste opera sobre a cópia temporária de dados.

Estado inicial registrado: mapa atual visto no Preview em 390×844 e treino atual em 390×750. Os prints fornecidos confirmam a quarta alternativa cortada, a partição dos atalhos no mapa e a falta de contraste no bloqueio. A sessão já aberta no navegador estava em recordação durante a captura de base. Blocos 1, 2 e 3 pendentes na abertura desta etapa.

- Bloco 1 implementado. Inclui treino isolado com Direito Tributário, 12 cartões, quatro alternativas, uma pergunta de quatro linhas e uma pergunta longa. Testes Node cobrem migração histórica idempotente, primeira forma aos 10 acertos e estimativa da aposta. No Preview, a quarta alternativa termina em y=701 e a avaliação em y=735 na janela de 390×750. A Rota apareceu em Chama Dourada ao chegar ao cartão 11. Publicado em `9990997`.

- Bloco 2 implementado. O adversário usa as tentativas já salvas na sessão, sem estado adicional no backup. A galeria guarda o cosmético pelo marco de selos. A suíte cobre dano, recordação, derrota e restauração de recompensa. Validado em 390×750 e 390×844 e publicado em `144c8b8`. Os selos de conquistas existentes continuam contribuindo.

- Bloco 3 implementado. Seis pares de cenário/guardião e sete pontos ilustrados foram exportados em WebP. Revisões, recompensas e chefes usam o mesmo identificador do território. Os testes de importação, isolamento do Vale, abertura e restauração de desafio extra estão na suíte.
- O mesmo IndexedDB guarda `profile` e `atlasMeta`. As adições são campos opcionais e IDs de recompensa. A derivação do adversário usa o histórico existente. O hash do worker é reconstruído pelo build e inclui as artes novas.
- Evidências visuais produzidas em navegador. O teste em modo avião e a medição de quadros em Android físico exigem o aparelho.

## Retomada

- [x] A. Preferência de animação controlada pelo aplicativo.
- [x] B. Atalhos de teclado e indicações nos botões.
- [x] C. Arena e pergunta lado a lado no desktop.
- [x] D. Painel contextual do mapa no desktop.
- [x] E. Poses e combate animado em celular e desktop.
- [x] F. Cenários horizontais exclusivos do desktop.
- [x] G. Validar, publicar Preview e atualizar alias.

## Poses

- [x] rota-2
- [x] rota-3
- [x] rota-4
- [x] lume-1
- [x] lume-2
- [x] lume-3 (hit: usada guarda)
- [x] lume-4
- [x] dorso-1
- [x] dorso-2
- [x] dorso-3
- [x] dorso-4
- [x] vertice-1
- [x] vertice-2
- [x] vertice-3
- [x] vertice-4
- [x] guara-1
- [x] guara-2
- [x] guara-3
- [x] guara-4
- [x] bento-1
- [x] bento-2
- [x] bento-3
- [x] bento-4
- [x] nara-1
- [x] nara-2
- [x] nara-3
- [x] nara-4
- [x] rotara
- [x] beijaruja
- [x] capitatu
- [x] vilao-0
- [x] vilao-1
- [x] vilao-2
- [x] vilao-4
- [x] vilao-5
- [x] vilao-6
- [x] vilao-7
- [x] vilao-8
- [x] vilao-9
- [x] vilao-10
- [x] vilao-11

## Entrega RPG 3

O código de universos, aprendizagem, combate, economia, campanhas e concursos está em src/atlas. Consulte GDD.md para as regras atuais, ARTE.md para os recursos e QA.md para as verificações. A publicação destina-se somente ao Preview da branch rpg.

## Reestruturação do Atlas da Aurora

A próxima etapa mantém a referência da branch `rpg` e parte da [auditoria em 9cab65d](upgrade/AUDITORIA.md). O histórico acima registra entregas anteriores e permanece como base de consulta. Para decisões futuras sobre hub, campanha e arena, seguir o planejamento abaixo.

- [Referências](upgrade/REFERENCIAS.md) e [direção artística](upgrade/DIRECAO_ARTISTICA.md)
- [Game design](upgrade/GAME_DESIGN.md), [mapas](upgrade/MAPAS.md) e [UX/UI](upgrade/UX_UI.md)
- [Personagens](upgrade/PERSONAGENS.md) e [inventário de assets](upgrade/ASSETS.md)
- [Arquitetura](upgrade/ARQUITETURA.md), [roadmap](upgrade/ROADMAP.md) e [critérios de aceitação](upgrade/CRITERIOS_DE_ACEITACAO.md)

Decisão de planejamento: colocar **Estudar agora** e **Continuar sessão** no início, com limite de dois toques até o primeiro cartão. Progredir automaticamente com evidência acadêmica e manter exploração e sistemas complementares opcionais. Preservar os arquivos dos personagens e chefões do Atlas da Aurora por hash. A primeira fatia proposta usa Contabilidade Pública e cobre cidade, território, missão, flashcards, recompensa e mudança visual do mapa. O produto oferece somente o Atlas da Aurora. Perfis e backups dos antigos universos abrem no Aurora e preservam estudos e progressão. A documentação anterior serve de registro histórico. O roadmap expande a cidade e os territórios do próprio Aurora.
