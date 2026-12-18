# Finalização do Atlas da Aurora

Entrega na branch `rpg`, com publicação exclusiva no Preview. O endereço de produção permanece na branch `main`. Build local de Preview `6c2340192b04731e`.

## Alterações

| Etapa | Resultado |
|---|---|
| F01 | A fila escolhe a origem canônica após verificar edição e prazo. Revisão estrita inclui vencidos. Acertos antecipados preservam o prazo, inclusive com dificuldade alta. Erros podem aproximá-lo. |
| F02 | Cidade, território e campanha compartilham a projeção de domínio ativo. O histórico de conquista e a regra anterior de baús e combate permanecem separados. |
| F03 | Atividades em branco ou anuladas não cumprem a missão semanal. A entrega válida e a avaliação de cartões conciliam os recibos na própria gravação. A meta pessoal e os 20 cartões do prêmio diário são independentes. |
| F04 | A sessão guarda origem, territórios, edições e cobertura adicionada. Resultados mistos oferecem os destinos envolvidos. A recuperação verifica se o material ainda está disponível. |
| F05 | O Observatório abre a revisão de vencidos. A prévia de tópico oferece estudo e revisão conforme a fila. |
| F06 | Os rótulos têm espaço próprio e passam para uma disposição em fluxo quando necessário. A câmera preserva o enquadramento e o foco. A preferência de movimento do sistema e a visibilidade controlam os efeitos. |
| F07 | O preparo de personagem inclui retratos e poses disponíveis. O território prepara cenário e guardião. O worker confere os hashes e informa preparação parcial. |
| F08 | Foram acrescentados testes de dados, navegação, toque, abas, falha de gravação, retomada e preparo offline. |
| F09 | Os estados dos prédios respondem ao estudo e a trilha mostra a cobertura. O segundo território reutiliza a mesma cena e jornada. Os 283 arquivos protegidos passam pela verificação de hash. |

## Evidências de navegador

Chromium/Edge em máquina local, com perfis descartáveis. A jornada usa dois baralhos sintéticos, Contabilidade Pública e Direito. O teste visual usa também o baralho de demonstração.

- [Cidade em 1280 × 720](evidencias/finalizacao-cidade-1280.jpg)
- [Cidade em 390 × 844](evidencias/finalizacao-cidade-390.jpg)
- [Resposta revelada em 390 × 844](evidencias/finalizacao-estudo-390.jpg)
- [Resultado misto](evidencias/finalizacao-resultado-misto.jpg)
- [Retorno ao Vale](evidencias/finalizacao-retorno-vale.jpg)

Os testes cobrem 390 × 844, 1280 × 720, 1440 × 900 e 1920 × 1080, texto ampliado a 200%, foco por teclado e movimento reduzido. O toque emulado cobre 390 × 800 e 800 × 390. A atualização do worker foi testada com resposta revelada em outra aba.

## Desempenho e limites

O protocolo local está em `test/aurora_performance.py`. A emulação usa cinco rodadas, 1,6 Mbit/s e 150 ms de latência, com 20 segundos de gesto e dez trocas de mapa. O servidor local comprime HTML e JavaScript com gzip. Os resultados abaixo descrevem a máquina de teste.

| Medição emulada | Resultado |
|---|---|
| Entrada fria, cinco rodadas | Mediana 1.789 ms, p75 1.866 ms |
| Entrada aquecida, cinco rodadas | Mediana 69 ms |
| Avaliação até o próximo cartão, 15 amostras | p95 50,5 ms |
| Gesto de 20 segundos | p95 de quadro 18,5 ms |
| Memória JavaScript em dez trocas por rodada | 4,2 a 5,6 MB, com quedas durante a coleta |
| Transferência adicional observada na entrada da cena | 0 bytes nas cinco rodadas, com recursos atendidos pelo cache do worker |

Navegador Chromium/Edge 159.0.4402.55. A medição de avaliação usa o instante do clique até a alteração do cartão no DOM. A leitura de memória cobre o heap JavaScript e não a memória total do processo.

O preparo de Rota e Vale acrescentou 28 arquivos e 2.051.996 bytes ao cache de arte na amostra. A preparação parcial sem rede foi sinalizada e a sessão acadêmica continuou disponível.

**Pendentes para aceite físico A12** Android intermediário e Safari iOS em aparelho real, p75/p95 e memória no dispositivo, além da comparação de tempo entre cartões com a revisão de base sob o mesmo protocolo. A emulação local fornece uma amostra preliminar.
