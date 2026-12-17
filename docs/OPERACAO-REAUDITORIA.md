# Operação e verificação após a reauditoria

## Dados locais e restauração

Em Ajustes e dados, baixe o backup antes de trocar de navegador. O leitor aceita os formatos históricos v1 e v2 e o formato v3. O limite de 40 MiB se aplica aos JSONs de importação de estudos. O backup usa o mesmo formato de arquivo na exportação e na restauração. Arquivos grandes exigem memória disponível no navegador.

O arquivo v3 inclui a origem e a sequência de snapshots quando esses dados estão disponíveis. Se a relação entre dois perfis não puder ser comprovada, a tela solicita a escolha de uma economia inteira. Confira saldo, itens e recibos na prévia. A opção de baixar o perfil atual permite guardá-lo antes da troca. Recibos aplicados permanecem ligados ao estado escolhido. Chaves de bloqueio de repetição são guardadas separadamente.

O app valida o conteúdo antes da gravação. O IndexedDB grava perfil e Atlas na mesma transação. Se outra aba alterar o perfil durante a prévia, abra o backup novamente. Em caso de falta de espaço ou bloqueio de atualização, preserve o arquivo original e feche as outras abas antes de repetir. O perfil portátil exige suporte a Web Locks para gravação segura entre abas.

## Estudo e jogo

Cada atividade conserva suas revisões e a correção da sessão usa a revisão iniciada. O instante efetivo de uma prova expirada é o prazo. A hora em que o app processou a entrega fica registrada separadamente. O resultado apresenta nota acadêmica, acertos e evidências por disciplina e tópico. O desfecho do jogo não altera a nota.

O calendário de revisão dos cartões é compartilhado com o Atlas. Reconhecimento em uma questão objetiva de atividade registra uma dimensão própria. Recordação livre depende da confirmação do estudante. A edição material de um cartão pode reiniciar seu domínio sem apagar os recibos anteriores. Uma edição antiga sem evidência verificável permanece identificada como desconhecida.

O elenco pode ser liberado por dias válidos ou mérito. Cada cartão distinto vale um ponto de mérito, cada recordação confirmada acrescenta dois e cada revisão agendada acrescenta um por cartão e dia. Formas preservam a trilha de acertos e aceitam a pontuação de mérito do personagem. Os registros de mérito começam nesta versão, sem atribuir evidência antiga desconhecida.

As escolhas de intensidade valem para a sessão iniciada. Na experiência convencional, a fila e a correção permanecem disponíveis sem combate. Na leve, o progresso recebe retorno breve. Na completa, o encontro conserva as regras e o universo escolhidos. A equipagem e os recursos podem afetar o encontro, sem alterar a pontuação da prova.

## Contrato e conversão

O pacote `rota-arena-json` 1.2.0 contém os schemas e o validador da mesma revisão da PWA. O deck v1 aceita recordação livre ou de duas a cinco alternativas. Atividades v1 aceitam A–D, A–E ou C/E. Consulte `ATIVIDADES.md` para a biblioteca e as modalidades.

O conversor local requer PyMuPDF e, para páginas escaneadas, `rapidocr_onnxruntime`. Recebe um PDF, uma especificação de classificação e um caminho de saída. O relatório separado registra o texto por página, o método de extração e a confiança do OCR. A especificação informa recortes de figuras e pode registrar páginas conferidas em `verifiedOcrPages` após comparação com a fonte. Sem gabarito confirmado, a saída é um rascunho. Confira cada questão com o documento original antes de marcar uma página como verificada.

```text
python scripts/convert-study-pdf.py fonte.pdf especificacao.json saida.arena-activity.json
node scripts/validate-study.mjs saida.arena-activity.json
python scripts/package-creator.py
```

Os exemplos autorais e as especificações estão em `test/fixtures/conversion/`. A validação estrutural não comprova a fidelidade à fonte. O Criador de Flashcards 2.0.0 instalado mantém seu contrato externo de duas a quatro alternativas para JSON.

O Rota Arena JSON 1.3.0 está preparado em `artifacts/rota-arena-json-1.3.0.zip`. A skill explicita o contrato de duas a cinco alternativas, recordação livre e índice de resposta em base zero. Os exemplos de baralho passaram no validador. A atualização do [plugin privado](https://chatgpt.com/plugins/plugins_6b2414da70a48191aee5f2d00e9e072a) permanece pendente, pois o Plugin Creator retornou 404 ao consultar o identificador.

## Preview e cache

O build normal bloqueia o painel de teste. Para gerar o build local de Preview, defina `ROTA_PREVIEW=1` antes de `npm run build`. O painel usa uma cópia em memória. Ao sair ou recarregar, a simulação é descartada. Backup real fica bloqueado durante a simulação.

O service worker conserva recursos válidos por hash e mantém os caches necessários às abas abertas. A atualização aguarda o encerramento das abas anteriores. Downloads de packs podem ser cancelados e retomados, conservando recursos já válidos. IndexedDB permanece separado dos caches de recursos.

## Rotas antigas

`#baralhos` e as rotas de estudo de cartões permanecem disponíveis para estudantes com links e sessões anteriores. `#atlas/estudo` retoma sessões com origem no Atlas. Resultados antigos continuam acessíveis pelo ID da sessão. Novos simulados acadêmicos começam em Estudos, a partir de documentos importados. O painel `#teste-atlas` existe somente em builds de Preview.
