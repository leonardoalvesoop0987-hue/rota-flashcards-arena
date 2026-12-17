# Direção de arte · Atlas da Aurora

Os packs Operação e Fiscal possuem manifestos em `assets/universes/`. O build confere caminho, bytes, SHA-256 e dimensões WebP. As fontes de geração em `sources/` ficam fora do diretório publicado. Consulte o ledger para a origem das imagens.

**Entrega visual.** Sete fichas aprovadas, quatro formas em ação por personagem e onze mockups compostos com o elenco. As telas de galeria completa e desbloqueio da Nara especificam fases posteriores à primeira fatia.

## 2. Identidade visual

**Linguagem.** Cartoon de ação original, chibi de 2,5 a 3 cabeças, contorno externo forte `#101225`, duas massas de sombra por material e acento luminoso no ponto de ação. A raposa vermelha mantém máscara creme, triângulo claro na testa e ponta de cauda creme. O roxo da home passa para o mundo inteiro como cor de noite. Referências de energia e humor de anime de luta, quadrinho de justiça e equipe de ação são traduzidas em enquadramento, silhueta, evolução e ritmo; figurinos, emblemas, galeria e traje são próprios do Atlas.

O nível comercial vem da leitura imediata da rota, arte de cenário em três planos e hierarquia de jogo. Há textura de papel rígido, contornos limpos e interferência de cor apenas nos efeitos. O palco ocupa a maior área visual; o HUD dá uma ação principal e indicadores de utilidade. Um conjunto de pontos desenhado dentro da geografia substitui a repetição de cards. As poses da folha são ação; as poses de repouso e os rigs são produzidos na implementação após a aprovação.

### Paleta e materiais

| Token | Hex | Uso |
|---|---|---|
| Ink | `#101225` | Linha externa e contorno de silhueta |
| Night | `#14142C` | Fundo escuro universal, sombras de texto |
| Map violet | `#302254` | Meio-tom roxo que liga a home ao mapa |
| Surface | `#251C3E` | Painéis com fundo sólido atrás da leitura |
| Surface high | `#34264F` | Botões secundários e placares |
| Paper | `#FFF4DB` | Texto principal e brilho do códice |
| Fog | `#D7C8E9` | Texto secundário |
| Copper | `#AC725D` | Relevo e gravação de moldura |
| Gold | `#FFD566` | Caminho de domínio, CTA e prêmio |
| Fox | `#E93A4D` | Identidade da Rota |
| Available | `#AA8BFF` | Portal nunca estudado |
| Active | `#C56FFF` | Sessão em curso |
| Review | `#FFB84F` | Revisão vencida |
| Good | `#76F2B5` | Correta e condição cumprida |
| Miss | `#FF8395` | Erro e coração perdido |
| Focus | `#DEF7FF` | Anel de foco com offset |

**Fonte e grade.** Cormorant Garamond Bold em nomes e cabeçalhos de cenário (30/34 px mobile; 42/46 desktop). Inter 400/600/700 para pergunta e UI (18/25 pergunta mobile; 15/21 corpo; 13/17 rótulos; nunca abaixo de 12 para informação). Dígitos do HUD tabulares. Títulos do mapa e progresso têm contraste por fundo ou sombra neutra; texto em botões de ouro usa Night. Margem mobile 16 px, grade 4 px, alvos 48 px e foco 2 px com deslocamento 3 px. Rodapé considera `env(safe-area-inset-bottom)`. Reservar altura para dois rótulos em wraps, a 320 CSS px, sem sobrepor botões. Sempre um marcador de estado mais o texto, além da cor.

**Luz e interface.** Céu roxo com luz de recorte à esquerda e borda quente à direita. Personagens têm luz gráfica que acompanhe cada universo, via máscara sob o retrato. Três planos da paisagem com valores separados; zona da pergunta e controles acima de manta Night de 86–96%. Molduras finas de cobre, segunda linha interna deslocada 2 px, cantos de 14 px, medalhões circulares integrados ao terreno. Botão primário dourado em dois tons com face inferior cobre de 3 px, abaixa 2 px em `active`. Botão secundário roxo-fosco com borda lavanda, feedback por estado. Painel de detalhe tem silhueta de prancha cartográfica, sem imitar uma caixa de fantasia medieval; faixa de cabeçalho curta equivale ao portal tocado.

