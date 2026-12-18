# Fechamento residual do Atlas da Aurora

Base `d6f8ef657d700a901900c3373f34f4367b15122b`. A medição da versão corrigida identifica o HTML pelo SHA-256 `2ba32b6fde69c9714d8de11ce8fa9b078136f422dec3fcbf43e0d011fba3eae4`. Build Preview `8acd8e24b894fe0d`.

## Verificação funcional

| Frente | Resultado |
|---|---|
| R01 | Recuperação usa evidência da tentativa elegível, com dia lógico, identidade e edição. Sinais antigos continuam no histórico e não autorizam novos pagamentos. A missão semanal passou a chamar-se Acertos distintos na semana e informa a meta de dez cartões. Testes cobrem erros após recuperação antiga, cópias, edição, repetição e restauração. |
| R02 | O mapa ampliado contém o foco, fecha com Escape e devolve o foco ao controle de abertura. O diálogo de destino recebe Escape primeiro. A navegação de volta conserva o marcador e o enquadramento. [Captura de teclado](evidencias/residual-camera-teclado.jpg). |
| R03 | A continuação conserva disciplina, tópico, edital e filtro de revisão presentes no contexto. O histórico do recorte evita repetir cartões já percorridos na sequência. Ao esgotar o recorte, a fila geral e o retorno à cidade ficam disponíveis por ações explícitas. Sessão ativa tem prioridade. |
| R04 | Preparo completo e retomada offline passaram em Chromium. Falha 404 e falta de quota produziram 27/28 arquivos preparados, mensagem de preparação parcial e retomada da resposta offline. Atualização do worker com duas abas preservou a sessão. |

Suíte Node e smokes executados em sequência. A jornada de Contabilidade Pública e Direito, a câmera em quatro tamanhos, movimento reduzido, seis destinos e retorno ao marcador passaram. Duas abas concluíram a mesma recuperação com um único recibo de 20 moedas. Os testes usam perfis descartáveis. [Suíte](evidencias/residual-suite.txt), [navegador](evidencias/residual-navegador.txt), [duas abas](evidencias/residual-duas-abas.txt) e [offline](evidencias/residual-offline.txt).

## Medições

Chromium/Edge 159.0.4402.55 em Windows, 390 × 844, DPR 1. Cinco rodadas por versão, 150 ms de latência e 200 kB/s. O worker foi bloqueado nessa medição para observar os corpos HTTP frios e aquecidos. O teste offline usa o worker real. A base foi montada em memória a partir do Git. O ensaio de gravação usou um perfil novo com um baralho sintético de 1.000 cartões.

| Métrica | Base | Corrigida |
|---|---:|---:|
| Shell frio, mediana | 1.959 ms | 1.930 ms |
| Shell aquecido, mediana | 517 ms | 438 ms |
| Primeira cena fria, mediana | 773.552 bytes | 828.104 bytes |
| Cena aquecida, mediana | 0 bytes | 0 bytes |
| Quadro durante arraste, p95 | 34,1 ms | 33,7 ms |
| Avanço após gravação, p95 | 85,6 ms | 324,9 ms |
| Importação e gravação, 1.000 cartões | 442,19 ms | 249,18 ms |

O arraste de 20 segundos alterou a translação de 0 para 68,25 × 40 px com zoom 1,35× nas duas versões. As amostras de heap após dez trocas reais de rota oscilam sem crescimento contínuo visível. [Rastros de quadros e transferências](evidencias/residual-desempenho.json).

A primeira cena fria excedeu 450 KiB em ambas as versões. O p95 de quadros excedeu 32 ms no emulador. O avanço corrigido apresentou um pico de 324,9 ms. Uma sonda adicional com 40 respostas por versão, em rede local sem limitação, registrou p95 de 57,5 ms na base e 65,5 ms na versão corrigida. A diferença de 13,9% permanece acima da referência de 10%. A comparação tem variação de execução e não comprova a causa da diferença. [Amostras e tarefas longas](evidencias/residual-gravacao.json). Nenhuma arte foi alterada nesta entrega.

## Pendências

A12 permanece pendente de instalação, preparo parcial, retomada, atualização e medição em Android intermediário e Safari iOS físicos. A emulação local não substitui esses aparelhos. Os limites de transferência, quadros e regressão de gravação indicados acima ainda exigem acompanhamento.

## Reprodução

```text
npm test
python test/aurora_residual_smoke.py
python test/aurora_recovery_tabs.py
python test/aurora_finalizacao_smoke.py
python test/aurora_jornada_smoke.py
python test/aurora_offline_smoke.py
python test/aurora_offline_partial.py
python test/pwa_consolidation_smoke.py
python test/aurora_performance.py --output docs/rpg/upgrade/evidencias/residual-desempenho.json
python test/aurora_grade_profile.py
```

Os smokes que usam `ROTA_TEST_URL` pressupõem o build Preview servido em `127.0.0.1:8765`. Os scripts de desempenho e falhas parciais servem `dist/` em portas locais próprias.
