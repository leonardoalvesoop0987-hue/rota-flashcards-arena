# Correção visual do mapa e da arena

## Base

O checkout permaneceu em `rpg`, no SHA `5b87dc1d40873786cbcc515f565046e8388c4051`.
As alterações locais anteriores foram preservadas. O Preview
`dpl_DRxaZXX1FdhL6gswdXVCFqeaUejc` aponta para esse SHA. O build local contém
as alterações pendentes do checkout, o que explica diferenças de apresentação
em relação ao Preview publicado.

## Verificação

- Build normal final `ff55356010077cb6` e Preview local
  `bfd47ad9b82af0db`, anterior ao último ajuste de orientação.
- Testes Node e inspeção visual das folhas fiscais 1, 2, 4, 5 e 6.
- Cliques em 360, 390 e 1440 px, com toques em emulação Android nas
  orientações vertical e horizontal.
- Arena local com PF Recruta e Cifra Base contra Blindado, resposta e avanço.
- Falhas de rede, imagem inválida e reação indisponível no navegador.
- Importação mista, filtros, destinos territoriais e retomada de treino.
- Atualização local da PWA com pack completo e parcial, seguida de treino
  offline com a preferência de universo alterada. IndexedDB e sessão mantidos.

As capturas estão em [evidências](../evidencias/). A comparação com o Preview
publicado usou o painel de simulação existente. O cenário específico de Blindado
foi reproduzido no build local com o controle de teste acrescentado ao painel.

O acesso autenticado ao Preview gerou automaticamente um token temporário pela
CLI da Vercel. O token criado nesta tarefa foi revogado após a comparação.
A publicação autorizada destina-se ao Preview da branch rpg.