### Três universos, mesma série

| Universo | Cena fixa escolhida | Energia e identidade | Cena de evolução |
|---|---|---|---|
| Guerreiros · Rota e Guará | **Pico da Arena**, reaproveitar horizonte roxo do app como referência; piso circular, penhascos, nuvens e poeira em faixas gráficas, sem arquitetura medieval no primeiro plano. | Rota aquece de lilás a ouro, chama e trilha azul na F3. Guará começa âmbar, F2 violeta, F3 prata e azul, F4 jade. Traços de velocidade convergem nos pés. | Guarda, explosão de contorno recortado, pose de ataque. Impacto de **2.400 ms**. |
| Vigilantes · Coruja e Beija-flor | **Telhados da Meia-Noite**, poste com cone de luz, antenas tortas, cidade-roxa em três planos e rua refletida. | Coruja azul e índigo, varredura prismática e sombra. Beija-flor turquesa e magenta, rastro como seta alongada e descarga gráfica. | Recorte de luz, hachura diagonal, salto do novo perfil. **2.400 ms**. |
| Heróis · Tatu, Capivara e Panda | **Oficina da Aurora**, garagem-retículo em roxo com sinalização geométrica amarela, equipamentos modulares e vazamento de luz violeta da janela. | Tatu âmbar e propulsores verdes; Capivara laranja, poeira sintética e chinelo verde; Panda rosa, jade e anéis de lanternas tecnológicas. | Visual técnico, montagem/expansão em três batidas e pose final com piada visual. **2.400 ms**. |

**Evoluções.** Botão **Pular** visível em todos os quadros, inclusive durante a primeira carga. Retorno do foco à ação que abriu a evolução. Preferência de movimento reduzido troca o frame de personagem e mostra título/requisito sem zoom, tremor, wipe nem flash. Em todos os universos, o plano de cenário é cosmético; pergunta, recompensa, dano e áreas de toque são iguais.

### Fichas aprovadas

| Guerreiro | Vigilante | Herói |
|---|---|---|
| [ficha-rota.jpg](mockups/ficha-rota.jpg) | [ficha-lume.jpg](mockups/ficha-lume.jpg) | [ficha-dorso.jpg](mockups/ficha-dorso.jpg) |
| [ficha-guara.jpg](mockups/ficha-guara.jpg) | [ficha-beija-flor.jpg](mockups/ficha-beija-flor.jpg) | [ficha-bento.jpg](mockups/ficha-bento.jpg) |
| | | [ficha-nara.jpg](mockups/ficha-nara.jpg) |

**Aceite de ficha.** Ver quatro corpos inteiros, cada um com margem interna mínima de 8% na produção, em quatro poses recortáveis. Em miniaturas de 96 px, a espécie, a forma, o universo e a pose devem continuar legíveis. Testar vendo a sombra da forma sem efeitos em uma tira separada: crista/juba na Rota, orelha e passada longa no Guará, V de asa na Coruja, delta no Beija-flor, peças ou mecha no Tatu, massa corporal e pés na Capivara, anéis e lanterna na Panda. As fichas de conceito usam arte gerada e rotulagem composta. Uma ficha não aprovada volta apenas para a etapa de model sheet, antes de extrair sprite ou pagar custo de rig.

## 9. Especificação das telas

Coordenadas para **390×844 CSS px**. Barra comum de topo 56 px, status compacto de até 60 px quando necessário. Primeira camada do mapa, cenário da sessão e bandeira do resultado ficam no mesmo universo. Em desktop 1440×900, mapa usa faixa de navegação 200 px, área de mapa fluida e detalhe 400 px. Ajustar por viewport, sem aplicar zoom à interface. As pranchas individuais estão em `mockups/`. Veja o conjunto em [telas-mobile.jpg](mockups/telas-mobile.jpg).

