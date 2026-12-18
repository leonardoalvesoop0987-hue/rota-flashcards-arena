# Auditoria da Rota Flashcards Arena

Registro histórico anterior à definição de universo único. O escopo vigente está no [roadmap do Atlas da Aurora](ROADMAP.md).

Estado atual da cópia de trabalho após a mudança de escopo: [Cidade do Aurora](evidencias/aurora-unico-cidade-390.jpg) e [Ajustes do Aurora](evidencias/aurora-unico-ajustes-390.jpg), capturados a 390 × 844 no build local.

## Base e verificação

Repositório `leonardoalvesoop0987-hue/rota-flashcards-arena`, pasta já existente, branch `rpg`, commit `9cab65d619123b411785c13d4a47d1aa940ea1db`. `git pull --ff-only origin rpg` confirmou a versão atualizada. A referência existente do app usa `rpg`. Os 29 módulos de origem embutidos correspondem ao `dist/index.html` local, em modo normal. Service worker de referência `6f5493909e20e2cd`.

Documentação considerada: o README, os planos e registros de [RPG](../PLANO.md), [GDD](../GDD.md), [arte](../ARTE.md), [guia de uso](../ROTA-FLASHCARDS-ARENA.md), [contratos](../CONTRATOS-E-OPERACAO.md), [mapas verticais](../MAPAS-MOBILE.md), [editais](../EDITAIS.md), [QA](../QA.md), [entrega RPG 3](../RELATORIO-RPG-3.md), [correção visual](../RELATORIO-CORRECAO-VISUAL.md), [atividades](../../ATIVIDADES.md), [matriz](../../MATRIZ-REAUDITORIA.md) e [operação](../../OPERACAO-REAUDITORIA.md). Os documentos na pasta acima do repositório incluem plano mestre, plano adicional de atividades, ajustes após auditoria, conclusão pós-reauditoria, correção visual, importação em lote e dois relatórios históricos. Comparar as descrições com o código atual é importante porque seções antigas do guia citam backup v2 e rotas do Preview, enquanto o exportador atual gera v3.

| Verificação | Resultado |
|---|---|
| `npm test` | 65 passaram. Inclui compatibilidade sintética com v1/v2/v3, lote misto, memória, cálculo de chefe, economia, concorrência, navegação e cache. |
| `test/mobile_maps_smoke.py` | Passou em 360, 390 e 430 px nos dois packs modernos. Sete destinos testados por mapa, alvos medidos e arte vertical verificada. |
| `test/pwa_consolidation_smoke.py` | Passou na simulação de atualização com o build local servido e SW anterior simulado. Preservou a sessão aberta e mostrou o mapa vertical atualizado. |
| Capturas Playwright | Perfis descartáveis, baralho de demonstração de 30 cartões, 390 × 844 com toque e 1440 × 900 desktop. Hub, território, campanha e arena nos três packs. Seleção de resposta e avaliação exercitadas. Sem erro JS ou HTTP 4xx/5xx registrado nesses fluxos. |
| Ativos | 918 arquivos em `assets/` registrados por caminho, dimensão e hash, com validação das entradas dos manifestos. Inspeção visual das telas e de amostras em cena. [Inventário](INVENTARIO.csv) |

### Capturas antes da reformulação

[Prancha mobile](evidencias/base-contato.jpg) · [Prancha desktop](evidencias/base-desktop-contato.jpg)

