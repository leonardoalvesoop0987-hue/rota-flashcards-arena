# Rota Flashcards Arena

Manual de uso, regras de estudo e referência técnica. Versões verificadas em 17 de dezembro de 2026.

O Rota Flashcards Arena é um aplicativo de estudo com cartões importados em JSON. O aluno responde, confere o gabarito ou a explicação, marca a dificuldade e segue para o próximo cartão. O aplicativo registra o progresso no próprio navegador e transforma respostas, revisões e domínio de conteúdos em desafios no **Atlas da Aurora**, a experiência de RPG disponível no Preview.

## 1. Versões em uso

| Versão | O que está disponível | Endereço |
|---|---|---|
| Arena pública | Biblioteca de baralhos, treino objetivo e de recordação, revisões, estatísticas, coleção da Rota, missões, instalação e backup local | [Arena em produção](https://rota-flashcards-arena.vercel.app/) |
| Atlas da Aurora | Arena com mapa, progressão do RPG, personagens, guardiões por disciplina, confronto nas sessões, baús de selos, Procurados, Chefão da prova, No próximo episódio, golpes especiais, ataque arriscado, fusões e painel de teste | [Atlas no Preview](https://rota-flashcards-arena-rpg.vercel.app/#atlas) |
| Código | Aplicativo estático em HTML, CSS e JavaScript. A branch `rpg` contém o Atlas e a documentação de design | [Repositório](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/tree/rpg) |

Produção e Preview têm endereços e bancos locais independentes. Para aproveitar o progresso da Arena pública no Atlas, exporte um backup da primeira e restaure a cópia no Preview. A versão pública segue na Arena clássica. Publicar o Atlas ali depende da autorização **“pode subir pra produção”**.

## 2. Primeiros passos

1. Abra o endereço da versão que deseja usar.
2. Em **Baralhos**, importe um arquivo `.flashcards.json` ou escolha **Experimentar baralho de exemplo**. A demonstração inclui 30 cartões de Contabilidade Pública.
3. Abra os detalhes do baralho e toque em **Estudar**. Para treinar apenas parte do conteúdo, escolha um módulo.
4. Responda ou revele, confira a explicação e selecione uma das cinco dificuldades. O próprio toque na dificuldade avança.
5. No resultado, confira acertos, melhor combo e cartões para revisar. Use **Continuar treino** na tela inicial para voltar a uma sessão em andamento.

No Preview, entre no Atlas pelo mapa ou pela opção **Explorar o Atlas**. Biblioteca, detalhes, configurações, estatísticas e resultados acessados pelo Atlas mantêm sua navegação visual. O treino continua disponível na versão pública e no Preview, inclusive quando capítulos, personagens ou desafios estão bloqueados.

## 3. Biblioteca, importação e exportação

| Recurso | Como funciona |
|---|---|
| Importar | Em **Baralhos → Importar**, selecione um JSON de baralho. No desktop, também é possível arrastar o arquivo para a área de importação. O app pede confirmação antes de gravar. |
| Buscar | A busca consulta o nome exibido, a disciplina e os módulos. Use as abas **Ativos** e **Arquivados** para mudar o recorte. |
| Detalhes de um baralho | Mostram quantidade de cartões, módulos, avaliações e itens para revisar. É possível estudar o conjunto, selecionar um módulo ou abrir a fila de revisão. |
| Renomear | Muda o nome exibido na biblioteca. A identidade usada para importar atualizações continua sendo o `deckId`. |
| Atualizar | Importe um arquivo com o mesmo `deckId` e `revision` maior. O aplicativo informa quantos cartões entram, mudam e saem. O histórico fica associado aos IDs mantidos. |
| Duplicatas e conflitos | Um arquivo idêntico é reconhecido como já importado. Uma versão com conteúdo diferente e revisão igual ou inferior gera conflito. Um `deckId` diferente cria outro baralho. |
| Arquivar e reativar | Arquivar retira o baralho da seleção de estudo ativa e conserva o histórico. Sessões em andamento impedem arquivar o baralho que estão usando. Um baralho arquivado pode ser reativado. |
| Exportar baralho | Em **Gerenciar baralho → Exportar baralho**, baixe o JSON daquele material. Use **Exportar backup** para transferir avaliações, preferências e progresso. |

Um baralho gerado pelo Criador de Flashcards pode ser importado diretamente se seguir o formato abaixo. O fluxo é receber o JSON e abrir no aplicativo já instalado. O Preview aceita arquivos de até 40 MiB, tanto para baralhos quanto para backups.

### Formato de baralho

| Campo | Regra |
|---|---|
| `format` | `rota-flashcards.deck` |
| `schemaVersion` | `1` |
| `deckId` | ID estável. Até 96 caracteres, com letras minúsculas ASCII, números e hífens, começando por letra ou número. |
| `revision` | Inteiro positivo. Suba a revisão quando mudar o conteúdo de um baralho já distribuído. |
| `title`, `subject`, `source` | Título, disciplina e fonte gerais. Título é obrigatório e preenchido. Disciplina e fonte aceitam string vazia. |
| `cards` | Lista com pelo menos um cartão e IDs únicos dentro do mesmo baralho. |
| Campos do cartão | `id`, `module`, `topic`, `kind`, `prompt`, `answer`, `source`, `options` e `correct`. O ID segue a mesma regra de `deckId`. Módulo, tópico, tipo, pergunta e fonte do cartão são textos preenchidos. |
| Cartão objetivo | Duas a quatro alternativas diferentes. `correct` indica o índice da alternativa certa, começando em zero. |
| Cartão de recordação | `options: []` e `correct: null`. A resposta é recuperada mentalmente e avaliada pelo aluno. |
| Resposta | Texto ou tabela com `headers` e `rows`. A tabela aceita textos opcionais em `intro` e `extra`. |

Exemplo funcional com dois tipos de cartão.

```json
{
  "format": "rota-flashcards.deck",
  "schemaVersion": 1,
  "deckId": "portugues-demo",
  "revision": 1,
  "title": "Língua Portuguesa · Demonstração",
  "subject": "Língua Portuguesa",
  "source": "Material demonstrativo",
  "cards": [
    {
      "id": "classes-01",
      "module": "Morfologia",
      "topic": "Classes de palavras",
      "kind": "Identificação",
      "prompt": "Em «A casa está vazia», qual é a classe de «casa»?",
      "answer": "Substantivo. A palavra nomeia o imóvel.",
      "source": "Exemplo autoral",
      "options": ["Substantivo", "Adjetivo", "Verbo"],
      "correct": 0
    },
    {
      "id": "sintaxe-01",
      "module": "Sintaxe",
      "topic": "Sujeito",
      "kind": "Recordação",
      "prompt": "Qual é o núcleo do sujeito em «Os novos alunos chegaram»?",
      "answer": "Alunos. O sujeito é «Os novos alunos».",
      "source": "Exemplo autoral",
      "options": [],
      "correct": null
    }
  ]
}
```

Para manter o progresso ao corrigir uma pergunta, conserve o ID daquele cartão. No Atlas, uma mudança pedagógica de pergunta, resposta, alternativas ou gabarito pode reiniciar a evidência de domínio da edição, mesmo quando o histórico do ID é preservado. Mudar a ordem das alternativas, mantendo os textos e o gabarito, conserva essa edição.

## 4. Como é uma sessão

### Cartão objetivo

1. Escolha uma alternativa. O app informa o resultado e mostra a resposta, a explicação e a fonte conforme o conteúdo do arquivo.
2. Use **Revelar sem responder** quando quiser consultar a explicação diretamente. O histórico guarda essa tentativa como revelada.
3. Marque **Muito fácil**, **Fácil**, **Mediano**, **Difícil** ou **Muito difícil**. O toque conclui a avaliação e carrega o próximo cartão.

### Cartão de recordação

1. Leia e responda mentalmente.
2. Toque em **Revelar resposta**.
3. Marque **Lembrei** ou **Precisei ver** e escolha a dificuldade. A recordação é autodeclarada.

### Ritmo de estudo e acessibilidade

- O baralho inicia em modo gamificado. O menu de três pontos permite trocar o modo durante a sessão.
- No teclado, **1 a 4** escolhem as alternativas. Após revelar a resposta, **1 a 5** selecionam a dificuldade. A recordação precisa estar marcada antes de aceitar a nota.
- O app salva a posição e pode retomar uma resposta já revelada. Ao iniciar outro treino durante uma sessão, pede confirmação antes de substituí-la. As avaliações registradas continuam no histórico.
- No celular, a tela é vertical, com personagem no palco, painel da questão e área de avaliação abaixo. No desktop, a cena e a pergunta ficam lado a lado. O retrato permanece dentro do palco nas duas disposições.
- **Ajustes e dados** controla tema da Arena, tamanho do texto, som, volume, animações e ordem dos cartões. Um perfil novo começa no tema claro, com tamanho de 22 px, som e animações ligados e volume de 80%. A preferência de movimento reduzido do sistema prevalece.

## 5. Revisão, resultados e estatísticas

A **Revisão de dificuldades** da Arena reúne cartões cuja última avaliação foi erro, revelação sem resposta, **Precisei ver**, **Difícil** ou **Muito difícil**. Uma avaliação posterior sem essas condições retira o cartão da fila. A tela de resultado permite revisar os itens daquela sessão, repetir o treino e consultar o melhor combo.

Em **Estatísticas**, filtre por 7 dias, 30 dias ou todo o histórico, baralho e módulo. O diagnóstico por tópico prioriza assuntos com mais dificuldade e permite iniciar um treino sobre o assunto. O histórico abre resultados de sessões concluídas.

| Indicador | Como é calculado |
|---|---|
| Acerto em objetivas | Acertos divididos pelas tentativas objetivas, incluindo erros e objetivas reveladas sem resposta. |
| Recordação autodeclarada | Quantidade de **Lembrei** sobre os cartões de recordação avaliados. |
| Domínio autodeclarado | Média ponderada da escala de dificuldade. Vai de 100% para **Muito fácil** a 0% para **Muito difícil**, em passos de 25 pontos. |
| Dificuldade percebida | Distribuição das avaliações entre as cinco notas. |
| Diagnóstico por tópico | Usa a avaliação mais recente de cada cartão no recorte para contar os itens com dificuldade. |
| XP | A Arena tem o placar clássico. No Atlas, o placar da sessão usa créditos próprios do RPG. O resumo estatístico também pode exibir o indicador clássico. |

### Progressão clássica

Um acerto objetivo vale 10 XP. Cada terceiro acerto consecutivo dá 5 XP adicionais. A Coleção da Rota inclui Forma base e Sayajin 1, 2 e 3, liberadas com 3, 6 e 9 cartões objetivos distintos acertados, respectivamente. A Arena acompanha as missões de recuperar três cartões, concluir um módulo e voltar para revisar em outro dia.

## 6. Atlas da Aurora no Preview

O mapa abre no **Vale da Aurora**, ligado à Contabilidade Pública. Cada disciplina informada em `subject` de um baralho ativo aparece no seletor. Os territórios têm cenário, guardião, baú, baralhos e fila agendada. O título serve para agrupar baralhos sem disciplina conforme a regra anterior. O castelo abre a prova, o mural leva aos Procurados e o portal abre Fusões. O anel **Hoje** registra 20 cartões distintos avaliados no dia civil de Fortaleza.

### Cobertura, revisão agendada e domínio

| Conceito | Regra |
|---|---|
| Cobertura | Porcentagem dos cartões distintos ativos já avaliados na agenda do território. Mede alcance do conteúdo. |
| Avaliação satisfatória | Acerto objetivo ou **Lembrei**, com dificuldade **Muito fácil**, **Fácil** ou **Mediano**. |
| Agenda | Uma revisão elegível satisfatória agenda o próximo contato em 1, 3, 7, 14 ou 30 dias, conforme o estágio. Uma avaliação insatisfatória reinicia a sequência e agenda para o dia seguinte. |
| Revisão do Vale | Mostra as pendências da agenda e permite estudar os cartões vencidos ou previstos para o dia. A fila geral de dificuldades da Arena continua disponível. |
| Domínio objetivo | Duas avaliações elegíveis satisfatórias na edição atual do cartão. |
| Domínio de recordação | Três avaliações elegíveis satisfatórias na edição atual. A agenda faz as avaliações elegíveis ocorrerem em datas distintas. |
| Atraso | No domínio geral, o cartão sai do numerador após oito dias de atraso. No Chefão da prova, sai assim que passa o dia previsto da revisão. |
| Território dominado | Exige pelo menos 90% de cobertura e 80% de domínio. No Vale, abre o baú da Moldura de Bronze. |

O Atlas compara o conteúdo normalizado para reduzir crédito repetido por duplicatas. Registra no máximo um crédito da agenda por chave de recompensa e dia. É possível estudar antecipadamente e repetir cartões. Essas práticas continuam no histórico e podem ajudar a corrigir erros, mas a agenda e o XP Atlas só avançam quando a avaliação é elegível.

### XP e nível do Atlas

| Avaliação elegível | Vista pela primeira vez | Revisita elegível |
|---|---:|---:|
| Acerto objetivo | 10 XP | 6 XP |
| Erro objetivo | 2 XP | 1 XP |
| Objetiva revelada | 0 XP | 0 XP |
| Recordação · Lembrei | 5 XP | 3 XP |
| Recordação · Precisei ver | 1 XP | 1 XP |

O crédito-base diário considera até 40 avaliações com XP positivo e até 300 XP-base. Os ajustes do ataque arriscado usam o crédito elegível que ainda caberia nesse limite. O saldo Atlas tem piso zero. O nível considera o maior saldo já alcançado, até o nível 50. O limiar do nível `n` é `14 × (n − 1)² + 36 × (n − 1)`.

### Personagens, formas e golpes

O Atlas considera o dia civil de **America/Fortaleza**. Um dia de estudo é validado ao responder 20 cartões diferentes naquele dia. Os dias válidos são acumulados e podem ser intercalados. Uma objetiva apenas revelada fica fora dessa contagem. Rota aparece equipada desde o primeiro cartão.

Cada personagem tem quatro formas. Depois da base, as formas exigem **10, 100 e 300 acertos objetivos** creditados com aquele personagem equipado. Um mesmo cartão dá no máximo um crédito de forma por dia. O aluno pode equipar formas conquistadas na galeria.

| Personagem | Dia válido | Formas, da base à quarta | Golpe especial |
|---|---:|---|---|
| Rota, raposa | 1 | Base, Chama Dourada, Tempestade Dourada, Juba da Aurora | Rajada de fogo |
| Lume, coruja | 2 | Capuz improvisado, Vigia Mascarada, Operação Noturna, Asa Mecânica | Tempestade de penas de metal |
| Dorso, tatu | 4 | Sucata, Armadura, Propulsores, Mecha | Míssil de dorso |
| Vértice, beija-flor | 7 | Largada, Linha de Luz, Relâmpago, Cometa Vivo | Mil golpes num piscar |
| Guará, lobo-guará | 10 | Treino, Vórtice Roxo, Raio de Prata, Supremo Jade | Garras de energia verde |
| Bento, capivara | 14 | Zen, Marombada, Gigante, Colosso | Chinelada sísmica |
| Nara, panda | 18 | Lanterna, Baliza de Jade, Órbita Dupla, Aurora de Seda | Anéis de luz |

Cada terceiro acerto consecutivo enche o Ki e dispara o golpe no treino gamificado do Atlas. O efeito dura menos de 800 ms e deixa a pergunta e os controles utilizáveis. A forma equipada muda a aparência. O gabarito e as regras de avaliação são os mesmos para o elenco.

### Guardiões, conquistas e selos

**Balanço de Bronze** é o desafio local do Vale. Os outros territórios ganham guardiões que seguem a mesma regra. O desafio abre com pelo menos 60% de cobertura e oito cartões objetivos distintos avaliados. O desafio usa até oito perguntas, seis pontos de vida do guardião e três corações do jogador. Acertos tiram vida do guardião. Erros e revelações gastam corações. Para vencer, derrube os seis pontos e termine com pelo menos um coração. Se perder, recupere até dois cartões errados do desafio ou volte em outro dia. O limite de corações afeta esse desafio. A biblioteca e o treino comum continuam acessíveis.

A galeria mostra as dez conquistas com barras. Ficam primeiro as pendentes mais próximas. O dia válido rende um selo. A cada cinco acumulados, abre um baú na ordem aura, pose e cenário. Os selos antigos de conquistas continuam contando. Equipe os cosméticos em **Rota → Galeria de selos**. Cada marco é registrado no backup e entregue uma única vez.

| Conquista | Marco |
|---|---|
| Primeiro passo | Avaliar o primeiro cartão elegível. |
| Patrulha | Avaliar dez cartões diferentes. |
| Mapa traçado | Atingir 60% de cobertura em um território com ao menos oito cartões ativos. |
| Primeiro retorno | Concluir a primeira revisão agendada satisfatória. |
| Virada | Recuperar três cartões distintos em revisões. |
| Dois amanheceres | Acumular dois dias de estudo válidos. |
| Pedra firme | Dominar um cartão. |
| Portal aceso | Dominar um território com ao menos oito cartões ativos. |
| Portão aberto | Vencer Balanço de Bronze pela primeira vez. |
| Depois do erro | Conquista secreta revelada pelo app quando o marco é atingido. |

## 7. Saga de estudo

### Procurados

Um cartão objetivo ativo vira vilão após **três erros acumulados** no histórico. O app deriva o nome do tópico do cartão, escolhe um entre 12 retratos e mostra o total de erros e os dias que faltam para a queda. O nível passa de 1 para 2 aos cinco erros e para 3 aos oito. O nível altera o tratamento visual do cartaz.

Para derrubar o vilão, acerte aquele cartão em **três datas distintas**. Um novo erro reinicia a contagem de dias e pode devolver um vilão derrotado à lista. **Caçar** abre uma sessão com os cartões procurados. O histórico anterior ao lançamento já pode formar vilões, sem esperar novos erros.

### Chefão da prova

Cadastre o nome, a data e os territórios da prova. O app conta cartões distintos nos territórios escolhidos e calcula:

```text
Vida (%) = 100 × (1 − cartões dominados e em dia / total de cartões)
Meta semanal = teto(cartões restantes ÷ máximo(1, dias restantes ÷ 7))
```

Com 190 cartões dominados e em dia de um total de 500, o chefão tem **62% de vida**. Se uma revisão vencida retira um cartão do domínio, a vida pode subir. A home do Atlas mostra dias restantes, vida e meta semanal. Com vida zerada, a vitória é registrada. Depois da data, a tela oferece o cadastro da próxima prova. O sistema acompanha uma prova cadastrada por vez.

### No próximo episódio

Ao terminar uma sessão pelo Atlas, a tela de encerramento mostra o personagem em pose de ação e até três chamadas tiradas do progresso. A ordem é o vilão mais perto de cair, a evolução ou personagem mais próximo de desbloquear e a situação do chefão. **Ver resultado** fecha o encerramento em um toque.

### Confronto do treino

O adversário começa com vida igual a 70% do total de cartões, arredondando para cima. Acerto ou **Lembrei** tira um ponto. Erro, **Precisei ver** e revelação mudam a reação. Um cartão procurado traz seu próprio vilão e mantém o medidor da sessão. O golpe especial atinge o inimigo ao encher o Ki. Se o inimigo cai, estude o restante do baralho. Se ele foge, o resultado oferece **Revisar os erros**.

### Ataque arriscado e Achei que sabia

**Tenho certeza** é um botão opcional nas objetivas do Atlas. Cada cartão novo começa com a opção desligada. Quando há XP elegível:

- No acerto, o aplicativo soma um acerto-base além do XP normal. Um cartão novo que renderia 10 XP rende 20 XP.
- No erro, desconta o equivalente a três acertos-base do crédito normal daquela tentativa e mostra um contra-ataque. Com crédito de erro de 2 e acerto-base de 10, o saldo varia em −28 XP se houver saldo suficiente.
- O saldo tem piso zero. O nível recorde e os desbloqueios são preservados. Uma repetição sem crédito elegível não gera ganho extra ou desconto.

Em relação ao treino comum, o ganho marginal é `+B` no acerto e `−3B` no erro. Com probabilidade de acerto `p`, a expectativa marginal é `B × (4p − 3)`. A aposta tem vantagem acima de 75%, antes do efeito do piso de saldo. **Achei que sabia** agrupa os assuntos em que o aluno errou com certeza marcada. **Estudar** abre uma sessão com os cartões ativos daquele grupo.

### Fusões

| Fusão | Personagens |
|---|---|
| Rotará | Rota + Guará |
| Beijaruja | Lume + Vértice |
| Capitatu | Dorso + Bento |

O desbloqueio exige os dois personagens e pelo menos dois territórios distintos com **60% de domínio**. Para iniciar, escolha dois territórios com cartões suficientes para uma sessão de **20 cartões distintos**, dez de cada território, apresentados alternadamente. A arte do personagem fundido acompanha o treino. A cena de entrada dura até três segundos, pode ser pulada e respeita a preferência de movimento reduzido. Uma fusão conquistada continua registrada no perfil.

### Painel de teste

No Preview, acesse em **Ajustes → Painel de teste**. Inclui **Criar território**, **Derrubar inimigo**, **Ganhar 5 selos** e treino de Direito Tributário com quatro alternativas. O atalho **Achei que sabia** está em **Estatísticas**.

Exclusivo do Preview. **Iniciar simulação** cria uma cópia temporária do perfil e inclui material demonstrativo. O painel permite avançar um dia, criar vilão, encher Ki, definir domínio e liberar fusões. **Zerar dados de teste e sair** retorna ao perfil real. Exportar ou restaurar backup exige sair primeiro da simulação. [Abrir painel](https://rota-flashcards-arena-rpg.vercel.app/#teste-atlas)

## 8. Instalação, uso offline e privacidade

| Ambiente | Instalação |
|---|---|
| Android | Abra o endereço no Chrome. Use **Instalar app** se aparecer no app ou selecione a opção de instalação ou de adicionar à tela inicial no menu do navegador. |
| iPhone | Abra no Safari, toque em **Compartilhar → Adicionar à Tela de Início** e habilite **Abrir como App da Web** quando a opção estiver disponível. |
| Desktop | Use o navegador normalmente. Se ele disponibilizar instalação da PWA, o acesso também pode ficar em uma janela própria. |

Na primeira abertura, fique online até o aviso **Disponível offline neste aparelho**, em **Instalar no celular**. Depois disso, o service worker pode servir a interface e os ativos em cache. Os baralhos importados, respostas, configurações e progresso continuam no IndexedDB ou no armazenamento local alternativo. A instalação e o cache pertencem à origem aberta. Prepare a versão pública e o Preview separadamente se quiser os dois acessos offline.

O aplicativo dispensa conta, Supabase e banco remoto para estudar. Dados são locais por dispositivo, perfil de navegador e endereço. Limpar o armazenamento do site, usar outro perfil ou trocar de celular pode exigir restauração do backup. A escolha de onde guardar e compartilhar o JSON fica com o aluno.

## 9. Backup e migração

| Arquivo | Conteúdo | Onde abrir |
|---|---|---|
| `*.flashcards.json` | Conteúdo de um baralho e seus metadados | **Baralhos → Importar** |
| `rota-flashcards.backup.json` | Biblioteca, revisões, avaliações, histórico, preferências e sessão em andamento. O Atlas acrescenta memória da revisão agendada, progresso do elenco, XP, fusões, prova e desafios. | **Ajustes e dados → Restaurar backup** |

### Mover o progresso para outro aparelho ou para o Preview

1. Na origem em que o progresso está salvo, abra **Ajustes e dados → Exportar backup**.
2. Guarde o original. Use uma cópia do arquivo para testar a migração.
3. No destino, acesse **Ajustes e dados → Restaurar backup** e escolha a cópia.
4. Confira as contagens da prévia e toque em **Substituir e restaurar**. A operação substitui biblioteca e histórico naquele endereço. Exporte os dados do destino antes, se quiser preservá-los em separado.
5. Confira quantidade de baralhos e avaliações, uma forma conquistada e a posição da sessão que estava em andamento.

A Arena pública usa backup **v1**. O Atlas aceita v1, reconstitui o que o histórico permite e conserva as formas legadas da Rota. Pode informar quantas avaliações antigas ficaram sem edição de cartão verificável. O Atlas exporta **v2**, com verificação SHA‑256 de integridade e dados do RPG. Guarde o v1 original se ainda precisar restaurar na Arena pública, que lê a versão clássica do formato.

## 10. Referência técnica e escopo de validação

| Componente | Implementação |
|---|---|
| Frontend | PWA estática, interface responsiva e rotas por fragmento, como `#atlas`, `#atlas/baralhos`, `#procurados` e `#fusoes`. |
| Build | `npm run build` gera `dist/`, com HTML, scripts, estilos, manifest, service worker e ativos. Sem etapa de servidor de dados. |
| Dados | IndexedDB `rota-flashcards`. No Atlas, a versão 2 usa os stores `profile` e `atlasMeta` e grava os dois em uma transação. `localStorage` serve de alternativa em ambientes com restrição ao IndexedDB ou com progresso portátil existente. |
| Atualização local | Revisões do perfil e notificações entre abas ajudam a evitar gravações sobre uma sessão desatualizada. |
| Offline | O service worker versiona cache pelo conteúdo da build. O cache guarda os arquivos do aplicativo. O banco local guarda o estudo. |
| Arte e efeitos | Personagens e cenários em WebP, ícones em SVG, efeitos por CSS e animações do navegador, áudio por Web Audio. |
| Testes | `npm test` roda a suíte Node. Na entrega da saga, passaram 16 testes, incluindo navegação, backups, cache, vilões, chefão, XP e fusões. |

Para desenvolvimento local, rode `npm run build`, execute `npm test` e sirva `dist/` por HTTP em localhost. Para instalação no celular, use o endereço HTTPS do ambiente. A configuração de entrega está na Vercel. O Atlas está na branch `rpg`, com Preview independente da publicação pública.

Os fluxos da saga foram conferidos em navegador em **390×844** e **390×750**. A instalação offline e os FPS em Android físico ficaram pendentes de medição. A visão completa de mapa e conquistas está detalhada nos documentos de design. Este manual descreve os recursos observados no código das versões acima. [GDD](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/blob/rpg/docs/rpg/GDD.md) · [Direção de arte](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/blob/rpg/docs/rpg/ARTE.md) · [Plano](https://github.com/leonardoalvesoop0987-hue/rota-flashcards-arena/blob/rpg/docs/rpg/PLANO.md)
