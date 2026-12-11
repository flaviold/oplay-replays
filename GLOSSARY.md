# OPlay Replays

Extensão de Chrome para exportar, como arquivo, os replays de jogos disputados no simulador de One Piece TCG (oplaytcg.com).

## Language

### Disputa

**Jogo**:
Uma disputa entre dois jogadores, do setup até um líder ser derrotado (ou desistência).
_Avoid_: Game, partida (quando se refere a um único jogo)

**Jogo PvP**:
Um Jogo entre duas pessoas. Só ele tem Replay nativo.
_Avoid_: Jogo online, ranked

**Jogo contra IA**:
Um Jogo entre uma pessoa e o oponente controlado pelo simulador. Não tem Replay nativo.
_Avoid_: Jogo solo, CPU, bot

**Partida**:
Um conjunto de Jogos contra o mesmo oponente (ex.: melhor de 3).
_Avoid_: Match, série

### Replay

**Replay**:
O registro reproduzível de exatamente um Jogo, contendo as informações dos dois jogadores.
_Avoid_: Gravação, histórico

**Replay nativo**:
O Replay no formato que o próprio simulador guarda: os decks dos dois jogadores, a semente de aleatoriedade e a sequência ordenada de Ações, a partir das quais o simulador reconstrói o Jogo.
_Avoid_: Replay original, replay do site, record

**Ação**:
Uma decisão de um jogador num Jogo (jogar uma carta, atacar, encerrar o turno, escolher alvos…).
_Avoid_: Intent, jogada, movimento

**Passo**:
A unidade de avanço de um Replay: uma Ação e todas as suas consequências.
_Avoid_: Step, frame, jogada

**Estado**:
A situação completa do Jogo depois de um Passo: zonas de cada jogador (mão, campo, vida, deck, lixo, DON) e as cartas em cada uma.
_Avoid_: Snapshot, view, board

**Informação oculta**:
Cartas que um jogador não poderia ver durante o Jogo: a mão, a vida e a ordem do deck do adversário.
_Avoid_: Cartas escondidas, hidden

**Exportação**:
Um Replay retirado do simulador e salvo como arquivo pelo usuário.
_Avoid_: Download, backup
