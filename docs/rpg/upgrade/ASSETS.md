# Assets e estratégia de produção

O [inventário CSV](INVENTARIO.csv) registra os 918 arquivos de `assets/` com dimensão, bytes, decisão e SHA-256. A auditoria inclui os arquivos-fonte históricos de Código Fiscal e Operação Rota, fora da distribuição atual. Nomes, funções por família e variações constam abaixo. Em arquivos SVG a dimensão representa o viewBox quando disponível. Arte de terceiros do acervo visual fica referenciada por links. A origem registrada no manifesto ou ledger indica procedência declarada. Autorizações e licenças exigem registro próprio antes de redistribuição.

| Universo ou família | Quantidade / condição | Decisão e próximo passo | Formato, resolução e variantes |
|---|---|---|---|
| Aurora, elenco, formas, fusões e chefes | 283 arquivos protegidos, 21,06 MiB, incluindo poses e sinais de criatura protegidos por precaução | **Preservar P0.** Reusar arquivo por ID e hash. Ajustar âncora, escala, sombra e aura em dados externos. | Formatos e dimensões atuais no CSV. Exibir tamanho apropriado sem gerar derivadas. |
| Aurora, terrenos e mapas | 14 mapas, 3,61 MiB, 2 cenários adicionais | **Reutilizar P1.** Provar hub com Vale e terreno existentes. **Complementar P2** com pontes, fachada de academia e flora coerente. | Propor mapas de até 1600 × 900 e 1024 × 1536, com reenquadramento e máscaras próprias por viewport. |
| Aurora, marcos e conquistas | 6 marcos separados e 10 selos | **Reutilizar/P1** nos destinos e reações. Produzir arranjos de santuário e névoa após prova de conceito. | Assets atuais. Peças novas em WebP alfa 384–512 px e ícones vetoriais próprios. |
| Comum, shell PWA | 4 ícones, manifesto e JS de instalação | **Preservar P0**, inclusive variação maskable e metadados. | PNG 180/192/512, manifesto e JS. |
| Todos, som e efeito | Código procedural e CSS existentes. Nenhum arquivo de áudio autônomo em `assets/`. | **Reutilizar P1 e produzir P3.** Testar pulsos curtos, clique de mapa e confirmação de revisão. | Web Audio ou Ogg/Opus mono, alternativa compatível validada. Efeitos entre 80–600 ms, trilhas curtas sob demanda. Partículas em CSS e Canvas apenas se medição justificar. |
| Todos, NPCs, monumentos e evolução | Produção incremental | **Produzir P2–P3.** Um NPC ambiental, um estágio de prédio, um selo e um troféu por piloto. | PNG mestre e WebP de 256–512 px. 2–4 quadros somente para loops que comunicam atividade. |
| Todos, HUD e transições | Palco e mapa sem disciplinas visuais distintas no HUD atual | **Produzir P1.** Padrão comum acessível, acabamentos próprios por universo. | CSS, ícones vetoriais autorais e recortes pontuais. Foco, normal, selecionado, bloqueio opcional e fallback. |

### Lote piloto, controle e licença

Aprovar composição de uma cidade, um território e uma sessão por vez. Lote com um mapa reaproveitado, dois prédios clicáveis, um elemento de primeiro plano, um estado de conquista, palco e HUD de estudo. Congelar o custo até medir. Usar as poses existentes do Aurora. Comparar o enquadramento com fundo claro, escuro e quadriculado. Proteger os arquivos contra regeneração, transcodificação ou troca de conteúdo.

Registrar para cada versão nova: autoria/fornecedor, condições comerciais, referência permitida, política de atribuição, master, hashes, formato, pivô, variantes, bytes, uso online/offline e licença. Para fontes de tipografia, guardar textos das licenças. Sem confirmação de origem de um asset novo, manter fora do lote distribuível. Usar CSV como fotografia da base e adicionar registro de produção quando houver novos arquivos.
