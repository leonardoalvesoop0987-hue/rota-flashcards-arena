# Roadmap incremental

Começar por Contabilidade Pública no Atlas da Aurora, com o baralho de demonstração e os personagens, guardiões e cenários existentes. A expansão segue para os demais territórios e biomas do próprio Aurora.

| Fase | Escopo e dependência | Saída objetiva | Custo inicial |
|---|---|---|---|
| 0. Base e direção | Auditoria, captura, contrato de entrada e dados, inventário e conceito do Vale. Conservar as fichas e poses existentes. | Plano revisado, guia de nomes, hashes protegidos, medidas de partida e dados de teste. | 2–4 dias de revisão e design após a auditoria. |
| 1. Entrada direta e projeção | Reaproveitar roteamento e fila. CTA na Home, continuidade, caso vazio e resumo de campanha derivado. | Aceites A1–A3, A8 e A9 no Aurora. Comparação da agenda e dos recibos com a base. | 4–7 dias de engenharia e QA. |
| 2. Fatia Aurora | Cidade com dois prédios reais, um território, câmera, prévia, sessão, recibo, resultado e retorno visual ao mapa. | Playthrough em modo local e offline, aceites A1–A8 + A10. Preservação de hash, inventário e rotas. | 8–12 dias de engenharia/design e 3–5 dias de arte ambiental. |
| 3. Expansão pelo Aurora | Completar os seis destinos do Vale e levar a jornada a outros terrenos do Aurora, com cenário e efeitos de cada bioma. | A4–A12 nos territórios incluídos, teste de retomar sessões antigas e preservar a arte aprovada. | Estimar após o piloto. |
| 4. Expansão de campanha e complementos | Mais territórios e missões, mais reenquadramentos do elenco existente, ambientação, inventário e complementos acessíveis. | Inclusão por dados sem cópia de fluxo; estabilidade da PWA offline; critérios de custo mantidos. | Estimar após medir uma produção real de personagem e território. |

Estimativas são dias de dedicação aproximados, condicionadas a disponibilidade de direção de arte, aparelho real e tempo de aprovação. Inventário de produção distingue proposta, aprovada e distribuída. A fatia fecha por jornada real, sem exigir todos os cenários e personagens na primeira fase.

### Priorização

Escala qualitativa B/M/A para baixo, médio e alto. Custo relativo agrupa tempo de engenharia, arte e QA dentro da proposta.

| Proposta | Visual | Aprendizagem | Imersão | Complexidade | Dependência | Custo | Prioridade | Risco de regressão |
|---|---|---|---|---|---|---|---|---|
| Home em dois toques, fila e retomada | M | A | M | M | Sessão e roteamento | M | P0 | A, retomada e troca de escopo |
| Projeção de memória e progresso | M | A | A | A | Learning, Atlas, vínculos, IDs | M | P0 | A, domínio divergente |
| HUD do estudo e resultado | A | A | A | M | Grade, conteúdo longo, preferências | M | P1 | A, leitura e foco |
| Cidade clicável e fallback em lista | A | M | A | M | Rotas atuais, overlays e assets | M | P1 | M, hit targets |
| Câmera, trilhas e painel de missão | A | M | A | A | Cena e projeção | A | P1 | M, toque e teclado |
| Recompensa automática e mapa reativo | A | M | A | A | Recibos, atomicidade, calendário | M | P1 | A, duplicação |
| Apresentação do elenco Aurora | A | B | A | M | Poses protegidas e enquadramento | M | P2 | M, IDs e snapshots |
| Camadas ambientais e áudio | A | B | A | M | Budget, movimento reduzido, cache | M | P2 | M, consumo e latência |
| Cache de poses e proteção Aurora | M | A | M | A | SW, manifestos, upgrade e quota | M | P0 | A, offline e sessão |
| Expansão de economia e desafios | M | B | A | M | Piloto aceito, equivalência de recibos | M | P3 | M, efeito em nota e agenda |

Quando uma etapa reprovar, localizar a regressão e rodar a suíte relacionada junto com o percurso curto na aplicação. Uma mudança apenas de cena não exige repetir importação de lote e backup grande, salvo dependência de cache ou armazenamento. Reavaliar mudanças em nota ou memória com fixtures de antes/depois. Nenhuma etapa de publicação precede o aceite do plano e autorização específica.

[Ver a sequência visual da fatia piloto](evidencias/conceito-fatia.jpg). Os números da prancha são exemplos de composição. Os valores reais virão do histórico e dos recibos existentes.
