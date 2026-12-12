# oplay-replays

[English](README.md) · **Português**

Extensão de Chrome que exporta, em JSON, os replays de Jogos PvP do [oplaytcg.com](https://oplaytcg.com/): o Replay nativo e o Estado (mão e tabuleiro) após cada Passo. Vocabulário em [GLOSSARY.md](GLOSSARY.md), decisões em [docs/adr/](docs/adr/).

## Instalar a partir de uma release

1. Baixe o `oplay-replays-vX.Y.Z.zip` da [última release](https://github.com/flaviold/oplay-replays/releases/latest).
2. Descompacte numa pasta permanente (por exemplo `~/Extensões/oplay-replays`). O Chrome carrega a extensão dessa pasta: se ela for apagada ou movida, a extensão para de funcionar.
3. Abra `chrome://extensions` e ative o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e selecione a pasta descompactada, a que contém o `manifest.json`.
5. Recarregue as abas do oplaytcg que já estavam abertas.
6. Opcional: fixe o ícone na barra pelo menu de extensões (ícone de quebra-cabeça).

**Atualizar para uma versão nova:** baixe o zip novo, substitua o conteúdo da mesma pasta e clique no botão de recarregar da extensão em `chrome://extensions`. Usar a mesma pasta preserva a extensão instalada; uma pasta diferente cria uma instalação separada.

## Instalar a partir do código (desenvolvimento)

```sh
npm install
npm run build        # compila src/ para extension/js/
```

Depois, siga os passos 3 a 5 acima selecionando a pasta `extension/`.

Depois de mudar o código: `npm run build` e o botão de recarregar da extensão em `chrome://extensions`.

## Usar

1. Abra um replay no oplaytcg (`/play/replay/<id>`).
2. Clique no ícone da extensão, escolha se inclui a informação oculta do adversário e clique em **Baixar replay (JSON)**.

O download continua mesmo se o popup for fechado.

## Formato do arquivo

```jsonc
{
  "format": "oplay-replays/1",
  "exportedAt": "2026-12-11T20:00:00.000Z",
  "matchId": "…",
  "playerNames": ["…", "…"],
  "viewSeat": 0,                      // assento de quem exportou; o adversário é o outro
  "includesOpponentHiddenInfo": true, // false: mão, vida e deck do adversário viram "hidden" nos Estados
  "versions": {
    "recorded": { "engine": "…", "cardRules": "…" }, // versão em que o Jogo foi disputado
    "simulator": "…",                                 // versão que recalculou os Estados
    "compatible": false                               // false: os Estados podem divergir do Jogo original
  },
  "record": { },     // Replay nativo cru: seed, decks, Ações (intents), resultado…
  "replayInfo": { }, // eventos de cada Passo (steps), turno de cada Passo (turnOf), cartas (insts)
  "states": [ ]      // Estado após cada Passo; states[0] é o inicial. Campos nulos/vazios são omitidos
}
```

A opção de omitir a informação oculta é cosmética: o `record` permite reconstruí-la (ver [ADR 0001](docs/adr/0001-informacao-oculta-cosmetica.md)).

## Desenvolvimento

```sh
npm test            # testes unitários (node --test)
npm run typecheck   # tipos, incluindo os testes
npm run watch       # recompila ao salvar
sh scripts/icons.sh # regera os ícones (requer ImageMagick)
```

Todo o conhecimento sobre os canais internos do site fica em `src/extractor.ts` ([ADR 0002](docs/adr/0002-fonte-de-dados-interna.md)): quando o oplaytcg mudar, é ali que se mexe.

## Release

1. Atualize `version` em `extension/manifest.json` e em `package.json` (precisam ser iguais).
2. Commite, crie a tag e envie:
   ```sh
   git tag v0.2.0
   git push origin v0.2.0
   ```

O workflow [`release.yml`](.github/workflows/release.yml) roda testes, typecheck e build, e publica `oplay-replays-v0.2.0.zip` numa GitHub Release. Ele falha se a tag não bater com a versão dos dois arquivos. Para instalar o zip, veja [Instalar a partir de uma release](#instalar-a-partir-de-uma-release).
