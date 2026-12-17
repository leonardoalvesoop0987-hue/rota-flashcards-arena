---
name: gerar-atividades-rota-arena
description: Cria e converte flashcards, simulados, minissimulados e práticas intercaladas em JSON para a Rota Arena.
---

# Rota Arena JSON

Entregue um arquivo UTF-8 por documento. Consulte os schemas em resources/schemas e valide com `node scripts/validate-study.mjs ARQUIVO` a partir desta pasta.
Os exemplos autorais estão em resources/examples. Para vários arquivos, entregue cada documento separado, com nome identificável.

## Criação

Use a modalidade, o escopo, a quantidade e as fontes informadas. Pergunte apenas pelo que faltar. Simulado cobre o edital conhecido; mini cobre um subconjunto próprio com duas ou mais disciplinas; prática cobre uma disciplina e pelo menos dois tópicos com questões. Sem edital completo, indique cobertura declarada. Use IDs estáveis e aumente a revisão ao corrigir o mesmo documento.

Para questões, use A–D, A–E ou Certo/Errado. A regra padrão é +1 por acerto, zero por erro e branco. Não atribua dificuldade à questão. Identifique comentários autorais como authored.

## Flashcards

Use `format: "rota-flashcards.deck"` e `schemaVersion: 1`. Cada cartão contém `id`, `module`, `topic`, `kind`, `prompt`, `answer`, `source`, `options` e `correct`. O verso `answer` pode ser texto ou tabela conforme o schema.

Para múltipla escolha, gere de duas a cinco alternativas distintas em `options`, como strings. `correct` é o índice da resposta em base zero e deve apontar para uma alternativa existente. Em questões A–E, preserve as cinco opções e use `correct: 4` quando E for a resposta. Para recordação livre, use `options: []` e `correct: null`. Preserve a ordem e o gabarito na conversão.

Consulte `resources/schemas/rota-flashcards.deck.v1.schema.json` e os exemplos `resources/examples/deck-exemplo.json` e `resources/examples/deck-cinco.flashcards.json`. Valide também baralhos com cinco alternativas pelo comando indicado no início desta skill.

## Conversão

Extraia texto nativo antes de OCR. Confira páginas, numeração, alternativas, gabaritos, textos-base e figuras com a fonte. Preserve ordem, grafia e espaços significativos. Use groupId para dependências e imagens originais embutidas em PNG, JPEG ou WebP com descrição alternativa. Registre páginas e divergências em relatório separado. Anule somente quando a fonte indicar. Sem gabarito inequívoco, use answerKey null, status draft e reviewIssues. Não complete trechos ilegíveis por suposição.

O conversor local `scripts/convert-study-pdf.py` aceita PDF, especificação JSON de classificação e caminho de saída. Requer PyMuPDF e, para OCR, rapidocr_onnxruntime. A especificação declara recortes e páginas OCR conferidas. O relatório é salvo ao lado do JSON. Confira o relatório com a fonte antes de marcar uma página como verificada. Exemplos estão em `resources/conversion/`.

## Entrega

Valide o JSON com o validador da PWA. Confira o resultado contra a fonte. Entregue o arquivo para download com resumo de modalidade, quantidade, estado e pendências. Não afirme que a importação foi testada sem abrir a PWA.