| Tela | Código Fiscal | Operação Rota | Atlas da Aurora |
|---|---|---|---|
| Hub 390 | [Jurisdição](evidencias/fiscal-hub-390.jpg) | [Distrito estabilizado](evidencias/operacao-hub-390-estavel.jpg) | [Vale](evidencias/aurora-hub-390.jpg) |
| Território 390 | [Contabilidade](evidencias/fiscal-territorio-390.jpg) | [Contabilidade](evidencias/operacao-territorio-390.jpg) | [Contabilidade](evidencias/aurora-territorio-390.jpg) |
| Campanha 390 | [Mapa de estudo](evidencias/fiscal-campanha-390.jpg) | [Mapa de estudo](evidencias/operacao-campanha-390.jpg) | [Mapa de estudo](evidencias/aurora-campanha-390.jpg) |
| Arena 390 e avaliação | [Arena](evidencias/fiscal-arena-390.jpg) · [Correção](evidencias/fiscal-feedback-390.jpg) | [Arena](evidencias/operacao-arena-390.jpg) · [Correção](evidencias/operacao-feedback-390.jpg) | [Arena](evidencias/aurora-arena-390.jpg) · [Correção](evidencias/aurora-feedback-390.jpg) |
| Hub e arena 1440 | [Hub](evidencias/fiscal-hub-1440.jpg) · [Arena](evidencias/fiscal-arena-1440.jpg) | [Hub](evidencias/operacao-hub-1440.jpg) · [Arena](evidencias/operacao-arena-1440.jpg) | [Hub](evidencias/aurora-hub-1440.jpg) · [Arena](evidencias/aurora-arena-1440.jpg) |

### Verificação suplementar do encerramento

Um baralho de teste com um cartão chegou a “Sessão concluída” após resposta e dificuldade nos três universos. Em cada um, o epílogo mostrou a meta “Chama Dourada” e a ação **Ver resultado** para abrir o detalhe acadêmico. As telas registradas são de [Código Fiscal](evidencias/fiscal-resultado-390.jpg), [Operação Rota](evidencias/operacao-resultado-390.jpg) e [Atlas da Aurora](evidencias/aurora-resultado-390.jpg). A fatia proposta mostra o resultado e a ação de revisão de imediato, com a narrativa na mesma tela.

Durante a auditoria apareceram alterações concorrentes em `src/` e o `dist/` compartilhado passou a servir outro worker. As alterações externas ficaram intactas. As capturas principais, a suíte inicial e a consolidação da PWA documentam a base anterior. As capturas suplementares de encerramento usam o worker posterior `f93a2064151a9c85`.

### Três mundos observados

**Código Fiscal.** A cidade é um panorama moderno em desktop e uma arte vertical dedicada em mobile. A travessia por pontos funciona. Sete destinos usam placas e ícones sobre a arte. Cifra aparece em roupa social no primeiro combate, com energia no palco. Os três perfis fiscais são Cifra, Prisma e Nexo. A roupa, as poses e o acabamento têm mais variação no acervo do que a primeira tela comunica. A amostra apresenta as silhuetas formais e um HUD violeta semelhante ao do Aurora. A evolução de personagem é suportada por recortes, e o vínculo visual entre avanço acadêmico e o prédio selecionado é pequeno. A página de campanha apresenta formulário e lista de tópicos.

**Operação Rota.** O visual usa edifícios baixos, pátios, estrada e base. Os cinco avatares por carreira têm variante individual. Foco, força-tarefa e ausência de efeitos sobrenaturais são capacidades do pack. A primeira arena renderizou dois personagens de porte e roupa escura próximos, de pé e com escala reduzida em desktop. A variação policial precisa aparecer por função e postura. Um frame do hub mobile saiu sem fundo na captura imediata. A verificação posterior carregou e decodificou o WebP correto de 1024 × 1536. Isso sustenta avaliar imagem inicial com rede lenta e placeholder, sem evidência suficiente de falha persistente. A campanha repete a estrutura visual do Fiscal com filtro, botão de viagem e missões.

**Atlas da Aurora.** O Vale já tem silhuetas próprias de edifícios, caminho iluminado e painel de território. Rota e Sentinela são reconhecíveis na arena, com tratamento de arte de origens diferentes no confronto capturado. Resolver a diferença por composição externa e tipologia de palco. Solo, guardiões, fusões, três famílias e sete personagens têm acervo próprio. A arte existente do elenco e dos chefes é protegida contra alteração. O mapa compartilha a estrutura de destinos e o estudo usa o mesmo núcleo dos outros dois mundos.

