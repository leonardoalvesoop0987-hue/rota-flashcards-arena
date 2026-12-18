# UX e interface

## Caminhos principais

| Jornada | Toques a partir do início com conteúdo | Comportamento |
|---|---:|---|
| Continuar sessão | 1 | Retoma pergunta, verso já aberto, dificuldade pendente e posição. |
| Estudar agora | 1 | Abre diretamente a fila recomendada na preferência do usuário. |
| Estudar por disciplina | 2 | Abre seletor. Tocar na disciplina inicia. Troca explícita de sessão pendente preserva proteção de descarte. |
| Encontrar revisão por região | Caminho opcional | Cidade, mapa, região, prévia. A fila recomendada continua com acesso direto no início. |
| Perfil vazio | Até 2 para a demonstração | “Experimentar baralho” e confirmar se o fluxo precisar distinguir conteúdo de exemplo. Importar mantém prévia de conflito e retorno a Estudos. |

O CTA acadêmico fica em destaque no Início e na cidade do Vale. Personagem equipado, ambientação, transições, lista de marcos, inventário e notificações podem ser ignorados. Atalho de estudo está presente no primeiro viewport e no modo de lista. Contagem de toques começa com a Home pronta e termina quando aceitar resposta na pergunta. Carreira e intensidade permanecem preferências acadêmicas e de apresentação.

## Wireframes

```text
390 × 844 • cidade                      390 × 844 • sessão
┌──────────────────────────┐             ┌──────────────────────────┐
│ Cidade atual      Ajustes│             │ Sair     3 de 12     25% │
│ meta de estudo / revisão │             │ avatar   palco   rival   │
│                          │             │──────────────────────────│
│     cenário • câmera     │             │ Pergunta                 │
│    Oficina     Academia  │             │ alternativa              │
│        Arquivo           │             │ alternativa              │
│  Lista / Centralizar     │             │ alternativa              │
│ ──────────────────────── │             │ alternativa              │
│ Revisões de hoje         │             │ [5ª quando houver]       │
│ [Estudar agora]          │             │ retorno e verso roláveis │
│ Início  Estudos  Mapa    │             │ dificuldade após resposta│
└──────────────────────────┘             └──────────────────────────┘

1440 × 900 • selecionar missão          1440 × 900 • sessão
┌───────────────────────────────────┐   ┌───────────────────────────────────┐
│ Cidade › Disciplina    Estudar    │   │ Sair      3 de 12      Ajustes   │
├───────────────────────┬───────────┤   ├─────────────┬─────────────────────┤
│ plano geral / câmera  │  Assunto  │   │    herói    │ enunciado           │
│    •──────────●       │  5 de 9  │   │      rival  │ alternativas        │
│         ╲             │  2 venc. │   │             │ feedback e verso   │
│          ○            │ [Começar]│   │ + XP        │ dificuldade         │
├───────────────────────┴───────────┤   ├─────────────┴─────────────────────┤
│ Legenda   Lista de locais         │   │ Progresso acadêmico                │
└───────────────────────────────────┘   └───────────────────────────────────┘
```

| Tela | Cidade e mapa | Estudo |
|---|---|---|
| 390 × 844 | Palco de 360–440 px conforme safe area. Folha inferior com três alturas e botão de fechar. CTA fixo sem cobrir marcadores focados. | HUD de até 48 px e palco de 104–144 px. Para tabela, figura ou teclado, encolher para retrato ou recolher. Corpo rola em uma área principal. |
| 1280 × 720 | Cena e painel lateral compacto de 280 px. Legenda recolhível. | Grade 36/64. Palco lateral e conteúdo com largura de leitura de até 720 px. |
| 1440 × 900 | Cena flexível e painel de 320–350 px. Possibilidade de galeria como destino. | Grade 40/60 com espaço para figura e verso, sem empurrar a pergunta. |
| 1920 × 1080 | Cena de até 1440 px em largura, clipe e enquadramento artístico. Painel lateral de até 400 px. | Reservar espaço adicional ao palco. Limitar a linha do texto. |

### Resposta, resultado e acessibilidade

Alternativas com área mínima de 44 × 44, foco visível, contraste de texto normal ≥4,5:1 e status com rótulo, forma e cor. Dificuldade preserva todos os graus e shortcuts existentes. Em desktop, atalhos seguem desativados dentro de campos editáveis. Esc volta da prévia sem fechar a sessão. Botão focado fica integralmente visível ao trocar de cartão. A região de anúncio educacional prioriza “Correto”, “Incorreto”, resultado ou atualização de progresso, evitando anúncios de partículas. Rotinas e provas mantêm os controles e regras próprios.

Resultado abre imediatamente. Hierarquia acima da dobra: resultado acadêmico, número de itens, destaque de erro, ação recomendada. Recompensa e mudança no mundo aparecem em bloco secundário. Em vitória, mostrar prêmio já salvo. Em derrota ou desempenho insuficiente, oferecer recuperação no mesmo escopo e manter acesso ao resultado. Estados de pouco espaço, arte ausente e offline parcial têm ação de estudo visível. O modo de movimento reduzido usa troca instantânea ou fade curto sem tremor, paralaxe ou deslocamento. Som responde à preferência e ao primeiro gesto.

[Capturas da base e limites](AUDITORIA.md) · [Mockup da fatia no Aurora](evidencias/conceito-fatia.jpg)

[Mockup do piloto no Aurora, da missão à revisão de erros](evidencias/conceito-fatia.jpg)
