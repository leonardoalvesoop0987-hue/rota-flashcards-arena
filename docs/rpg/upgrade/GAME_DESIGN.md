# Game design

## A sessão é o jogo

Na Home de um perfil com conteúdo, **Continuar sessão** ou **Estudar agora** abre a sessão em um toque. Um segundo toque pode escolher a disciplina no seletor rápido. Quando a sessão está em curso, a primeira ação sempre retoma a mesma posição e a mesma resposta revelada. Perfil vazio oferece o baralho de demonstração e mantém a importação ao alcance. Conferir o primeiro cartão em até dois toques também com a demonstração. Nenhuma escolha de personagem, equipamento, missão ou intensidade antecede a primeira pergunta.

```mermaid
flowchart LR
    H[Início] -->|Estudar agora ou Continuar| F[Primeiro cartão ou posição salva]
    H -->|Escolher disciplina| E[Escolha e abertura direta]
    E --> F
    H -->|Opcional| M[Cidade e campanha]
    M --> P[Prévia da missão]
    P --> F
    F --> A[Resposta e dificuldade existentes]
    A --> G[Gravação acadêmica e recibo existentes]
    G --> R[Resultado e revisão]
    G --> V[Mundo atualizado]
    V --> M
```

A sessão curta usa a fila existente conforme o contexto: vencidos primeiro, complementados por novos ou pontos fracos quando o modo permitir. Mostrar o escopo e quantidades antes de uma troca explícita. Se houver sessão interrompida, pedir confirmação somente ao trocar uma sessão que será descartada. Depois de importar, oferecer estudo imediato no escopo importado. Preservar prova com correção ao fim e prática com correção conforme configuração.

### Condutas por modalidade

| Modo | Entrada e turno | Saída |
|---|---|---|
| Automático, padrão desejado | Personagem e cenário aparecem na experiência completa. O turno reage após o registro. Habilidades passivas, combo e energia decorrem da sequência. A resposta e a nota continuam no fluxo habitual. | Resultado com acertos, cobertura adicionada, revisões futuras e erros. Recompensa elegível entra automaticamente. |
| Leve | Mesmo baralho, fila, dificuldade e gravação. Palco reduzido a retrato, estado e progresso. | Resumo curto com o mesmo histórico e crédito elegível. |
| Convencional | Leitura e controles acadêmicos. Preservar as preferências e observar a política atual de créditos por modo antes de qualquer alteração. | Acesso à revisão e a estatísticas. A projeção de território lê a mesma evidência acadêmica. |
| Desafio RPG opcional | Equipe, postura, equipamento, chefe, torneio e fusão seguem disponíveis em destinos próprios. O estado congela na abertura conforme o motor atual. | Vitória celebra o desfecho. Derrota apresenta evidências, erros e nova tentativa. Em ambos, o histórico de evidências válidas permanece. |

Acerto move o foco visual do adversário para a pergunta seguinte. Erro mostra a explicação e registra alvo de revisão. Recordação livre mantém revelar, declarar lembrança e avaliar dificuldade. Erro redefine combo, sem impedir a próxima questão. Energia esgotada encerra o duelo opcional conforme a regra do desafio. Na sessão de estudo, pode mudar o desfecho visual sem encerrar a fila. Retirar a escolha de ataque do caminho padrão depende de provar equivalência pedagógica e de recibos. Reação visual de 160–240 ms em paralelo com o próximo controle disponível. Som opcional e sem informação exclusiva.

### O que muda quando se estuda

| Sinal | Fonte e semântica | Efeito no mundo |
|---|---|---|
| Sessão e combo | Itens avaliados no snapshot, acertos consecutivos e estado do encontro | Animação pontual e marcador de sessão em andamento. |
| Cobertura | IDs de conteúdo canônico elegível vistos sobre o total do recorte. Questão objetiva e cartão têm contadores identificados. Item importado novo amplia o denominador. | Prédios e conexões ganham luz setorial. |
| Domínio ativo | Verificar elegibilidade de revisões e estágio, edição, vencimento, dimensão e evidências em dias distintos na memória existente. Questões de simulado compõem prontidão objetiva em separado. | Região acende com estado de domínio ativo. Se houver atraso a rota de revisão se destaca. |
| Conquista | Registro de um marco no motor idempotente, com evidência e versão da regra. Vitória isolada ou quantidade bruta de respostas não valem domínio. | Bandeira, monumento ou troféu permanente. Estado histórico continua visível se a revisão vencer. |
| Erro recorrente | Reaproveitar recuperação e Rival/Procurados. Exibir causa pelo assunto e respeitar edição do conteúdo. | Caso ou inimigo aparece perto da região e oferece a revisão correspondente. |

Piloto propõe exibir percentuais de cobertura e de domínio ativo, além do número de itens vencidos. Definição inicial de indicador conservador por item: memória da edição atual, aprendida nos intervalos existentes, dois créditos elegíveis em objetivas ou três em recordação, vencimento posterior ao dia de estudo e evidência suficiente para o tipo. Mostrar a fração e a dimensão disponível. A meta inicial de selo é parâmetro de teste, sugerida em ≥80% dos itens elegíveis com cobertura ≥90%, sem confundir disciplina parcial com edital. Validar com os casos de regressão e comparativo do modelo histórico antes de gravar um novo selo. Conservar todas as conquistas anteriores. Com denominador zero, mostrar “Sem material”. Repetir o mesmo item antes da hora preserva o comportamento de agendamento atual.

### O mundo reage às sessões

No Vale, rotas e santuários reagem com luz, vento e selos. Guardiões, formas e fusões aparecem com seus arquivos atuais. Em outros territórios, o mesmo avanço pode aparecer como ponte restaurada, trilha iluminada ou observatório reaberto.

Missões diárias, Hall, inventário, cosméticos, equipamentos, som, gestos e modos são escolhas periféricas. Nenhuma coleta manual, consumo de energia, espera, ranque, moeda ou marco bloqueia revisão, flashcards, prática ou simulado. Baús comemoram algo já creditado. A campanha mostra preparação e pode sugerir uma ordem, com acesso direto aos conteúdos existentes. A tela de resultado oferece **Revisar erros**, **Voltar ao mapa** e **Continuar estudando** conforme o estado; sem erros, remover a ação correspondente. O retorno ao mapa mostra a alteração no ponto selecionado com opção de desligar o efeito.