### Estado por sistema

| Sistema | Estado atual confirmado | Lacuna relevante |
|---|---|---|
| Setup de universo | `src/atlas/worlds.js` define três packs, vocabulário, variantes e capacidades. | Layout vertical moderno reusa as mesmas coordenadas. Identidade muda mais na imagem do que em composição cognitiva e gesto. |
| Cidade e mapa | `atlasMap` gera sete links, trilha SVG, cobertura/domínio, imagem e painel contextual desktop. `atlasTerritory` abre detalhamento e rotas de revisão/recompensas. | Pan, pinça, zoom, câmera persistida em navegação ou campanha espacial multitamanho permanecem propostas. Destinos de estatística, academia e elenco podem se tornar edifícios principais. |
| Campanha | `rpgCampaign` lista tópicos e missões, `Campaign.tree` agrupa por ID de baralho no recorte do edital, `Saga.territories` forma regiões por disciplina. | Duas granularidades e critérios de progressão precisam de uma projeção comum antes de colorir o mapa. A campanha atual usa formulário, lista e botão manual “Receber”. |
| Flashcards e atividades | `views.js`, `actions.js`, `activities*.js`, `activity-actions.js`: objetivas, recordação, dificuldade, importação, modos de prova, histórico e resultados. | Pergunta começava em y≈454 a 390 px nas três capturas com o baralho de demonstração, medição específica da amostra. O palco e a faixa de ação ocupam metade da tela antes da leitura. A largura do documento se manteve em 390 e 1440. |
| Mérito, domínio e revisão | `Learning` usa revisão por intervalo, identidade, estágio, dimensão e vencimento. `Campaign.heat` e `Atlas.territory` calculam sinais de domínio. | Definições divergem na unidade e nos limites. Simulado objetivo fornece evidência separada. O mapa novo deve reproduzir dados existentes ou mostrar o indicador como novo até sua validação. |
| RPG e efeitos | `Combat`, `Economy`, `boss.js`, `saga.js` e `effects.js` dão ações, energia, chefes, equipe, missões, conquistas, equipamento e efeitos. | Reaproveitar recibos ao automatizar coleta. Separar complexidade da sessão padrão. Medir tempo entre cartões e diferenciar os resultados por mundo. |
| Persistência e PWA | `storage.js`, `atlas/backup.js`, `sw.template.js`, `scripts/build.mjs` confirmam local-first, checksum v3, leitores v1/v2, shell e cache por pack. | Linha de base sem trace de celular real; quota real, atualização do pack no mesmo caminho e uso instalado em aparelho continuam portas de aceite. HTML local 807.251 B e SW 116.768 B sem compressão de transporte. |

### Lacunas e prioridades

1. Fazer a Home passar pelo limite de dois toques. Na amostra houve importação de exemplo, seleção em baralho e início via **Estudar**. O mapa inicial anuncia **Explorar território**, enquanto **Estudos** abre o destino acadêmico. A retomada pode ocorrer por atalho existente. O novo critério pede um caminho universal direto e medido.
2. Cobrir os estados existentes por indicadores distintos de gratificação, cobertura, revisão e domínio. Remover coleta manual da rotina de estudo após validar equivalência de recibos.
3. Ocupar menos altura no palco mobile e trabalhar o acabamento próprio de cada pack. Conservar a leitura com figura, gabarito, avaliação e tabela.
4. Resolver identidade visual dos dois packs modernos em protótipos pequenos. Priorizar contraste de silhueta e função de cada personagem. A arquitetura visual tem de responder a dados reais.
5. Revisar offline, compatibilidade e custos antes de ampliar a produção de arte.

A auditoria não usou históricos reais, o lote real de 21 práticas ou um aparelho físico. Os testes de backup existentes usam amostras e os de atualização servem em localhost. Ativos foram conferidos por metadados e manifestos; a qualidade de cada pose exige prova por folha de contato antes da produção. Não houve alteração no código, perfis reais, hospedagem ou produção.