| Arquivo e tamanho | Componentes e leitura | Toques e teclado | Estado vazio/bloqueado |
|---|---|---|---|
| `01-mapa-390x844.jpg` | Campanha e nível y16–56, panorama y56–718, continuar/revisar y708–780, navegação y780–844. Portais com nome e estado em mapa vertical, protagonista perto da rota em curso. | Campanha abre seletor. Portal abre detalhe. **Continuar** retoma posição. **Revisar** abre fila. Lista localiza qualquer disciplina por nome. Tab percorre nos mesmos IDs em ordem da trilha. | Bruma com primeiro marco apagado e ações **Importar baralho** e **Experimentar**. |
| `02-territorio-390x844.jpg` | Mapa persistente atrás; painel sobe de y300 a y844; nome, dois indicadores compactos de cobertura/domínio e trilha de códices, revisão, chefe e baú. CTA ao alcance do polegar. | Tocar códice abre módulos; **Estudar** executa imediato. Farol abre fila. Arco abre requisitos ou desafio. Baú abre prêmio se elegível. Fechar/Esc restaura o portal. | Sem baralhos ativos: **Importar neste território**. Chefe travado informa Q e cobertura faltante. Fila em dia exibe próxima data. |
| `03-sessao-390x844.jpg` | Progressão y16–56, palco y56–320 ou até 160 px na versão compacta, pergunta e opções em painel rolável, nota de cinco dificuldades no rodapé após resposta. | Alternativas e notas tocam os handlers existentes. Recordação revela, registra e avalia. Menu da sessão mostra modo, personagem e sair. Teclas numéricas têm a função atual. | Sessão ausente oferece **Voltar ao território**; cartão removido mantém o snapshot da sessão atual. |
| `04-chefe-390x844.jpg` | Contador Q, trilha de corações, placa de vida e duelo de duas silhuetas. Abaixo, questão de múltipla escolha e explicação com **Próxima**. | Um toque memoriza escolha. **Próxima** avança; voltar oferece pausar ou abandonar. A seleção de dificuldade de treino não aparece neste modo. | Pool insuficiente mantém portão com requisito e **Estudar cartões objetivos**. |
| `05-resultado-390x844.jpg` | Palco compacto, placar de acertos, XP Atlas e cobertura ajustada. Faixa do próximo desbloqueio de personagem/forma logo após o placar; CTA de revisão e retorno. | **Ver evolução**, **Revisar erros**, **Voltar ao território** ou **Mapa**. Toque no próximo marco abre detalhes do critério. | Sessão de 0 avaliações não gera placar de recompensa. Exibir “Treino sem avaliações” e **Voltar**. |
| `06-personagens-390x844.jpg` | Personagem em palco, seletor de sete bustos, quatro formas com teste visual, requisitos em barra e CTA. | Selecionar retrato e forma. **Equipar** só para forma liberada. **Ver prévia** roda evolução cosmética e mantém equipagem. | Sem personagem obtido: Rota guia e meta `n/20`. Bloqueado mostra a data/contador e o CTA **Estudar**. |
| `07-conquistas-390x844.jpg` | Galeria em faixas de raridade, filtro de categoria, 60 espaços em lista virtual com ícone e progresso. | Toque abre critério, origem e vínculo **Ir para o treino** quando houver prática acionável. | Sem conquista, Primeiro passo com barra 0/1. Secretas só exibem silhueta e a contagem oculta. |
| `08-nivel-390x844.jpg` | Fundo com cenário, medalhão de nível e próximo cosmético Atlas, botão à base. | **Continuar** volta ao resultado. **Pular** passa adiante imediatamente. | Sem subida, a rota só abre **Progresso do Atlas**, com XP para o próximo nível. |
| `09-desbloqueio-390x844.jpg` | Personagem em plano alto, texto “Conquistado”, dias acumulados ou crédito da forma, dois botões à base. | **Equipar** aplica explicitamente; **Depois** retorna ao resultado. Evolução nova aceita **Pular** desde o início. | Evento já visto abre detalhes do personagem, sem repetir concessão. |
| `10-mapa-1440x900.jpg` | Navegação lateral 200 px, campanha no topo, panorama na área restante e miniatura/ação no rodapé. | Tab, Enter, setas verticais (rolo do mapa), alternância Mapa/Lista. | Centralizar cena inicial e ações de importação sobre o terreno, sem painel de métricas vazio. |
| `11-territorio-1440x900.jpg` | Mesma composição; painel direito de 400 px aberto sem deslocar o portal selecionado para fora do palco. | Esc fecha e restaura foco; o lado esquerdo continua navegável. | Regras do território mobile, com cabeçalho e CTA visíveis no painel. |

