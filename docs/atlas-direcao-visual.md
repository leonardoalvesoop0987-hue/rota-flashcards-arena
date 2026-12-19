# Direção visual do Atlas da Aurora

A moldura usa azul-ardósia, marfim e latão. Baskervville aparece nos títulos e na assinatura. Source Sans 3 atende aos controles e textos de leitura. As fontes locais incluem as licenças OFL e entram no cache da PWA.

## Comparação local

- [Mapa anterior](../artifacts/atlas-direcao-visual/antes-mapa-1440.png) e [mapa atual](../artifacts/atlas-direcao-visual/mapa-1440.png)
- [Lista anterior](../artifacts/atlas-direcao-visual/antes-lista.png) e [lista atual](../artifacts/atlas-direcao-visual/lista.png)
- [Mapa em 390 px](../artifacts/atlas-direcao-visual/mapa-390.png), [900 px](../artifacts/atlas-direcao-visual/mapa-900.png) e [320 px com texto ampliado](../artifacts/atlas-direcao-visual/mapa-320.png)
- [Perfil vazio](../artifacts/atlas-direcao-visual/vazio.png), [título longo](../artifacts/atlas-direcao-visual/titulo-longo.png) e [Ajustes](../artifacts/atlas-direcao-visual/ajustes.png)

As capturas ficam em `artifacts/atlas-direcao-visual`, diretório local ignorado pelo Git. O teste de comparação lê o SHA `67f3ea5` em memória, sem criar outro checkout.

## Verificação

Após o build local, sirva `dist` em `http://127.0.0.1:8765` e execute `python test/aurora_direction_baseline.py` e `python test/aurora_direction_visual.py`. Os scripts requerem Playwright e Edge. A variável `EDGE_PATH` permite indicar outro caminho para o navegador.

O teste visual verifica os quatro destinos, foco e alvos clicáveis, texto ampliado, retorno da sessão, link de nível e recarga offline com fontes locais. O Preview permanece sem publicação nesta etapa.
