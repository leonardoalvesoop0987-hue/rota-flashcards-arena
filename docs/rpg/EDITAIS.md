# Editais e simulados

Em Concursos, cadastre o concurso e selecione os baralhos. A sugestão pelos baralhos preenche disciplina, módulo e tópico. O editor aceita um arquivo JSON ou CSV, ou texto colado. Mantenha os tópicos sem material no edital para que contribuam com zero para a prontidão.

O JSON é uma lista de objetos com os campos subject, module, topic, weight e deckId. O CSV aceita os cabeçalhos disciplina, modulo, topico, peso e baralho. O campo baralho contém o ID do baralho. Sem esse ID, a associação compara disciplina, módulo e tópico.

Exemplo de estrutura CSV

```csv
disciplina;modulo;topico;peso;baralho
Disciplina A;Módulo 1;Tópico 1;2;id-do-baralho
Disciplina A;Módulo 1;Tópico 2;1;
```

A cobertura mostra os tópicos com material. A prontidão pondera a evidência de domínio pelos pesos dos tópicos. No simulado, o desconto por erro é aplicado ao peso da questão. Questões em branco valem zero. A correção aparece após a entrega e pode ser consultada por questão.
