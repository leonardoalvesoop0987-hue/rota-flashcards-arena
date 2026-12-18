# Mapas e cidades

## Cidade do Atlas da Aurora

| Destino real a reaproveitar | Local no Vale |
|---|---|
| Estudos e biblioteca | Academia Arcana, pátio do portal |
| Revisão e dificuldade | Caça aos Inimigos, Mural dos Procurados |
| Estatísticas | Observatório |
| Avaliações e concurso | Arena |
| Elenco e equipamento | Salão dos Heróis |
| Recompensas e Hall | Tesouro |

A cidade é o primeiro enquadramento do mapa, com três destinos destacados por contexto. Cada ponto tem um botão semântico fixado na área do prédio e ação equivalente em lista. Versão de lançamento do piloto liga dois prédios completos e deixa demais destinos acessíveis pelo menu existente. A seleção ilumina a estrutura, revela nome, indicador, descrição de uma linha e ação pertinente. Prévia em painel inferior no mobile e lateral no desktop. Hover sinaliza. Clique, toque e Enter abrem a mesma prévia. Escape fecha e devolve foco. Estado sem revisão informa quando há vencimentos. Prédio evolui por sobreposição em camadas, sem alterar a posição do botão e sem mudar as rotas.

## Escalas e dados

| Escala | Projeção | Interação |
|---|---|---|
| Cidade | Seis destinos e portão da campanha | Abrir destino ou visão de edital. |
| Mundo | Edital ativo quando disponível, ou jornada geral | Selecionar disciplina. Mostrar tópicos do edital sem material claramente. |
| Território | Disciplina com grupos de baralhos e progresso agregado sem duplicar conteúdo | Selecionar assunto. Trocar escopo pela trilha de navegação. |
| Região | Assunto com módulo e origem, agrupados por identificador estável | Abrir missão gerada a partir das filas. |
| Sessão | Novos, revisão, pontos fracos ou misto. Avaliação especial em camada separada. | Iniciar no escopo e voltar à região de origem. |

Hoje `Campaign.tree` usa ID de baralho e `Saga.territories` usa classificação de disciplina. Projetar as duas estruturas por adaptador e manter links legados. Usar vínculo de edital e classificação já disponíveis. Candidatos sem associação vão para “Sem vínculo” com acesso à biblioteca. Proteger chaves estáveis contra renomeação e ordem de importação. A geografia curada reserva encaixes por região e permite expansão em páginas de distritos. Uma lista pesquisável cobre mapas numerosos. Arcos indicam proximidade e orientação de estudo. Novas rotas temáticas podem aparecer com mérito, e todos os conteúdos seguem disponíveis pela lista.

### Legenda composta

| Estado | Sinal redundante | Próxima ação |
|---|---|---|
| Não estudada | Contorno vazado e “Sem estudo” | Ver material ou importar se falta conteúdo. |
| Disponível | Placa clara e “Pronta para estudar” | Estudar. |
| Em progresso | Anel parcial com numerador | Retomar ou continuar no assunto. |
| Erros recorrentes | Marcador de alerta e contagem | Revisar pontos fracos. |
| Aguardando revisão | Relógio com data. Se vencida, mostrar quantidade. | Ver ou iniciar revisão. |
| Dominada | Selo preenchido com percentual ativo | Rever evidências e agenda. |
| Conquistada | Bandeira histórica e data | Abrir troféu ou revisar. |

Estados podem coexistir. Priorizar sessão ativa, vencidos e erros no rótulo de ação, e manter a bandeira como sinal independente. Usar confirmação de missão somente quando abrir a prévia for a intenção. Novo desbloqueio tem pulso breve sobre a posição que mudou.

## Navegação

Câmera usa coordenadas normalizadas e limites por cena. Pan a partir de fundo visível após limiar de arraste, pinça ancorada no foco e zoom por botões sempre disponíveis. Scroll normal na página mobile enquanto a cena estiver embutida. Gestos completos em modo de mapa expandido, com instrução contextual e saída sempre visível. Roda com modificador ou sobre mapa em modo expandido. Controles de teclado com setas no canvas de navegação focado, +/− e Home para reenquadrar. Botão “Centralizar” sempre disponível no mapa expandido. Entrar enquadra a missão ativa ou o estado de maior prioridade, com opção “Visão geral”; voltar restaura a câmera e o foco da escala anterior. Resize de janela e rotação mantêm a posição relativa. A arquitetura do cenário e das miniaturas por território está em [Direção artística](DIRECAO_ARTISTICA.md).