## 11. Catálogo de assets e consistência

### Regra de origem e rig

1. Cada ficha aprovada vira referência-mãe. Registrar `character.json` com paleta, âncoras dos olhos, orelhas, mãos e pés, distâncias relativas e 3 atributos fixos. Usar os mesmos arquivos de referência em todos os pedidos seguintes.
2. Gerar poses novas por referência à ficha da **forma exata**. Isolar corpo e quatro camadas: corpo, acessório, rosto (olhos/boca) e efeito. Comparar sobreposição a 50% nas âncoras, cor por amostra de material e teste de sombra a 96 px. Exigir o mesmo número de patas/asas, marca e lado do acessório. Arte de referência usa 3/4; espelhamento horizontal só para reação neutra com acessórios simétricos.
3. Exportar masters com alpha; montar atlas determinístico e WebP sem transparência branca. Renderizar com pivô próprio por forma; cenário e aura atrás do corpo; separar brilho de texto. Áudio deve ter ataque limpo e fade curto, sem estourar o limite de volume.
4. Preservar os desenhos originais como ativos de referência, sem extras inúteis no bundle. Verificar a presença de silhuetas distintas em thumbnail antes de rig e novamente após composição do jogo.

| Família, nome exato ou expansão | Quantidade | Tamanho · formato · teto | Prompt ou instrução de produção |
|---|---:|---|---|
| `mockups/ficha-{rota,guara,lume,beija-flor,dorso,bento,nara}.jpg` | 7 | 1600×700 JPEG ≤550 KiB | Prancha de quatro poses isoladas com o mesmo rosto, action chibi 2.5–3 cabeças, grafismos do universo, sem texto na saída de arte. Legendas e requisitos adicionados de modo tipográfico. Prompts e atributos por forma no GDD §4. |
| `mockups/sombras-elenco.jpg` | 1 | 1800×1150 JPEG ≤600 KiB | Aplicar máscara do corpo, retirar halo e efeito de chão antes da exportação final de produção. Na prancha de conceito, o halo opaco da saída do gerador ainda pode entrar na sombra. |
| `mockups/{01-mapa-390x844,02-territorio-390x844,03-sessao-390x844,04-chefe-390x844,05-resultado-390x844,06-personagens-390x844,07-conquistas-390x844,08-nivel-390x844,09-desbloqueio-390x844}.jpg` | 9 | 390×844 JPEG ≤340 KiB | Compor UI tipográfica exata de §9 sobre arte própria. |
| `mockups/{10-mapa-1440x900,11-territorio-1440x900}.jpg` | 2 | 1440×900 JPEG ≤700 KiB | Composição horizontal da mesma tela, com caminhos e elenco aprovado. |
| `assets/atlas/world/<bioma>/{far,mid,ground}.webp` | 24 | 768×864 cada · WebP ≤115 KiB cada | Gerar 3 planos: céu sem marcadores, formações identificáveis, solo caminhável com 4 áreas planas na largura e chão sem estrada pintada. Noite roxa, cel shading e contorno moderado; cada bioma usa landmarks do GDD §3. |
| `assets/atlas/arenas/{warriors,vigilantes,heroes}.webp` | 3 | 1024×576 WebP ≤140 KiB | Pico/círculo roxo e poeira; telhados e luz de busca; oficina e piso geométrico. Mesma luz superior esquerda; reserva central de 50% para figura. |
| `assets/atlas/boss/<bioma>.webp` | 8 | 512×512 WebP alpha ≤110 KiB | Figura do guardião da tabela GDD §5, pose 3/4, apoio visível, contorno action cartoon, nada de sangue ou insígnia pronta. |
| `assets/atlas/characters/<id>/f<1–4>.webp` e `f<1–4>.json` | 28 + 28 | 768×768 WebP alpha ≤155 KiB e JSON ≤4 KiB | Usar ficha como referência, desenhar corpo, rosto, acessórios e energia em células recortadas, pivôs comuns. Atlas lógico 2×2 de poses/layers. Ciclo parado e frames de acerto/erro entram no JSON de poses por troca de camada, com WAAPI para movimentos contínuos. |
| `assets/atlas/characters/<id>/portrait.webp` e `character.json` | 7 + 7 | 192×192 WebP ≤24 KiB e JSON ≤6 KiB | Crop frontal do rosto vinculado à F1 com o traço exato da ficha. |
| `assets/atlas/fx/{fire,lightning,scan,impact,lantern,speed,spark,aurora}.webp` | 8 | 256×256 alpha ≤24 KiB | Formas gráficas isoladas com alto contraste, uma só direção de energia, sem glow branco sobre o corpo. Recolorir conforme universo. |
| `assets/atlas/props/{portal,deck,review,boss,chest-closed,chest-open,beacon,seal,combo,heart}.svg` | 10 | viewBox 64×64 SVG ≤4 KiB | Traçar ícones próprios: portal, códice, flecha circular, arco, cofre duas posições, farol, selo, rastro e coração. Contorno duplo e recorte distinto. |
| `assets/atlas/icons/ach/<id minúsculo>.svg` | 60 | viewBox 64×64 SVG ≤4 KiB | Um motivo por ID no GDD §7, fundo ameixa, contorno legível a 24 px e moldura por raridade. |
| `assets/atlas/icons/nav/{map,decks,collection,settings,list,back,locate,close,sound,lock,reduced-motion}.svg` | 11 | 24×24 SVG ≤2 KiB | Navegação de dois pesos, sem sombra; soma com rótulo textual. |
| `assets/atlas/fonts/{cormorant-bold,inter-regular,inter-semibold,inter-bold}.woff2` | 4 | Latin + Latin-ext, ≤100 KiB somados | Distribuição local da fonte aberta. Incluir licença OFL ao lado. |
| `assets/atlas/sfx/{enter,hit,miss,recall,combo,level,achievement,chest,boss-win,boss-loss,unlock,evolve-warriors,evolve-vigilantes,evolve-heroes,restore}.ogg` e `.m4a` | 15×2 | mono 44,1 kHz, 64 kbps, ≤18 KiB cada | Referência tímbrica e duração no GDD §10. Guerreiro usa pulso e estalo; vigilante usa ruído de néon e arpejo; herói usa encaixes e percussão elástica. Pico ≤−3 dBFS e fade de 12 ms. Fallback AAC para dispositivos sem Ogg. |

