# Contratos e operação

## Estudos

Os contratos estão em [schemas](../../schemas/). O validador semântico roda com `node scripts/validate-study.mjs arquivo.json`. Os exemplos autorais estão em [fixtures](../../test/fixtures/). O validador verifica a estrutura e as regras de escopo; a conferência com um PDF depende da fonte e do gabarito.

Em Estudos, a importação aceita vários arquivos de até 40 MiB cada. A prévia bloqueia conflitos de conteúdo para o mesmo ID e revisão, sugere a revisão mais recente e permite desmarcar documentos novos. A gravação revalida o perfil em cada arquivo. Sessões conservam a revisão original. Um arquivo com falha pode ser tentado novamente.

O criador fica em `creator/`. Gere o pacote privado com `python scripts/package-creator.py`. O pacote inclui os schemas, exemplos e o mesmo validador semântico da PWA.

## Dados e recuperação

Exporte o backup em Ajustes e dados antes de trocar de navegador ou endereço. O backup inclui documentos, sessões, histórico e Atlas. A restauração confere o checksum e os registros antes de gravar. Quando existem recibos econômicos locais, saldo, inventário e equipamentos locais prevalecem; os recibos dos dois estados são preservados para evitar pagamentos repetidos. Guarde uma cópia externa antes de restaurar outro perfil.

O IndexedDB grava perfil e Atlas na mesma transação. Se houver bloqueio, feche outras abas e tente novamente. Quando um perfil portátil é encontrado, a tela oferece abertura ou transferência verificada para um destino vazio. A transferência mantém o original. Falta de espaço exige liberar espaço ou exportar por um navegador que consiga abrir o perfil.

## Estudo e jogo

A nota usa os pesos congelados na abertura da atividade. Anuladas saem do máximo; acerto bruto e percentual de pontos aparecem separadamente. Evidência objetiva registra reconhecimento, sem conferir domínio de recordação. O prêmio diário principal exige 20 identidades diferentes; a meta pessoal altera a apresentação. As etapas de 5, 10 e 15 têm recibos próprios.

Atividades concedem XP por questão: 4 no primeiro acerto, 2 no primeiro erro, 1 em repetição em outro dia, até 80 por dia. Repetição da mesma questão no dia não concede XP. O relógio de estudo limita retrocessos pelo último dia observado. Pausas de prova precisam ser permitidas antes de iniciar.

## Preview e reversão

O build normal usa `npm run build`. Para verificar o painel de teste, defina `ROTA_PREVIEW=1` no build ou use o ambiente Preview da Vercel. O perfil de simulação é separado dos dados reais. O service worker mantém o shell e caches de packs por conteúdo; dados acadêmicos ficam no armazenamento local.

Publique a branch de trabalho como Preview e associe o alias ao deployment verificado. Para reverter o alias, aponte-o para o URL de um Preview anterior. Preserve o backup antes de abrir uma versão anterior da PWA; versões antigas podem não ler dados novos.
