# Os dados do replay vêm de canais internos, não documentados, do simulador

O oplaytcg não tem uma API pública de replays. A extensão obtém os dados por dois canais internos, descobertos observando a página `/play/replay/<id>`:

1. **Payload RSC do Next.js**: refazer a requisição da página com o header `RSC: 1` devolve, entre outras props, o Replay nativo (`net.ticket.record`), o `ticket` assinado (`net.sig`), `wsUrl`, `playerNames` e `viewSeat`.
2. **WebSocket de reprodução** (`wsUrl`, hoje `wss://coliseum.oplaytcg.com/cpu/`): enviar `{t:"replay", ticket, sig}` devolve `welcome` e `replayInfo` (eventos por Passo e o mapa de cartas). Depois, cada `{t:"rp", step:N, reqId}` devolve o Estado daquele Passo, em visão completa dos dois jogadores.

Toda essa dependência fica isolada num único módulo extrator, para que uma mudança no site exija alterar só ele.

## Considered Options

- **Ler as props do componente React já montado**: depende ainda mais de detalhes internos (estrutura da árvore de componentes) e do estado da tela.
- **Interceptar as respostas durante o carregamento da página**: exige que a extensão rode antes do código do site e falha se a página já estiver aberta.

## Consequences

- Qualquer deploy do oplaytcg pode quebrar a extração sem aviso.
- O `ticket` expira (campo `exp`, algumas horas); a Exportação precisa obtê-lo de novo a cada uso, e ele nunca deve ir para o arquivo.
- Os Estados são **recalculados** pelo engine atual do servidor. Quando a versão gravada no Replay nativo difere (`compatible: false`), eles podem divergir do Jogo original; o Replay nativo em si continua fiel.
