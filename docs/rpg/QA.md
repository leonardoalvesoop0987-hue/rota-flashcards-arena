# Atlas da Aurora — fase 1

Prévia da primeira fatia do Atlas, com Vale da Aurora, Balanço de Bronze, a Rota em quatro formas e dez conquistas. A Arena existente e sua biblioteca continuam acessíveis.

## Ambiente

- Branch `rpg`, base de produção `97c9763871664d0d306e64e69fe6b3ed66e135fa`.
- Projeto Vercel `rota-flashcards-arena`, release isolado em Preview. A URL de produção segue apontada para o deployment original.
- O Preview usa IndexedDB separado por origem. A versão 2 guarda o legado e o snapshot do Atlas em dois stores da mesma transação. Ledger, dias, recompensas e desafios vivem em `atlasMeta/state` na fatia inicial. A separação em stores e índices por entidade está reservada à expansão de escala.
- Arquivos de backup e perfis de QA ficam fora da hospedagem e do repositório.

## Execução local

1. Rode `npm run build` e `npm test`.
2. Sirva `dist/` em localhost e entre em **Explorar o Atlas**. Abra o Vale, importe Contabilidade Pública ou experimente o baralho incluído e inicie a sessão.
3. Marque alternativas corretas e incorretas, revele uma recordação, escolha a dificuldade e confirme os botões de avanço. Confira o próximo marco no resultado.
4. Avalie 60% de um baralho objetivo com pelo menos oito cartões distintos. Abra o guardião, pause e retome no mesmo item. Teste vitória com seis acertos e pelo menos um coração ao final, além de derrota com três erros.
5. Abra Personagens e teste uma prévia com animações ligadas e com movimento reduzido. Confira a versão estática e o controle de áudio.
6. Instale a PWA, espere `navigator.serviceWorker.ready`, desligue a rede, recarregue e confira mapa, sessão, retorno e exportação. O build recalcula o nome do cache com o conteúdo do shell e dos assets.

## Teste de cópia v1

O teste automatizado gera o backup v1 pelas funções da própria Arena. A fixture possui dois baralhos e vinte cartões, um baralho arquivado, 22 avaliações, formas legadas e uma sessão com resposta pendente.

1. Rode `ATLAS_QA_FIXTURE=/tmp/rota-v1.json npm test` e copie o resultado para `/tmp/rota-v1-copia.json`.
2. No Preview, acesse **Ajustes e dados → Restaurar backup**, escolha a cópia, confira as contagens e confirme **Substituir e restaurar**.
3. Confira 2 baralhos, 22 avaliações, 1 sessão em andamento e a resposta já revelada. A coleção preserva as formas legadas. O relatório distingue avaliações cuja edição já não é verificável.
4. Exporte o backup v2. Abra a cópia e restaure uma segunda vez. Verifique que XP Atlas, direito a formas, sessão, baralhos e arquivamento coincidem.
5. Para progresso real, exporte na URL de produção a partir do aparelho em que ele existe. Importe apenas a cópia na URL de Preview. Reserve o original no formato v1.

## Limites da primeira fatia

Os onze mockups incluem telas da visão completa. Os outros territórios, guardiões, personagens, recompensas e o anúncio completo de subida de nível seguem o plano de fases. A aprovação desta fatia antecede esse trabalho.

## Verificação RPG 3

Execute npm test e npm run build. Para conferir o painel de teste, gere também o build com ROTA_PREVIEW=1. Verifique a troca de universo, variantes individuais, retomada de sessão, importação de backup e cache offline por pack em HTTPS ou localhost. O cache de arte depende do download local de cada pack.

## Verificações adicionais

A suíte cobre migração repetida de concurso legado, pausa, troca de suporte, pontuação personalizada, eventos, contratos, prestígio, base e distribuição de cartões de fusão. O cache permite consultar o tamanho do pacote, retomar o download e remover os arquivos baixados.