IDs de personagem: `rota`, `guara`, `lume`, `vertice`, `dorso`, `bento`, `nara`. IDs de bioma: `vale`, `bastiao`, `selos`, `ecos`, `dunas`, `quartzo`, `vivo`, `nevoa`. As famílias de produção são inventário de execução, enquanto os arquivos em **Fichas aprovadas** são o material visual desta etapa. O master fica fora do pacote offline; o build copia só otimizações validadas.

## 12. Arte da saga

- Procurados usa uma folha de 12 retratos originais em grade 4×3. A identidade do cartão escolhe o retrato. Três níveis trocam moldura, contraste, aura e emblema, preservando a identificação.
- Chefão da prova reutiliza o guardião como representação visual. A barra de vida comunica o domínio atual com número e texto. A vitória usa o palco, sem brilho intermitente no modo de movimento reduzido.
- Próximo episódio usa a pose de ação do personagem equipado, o cenário do Vale e até três chamadas curtas.
- Golpes usam rastros e formas em CSS, com indicação textual e áudio existente. Os efeitos ficam atrás do texto e fora da interação.
- Rotará combina a testa e a cauda da Rota com as orelhas e a passada do Guará. Beijaruja combina olhos e asas da Coruja com a linha aerodinâmica de Vértice. Capitatu combina massa e chinelos do Bento com o casco mecânico de Dorso. As três artes partem das fichas aprovadas e são recortadas para o palco.


