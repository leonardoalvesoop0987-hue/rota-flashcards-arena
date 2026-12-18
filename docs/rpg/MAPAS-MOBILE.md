# Mapas verticais

Fiscal e Operação Rota têm arte vertical 2:3 para o mapa central e os seis mapas de território. Em celulares na vertical, os marcos usam posições próprias e controles horizontais com área mínima de 44 px. A versão horizontal continua disponível em telas largas e no modo paisagem. Aurora mantém seus mapas atuais.

Os arquivos finais ficam em `assets/universes/<universo>/maps/`. As fontes geradas ficam em `sources/`, fora da distribuição. O manifesto registra dimensões, hash e região de origem. Os mapas móveis fazem parte dos pacotes offline de cada universo.

## Geração

As imagens foram geradas com a ferramenta integrada de geração de imagens, a partir dos mapas horizontais existentes. O conjunto de instruções foi o seguinte:

1. Fiscal central: recompor a ilha brasileira em 2:3, com arquitetura cívica de Brasília, água azul, montanhas, vegetação tropical, detalhes dourados e estrada vertical conectando prédios distintos.
2. Operação central: recompor a cidade costeira brasileira em 2:3, com sede cívica, posto policial, bairros, praça, centro administrativo, porto e biblioteca ligados por uma estrada.
3. Territórios: gerar folhas 2 × 2 de mapas verticais independentes, seguindo a arquitetura e a paisagem de cada referência. Reservar posições para sete marcos, com prédios acima dos rótulos, e manter o caminho conectado.

As instruções pediram arte 3D isométrica, sem texto, botões, ícones, marcas ou bordas. O script `scripts/prepare-mobile-maps.py` recebe os cinco arquivos gerados e prepara as imagens WebP e os manifestos.

## Verificação

Execute `npm test` e `npm run build`. Para verificar a interface com Chromium e Playwright instalados, execute `python test/mobile_maps_smoke.py`. A verificação cobre 360, 390 e 430 px, os sete destinos e a imagem horizontal em desktop.
