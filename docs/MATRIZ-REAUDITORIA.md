# Matriz de execução da reauditoria

Base `5b87dc1`, branch `rpg`. As alterações estão no checkout local. A coluna de estado distingue testes dirigidos de aceite integral. **Parcial** indica que ainda falta alguma evidência ou parte do comportamento exigido. Nenhuma publicação foi feita.

| ID | Mudança | Evidência ou observação | Estado |
| --- | --- | --- | --- |
| R17 | Escolha de economia inteira por origem e ancestralidade | Teste 70 créditos, item e recibo | Dirigido |
| D03 | Transação conjunta e bloqueio de gravação portátil sem Web Locks | Testes de gravação concorrente; quota e upgrade bloqueado ainda precisam de ensaio | Parcial |
| D04 | Leitor de backup sem teto de importação | Smoke de backup pequeno e acima de 40 MiB; leitores legados cobertos por amostras | Dirigido |
| D05 | Validação do resumo e recibos antes de gravar | Teste de resumo adulterado e recibo incompleto | Dirigido |
| D02 | Revisões preservadas e cópia consentida em conflito | Teste de revisão inferior válida e smoke de cópia com novo ID | Dirigido |
| A05 | Chaves por posição e duração limitada | Teste de chaves compostas e 10.081 minutos | Dirigido |
| A06 | Verificação estrutural e decodificação de imagens na PWA | PNG truncado no teste; figura da conversão no navegador | Dirigido |
| A07 | Editor de rascunho com nova revisão | Teste dirigido de revisão e lote; editor ainda precisa de smoke completo | Parcial |
| A10 | Painel de estados e abandono confirmado | Teste de abandono e sessão aberta | Dirigido |
| A11 | Dificuldade pessoal exibida na correção | Testes de atividade e relatório; legado conserva os dados disponíveis | Dirigido |
| A12 | Prazo efetivo separado da submissão | Teste de expiração e resposta persistida | Dirigido |
| A13 | Regras congeladas e resumo por tópico e disciplina | Testes de pontuação e resumo; comparação visual ainda pede revisão | Parcial |
| A14 | Grupos unidos por estímulo e dependência | Intercalamento por grupos no código; falta smoke específico de dependência múltipla | Parcial |
| A15 | Correção em blocos e exclusão de anuladas na recuperação | Testes de PI e recuperação; smoke de bloco ainda pendente | Parcial |
| A02 | Filtro por vínculo e biblioteca por modalidade | Smoke de biblioteca; exclusão definitiva com análise de impacto ainda pendente | Parcial |
| V02 | Zoom real e rolagem local de figura | Smoke móvel e figura offline | Dirigido |
| V04 | Estados de importação e marcação visível | Testes de lote e smoke; falha de gravação com retry ainda pede ensaio | Parcial |
| M01 | Memória compartilhada entre Atlas e Learning | Testes de revisão, domínio e migração | Dirigido |
| M02 | Evidência objetiva separada da memória | Testes de simulado e evidência; diagnóstico por dimensão ainda incompleto | Parcial |
| M03 | Rival compartilhado, histórico e acerto com certeza declarada | Testes de recuperação e confiança binária; calibração graduada ainda pendente | Parcial |
| M04 | Migração de edição desconhecida e histórico | Teste de migração legada | Dirigido |
| R04 | Recordação elegível e trilha de mérito | Testes de forma, recordação e liberação por 20 cartões distintos | Dirigido |
| A04 | Vínculos por revisão e correspondência de tópico | Teste de vínculo; falta smoke com dois editais e nomes ambíguos | Parcial |
| A16 | Evidência por atividade e abertura de material | Testes de evidência; filtros e recomendações completas ainda precisam de verificação | Parcial |
| M05 | IDs e pesos de edital preservados | Testes de cadastro e vínculos; falta ensaio de reimportação ambígua | Parcial |
| M06 | Cobertura por material e prontidão ponderada | Teste de tópicos sem material; carga por data ainda incompleta | Parcial |
| R05 | Estado de encontro versionado | Testes de combate; guardiões legados conservam motor próprio | Parcial |
| R06 | Forma temporária e recarga no snapshot | Testes de ações e efeitos existentes; falta ensaio dedicado de recarga | Parcial |
| R07 | Efeitos após gravação e snapshot do pack | Testes de snapshot; falta conferência visual de todas as camadas | Parcial |
| R08 | Comportamentos de inimigos e fases | Testes de blindado e regenerador; falta percorrer o catálogo completo | Parcial |
| R09 | Guardião adaptativo e memória de vitória | Testes de chefe e guardião; chefão de edital ainda usa fluxo próprio | Parcial |
| R10 | Seleção e ondas por modo, histórico de resultados | Código para torre, torneio, sobrevivência e revanche; faltam smokes por modo | Parcial |
| R11 | Duplas e suporte por representação | Testes dos três pares fiscais e universos; falta validar visualmente cada dupla | Parcial |
| A17 | Conclusão com estudo elegível e conteúdo canônico | Teste de prova em branco e cópia | Dirigido |
| A18 | Missões por modalidade e backup de atividades | Testes de recompensas e backup; faltam critérios completos por edital | Parcial |
| R14 | Diversidade, fusão e modalidades nas missões | Testes de missões existentes; novos critérios pedem ensaio individual | Parcial |
| R15 | Linha do tempo e cosméticos de prestígio | Testes de prestígio; faltam amostras visuais do Hall | Parcial |
| R18 | Marcos de campanha e reconquista | Histórico adicionado; falta smoke de queda e recuperação de domínio | Parcial |
| R02 | Experiência por sessão | Smoke convencional e testes de PI; falta comparação visual dos três níveis | Parcial |
| R03 | Perfil e variantes por carreira | Testes de universos; falta smoke de troca no perfil | Parcial |
| V03 | Intensidade, fonte e retorno de progresso | Smoke convencional; contraste e três níveis ainda precisam de revisão | Parcial |
| R13 | Equipagem visível e atributos | Composição por slot adicionada; falta inspeção de cada pack | Parcial |
| U01 | Resolução de poses por manifesto | Build valida recursos; falta sonda de todas as poses na UI | Parcial |
| U02 | Cenários existentes por pack | Build valida assets; falta comprovar seis arenas distintas por pack | Parcial |
| U03 | Representações de duplas | Mapeamento temático preservado; falta matriz visual dos 90 estados | Parcial |
| U04 | Restrições do pack policial | Capacidades e snapshot conservados; falta revisão visual de todos os efeitos | Parcial |
| U05 | Veículo, base e equipamento | Viagem com destino e composição de equipamento; falta smoke completo | Parcial |
| U06 | Inimigos e reações por fase | Motor alterna inimigos; cobertura de poses ainda precisa de prova | Parcial |
| U07 | Fallback por manifesto e pack | Build verifica hashes; falta ensaio de falha de carregamento por tipo | Parcial |
| M07 | Histórico de domínio e viagem por tópico | Registro de campanha e contexto de viagem; falta smoke de reconquista | Parcial |
| V01 | Grade móvel do mapa e acesso à lista | Capturas dos três packs em 390 e 1440 px, inspeção visual e teste de sobreposição | Parcial |
| A19 | Deck v1 com cinco alternativas | Exemplo local e validador da Arena; Criador externo 2.0.0 mantém teto de quatro | Parcial |
| A20 | Conversor PDF com OCR, figura e rascunho | Duas fontes autorais, relatórios e validação CLI; smoke da PWA | Dirigido |
| D08 | Retenção de caches e download retomável | Dois builds locais com sessão offline, pack completo, cancelamento e retomada; quota e bytes alterados no mesmo caminho ainda pendentes | Parcial |
| X03 | Sandbox de Preview em memória | Smoke com perfil preenchido nos builds normal e Preview | Dirigido |
| X04 | Documentação de contratos, memória e rotas | Guia operacional e matriz; lacunas acima permanecem abertas | Parcial |

