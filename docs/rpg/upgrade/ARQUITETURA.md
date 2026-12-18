# Arquitetura do Atlas da Aurora

## Decisão inicial

Manter JavaScript, IndexedDB e pipeline estático existentes. Criar uma camada comum de cenas em DOM/CSS com trilhas em SVG e controles HTML. Compartilhar câmera, pontos de interação, apresentação e efeitos entre cidade e territórios. Topologia e ambientação variam pelos biomas. Usar Canvas pontualmente para partículas quando CSS exceder a meta de renderização. PixiJS passa a candidato se a medição do piloto mostrar que o tempo de quadro/quantidade de elementos exige renderização acelerada. Nesse caso, manter hit targets e lista acessível em HTML e comparar custo de transferência, memória e fallback antes de aceitar a dependência.

| Opção | Decisão e impacto |
|---|---|
| CSS + DOM + SVG | Inicial. Pointer Events, foco nativo, imagens responsivas, plano 2.5D, `transform` de câmera, trilhas em SVG. Perfilar repaints e limitar camadas. |
| Canvas 2D | Experimental para partículas e elementos efêmeros. Define escala DPR limitada e congela oculto. HUD e hotspots continuam HTML. |
| PixiJS/WebGL | Condicional. Amortiza muitos sprites, mas aumenta código, recuperação de contexto, gestão de texturas e custo de inicialização. Avaliar somente após perfil do piloto. |

```mermaid
flowchart TD
    E[Baralhos, atividades, editais e sessões] --> P[Projeção de campanha]
    A[Atlas, Learning e Campaign] --> P
    W[Worlds e manifesto] --> M[Cena, câmera e destinos]
    P --> M
    M --> U[HTML acessível, SVG e camadas]
    I[Início, prédio ou missão] --> F[Orquestração atual de estudo]
    F --> T[Transação de perfil e Atlas]
    T --> C[Combate, Economia e recibos existentes]
    T --> P
    C --> R[Resultado e efeitos pós-gravação]
    S[Service worker e cache de poses] --> M
    S --> U
```

## Pontos de extensão

| Responsabilidade | Reuso e limite |
|---|---|
| Roteamento e shell | `src/app-state.js`, `src/views.js`, `src/atlas/actions.js`. Resolver rotas de cidade, campanha e prévia sem retirar aliases, casos de retorno ou rota convencional. |
| Câmera e hit targets | Extrair de `atlasMap` a posição dos pontos e caminhos. API da cena recebe `worldId`, `sceneId`, `viewBox`, limites, camadas, nós e rotas. Click/foco via link real. Arraste adapta Pointer Events e respeita prefers-reduced-motion. |
| Configuração | Por cena guardar rótulos, variantes de viewport, materiais, âncoras, estados de prédio, eventos de aparência e sons. Separar URL de IDs acadêmicos. |
| Projeção | Reusar `Campaign.tree/heat`, `Saga.territories`, `Atlas.territory` e `Learning.queue`. Inventariar diferenças de critérios antes de publicar uma projeção comum. Cache de projeção por revisão de perfil e virada de dia; recomputar somente escopo que mudou. |
| Sessões e turnos | `actions.js` e `activity-actions.js` gravam resposta e dificuldade. `Combat`, `boss.js`, `saga.js` e provas governam encontros. Apresentação consome eventos após commit e permanece ignorável. Preservar snapshots abertos, variantes e equipamento. |
| Inventário, missões e recompensas | `Economy`, `Campaign.missions` e conquista já existente. Pagamento automático usa a mesma chave do claim manual para evitar replay, inclusive após restauração e duas abas. Marcadores históricos derivados quando possível. |
| Efeitos | Reusar `effects.js` e preferências. Centralizar contrato de evento, intensidade, carga e desligamento, com aparência por cena. Transições encadeadas só no mapa opcional. |

O shell atual concatena 29 módulos. Novas unidades podem seguir o pipeline inicial. Provar que a arte do cenário e o código de câmera entram sob demanda antes de dividir todo o bundle. Evitar eventos com efeitos colaterais em render. Transação conclui antes de recompensa visual. Se a gravação falhar, conservar a sessão e oferecer repetir o commit sem duplicar evidência. Recarregar depois da gravação recompõe o mundo a partir do perfil, inclusive se o efeito visual tiver sido cancelado.

### Dados, offline e migração

- IndexedDB `rota-flashcards` v2 grava `profile` e `atlasMeta` em transação. Fallback portátil e Web Locks já têm fluxos próprios. Toda nova projeção inicialmente é derivada e dispensa upgrade do banco. Câmera por cena pode ficar efêmera. Preferências confirmadas entram em campos opcionais com defaults e validação.
- Backup exporta v3 com checksum e lê v1/v2/v3. Preservar esquema de importação, arquivo original, ativos de atividade, resultados, sessões pendentes, lineup, gastos, inventário, recibos e escolhas de linhagem. Se mudança exigir versão, especificar leitura anterior, recomputação idempotente, compatibilidade de downgrade e prova de restauração antes da migração. Associar eventos por IDs canônicos e edição.
- Shell acadêmico é prioridade de cache. Cenários do Aurora entram no shell e poses usam cache por hash. A atualização retira mídia dos universos aposentados do cache e conserva as poses vigentes. Quota cheia retorna ao palco básico, preserva o shell e oferece nova tentativa. Nunca limpar IndexedDB pelo caminho de cache.
- Carregar a imagem de primeiro plano da cena primeiro. Usar DPR ajustado e `srcset` quando aplicável. Próximo plano ou reação em idle. Alternativas offline: cor, retrato local e lista DOM. Spritesheet pequeno por família quando reduzir requisições e memória. Evitar folha gigante para uma única pose. Atualizar hashes quando mudar bytes em caminhos permitidos.
- Pausar efeito por `visibilitychange` e observação da área visível. Degradar partículas e parallax por ajuste e tempo de quadro medido. Perfilar em celular intermediário real. Usar @media de movimento reduzido como limite de efeitos. Separar mudo, som baixo e intensidade visual.

### Backups de versões com mais universos

Perfis e backups v1/v2/v3 abrem no Aurora. Os IDs canônicos, baralhos, memória, histórico, preferências acadêmicas, inventário, recibos e snapshots históricos são preservados. A arena renderiza o elenco do Aurora em sessões antigas, mantendo respostas e estado de turno. A escolha de carreira fiscal ou policial continua disponível como dado acadêmico.

### Orçamentos propostos para o piloto

Emulada em 390 × 844 com rede de 1,6 Mbit/s e 150 ms RTT, alvo de estudo disponível em ≤3 s em cache frio e ≤1 s aquecido, mediana de cinco rodadas. Transferência extra da primeira cena ≤450 KiB além do shell medido, com escolha de tamanho por viewport. Alvo de p95 até 32 ms por quadro durante pan/zoom em celular Android intermediário, vinte segundos de interação e sem crescimento continuado de memória em dez trocas. A resposta após gravação mantém p95 ≤200 ms para feedback interativo em perfil local de teste, e ≤10% de regressão em tempo entre cartões frente à base. Se o dispositivo/fixture exceder alvo, registrar trace e comparar com a linha de base antes de ampliar a arte.
