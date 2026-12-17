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

## Conversão

Extraia texto nativo antes de OCR. Confira páginas, numeração, alternativas, gabaritos, textos-base e figuras com a fonte. Preserve ordem, grafia e espaços significativos. Use groupId para dependências e imagens originais embutidas em PNG, JPEG ou WebP com descrição alternativa. Registre páginas e divergências em relatório separado. Anule somente quando a fonte indicar. Sem gabarito inequívoco, use answerKey null, status draft e reviewIssues. Não complete trechos ilegíveis por suposição.

## Entrega

Valide o JSON com o validador da PWA. Confira o resultado contra a fonte. Entregue o arquivo para download com resumo de modalidade, quantidade, estado e pendências. Não afirme que a importação foi testada sem abrir a PWA.