## Regressões da base

| ID | Verificação | Estado |
| --- | --- | --- |
| R01 | Testes de universos e variantes | Testado |
| R12 | Teste de vitória no último cartão e continuidade após derrota | Testado |
| R16 | Testes de identidade canônica e meta de 20 unidades | Testado |
| A01 | Testes de rotas e biblioteca, smoke de Estudos | Testado |
| A03 | Validação CLI dos exemplos e testes de contrato | Testado |
| A08 | Testes de simulado e mini, smoke de entrega | Testado |
| A09 | Teste de neutralidade antes da entrega | Testado |
| D01 | Testes de deck v1 e cinco alternativas | Testado |
| D06 | Testes de revelação e retomada | Testado |
| D07 | Teste de service worker e abertura offline | Testado |
| X01 | Builds locais normal e Preview | Conferir registro de execução |
| X02 | SHA remoto conferido na abertura; Preview sem publicação | Preservado na base |

O lote real de 21 práticas do ISS e os backups históricos de origem não estavam disponíveis no checkout. O teste de 21 documentos e 270 questões usa dados sintéticos. Os backups antigos testados são amostras geradas. O estado remoto do Preview não foi alterado.

## Registro da execução local

- `npm test` passou com 60 testes e nenhuma falha. `git diff --check` passou.
- `npm run build` gerou `b633b21a4aefb23f` no modo normal. O build com `ROTA_PREVIEW=1` gerou `5de685b10ab02581`.
- `test/preview_smoke.py` bloqueou o painel no build normal. Com `--preview`, verificou edição, importação, bloqueio de backup, saída e recarga com um perfil preenchido.
- `test/update_smoke.py` conferiu dois builds com sessão ativa, um pack completo e outro cancelado. A sessão abriu offline, os arquivos válidos foram preservados e o download parcial foi retomado.
- `test/map_smoke.py` verificou os três universos em 390 e 1440 px. As capturas foram examinadas visualmente. O teste confere a separação dos controles do mapa moderno.
- `test/browser_smoke.py --large` restaurou e exportou 44.068.050 bytes, abriu a figura offline e percorreu a importação das duas conversões. O tamanho varia com os IDs e os horários do perfil.
- `node scripts/validate-study.mjs test/fixtures/deck-cinco.flashcards.json` aceitou cinco alternativas. O validador do Criador de Flashcards 2.0.0 recusou o mesmo arquivo. O pacote externo permaneceu intacto.
- O Rota Arena JSON 1.3.0 foi empacotado com a regra explícita de duas a cinco alternativas e validado localmente. A consulta ao plugin privado retornou 404, por isso a publicação permanece pendente.
- O pacote local gerado é `artifacts/rota-arena-json-1.2.0.zip`. A branch permaneceu `rpg`, com alterações locais sobre `5b87dc1`. Nenhum push ou deploy foi feito.

Capturas locais de referência, com dados de teste
[Operação 390 px](evidencias/mapa-operacao-390.png),
[Fiscal 390 px](evidencias/mapa-fiscal-390.png),
[Aurora 390 px](evidencias/mapa-aurora-390.png),
[Operação 1440 px](evidencias/mapa-operacao-1440.png) e
[Figura offline](evidencias/imagem-offline.png).
