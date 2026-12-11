# A opção de omitir a Informação oculta do adversário é cosmética

A Exportação tem uma opção (marcada por padrão) para incluir ou não a Informação oculta do adversário (mão, vida e ordem do deck). Quando desmarcada, essa informação é escondida **apenas nos Estados**; o Replay nativo segue intacto no arquivo. O objetivo da opção é permitir rever o Jogo pela perspectiva de quem jogou (estudo, sem spoiler), não proteger a privacidade do adversário.

## Considered Options

- **Privacidade real**: remover também do arquivo o deck do adversário, a semente de aleatoriedade e as cartas dele nunca reveladas. Rejeitada porque o Replay nativo deixa de ser válido: ele é exatamente decks + semente + Ações, e sem qualquer um desses o simulador não consegue reconstruir o Jogo.

## Consequences

Quem tiver o arquivo e um engine compatível consegue reconstruir toda a Informação oculta a partir do Replay nativo, mesmo com a opção desmarcada. Não "conserte" isso removendo dados do Replay nativo: essa troca foi feita de propósito.
