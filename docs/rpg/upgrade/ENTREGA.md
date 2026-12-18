# Verificação da entrega Aurora

## Base e escopo

- Branch de trabalho `rpg`. Referência inicial de produção `97c9763871664d0d306e64e69fe6b3ed66e135fa`.
- A distribuição contém apenas o Atlas da Aurora. Carreiras acadêmicas e restauração de perfis anteriores permanecem disponíveis.
- O build local final gerou o identificador de cache `6e597857e49cf454`. O build local em modo Preview gerou `d5720b13ff7a63aa`.

## Resultados

| Verificação | Evidência |
|---|---|
| Build e testes | `npm run build`, `npm test`: 70 testes aprovados. `git diff --check` sem erros. |
| Entrada e estudo | Chrome em 390 × 750 e 390 × 844, início por demonstração, retomada, respostas, dificuldade e resultado de 20 cartões. Seleção de missão e confirmação de troca de sessão verificadas. |
| Cidade e mapa | Inspeção visual em 390 × 844 e 1440 × 900. Destinos, prévia de missão, retorno e controles de câmera verificados. [Cidade](evidencias/aurora-cidade-22cf.jpg) e [estudo](evidencias/aurora-estudo-22cf.jpg) usam o baralho de demonstração na versão local anterior ao ajuste de cache. |
| Dados | Testes automatizados de restauração v1/v2, perfis legados, sessão pendente, agenda, recibos e crédito único após vinte cartões distintos. |
| PWA | Chrome com rede desativada após instalação do worker. Abertura, resposta, avaliação e avanço confirmados. As quatro formas de Lume foram preparadas e reabertas offline. |
| Arte | SHA-256 dos 283 arquivos protegidos conferidos pelo teste do inventário. |
| Cache inicial | 29 arquivos, 1.490.919 bytes no build Preview com gzip individual, aproximadamente 1,42 MiB. Artes adicionais entram no cache ao serem abertas ou preparadas. |

## Verificações pendentes

O teste em Android físico de referência e em Safari iOS permanece pendente. Não há medição de p75/p95 ou de quadros em aparelho real. As capturas de navegador não substituem essa medição. A aprovação visual do piloto e a produção adicional de arte ambiental dependem dessa etapa.
