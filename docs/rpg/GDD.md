# Rota Flashcards Arena · Atlas da Aurora

| Campo | Definição |
|---|---|
| Estado | Especificação para aprovação |
| App e base | [Arena em produção](https://rota-flashcards-arena.vercel.app/) · [código analisado, 97c9763](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/tree/97c9763871664d0d306e64e69fe6b3ed66e135fa) |
| Interface de referência | [ARTE.md](ARTE.md) |
| Implementação e testes | [PLANO.md](PLANO.md) |

## 1. Mundo

O Atlas da Aurora é um arquipélago de territórios flutuantes que guarda o conhecimento usado para traçar caminhos entre as ilhas.  
A Névoa fechou as trilhas, e os registros que alimentavam os faróis foram esquecidos.  
Rota, a raposa vermelha que carrega um códice, viaja para restaurar cada farol e reunir os companheiros dispersos.  
Cada disciplina importada dá nome a um território. Seu bioma define a paisagem e o guardião.  
Estudar acende marcos da trilha. Uma revisão bem-sucedida estabiliza o trecho que a memória recuperou.  
Ao dominar um território, o farol acende em dourado, as pontes ganham iluminação e o brasão fica disponível para coleta no baú.  
A névoa de revisão volta a aparecer sobre cartões vencidos. O brasão conquistado registra o marco histórico, enquanto o estado atual indica o que precisa de prática.

**Ciclo principal.** Abrir mapa → entrar no território → estudar ou revisar → ver o avanço → voltar ao território. **Continuar** na home retoma a sessão em um toque, e **Revisar** abre direto a fila. O RPG dá contexto e recompensa a esse ciclo. A Arena observada já permite retomar sessões, estudar módulos, revisar dificuldades e ver formas na Coleção. A nova arquitetura usa esses pontos de entrada e transfere o progresso para o mapa após a avaliação do cartão.

## 3. Mapa

### 3.1 Campanhas, territórios e enquadramento

- **Campanhas.** O perfil começa com *Estudo livre*. O jogador cria campanhas com nome e escolhe quais territórios quer incluir. Uma associação em duas campanhas aponta para o mesmo território e os mesmos `deckId`. Cobertura, domínio e recompensas são compartilhados.
- **Importação.** Usar `subject` do baralho, salvo se vazio ou genérico após normalização, com os valores `geral`, `concursos` e `revisao para concursos`. Nesse caso, usar `title`, removendo prefixos explícitos de campanha no formato `[campanha]` e usando a parte antes de ` — `, ` – ` ou ` : `. Se ficar vazio, usar “Sem disciplina”. Um passo facultativo na prévia de importação permite escolher um território existente ou editar a sugestão. O baralho entra inteiro no território. `module` e `topic` são filtros dentro do baralho.
- **Normalização.** NFKD, remover diacríticos, minúsculas pt-BR, trocar pontuação por espaço, colapsar espaços e comparar palavras ou frases inteiras. IDs persistentes de território independem de nome. Comparar o nome normalizado só ao propor agrupamento. Renomear o baralho, importar revisão ou mover sua associação mantém o histórico pelo par `deckId/cardId`. A escolha manual de bioma prevalece sobre o mapeamento automático.
- **Dados antigos.** Pré-agrupar todos os baralhos no primeiro acesso. Usar o agrupamento sugerido com ação **Organizar territórios** para alterar e mesclar. Ao mesclar, mover vínculos, redirecionar o ID antigo e manter os registros originais de recompensa, evitando novo baú pelos mesmos cartões. A fase 1 expõe o território **Contabilidade Pública**, com o baralho de exemplo do app e os baralhos importados que tiverem a mesma chave normalizada. O restante continua acessível na biblioteca. A fase 2 generaliza o mapa.
- **Ordenação.** Agrupar pelo índice oficial do bioma, depois por `territory.order` permanente em cada bioma, atribuído no primeiro vínculo. Novo item entra no fim do bioma. Reordenação manual grava novos valores em uma transação. Arquivado sai do mapa ativo, mas seus registros permanecem no histórico. Se houver sessão ativa vinculada, a biblioteca conserva seu acesso de retomada.
- **Câmera.** A primeira entrada focaliza a sessão ativa da campanha, a maior fila de revisão ou o primeiro território, nessa ordem. Voltar do detalhe restaura o ID de foco e o deslocamento salvo. **Localizar** recentra no foco; **Lista** abre a lista de territórios com busca, rótulos e as mesmas ações. A rolagem vertical nativa é a câmera. Arraste horizontal e zoom ficam reservados ao navegador para evitar conflito com a leitura.

### 3.2 Biomas e classificação

Aplicar a primeira correspondência de frase inteira na ordem de prioridade abaixo. Resolver usando apenas o nome da disciplina. Uma disciplina com nome novo continua utilizável no Observatório. O índice de ordenação está na primeira coluna e é independente da prioridade.

| Ordem · ID | Bioma | Prioridade e correspondências normalizadas | Paisagem, movimento e material |
|---|---|---|---|
| 1 · `vale` | Vale dos Registros | 2 · contabilidade, contabilidade publica, contabilidade geral, afo, administracao financeira, financas publicas, orcamento, auditoria, economia, tributario, direito tributario | Terraços de ardósia, arcos em forma de livro, dourado em fendas. Água, cobre fosco e lanternas ameixa. |
| 2 · `bastiao` | Bastião dos Pactos | 3 · constitucional, administrativo, civil, empresarial, previdenciario, direitos humanos, legislacao institucional, etica | Fortaleza de jade e basalto com estandartes esverdeados, pendendo do parapeito. |
| 3 · `selos` | Cripta dos Selos | 1 · penal, processo penal, legislacao penal, direcao penitenciaria, execucao penal, seguranca publica, criminologia, criminalistica | Arquivos subterrâneos de índigo, lacres rubros, bruma entre pilares. |
| 4 · `ecos` | Floresta dos Ecos | 4 · portugues, lingua portuguesa, redacao, literatura, ingles, espanhol, linguagens | Bosque de ipês lilás, folhas em forma de páginas, lanternas de papel. |
| 5 · `dunas` | Dunas do Numeral | 5 · matematica, raciocinio logico, logica, estatistica, probabilidade | Areia de cobre, monólitos geométricos e poeira dourada baixa. |
| 6 · `quartzo` | Rede de Quartzo | 6 · informatica, tecnologia da informacao, seguranca da informacao, banco de dados, computacao, programacao | Passarelas de quartzo, circuitos gravados e pulsos turquesa em conduítes. |
| 7 · `vivo` | Jardim Vivo | 7 · biologia, saude, meio ambiente, educacao fisica, enfermagem, ecologia, medicina, geografia fisica | Estufa flutuante de jade, vinhas, folhas úmidas e motas de pólen. |
| 8 · `nevoa` | Observatório da Névoa | 8 · demais disciplinas, incluindo história, atualidades, geografia geral e nomes sem correspondência | Mirante violeta, estrelas, luneta de bronze e névoa baixa. |

### 3.3 Arte fixa e composição

| Fixa | Composta a partir do perfil |
|---|---|
| Para cada bioma, três planos de cenário, terraço de começo e de fechamento, pavilhão de ponto de estudo, marco de revisão, arena, baú, iluminação e texturas. | Número e nomes de territórios, espinha conectando pontos, marcadores e rótulos, barras, brilho de estado, badges de revisão, localização do companheiro e próximo destino. |
| No detalhe, cenário de arena, moldura, local de apoio para cada tipo de ponto e arte do guardião. | Pontos de baralho, revisão, chefe e baú; ordenação, totais, rotas de módulo e ações. |

**Geometria.** A largura lógica do caminho é `min(largura disponível, 780 px)`. Em 390 px, cada território ocupa uma faixa de 172 px e os centros se alternam em `0,32W`, `0,66W`, `0,39W`, `0,60W`. Faixas ganham 72 px ao trocar de bioma. Conectar os centros com Bézier cúbica usando tangentes verticais e controles a 45% da distância entre faixas. Um território ocupa um palco central, sem estrada artificial para ilhas inexistentes. Cinco ocupam cerca de duas telas, conforme os separadores. Trinta estendem a rolagem, com seções de bioma recolhíveis na lista e virtualização das faixas de arte a duas telas de distância. O texto de navegação continua em HTML. No desktop, o palco preenche a esquerda e o detalhe ocupa 360–420 px à direita. Ao abrir no celular, o detalhe sobe em painel de até 68dvh com rolagem própria.

**Cenas.** Parallax só no cenário: plano distante acompanha 0,18 da translação, intermediário 0,42 e terreno 1,0; limites de 18 e 34 px para os dois primeiros por faixa. Com o mapa parado, rancho de lanternas oscila em 3,2 s, bruma passa em 14 s e água cai em ciclos de 6 s. O ponto focado respira a cada 2,4 s; os outros não pulsam. Máximo de 12 partículas visíveis e 2 camadas animadas no recorte. O companheiro flutua até 4 px perto do ponto ativo. Suprimir loop, parallax e recentralização suave com movimento reduzido. Pausar cenas fora da área visível e em abas ocultas.

### 3.4 Pontos e estados

| Ponto | Toque | Condição |
|---|---|---|
| **Baralho** · pavilhão com códice | Abre o índice de módulos do baralho. **Estudar** inicia a sessão. | Disponível desde a importação. Sessão em curso oferece **Continuar**. |
| **Revisão** · farol com anel de retorno | Abre a fila vencida ou nova do território, ordenada por atraso, dificuldade e ID. | Com fila vazia, explica “Revisão em dia” e mostra a próxima data. |
| **Chefe** · arco e selo da criatura | Mostra vida, condições e quantidade. **Desafiar** cria tentativa. | Fórmula de acesso na seção 5. |
| **Baú** · cofre de bronze | Mostra prêmio e requisito. **Abrir** concede a recompensa pela primeira vez e marca como entregue. | O baú de território abre após o primeiro domínio. Baú semanal separado no acampamento. |

| Estado | Tratamento visual e texto | Ação |
|---|---|---|
| Bloqueado | Ardósia opaca, selo de cadeado fechado, trilha pontilhada e requisito em texto. | Abre explicação; o botão de início permanece indisponível. Aplicado a chefes/baús, não à disciplina importada. |
| Disponível | Borda lavanda, centro claro, trilha contínua com halo curto. | Abre o ponto e mostra a ação inicial. |
| Em andamento | Aro violeta e dourado, rastro e marca de posição. Rótulo “Em andamento”. | **Continuar** mantém a posição e a resposta pendente. |
| Dominado | Farol dourado, coroa de três folhas e placa “Dominado”. | Reabre estudo e desafio; prêmio histórico permanece registrado. |
| Revisão pendente | Selo âmbar com seta circular e contagem textual, sobreposto ao estado base. | Abre a fila do território. |

Um ponto pode ter selo de revisão e base dominada. Prioridade do destaque visual: bloqueio > sessão ativa > base dominada > disponível. Revisão é um selo separado, inclusive para leitores de tela. Itens sem baralho ativo saem da rota; o acampamento vazio exibe **Importar baralho** e **Experimentar Contabilidade Pública**.

## 4. Personagens

**Elenco:** sete personagens originais no mesmo desenho animado. Três universos visuais, com dificuldade, gabarito, vida, XP e critérios de revisão iguais. Guarde o `characterId` equipado no instante de cada resposta. Uma troca preserva o crédito anterior. Escolher personagem altera pose, fala, cenário cosmético e efeito. Enquanto Rota não for conquistada, ela apresenta o mapa como guia, e a sessão usa o códice com o estado **Sem personagem equipado**. Ao obter a Rota, equipá-la automaticamente se o slot estiver vazio. As demais entradas usam o botão **Equipar**. Ver prévia fica disponível para formas bloqueadas.

### 4.1 Dias válidos e formas

- Um **dia de estudo** exige respostas finalizadas em **20 cartões diferentes**, no mesmo dia civil de estudo, usando a chave canônica da seção 6. Resposta objetiva conta quando escolhe uma alternativa e finaliza a avaliação em treino, ou confirma no desafio. Recordação conta ao escolher **Lembrei** ou **Precisei ver** e finalizar a avaliação. Revelar uma objetiva sem responder, abrir a tela, reler, repetir a mesma chave no dia e abandonar antes do registro não completam a meta. Respostas antecipadas e respostas de chefe contam para os dias quando inéditas naquele dia. XP usa a regra independente da seção 6.
- Os dias são **acumulados e podem ser intercalados**. A proteção da sequência não adiciona um dia de estudo. O contador de desbloqueio é o número de dias que atingiram a meta de 20.
- As formas 2, 3 e 4 custam, respectivamente, **20, 100 e 300 acertos acumulados com aquele personagem equipado**, sem gastar o contador. Só uma alternativa correta em cartão objetivo é acerto de forma, inclusive em desafios de chefe. A primeira resposta correta da chave canônica naquele dia recebe o crédito para o personagem equipado; a mesma carta tem direito a outro acerto de forma em outro dia. Um acerto sem personagem equipado não cria um crédito de forma e não reserva a chave. A mesma tentativa tem aplicação idempotente. Recordação entra no dia de estudo e no XP de recordação, mas o gabarito objetivo é a evidência das formas.
- Gravar personagem, forma, dia e origem quando a pessoa os conquista. Reimportar, arquivar ou excluir baralho, perder sequência, errar ou trocar de personagem conserva a conquista. Importar backup antigo no mesmo perfil une concessões permanentes já registradas por IDs, incluindo formas legadas. Uma reposição explícita de perfil só acontece por ação destrutiva independente da restauração.
- Em toda tela de resultado, inclusive chefe e sessões sem XP, exibir dois progressos: próxima forma do personagem da sessão (quando existir) e próximo personagem por dias. Frase principal mostra a menor distância estimada em dias, com **forma** primeiro no empate: `ceil(faltamAcertos / max(1, mediaDosCreditosDeFormaDosUltimos7DiasValidos))` contra `diasQueFaltam`. A média divide pelo número de dias amostrados, no máximo 7, com créditos zero inclusos. Exibir os números originais nas frases, como “Faltam 7 acertos pra próxima forma da Rota” e “Faltam 2 dias de estudo para a Coruja”. Novo marco ganha estado “Forma conquistada” com ação **Ver evolução**; os próximos contadores continuam disponíveis na mesma tela. Coleta completa usa a próxima conquista revelada de menor fração restante; empate por ID. Antes de obter Rota, exibir “Faltam N cartões hoje para liberar a Rota”.

| Dias válidos | Personagem | Universo |
|---:|---|---|
| 1 | Rota, raposa protagonista | Guerreiros |
| 2 | Coruja, Lume na coleção | Vigilantes |
| 4 | Tatu, Dorso na coleção | Heróis |
| 7 | Beija-flor, Vértice na coleção | Vigilantes |
| 10 | Guará, lobo-guará rival | Guerreiros |
| 14 | Capivara, Bento na coleção | Heróis |
| 18 | Panda, Nara na coleção | Heróis |

**Fichas abaixo.** Ordem de leitura F1–F4 da esquerda à direita. Poses de ação ligadas a cada transformação. As cinco falas seguem **ocioso / acerto / erro / evolução / vitória**. Detalhamento de efeitos e cenário em [ARTE.md](ARTE.md).

### Rota · protagonista dos Guerreiros

Raposa vermelha, máscara creme, triângulo claro na testa, cauda com ponta creme, jaqueta de treino framboesa e punhos turquesa. Corajosa, apressada e brincalhona. [Ficha em quatro formas](mockups/ficha-rota.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Base | Corrida baixa e cauda arqueada, orelhas triangulares vermelhas. Pulso lilás `#BE83FF`. |
| F2 · Chama Dourada | Crista dourada assimétrica em ponta de lança e joelhos encolhidos em salto. Chamas `#FF8839` com núcleo `#FFD972`. |
| F3 · Tempestade Dourada | Crista bifurcada, pelos nos ombros formando pontas, giro com palma aberta. Raios `#62D8FF` contornam o dourado. |
| F4 · Juba da Aurora | Juba dourada triangular toca o chão, pose estável com energia circular nas patas. Aura gigante `#FFC74C` e borda laranja `#FF792E`. |

**Ações:** cauda oscila e mantém guarda / dá um soco no ar e sorri / derrapa e faz careta / pés firmam, aura sobe em coluna, corte para topo da nova silhueta / derruba o próprio códice e o recupera.  
**Falas:** “Só mais um cartão.” / “Essa eu enxerguei de longe.” / “Tá. Essa volta pra revisão.” / “Agora a trilha acendeu.” / “Peguei o códice! Foi de propósito.”

### Guará · rival dos Guerreiros

Lobo-guará chibi bípede, pernas longas com meias pretas, pelagem laranja, orelhas grandes, lasca jade e sobrancelha incisiva. Rival competitivo e divertido. [Ficha em quatro formas](mockups/ficha-guara.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Treino | Guarda estreita de orelhas altas, chute longo, shorts e faixa esportiva. Aura âmbar `#F39A45`. |
| F2 · Vórtice Roxo | Joelho erguido, faixas horizontais e anel violeta largo nos ombros. Aura `#B04BFF`. |
| F3 · Raio de Prata | Pelo prateado e juba serrilhada vertical, chute diagonal. Raios elétricos `#72CFFF` e núcleo `#E4F3FF`. |
| F4 · Supremo Jade | Corrida em arco baixo, manto de energia em ramos verdes, silhueta triangular voltada para a frente. Aura `#38F6A8`. |

**Ações:** quica nos calcanhares com pose de superioridade / desenha arco de energia com o pé / finge alongar após escorregar / faixas abrem e o rastro vira um recorte de energia / cruza os braços e disfarça o sorriso.  
**Falas:** “Cheguei cedo. Como sempre.” / “Tenta acompanhar.” / “Foi teste de velocidade.” / “Até minha sombra ficou mais rápida.” / “Bom treino. Nunca vou repetir isso.”

### Coruja · Lume, detetive dos Vigilantes

Coruja marfim com máscara facial em coração, vestimenta índigo, reflexo crescente no olho esquerdo e sobrancelhas grandes. Observadora e sarcasticamente metódica. [Ficha em quatro formas](mockups/ficha-lume.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Capuz improvisado | Moletom preso com nó, asas curtas recolhidas e lanterna de bolso. Derrapagem de perfil. Luz `#7898EE`. |
| F2 · Vigia Mascarada | Máscara curta e capa crescente aberta em salto, arco arredondado. Aura `#9368FA`. |
| F3 · Operação Noturna | Colete trapezoidal, utilitários quadrados e visor ciano. Abaixa para investigar. Luz `#55DDF0`. |
| F4 · Asa Mecânica | Asas segmentadas metálicas desenham um V assimétrico em voo, ombreiras prateadas. Aura `#A6E6FF`. |

**Ações:** lanterna faz duas varreduras / aponta luz para uma pista / inclina a cabeça e faz anotação exagerada / luzes recortam a silhueta, tecido vira placas dobráveis / pousa com a luz acesa.  
**Falas:** “Cena isolada. Pode ler.” / “Pista localizada.” / “Suspeito: a gente pulou uma palavra.” / “Novas asas, mesma investigação.” / “Caso encerrado. O próximo já chegou.”

### Beija-flor · Vértice, velocista dos Vigilantes

Ave pequena turquesa de garganta magenta, bico longo e óculos de corrida grandes. Hiperativa, curiosa e irônica. [Ficha em quatro formas](mockups/ficha-beija-flor.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Largada | Tênis coral grandes, óculos e asas pequenas, saída rente ao chão. Rastro `#70F0F7`. |
| F2 · Linha de Luz | Traje aerodinâmico inclinado à frente e fita ciano horizontal longa. Aura `#31DEF5`. |
| F3 · Relâmpago | Voo com três pontas de asa em zigue-zague, pernas e corpo cruzados por raios. Aura `#B6FBFF`. |
| F4 · Cometa Vivo | Corpo de energia branco-turquesa em delta, cauda afilada, marca magenta e contorno dos óculos visíveis. Aura `#EE79FA` e `#60FEF0`. |

**Ações:** paira e ajeita o elástico dos óculos / dispara e freia no lugar / ultrapassa a própria posição e faz retorno / linhas de velocidade convergem no bico, depois expandem na nova forma / dá uma volta curta e aterrissa com postura de corrida.  
**Falas:** “Foco. Foco. Foco.” / “Ainda sobrou um segundo.” / “Passei direto pelo enunciado.” / “Agora o rastro chega depois.” / “Posso fazer mais um?”

### Tatu · Dorso, inventor dos Heróis

Tatu castanho, focinho grande, três bandas no casco, óculos de proteção âmbar e luvas de manutenção. Inventor persistente, exagerado no tamanho das máquinas. [Ficha em quatro formas](mockups/ficha-dorso.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Sucata | Casco redondo remendado com lata e ferramentas, curva rente ao chão. Chispa âmbar `#F6AD48`. |
| F2 · Armadura | Placas quadradas de bronze, ombreiras horizontais e botas hidráulicas. Luz `#F97A46`. |
| F3 · Propulsores | Dois módulos verticais nas costas, pernas recolhidas em voo. Jatos `#8EFFA9`. |
| F4 · Mecha | Cabine central com o rosto de Dorso, garras laterais grandes e pernas de pistão largas. Retículo `#FFD15B`. |

**Ações:** verifica parafuso e pisca / dá chaveada no ar / solta uma porca e a pega atrasado / peças magnéticas encaixam por etapas com batida percussiva / aciona limpador do visor e faz sinal positivo.  
**Falas:** “O barulho é característico.” / “Parafuso no lugar.” / “Vou apertar a revisão.” / “Achei espaço pra mais um motor.” / “Funcionou de primeira. Anota aí.”

### Capivara · Bento, força bruta dos Heróis

Capivara mascote fofa, focinho quadrado, dois dentes e olhos sonolentos. Chinelo verde-menta em todas as formas. Começa zen e leva o próprio exagero na brincadeira. [Ficha em quatro formas](mockups/ficha-bento.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Zen | Baixinha e redonda, roupa folgada e chinelos visíveis, desvencilha-se de uma poeira. Aura `#FFB36D`. |
| F2 · Marombada | Ombros e braços enormes, punhos erguidos e bochechas irritadas. Impacto `#FF6950`. |
| F3 · Gigante | Silhueta horizontal pesada, pé enorme à frente e chinelo ampliado. Ondas `#FFBF54`. |
| F4 · Colosso | Tronco de titã vertical, ombros cristalinos largos, chinelos mentolados e mão equilibrando um patinho de borracha. Aura `#5FF0C2`. |

**Ações:** respira devagar e balança o chinelo / bate o chinelo no chão e ergue um punho / olha para a sola como se fosse defeito / a câmera recua a cada expansão e revela os chinelos / faz uma reverência curta e equilibra o patinho.  
**Falas:** “No nosso ritmo.” / “Sem pressa também chega.” / “Meu chinelo saiu da linha.” / “Ainda serve. É elástico.” / “Alguém viu meu outro chinelo?”

### Nara · panda, engenheira de luz dos Heróis

Panda fêmea preta e branca, manchas ovais exageradas, costura lilás na orelha direita, faixa açafrão e lanterna na mão esquerda. Restauradora bem-humorada, gosta de desmontar o que acabou de consertar. [Ficha em quatro formas](mockups/ficha-nara.jpg)

| Forma | Silhueta, pose e aura |
|---|---|
| F1 · Lanterna | Corpo arredondado de mecânica de rua, desvio lateral e lanterna esférica baixa. Luz `#FFA4C9`. |
| F2 · Baliza de Jade | Ombreiras em arco largo, botas de mola e baliza de jade erguida. Luz `#73F7C6`. |
| F3 · Órbita Dupla | Dois discos laterais e patins levitantes, silhueta horizontal em garfo. Aura `#B79FFF`. |
| F4 · Aurora de Seda | Halo crescente alto, manto tecnológico rosa de gola ampla, duas órbitas e lanterna levitando. Aura `#FF8BC2`. |

**Ações:** gira a lanterna e acena / levanta a luz com sobrancelha triunfal / apaga a lâmpada, sopra e aponta para a resposta / lanterna projeta anéis que montam o traje / equilibra as luzes e faz reverência.  
**Falas:** “Ilumina aqui pra eu ver.” / “Essa ficou acesa.” / “Curto-circuito de leitura.” / “Agora a luz vem de todos os lados.” / “Pronto. Posso desmontar outra vez?”

## 5. Chefes

Um guardião por bioma, instanciado no desafio de cada território daquele bioma. A primeira vitória por território dá o brasão de vitória do guardião e 3 Selos; o contador de biomas vencidos usa biomas distintos. A figura permanece como guardiã amistosa no mapa após a vitória.

| Bioma | Guardião e visual | Perguntas | Vida do guardião |
|---|---|---:|---:|
| Vale | **Balanço de Bronze**, golem com pratos suspensos, juntas violeta e coroa de livro | 8 | 6 |
| Bastião | **Sentinela do Juramento**, esfinge de mármore azul que carrega selo jade | 10 | 8 |
| Cripta | **Leviatã do Selo**, serpente índigo em volta de lacre carmesim | 10 | 8 |
| Floresta | **Tecelã de Ecos**, mariposa violeta com capa de pergaminho e antenas em lira | 8 | 6 |
| Dunas | **Monólito das Somas**, titã de polígonos ocre e núcleo turquesa | 10 | 8 |
| Rede | **Vigia de Quartzo**, garça mecânica de vitral azul e prata | 10 | 8 |
| Jardim | **Carapaça Verde**, tartaruga jade com jardim de folhas no casco | 8 | 6 |
| Observatório | **Faroleiro da Névoa**, guardião de capa com máscara-lanterna âmbar | 12 | 10 |

**Acesso.** Cobertura de território ≥ 60%, pelo menos Q cartões objetivos diferentes e ativos já avaliados no território, sem tentativa em curso em outro território. Exibir os valores faltantes no portão. Num território de recordação, o estudo e o domínio continuam operantes; o chefe abre quando houver a quantidade objetiva necessária. **Origem das perguntas.** Usar apenas cartões objetivos avaliados da edição ativa e com gabarito válido. Amostrar em rodadas, tirando um cartão por módulo até completar Q. Dentro do módulo priorizar erros de chefe anteriores, revisão vencida, maior dificuldade recente e ID. Ordenar os módulos pelo item mais prioritário, e desempatar pelo nome normalizado. Congelar lista e ordem das alternativas no início, com PRNG xorshift32 semeado pelos 32 bits baixos de FNV-1a do `runId|territoryId`. Não há repetição de cartão na tentativa.

**Controles e placar.** O jogador começa com 3 corações. Acerto reduz 1 ponto do guardião; erro ou “Revelar” reduz 1 coração. Mostrar explicação e **Próxima** após cada resposta. A sessão termina após Q respostas ou perda do terceiro coração. Vitória exige 0 de vida do chefe e pelo menos 1 coração ao final. Ao zerar a vida cedo, o guardião se rende visualmente e as perguntas restantes encerram a prova. Sem cronômetro, consumível, bônus de personagem ou XP de cartão no chefe.

**Vitória.** Close da criatura abaixando a cabeça, faixa **Desafio concluído**, placar `acertos/Q`, corações restantes, primeiro prêmio e ações **Revisar os erros** e **Voltar ao território**. Animar o farol quando o domínio também estiver presente. Repetir vitória agrega estatística, sem duplicar prêmio.

**Derrota.** Tela **O guardião aguarda**, mostrar acertos, corações, temas errados e ação **Treinar os erros**. Retentar no dia seguinte ou, no mesmo dia, após recuperar satisfatoriamente em treino separado `min(2, erros distintos ainda ativos)` cartões da tentativa. Avaliação de treino antecipado vale para a retomada do chefe, mesmo sem XP Atlas. Pausar/fechar preserva a tentativa local. Desistir cria estado abandonado; retomada ou renúncia explícita após confirmação se outro desafio for iniciado. Abandono aplica a regra da derrota quando houve erro; com zero erros, retorno imediato ao mesmo portão.

## 6. Progressão

### 6.1 Identidade, relógio e evidência

| Termo | Regra executável |
|---|---|
| Cartão | `cardKey = deckId + "/" + cardId`. Ele continua o mesmo se o baralho mudar de revisão, nome, campanha ou território. |
| Edição pedagógica | `edition = sha256(canonicalJSON([kind, prompt, answer, options, correct]))`. Normalizar texto em NFC, quebras LF, trim nas bordas, chaves JSON em ordem; reordenar alternativas pelo texto e guardar a alternativa correta como texto. Alteração só em fonte, módulo, tópico ou título não reinicia domínio. Alteração pedagógica reinicia a memória da edição corrente. O histórico permanece. |
| Chave antifarm | `rewardKey = sha256(canonicalJSON([tipo, perguntaNormalizada, respostaNormalizada, opcaoCorretaNormalizada]))`. Usar NFKD, minúsculas, remover diacríticos e pontuação, colapsar espaço; campos de tabela na ordem de leitura. Cartões idênticos importados em vários baralhos têm XP e contadores de recompensa compartilhados. Duplicatas também não inflam o denominador de cobertura do mesmo território. |
| Dia de estudo | Data civil que começa à meia-noite no fuso `America/Fortaleza`, ordenada em ordinal UTC da data civil extraída com `Intl`. No perfil usar `max(diaDoRelogio,diaMaximoJaGravado)`. Se o dispositivo voltar no tempo, mantém o dia já visto até o relógio alcançá-lo. Um relógio offline pode adiantar o calendário; confirmação explícita ao adiantar mais de 2 dias, com opção de manter o dia já gravado. |
| Avaliação elegível | Cartão novo na edição corrente ou revisão feita no dia de vencimento ou depois. Registrar após escolher dificuldade. Uma edição inédita para `rewardKey` já premiada só recebe a tarifa de revisão. Apenas a primeira avaliação elegível da `rewardKey` por dia pontua e alimenta missões. Avaliações posteriores na mesma data ou antecipadas ficam no histórico de prática. |
| Sucesso e satisfação | Objetiva: gabarito correto. Recordação: **Lembrei**. Uma resposta satisfatória também exige dificuldade 0, 1 ou 2. Erro, revelação de objetiva, **Precisei ver** ou dificuldade 3/4 não contam como satisfação. |
| Recuperação | Primeira avaliação satisfatória elegível depois de uma avaliação elegível anterior insatisfatória da edição ativa, em dia posterior. Contar por `rewardKey` distinta nas conquistas. Uma recuperação repetida fica no histórico, sem aumentar o contador de cartões distintos recuperados. |

### 6.2 XP Atlas, agenda e domínio

| Avaliação | Primeira elegível da chave | Revisão elegível |
|---|---:|---:|
| Objetiva correta | 10 | 6 |
| Objetiva incorreta | 2 | 1 |
| Objetiva revelada | 0 | 0 |
| Recordação **Lembrei** | 5 | 3 |
| Recordação **Precisei ver** | 1 | 1 |
| Antecipada, repetida no dia ou de chefe | 0 | 0 |

**Fórmula.** `XP Atlas = soma(exp.creditado)`. Avaliações elegíveis com XP positivo são creditadas até **40 créditos positivos** ou **300 XP de cartões** na data, o que chegar primeiro. Na fronteira, creditar `min(valor, 300 - totalHoje)`. Guardar também avaliações elegíveis de 0 XP e chaves já usadas no dia. O limite de XP não impede revisão nem cobertura. A mesma tentativa é aplicada uma vez por ID. Reimportar, duplicar, reordenar alternativas, recarregar, trocar campanha, trocar personagem ou abrir baú não cria XP. Sem multiplicador por quiz, combo ou dificuldade autodeclarada. O XP de Arena exibido historicamente com combos continua separado no histórico de Ki da sessão. Os níveis do Atlas liberam cosméticos de mapa e títulos; personagens e formas usam exclusivamente a seção 4. Seu saldo não soma ao Atlas. Não há XP de bônus por conquista, missão, chefes ou baús.

**Agenda.** O estágio começa em 0. Ao gravar avaliação elegível satisfatória, agendar `diaAtual + [1,3,7,14,30][estágio]` e incrementar o estágio até 4. Ao gravar avaliação elegível insatisfatória, estágio volta a 0 e agenda amanhã. Prática antecipada e chefe geram histórico próprio; a agenda do Atlas é atualizada pelas avaliações elegíveis. Divergência de fuso do telefone não altera o dia da campanha. Prazo vencido ordena primeiro pelo dia, depois por dificuldade decrescente e ID.

**Cobertura.** No território, agrupar cartões ativos por `rewardKey` e contar a chave uma vez. `C = round(100 × N_avaliados / N_ativos)`, com 0 se não houver cartão. Avaliado exige ao menos uma avaliação elegível naquela edição de um representante ativo. Em um empate de duplicatas, usar a maior evidência de memória entre as edições ativas. Percentuais exibidos arredondados; critérios usam divisão exata.

**Domínio.** Uma objetiva fica dominada após duas avaliações elegíveis satisfatórias em dias distintos na edição ativa; uma recordação exige três em dias distintos, incluindo uma revisão agendada. Avaliação posterior insatisfatória elegível zera a conta de sucessos daquela edição. Atraso de 8 dias ou mais remove o cartão do numerador ativo até avaliação satisfatória, preservando a evidência anterior; nova insatisfação zera a conta. `M = 100 × N_dominados/N_ativos`, com 0 em vazio. Só declarar território dominado quando `C >= 90`, `M >= 80` e `N_ativos >= 1`. O selo inicial e o baú são permanentes após a primeira vez. Território dominado e cópias arquivadas mantêm histórico com data. Assunto de domínio é o par `deckId/module` normalizado com ao menos cinco chaves ativas, cobertura ≥ 90% e domínio ≥ 80%, com a mesma regra de evidência.

### 6.3 Níveis e marcos

`T(L) = 14 × (L−1)² + 36 × (L−1)`. Nível é o maior inteiro em [1, 50] para o qual `XP ≥ T(L)`. Créditos continuam aparecendo no histórico após 50. O nível serve a cosméticos e seus requisitos, e nenhuma ação de estudo depende dele.

| Nível | XP acumulado | Liberação | Nível | XP acumulado | Liberação |
|---:|---:|---|---:|---:|---|
| 1 | 0 | Acampamento e mapa | 26 | 9.650 | Progresso do nível |
| 2 | 50 | Progresso do nível | 27 | 10.400 | Progresso do nível |
| 3 | 128 | Moldura Cobre | 28 | 11.178 | Progresso do nível |
| 4 | 234 | Progresso do nível | 29 | 11.984 | Progresso do nível |
| 5 | 368 | Título Andarilho | 30 | 12.818 | Título Guardião |
| 6 | 530 | Progresso do nível | 31 | 13.680 | Progresso do nível |
| 7 | 720 | Progresso do nível | 32 | 14.570 | Progresso do nível |
| 8 | 938 | Trilha Seda Violeta | 33 | 15.488 | Progresso do nível |
| 9 | 1.184 | Progresso do nível | 34 | 16.434 | Progresso do nível |
| 10 | 1.458 | Progresso do nível | 35 | 17.408 | Progresso do nível |
| 11 | 1.760 | Progresso do nível | 36 | 18.410 | Progresso do nível |
| 12 | 2.090 | Progresso do nível | 37 | 19.440 | Progresso do nível |
| 13 | 2.448 | Progresso do nível | 38 | 20.498 | Progresso do nível |
| 14 | 2.834 | Progresso do nível | 39 | 21.584 | Progresso do nível |
| 15 | 3.248 | Título Cartógrafo | 40 | 22.698 | Trilha Alvorada |
| 16 | 3.690 | Progresso do nível | 41 | 23.840 | Progresso do nível |
| 17 | 4.160 | Progresso do nível | 42 | 25.010 | Progresso do nível |
| 18 | 4.658 | Progresso do nível | 43 | 26.208 | Progresso do nível |
| 19 | 5.184 | Progresso do nível | 44 | 27.434 | Progresso do nível |
| 20 | 5.738 | Moldura Jade | 45 | 28.688 | Moldura Solar |
| 21 | 6.320 | Progresso do nível | 46 | 29.970 | Progresso do nível |
| 22 | 6.930 | Progresso do nível | 47 | 31.280 | Progresso do nível |
| 23 | 7.568 | Progresso do nível | 48 | 32.618 | Progresso do nível |
| 24 | 8.234 | Progresso do nível | 49 | 33.984 | Progresso do nível |
| 25 | 8.928 | Progresso do nível | 50 | 35.378 | Título Mestre do Atlas e moldura Aurora |

### 6.4 Simulação calibrada · 40 cartões por dia

**Protocolo.** 180 dias seguidos, 30 avaliações elegíveis e 10 práticas adicionais repetidas por dia. Selecionar até 20 vencidos por menor `dueDay` e depois ID; preencher as 30 vagas com novos. IDs são inteiros crescentes de 0 em diante, uma quinta parte recordação (`id % 5 == 0`). Acerto ou lembrança ocorre se `(id×31 + tentativasElegíveisAnteriores×17 + dia×13) % 10 >= 2`. Se houve sucesso e `(id + dia + tentativasElegíveisAnteriores) % 7 == 0`, usar dificuldade 3; demais sucessos usam 1, e falhas usam 4. Aplicar taxas, agenda e limites acima após cada nota. As dez práticas repetem cartões já avaliados no dia. Sem tentativas de chefe, sem evento extra e sem migração. O suprimento é de pelo menos 1.820 cartões diferentes.

| Dias válidos | Avaliações | Distintos cobertos | Revisões distintas boas | Distintos recuperados | XP · nível | Elenco acumulado | Acertos da Rota · forma mais alta |
|---:|---:|---:|---:|---:|---|---|---|
| 7 | 280 | 90 | 55 | 28 | 1.201 · 9 | Rota, Coruja, Tatu e Beija-flor. | 112 · 3ª |
| 30 | 1.200 | 320 | 201 | 116 | 5.080 · 18 | Equipe completa desde o 18º dia. | 566 · 4ª |
| 180 | 7.200 | 1.820 | 1.077 | 605 | 29.979 · 46 | Equipe completa. | 3.451 · 4ª |

**Calibragem.** A meta dos dias termina cedo: sete companheiros em 18 dias válidos. Isso deixa as quatro formas de cada integrante como progressão mais longa, independente do nível do Atlas. No perfil simulado, Rota é equipada a partir do dia 2 e continua equipada. As dez práticas repetem cartões já acertados ou de recordação e não acrescentam créditos às formas. Veja os acertos e marcos simulados no arquivo [simulacao.py](simulacao.py).

## 7. Conquistas

**Raridade e prêmio.** Comum dá 1 Selo, Rara 3, Épica 5, Lendária 8. Na tabela, a recompensa já inclui a quantidade. Cada ID é global por perfil, concedido uma vez. Contadores começam com o histórico migrável. Barras usam a medida corrente; o desbloqueio carimba os valores observados e fica permanente. Secretas ocultam nome, critério e figura até obter; a coleção mostra a contagem e “Conquista secreta”. Em fase 1, registrar apenas os 10 IDs marcados **F1**; a fase 3 avalia os demais retroativamente quando houver evidência. Premiar em segundo plano no commit; a pessoa pode fechar o aviso sem perder o prêmio.

**Dicionário de contagem.** “Avaliados” é total lifetime de `rewardKey` distintas elegíveis concluídas, inclusive acerto errado e recordação. “Revisões boas” é total lifetime de chaves distintas com revisão agendada satisfatória. “Recuperados” segue a seção 6.1. “Dominados” e “territórios ativos” usam a memória corrente; “primeira restauração” e “vitória” são eventos persistidos. Dia válido e sequência seguem a seção 8. “Perfeito” é vitória com Q/Q e três corações na mesma tentativa. Símbolo identifica a ilustração e tem arquivo exato `assets/atlas/icons/ach/<id minúsculo>.svg`.

### Estudo

| ID | Nome | Critério exato | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| E01 **F1** | Primeiro passo | 1 avaliado | Comum | 1 Selo | pegada em ardósia |
| E02 **F1** | Patrulha | 10 avaliados | Comum | 1 Selo | lanterna com dez pontos gravados |
| E03 **F1** | Mapa traçado | Primeira cobertura ≥60% de um território com ≥8 ativos | Rara | 3 Selos | mapa dobrado, trilha em cobre |
| E04 | Trilha percorrida | 30 avaliados | Comum | 1 Selo | ponte de três arcos |
| E05 | Mochila cheia | 50 avaliados | Comum | 1 Selo | mochila com cinco cartas |
| E06 | Cartógrafo | 100 avaliados | Rara | 3 Selos | compasso de dois braços |
| E07 | Arquivo de bordo | 250 avaliados | Rara | 3 Selos | gaveteiro aberto com um rolo |
| E08 | Trilhas cruzadas | 500 avaliados | Épica | 5 Selos | quatro caminhos cruzados |
| E09 | Atlas de campo | 1.000 avaliados | Épica | 5 Selos | códice com dois fechos |
| E10 | Crônica do Atlas | 2.500 avaliados | Lendária | 8 Selos | três ilhas dentro do códice |
 
### Revisão
 
| ID | Nome | Critério exato | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| R01 **F1** | Primeiro retorno | 1 revisão boa distinta | Comum | 1 Selo | flecha de retorno sobre carta |
| R02 **F1** | Virada | 3 recuperados | Comum | 1 Selo | três fragmentos se juntando |
| R03 | Chama reacendida | 5 revisões boas distintas | Comum | 1 Selo | brasa acima de cinco pedras |
| R04 | Olhar atento | 15 revisões boas distintas | Rara | 3 Selos | lente com reflexo ciano |
| R05 | Reconstrução | 10 recuperados | Rara | 3 Selos | ponte refeita em ouro |
| R06 | Vigília | 50 revisões boas distintas | Rara | 3 Selos | lua sobre livro aberto |
| R07 | Casco firme | 40 recuperados | Épica | 5 Selos | casco com veios dourados |
| R08 | Memória que volta | 100 revisões boas distintas | Épica | 5 Selos | dois sinos unidos |
| R09 | Rota de retorno | 200 revisões boas distintas | Épica | 5 Selos | espiral com duas estações |
| R10 | Ruína restaurada | 100 recuperados | Lendária | 8 Selos | arco com andaime e aurora |
 
### Constância

| ID | Nome | Critério exato | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| C01 **F1** | Dois amanheceres | 2 dias válidos distintos | Comum | 1 Selo | dois sóis baixos |
| C02 | Três dias na trilha | Sequência atual atinge 3 | Comum | 1 Selo | três pegadas na areia |
| C03 | Primeira semana | 7 dias válidos acumulados | Comum | 1 Selo | sete contas em cordão |
| C04 | Semana firme | Sequência atual atinge 7 | Rara | 3 Selos | sete velas com uma chama |
| C05 | Ponte sobre a pausa | Uma proteção consumida em retorno válido | Rara | 3 Selos | capa estendida sobre fenda |
| C06 | Quinzena de bordo | 14 dias válidos acumulados | Rara | 3 Selos | calendário com dois fechos |
| C07 | Um mês no mapa | 30 dias válidos acumulados | Épica | 5 Selos | lua em duas fases |
| C08 | Trinta passos seguidos | Sequência atual atinge 30 | Épica | 5 Selos | caminho sem cortes entre dois faróis |
| C09 | Estação de estudo | 90 dias válidos acumulados | Épica | 5 Selos | árvore com três coroas |
| C10 | Meio ano de bordo | 180 dias válidos acumulados | Lendária | 8 Selos | seis anéis lunares |
 
### Domínio

| ID | Nome | Critério exato | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| D01 **F1** | Pedra firme | 1 chave dominada corrente | Comum | 1 Selo | pedra luminosa |
| D02 **F1** | Portal aceso | Primeiro território dominado com ≥8 chaves ativas | Rara | 3 Selos | farol de três janelas |
| D03 | Alicerce | 5 chaves dominadas correntes | Comum | 1 Selo | base de cinco pedras |
| D04 | Linha de bronze | 20 chaves dominadas correntes | Rara | 3 Selos | corrente de bronze com lacre |
| D05 | Memória lapidada | 50 chaves dominadas correntes | Rara | 3 Selos | gema de cinco facetas |
| D06 | Três tratados | 3 módulos dominados correntes | Épica | 5 Selos | três pergaminhos selados |
| D07 | Dois faróis | 2 territórios dominados correntes, cada um com ≥8 ativos | Épica | 5 Selos | par de faróis |
| D08 | Cordão de auroras | 5 territórios dominados correntes, cada um com ≥8 ativos | Épica | 5 Selos | cinco estrelas ligadas |
| D09 | Biblioteca firme | 150 chaves dominadas correntes | Épica | 5 Selos | estante com um livro aberto |
| D10 | Mestre dos registros | 300 chaves dominadas correntes | Lendária | 8 Selos | torre com brasões nos portões |
 
### Chefes

| ID | Nome | Critério exato | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| B01 **F1** | Portão aberto | 1 tentativa de chefe com vitória | Rara | 3 Selos | arco bronze com selo partido |
| B02 | Placar perfeito | 1 vitória perfeita | Rara | 3 Selos | três corações sob coroa |
| B03 | Além do primeiro vale | Vitória em 2 biomas distintos | Rara | 3 Selos | duas máscaras de guardião |
| B04 | Três lanternas | Vitória em 3 biomas distintos | Épica | 5 Selos | três lanternas do Atlas |
| B05 | Meio Atlas | Vitória em 4 biomas distintos | Épica | 5 Selos | estrela de quatro braços |
| B06 | Cinco guardiões | Vitória em 5 biomas distintos | Épica | 5 Selos | mão aberta de bronze |
| B07 | Assinatura do guardião | Vitória em 6 biomas distintos | Épica | 5 Selos | seis selos em semicírculo |
| B08 | Último horizonte | Vitória em 7 biomas distintos | Épica | 5 Selos | sete picos e horizonte |
| B09 | Conclave | Vitória em todos os 8 biomas | Lendária | 8 Selos | bússola de oito pontas |
| B10 | Três provas perfeitas | Vitória perfeita em 3 biomas distintos | Lendária | 8 Selos | três escudos sem rachaduras |
 
### Secretas

| ID | Nome | Critério exato visível após descobrir | Raridade | Recompensa | Ícone ilustrado |
|---|---|---|---|---|---|
| S01 **F1** | Depois do erro | Na mesma sessão de treino, um erro objetivo seguido imediatamente de 3 acertos objetivos consecutivos, na ordem das avaliações | Comum | 1 Selo | raio reparado em três segmentos |
| S02 | Último coração | 1 vitória com exatamente 1 coração | Rara | 3 Selos | coração isolado em escudo |
| S03 | Volta ao farol | 1 vitória posterior a uma derrota no mesmo território, com 1 recuperação de algum erro daquela derrota entre as tentativas | Rara | 3 Selos | farol e seta em U |
| S04 | Mesa de leitura | 5 recordações satisfatórias elegíveis em sequência numa sessão não chefe | Comum | 1 Selo | mesa com cinco páginas |
| S05 | Rota alternativa | 1 avaliação elegível em cada um de 3 biomas no mesmo dia de estudo | Rara | 3 Selos | bifurcação de três ramos |
| S06 | Companhia em campanha | Concluir 3 sessões com ≥1 elegível e três personagens diferentes equipados | Épica | 5 Selos | três retratos de perfil |
| S07 | Travessia longa | Após 7 dias civis inteiros sem dia válido, retornar e concluir um dia válido | Rara | 3 Selos | barco saindo da névoa |
| S08 | Resgate em cadeia | 5 recuperações de chaves distintas, em cinco avaliações elegíveis consecutivas na mesma sessão de revisão | Épica | 5 Selos | corrente de cinco elos brilhantes |
| S09 | Cinquenta caminhos | Alcançar nível 50 | Lendária | 8 Selos | portal solar com cinco riscos |
| S10 | Companhia completa | Possuir os 6 personagens e concluir ao menos 1 sessão elegível com cada | Lendária | 8 Selos | seis pegadas em círculo |

**F1 contagem:** E01–E03, R01–R02, C01, D01–D02, B01 e S01. **Selos e compras**: o acampamento habilita a banca na fase 3. Compra única por ID e transação saldo/recompensa: rastro **Brisa Lavanda** 10 Selos; moldura **Ferrugem Viva** 18; placa **Constelação** 26. Saldo é soma de prêmios menos as compras explícitas. Sem troca por recursos de combate nem aleatoriedade.

## 8. Retenção

- **Dia válido.** Ao finalizar resposta em 20 chaves canônicas distintas no dia, registrar um dia de estudo acumulado. A sequência usa as mesmas datas válidas; um dia protegido no calendário não aumenta o total acumulado de estudo. O jogo mostra `n/20` e mantém o progresso ao fechar ou trocar de sessão.
- **Missão do dia.** No mesmo evento congelar o total disponível na campanha ativa. Havendo pelo menos 5 chaves vencidas, missão **Revisar 5** e CTA para as vencidas. Em outro caso, **Estudar até 10** com meta = `dailyTarget`, CTA para a próxima sessão elegível. Missão computa notas elegíveis do perfil nas chaves da campanha congelada. Meta usa o conjunto de chaves anterior ao primeiro evento; o evento inicial já conta. Se o aluno arquivar parte do conjunto durante o dia, deixa a missão congelada e oferece **Reativar baralho** ou os estudos restantes. Recompensa 1 Selo, uma vez na data. Sem recompensa na primeira abertura. Missão vazia antes de importar mostra **Importar baralho**.
- **Sequência.** Contar dias válidos consecutivos pelo ordinal de estudo. A cada múltiplo de 7 dias válidos lifetime, ganhar uma proteção, com capacidade de uma. Na próxima validação após perder exatamente um dia de calendário, usar automaticamente a proteção se já existia antes da atividade de retorno. Contar o dia recuperado no calendário como protegido e não como estudado; a sequência cresce só pelos dias válidos. Sem proteção ou com lacuna de dois ou mais dias, reiniciar a sequência corrente em 1; manter melhor marca e histórico. Gravar gasto pela data perdida. Um ciclo de 7 com proteção cheia não acumula segunda.
- **Baú semanal.** Semana ISO, segunda a domingo no fuso Atlas. Na primeira avaliação elegível da semana congelar `minimum=min(40, 5×min(8,N))` com `N` de chaves distintas ativas no perfil. Exigir 5 dias válidos e `minimum` avaliações elegíveis distintas por **chave + dia**. Recompensa fixa de 5 Selos, abertura idempotente por semana. Uma semana qualificada pode ser recolhida ao voltar posteriormente. Mostrar baú travado e os dois contadores; ação **Revisar agora** quando houver vencidas, **Estudar** em outro caso. 
- **Retorno.** Intervalo = data de hoje menos último dia com avaliação elegível. Na primeira abertura, mostrar importação. Com 1–6 dias, apresentar **Continuar** se houver sessão e o número de cartões vencidos; caso sem fila, **Próximo território**. Com 7–29 dias, abrir bloco **Retome a trilha**, sessão sugerida de até 10 vencidos, da disciplina com maior fila, em ordem decrescente de atraso e depois por ID, e link **Ver mapa**. Com 30+ dias, **Retome um território** com últimos territórios usados e CTA **Revisar 5 cartões**. Quando a fila possui menos que a meta, usar os cartões disponíveis; com zero vencidos, sugerir até o mesmo limite de novos. Sessão ativa mantém **Continuar** em primeiro lugar e requer confirmação antes de substituição.

## 10. Animações e som

Tempo em ms a partir do commit confirmado ou do toque indicado. O efeito sonoro começa no mesmo quadro que o sinal visual. As cenas em fila tocam só após concluir a sessão, com vitória antes de subida e desbloqueio; quando houver mais de três conquistas, mostrar uma faixa agrupada. **Fechar** e **Pular** ignoram a animação e mantêm o prêmio. Variações de personagem são poses sobre o mesmo relógio. Todo som toca após interação habilitando Web Audio, respeita a preferência existente (padrão 80% no volume) e é opcional. A coluna de movimento reduzido também se aplica quando os efeitos forem desativados nos ajustes.

| Evento | Gatilho | Quadro e duração | Som local | Movimento reduzido |
|---|---|---|---|---|
| Entrar no território | Toque em portal | Câmera acompanha o portal 180; painel sobe 240; total 320 com sobreposição. | `enter.ogg`, harpa e pedra, 220 | Abre instantâneo, muda foco para título. |
| Acerto | Gabarito confirmado na resposta | Borda jade 140; mascote salta 8 px e aponta 260; numeral aparece só na confirmação de XP. | `hit.ogg`, dois sinos ascendentes, 150 | Borda, texto “Correta” e numeral estáticos. |
| Erro | Resposta incorreta ou revelação objetiva | Borda rubra 160; o mascote recua 4 px 180; explicação mantém lugar. Revelação só acende o gabarito. | `miss.ogg`, madeira suave, 130 | Borda e feedback textual, sem sacudir. |
| Recordação | Revelar resposta | Painel muda em 160; botão “Lembrei” ou “Precisei ver” aponta para avaliação. | `recall.ogg`, papel, 125 | Resposta imediata com foco no cabeçalho. |
| Combo de arena | 3 ou múltiplo de 3 acertos objetivos seguidos, regra legada | Ki pulsa 200; combo sobe 10 px com brilho, total 420. Sem XP Atlas extra. | `combo.ogg`, três notas, 275 | Ki e número estáticos. |
| Subir de nível | XP cruza T(L) no commit; mostrar no resultado | Medalhão cresce de 96% até 103% em 280; contagem e liberação permanecem. Total 720. | `level.ogg`, fanfarra curta, 450 | Valor novo, liberação e botão para seguir, imediato. |
| Conquista | Nova regra satisfeita e salva | Faixa desliza 12 px, cobre vira ouro, total 320; aviso permanece 4 s ou fecha. | `achievement.ogg`, metal leve, 190 | Faixa estática com anúncio único. |
| Abrir baú | Toque **Abrir**, recibo persistido 1 vez | Trava gira 120, tampa abre 250, recompensa sobe 160; total 530. | `chest.ogg`, trava e harpa, 410 | Baú aberto e recompensa estáticos. |
| Derrotar chefe | Última resposta da vitória | Guardião baixa a cabeça 260, selo se abre 440, placa entra 300; total 780. | `boss-win.ogg`, três graves e resolução, 700 | Placar e guardião rendido na primeira pintura. |
| Derrota | Terceiro erro, ou fim sem condição | Névoa volta em 200 e lista de recuperação sobe 180; total 380. | `boss-loss.ogg`, duas notas graves, 300 | Placar, focar recomendação de treino. |
| Desbloquear personagem | Primeiro atendimento ao requisito composto | Silhueta acende 240, ambiente ganha cor 480, nome e aura entram; total 960. CTA **Equipar** aparece já habilitado. | `unlock.ogg`, cordas e sino, 740 | Retrato colorido, critério, Equipar/Voltar. |
| Evoluir forma · Guerreiros | Forma conquistada, no resultado ou em **Ver evolução** | Guarda 200; poeira e carga 650; recorte de silhueta 200; chama/onda 650; pose 700. Total 2.400, **Pular** desde o início. | `evolve-warriors.ogg`, grave, estalo e nota sustentada | Retrato, requisito e botão, instantâneos. |
| Evoluir forma · Vigilantes | Idem | Luz de varredura 250; vinheta de hachura 500; troca 200; capa/linha de neon 650; pose 800. Total 2.400, pulável. | `evolve-vigilantes.ogg`, arpejo seco e ruído de néon | Mesmo conteúdo estático. |
| Evoluir forma · Heróis | Idem | Desenho da armadura em retículo 200; encaixes/expansão 650; troca 250; onda de impacto suave 500; pose 800. Total 2.400, pulável. | `evolve-heroes.ogg`, engrenagem e impacto de borracha | Mesmo conteúdo estático. |
| Dominar território | Primeiro cálculo ≥ meta do território | Farol aquece 440; pontos e trilha acendem 420; total 860 ao voltar ao mapa. | `restore.ogg`, sinos com cauda, 600 | Cor e placa mudam imediatamente. |
| Perder conexão | Evento de rede | Selo “Offline” aparece sem pausar a leitura. | Silêncio | Igual. |

Evitar estrobo: uma única expansão de brilho reduzido por evento, sem alternância de branco/preto na tela. Camada transitória sem captura de toque. Wipes e câmera usam transform/opacity, sem repintar o painel de texto.

## 11. Saga de estudo

| Função | Regra |
|---|---|
| Procurados | Cada gabarito objetivo incorreto soma um erro por cartão no histórico. Níveis 1, 2 e 3 exigem 3, 5 e 8 erros. Uma vitória exige acerto em 3 datas civis distintas após o último erro. Qualquer novo erro zera essa sequência e reabre a procura. Revelação e recordação não criam vilões. A caçada usa apenas os cartões ativos procurados, em ordem de níveis e erros. |
| Chefão da prova | A prova reúne os cartões distintos dos territórios escolhidos. Vida percentual = 100 × (1 − dominados/total). No chefão, além da evidência de domínio do §6.2, a revisão precisa estar em dia. Ao passar do vencimento a vida sobe. A meta semanal é o arredondamento para cima dos cartões restantes dividido pelos dias corridos convertidos em semanas, com mínimo de uma semana para a meta. Vida zero aciona cena única. Prova passada oferece novo cadastro. |
| Próximo episódio | Encerramento pulável em um toque. Até três chamadas em ordem: vilão perto de cair, evolução ou desbloqueio mais próximo, vida do chefão. A derrota de um vilão pode aparecer se acabou de ocorrer. Chamadas sem evidência ficam de fora. |
| Golpe especial | No terceiro acerto seguido e a cada três acertos seguintes, disparar efeitos de até 800 ms sem bloquear o estudo. A Rota lança fogo, Guará usa garras jade, Lume lança penas de metal, Vértice usa golpes de velocidade, Dorso lança míssil, Bento dá chinelada sísmica e Nara solta anéis de luz. |
| Ataque arriscado | “Tenho certeza” inativo em cada cartão novo. Só em objetivas. A aposta adiciona um acerto-base ao XP normal no acerto e deduz o valor de três acertos-base do XP normal no erro. Valor esperado marginal em relação ao estudo comum: pB − 3(1−p)B = (4p−3)B. Vantagem acima de 75% antes do piso de saldo e dos limites diários. Cartões sem crédito elegível não geram XP adicional nem desconto. Saldo tem piso zero, nível usa maior XP já alcançado e conquistas são permanentes. |
| Fusão | Cada par aprovado exige ambos os personagens e dois territórios distintos com 60% de domínio ativo. Uma campanha fundida alterna 10 cartões diferentes de cada território. Com estoque insuficiente, o estudo padrão fica disponível. Rotará, Beijaruja e Capitatu têm entrada de até 3 s pulável. |

A Rota fica equipada desde o primeiro cartão em perfis novos. Qualquer transformação durante o baralho usa aviso breve, sem etapa modal. A posse da Nara não participa das três fusões.


## 12. Atlas por disciplina e confronto durante o treino

Esta seção registra as regras em vigor no Preview e prevalece sobre os marcos antigos do planejamento quando houver diferença.

| Sistema | Regra |
|---|---|
| Território | Um território por `subject` de baralho ativo. O identificador ignora acentos, maiúsculas e espaços repetidos. Sem disciplina, usa a classificação anterior pelo título. Contabilidade Pública, a demonstração legada e baralhos sem disciplina reconhecidos como contábeis ficam no Vale. |
| Cenário e guardião | São atribuídos pelo hash da chave da disciplina entre seis pares fixos. O Vale conserva seu cenário e Balanço de Bronze. O catálogo é reutilizável em qualquer quantidade de disciplinas. |
| Guardião | Abre após 60% de cobertura e oito cartões objetivos únicos avaliados no território. Se houver menos de oito objetivas, mostra a quantidade que falta importar. Cada desafio mantém oito perguntas, seis pontos de vida e três corações. A vitória rende três selos uma vez por território. |
| Defesa do progresso | Um desafio antigo sem chave continua no Vale. Para provas cadastradas na regra anterior, o Vale conserva o escopo contábil original. Provas novas seguem os territórios escolhidos. |
| Baú territorial | Abre com 90% de cobertura e 80% de domínio. Entrega a Moldura de Bronze no Vale e um brasão nas demais trilhas. A data da abertura é preservada ao restaurar. |
| Confronto da sessão | Vida inicial igual ao teto de 70% do total de cartões. Em 30 cartões, começa com 21. Acerto objetivo ou **Lembrei** tira um ponto, inclusive antes da escolha de dificuldade. O registro definitivo usa a tentativa salva. Erro, **Precisei ver** e revelação não tiram vida. |
| Vilão procurado | Durante o cartão procurado, o adversário usa o nome e retrato do próprio vilão. O medidor continua compartilhado pela sessão. O golpe especial tem impacto visual, com o dano normal da resposta. |
| Fim do confronto | A vida zerada encerra o combate e a sessão segue até o último cartão. Se sobrarem pontos, o rival foge. O resultado permite praticar as respostas erradas, esquecidas e reveladas da sessão. O treino comum segue disponível. |
| Personagens e formas | Rota disponível desde o início. Lume, Dorso, Vértice, Guará, Bento e Nara conservam 2, 4, 7, 10, 14 e 18 dias válidos. As formas avançadas exigem 10, 100 e 300 acertos objetivos por personagem, um por cartão e dia. O histórico elegível da Rota é creditado sem tomar acertos atribuídos a outro personagem. |
| Dia válido | Vinte cartões canônicos distintos avaliados na data do Atlas em Fortaleza. Revelações de objetiva sem resposta não contam. O mapa exibe anel de meta diária. O 20º cartão rende um selo e mostra o próximo personagem. |
| Galeria | Marcos fixos de 5 selos acumulados abrem uma recompensa cosmética. O primeiro é Aura Boreal, o segundo Pose de Investida, o terceiro Cenário do Crepúsculo. A ordem se repete com variações, e cada marco tem uma chave persistente. Os selos de conquistas anteriores continuam no total. |
| Conquistas | As dez implementadas mostram progresso. Ficam primeiro as pendentes com maior proporção atingida, seguidas das concluídas. A conquista recém-atingida aparece sem bloquear a troca de cartão. |

## RPG 3: universos e regras

Carreira, universo e intensidade são preferências independentes. Aurora, Operação Rota e Código Fiscal compartilham progresso, inventário e registros. Operação usa foco e equipamentos convencionais, sem efeitos sobrenaturais. A experiência leve e o estudo convencional mantêm os registros acadêmicos. O combate usa ações escolhidas antes da resposta e preserva o estado da sessão.

A revisão considera vencimento e evidências disponíveis. As recompensas são limitadas por dia e identificadas por recibos. Os pesos dos concursos afetam a prontidão e a pontuação de simulados. As regras de balanceamento estão nos módulos de domínio.

## Revisão da campanha e dos encontros

A seleção de estudo considera vencimento, dificuldade e pesos do concurso ativo. A classificação manual por cartão pode corrigir a dimensão sugerida. O rival reúne três ou mais falhas por tópico e sai da lista após acertos em três dias distintos.

Campanhas, torre, sobrevivência, revanche e torneio registram resultados por modalidade e território. A troca de suporte ocorre entre fases. A sequência em dupla exige dois tópicos diferentes avaliados. A pausa preserva a sessão. Recompensas de encontros têm recibos diários por modalidade e território.

O mapa oferece eventos opcionais, contratos de 5, 10 ou 20 minutos estimados e revisão por tópico. O prestígio exige forma máxima e evidência de retenção, preservando a coleção. Base e garagem compartilham o progresso entre os universos que oferecem esses recursos.

Os concursos aceitam pontos por acerto, erro e branco, corte e tempo informativo. A nota do simulado permanece separada dos pontos de combate. O desafio de prontidão exige evidência acadêmica e vitória no encontro.

## Regras após a auditoria

O estudo convencional, leve e completo compartilha o histórico acadêmico. A meta pessoal controla o indicador diário. Os créditos usam a identidade canônica do conteúdo e o prêmio principal exige 20 unidades distintas. Questões objetivas registram reconhecimento e mantêm a nota independente da equipe e dos itens.

Encontros novos guardam herói, suporte, universo e equipamento na abertura. As fases podem trocar o adversário e sua regra. O encontro legado continua legível. A política de recibos, restauração e limites de XP está em [Contratos e operação](CONTRATOS-E-OPERACAO.md).