## Mapa e confronto por disciplina

O Vale preserva o cenário e Balanço de Bronze originais. A trilha recebe construções desenhadas no caminho. O castelo abre a prova e mostra a vida, o mural abre Procurados, o portal abre Fusões e os outros marcos abrem baralhos, revisão, guardião e baú. O cenário vem da disciplina ativa. A posição da figura equipada é interpolada ao longo da trilha pela cobertura.

| Arte | Arquivo | Dimensão de exportação | Limite |
|---|---|---:|---:|
| Observatório de neve, manguezal de jade, desfiladeiro de brasa, bosque lunar, litoral de marés e ruínas de ametista | `terrain-1.webp` a `terrain-6.webp` | 512×512 | 80 KiB cada |
| Vigia do Gelo, Mandíbula de Jade, Escaravelho de Brasa, Foice Lunar, Casco das Marés e Titã de Ametista | `guardian-1.webp` a `guardian-6.webp` | Até 328×328, com transparência | 68 KiB cada |
| Castelo, mural, portal, hospedaria, observatório, cofre e arena | `landmark-{castle,mural,portal,lodge,observatory,vault,guardian}.webp` | Até 176×176, com transparência | 16 KiB cada |

Os cenários foram gerados em grade 3×2 com trilha central ascendente, luz crepuscular e pincelada de fantasia. Os guardiões foram gerados em folha transparente 3×2, em cartoon de ação chibi, com contorno forte e seis silhuetas distintas. Os prédios usam folha transparente 4×2, vista isométrica e relevo dourado. São recortados individualmente, convertidos em WebP e incluídos no cache offline.

No treino, a personagem contracena com um retrato do rival e seu medidor. O palco compacto reserva ao menos 140 px de cena. A barra de dificuldade permanece no rodapé. O movimento de ataque dura 420–530 ms, o indicador de impacto 640 ms e o golpe especial 760 ms. O aviso de avanço dura 780 ms. Com movimento reduzido, ficam os estados de vida e os indicadores textuais. Rostos bloqueados usam silhueta. Formas bloqueadas usam brilho reduzido, cadeado e progresso.

## Packs Operação Rota e Código Fiscal

As fontes e recortes originais gerados por imagem estão em assets/universes. Os manifestos registram dimensões, origem e hashes; a folha de contato está em docs/rpg/ARTE-CONTATO.webp. O ledger registra as fontes e os recortes. Os estados lógicos combinam recortes e efeitos de apresentação. A aparência policial tem variantes individuais por carreira. Os auditores usam energia corporal, sem lâminas ou armaduras de fantasia.

### Recortes fiscais revisados

As folhas 1, 2, 4, 5 e 6 apresentam limites irregulares. O script registra os
polígonos em pixels de origem, recorta o alfa dentro de cada pose e usa uma
escala comum por folha. O manifesto registra o polígono, os limites do alfa,
as dimensões e a âncora de apoio. O escudo da folha 2 permanece com a pose de
ataque. A revisão usa os WebPs de origem já presentes no projeto.

Para repetir a geração, execute
`python scripts/process-rpg-art.py --repair-fiscal-enemies assets/universes/fiscal`.
As folhas de contato da revisão estão em `docs/evidencias`. Os limites são
específicos dessas fontes e devem ser revistos quando uma fonte mudar.
