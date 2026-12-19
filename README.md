# Rota Flashcards · Arena

O RPG da Arena se passa no Atlas da Aurora. Perfis e backups de Código Fiscal e Operação Rota abrem no Aurora, com baralhos, histórico, preferências acadêmicas, recompensas e sessões preservados. Consulte o [plano atual](docs/rpg/PLANO.md#reestruturação-do-atlas-da-aurora).

PWA estática para estudar baralhos de flashcards. O app usa IndexedDB no navegador com fallback para localStorage. Baralhos, respostas, XP e histórico permanecem no aparelho. O service worker guarda somente os arquivos do aplicativo. O app não usa Supabase, servidor de dados ou login.

No **Mapa**, escolha Prática intercalada, Simulados, Mini simulados ou Flashcards. Cada destino abre sua lista de estudo. O atalho **Estudos** oferece os mesmos métodos. Em **Ajustes → Gerenciar atividades**, importe lotes de JSONs, edite, ordene, arquive ou exporte materiais. Consulte [Atividades](docs/ATIVIDADES.md) e [Contratos e operação](docs/rpg/CONTRATOS-E-OPERACAO.md).

O guia de [operação após a reauditoria](docs/OPERACAO-REAUDITORIA.md) descreve backups, conversão e Preview. A [matriz de execução](docs/MATRIZ-REAUDITORIA.md) registra testes e pendências por ID.

## Rodar e publicar

Execute `npm run build` e `npm test`. O build gera `dist/` sem dependências externas. Abra a pasta por um servidor HTTP em localhost para desenvolver. Para instalar em um celular, sirva a pasta por HTTPS. O arquivo `vercel.json` já indica o comando de build e a pasta de saída para a Vercel.

## Instalar e importar progresso

- Android. Abra o endereço no Chrome e escolha Instalar app no menu.
- iPhone. Abra o endereço no Safari, toque em Compartilhar, selecione Adicionar à Tela de Início e habilite Abrir como App da Web se disponível.
- Para usar offline, aguarde o aviso de disponibilidade dentro de Instalar no celular na primeira visita com internet.
- Para migrar do HTML local ou de outro aparelho, exporte o backup na versão anterior e restaure em Ajustes e dados na PWA. Os dados são independentes por navegador, aparelho e endereço.
