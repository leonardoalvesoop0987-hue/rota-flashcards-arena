# Critérios de aceitação

| ID | Cenário e verificação | Aceite |
|---|---|---|
| A1 | Na Home pronta, no Aurora nas três intensidades, executar início, retomada, escolha de escopo e demonstração com perfil vazio. Medir taps até pergunta interativa. | Estudar e retomar em 1 toque quando há conteúdo. Escopo por disciplina e demonstração em até 2. Nenhuma seleção de classe, energia ou inventário antes da sessão. |
| A2 | Commits para acerto, erro, dificuldade, recordação e revisão vencida. Comparar grade, due, estágio, edição, nota e histórico entre modos, incluindo casos de questão objetiva e revisão adiantada. | Agenda e regra de nota equivalentes à base para o mesmo conjunto elegível. Rastrear versão se qualquer indicador novo divergir. Erro reincidente aponta para sua fonte. |
| A3 | Sessão em andamento, verso revelado, pausa, refresh, falta de espaço e duas abas. | Retomada preserva posição e avaliação pendente. Um evento por tentativa aceita. Falha preserva direito de tentar novamente, sem avanço visual falso. |
| A4 | Abordar cada prédio por toque, mouse, lista e teclado. Visitar rotas de estudos, revisão, estatísticas, avaliações, personagens e recompensas. | Seis destinos reais no Vale. Alvos de pelo menos 44 × 44 px, foco restaurado, bloqueios só em conteúdo opcional. |
| A5 | Navegar cidade, edital, disciplina, assunto e missão com escopo cheio, vazio, duplicado e sem vínculo. Zoom, pinça, arraste, rotação, atalhos e retorno. | Nenhuma rolagem horizontal de documento. Nenhum setor sai dos limites da câmera. Estado, foco e zoom anterior retornam. Lista pode substituir gesto. |
| A6 | Iniciar, estudar, completar, revisar erro e retornar ao mapa. Comparar estado antes/depois, XP/recibo, contagem, vencimento e marco histórico. | Resultado acadêmico legível antes da celebração. Recompensa paga uma única vez no conjunto elegível, inclusive após restore e concorrência. Efeito visual é pulável e pode ser desligado. |
| A7 | Repetir o mesmo cartão no mesmo dia, importar a mesma edição, revisar em dia distinto, deixar vencer e adicionar novos materiais. | Volume sozinho não altera domínio. Cobertura e denominador ficam claros, atraso tem ação de revisão, selo histórico permanece. Evidência objetiva distinta da memória. |
| A8 | Avaliar mobile em 390 × 844 e desktop em 1280 × 720, 1440 × 900 e 1920 × 1080. Incluir cinco alternativas, recordação, figura, tabela, dificuldade, zoom 200%, safe area e navegação por teclado. | Composição adaptada, nenhum controle inacessível. Contraste ≥4,5:1 em texto normal, área mínima 44 × 44, sem efeito obrigatório. Em tela estreita, palco recolhível e a pergunta curta começa até y=275 no viewport padrão. |
| A9 | Importar deck legado, atividade e lote misto. Round trip v1/v2/v3 com sessão em andamento, anexos de prova, preferências, marcas, equipamentos e recibos. Testar checksum inválido e escolhas de conflito. | Dados acadêmicos e históricos equivalentes antes/depois. Um perfil de outro universo abre no Aurora com a mesma resposta pendente. Checksum inválido cancela sem escrita. Restauração nunca paga novamente uma transação com recibo já registrado. |
| A10 | Instalar, carregar poses do Aurora, navegar e responder offline. Atualizar SW em sessão com poses em cache. Repetir com quota cheia e asset ausente. | Shell, sessão e revisão acessíveis. Rotas e provas continuam. Fallback legível, cache parcial não bloqueia estudo e IndexedDB intacto. |
| A11 | Conferir SHA-256 dos arquivos protegidos no inventário e comparar viewport/arena em Aurora. | 100% dos hashes protegidos iguais à base. Composição muda por camadas externas e parâmetros de palco. |
| A12 | Medir em aparelho Android intermediário, com rastreio de carregamento e 10 trocas de mapa. Avaliar primeira tela, tempo entre questões, efeitos e consumo. | Cumprir orçamentos da [Arquitetura](ARQUITETURA.md) ou reduzir o custo do cenário antes de ampliar a campanha. Padrão de movimento reduzido respeitado e ajustes sem perda ao recarregar. |

### Portas de entrega

- **Entrada direta:** A1–A3, A8 e dados relacionados em A9.
- **Fatia jogável:** A1–A11 aplicáveis ao Aurora, com medição preliminar A12.
- **Expansão:** A1–A12 nos territórios incluídos. Arte e narrativa aprovadas e evidência de instalação em aparelho, além do smoke desktop.
- **Regressão:** usar `npm test` e os smokes existentes de mapa, rolagem, atualização, dados e offline. Acrescentar cenários apenas para os requisitos novos, especialmente o contador de toques, a projeção academia/mapa e a recompensa automática.

Cada aceite guarda SHA, viewport, dispositivo, fixture, ação, resultado e evidência. Capturas de QA usam perfil descartável, e exemplos com dados históricos dependem de cópia autorizada e anonimizada.
