# oplay-replays

**English** · [Português](README.pt-BR.md)

Chrome extension that exports PvP game replays from [oplaytcg.com](https://oplaytcg.com/) as JSON: the native replay plus the game state (hand and board) after every step. Domain vocabulary is in [GLOSSARY.md](GLOSSARY.md) and design decisions in [docs/adr/](docs/adr/) (both in Portuguese).

## Install from a release

1. Download `oplay-replays-vX.Y.Z.zip` from the [latest release](https://github.com/flaviold/oplay-replays/releases/latest).
2. Unzip it into a permanent folder (for example `~/Extensions/oplay-replays`). Chrome loads the extension from that folder: if it is deleted or moved, the extension stops working.
3. Open `chrome://extensions` and turn on **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the unzipped folder, the one that contains `manifest.json`.
5. Reload any oplaytcg tabs that were already open.
6. Optional: pin the icon to the toolbar from the extensions menu (puzzle-piece icon).

**Updating to a new version:** download the new zip, replace the contents of the same folder, and click the extension's reload button in `chrome://extensions`. Reusing the same folder keeps the installed extension; a different folder creates a separate installation.

## Install from source (development)

```sh
npm install
npm run build        # compiles src/ into extension/js/
```

Then follow steps 3 to 5 above, selecting the `extension/` folder.

After changing the code: run `npm run build` and click the extension's reload button in `chrome://extensions`.

## Usage

1. Open a replay on oplaytcg (`/play/replay/<id>`).
2. Click the extension icon, choose whether to include the opponent's hidden information ("Incluir informação oculta do adversário"), and click **Baixar replay (JSON)** (download replay).

The download keeps going even if the popup is closed.

## File format

```jsonc
{
  "format": "oplay-replays/1",
  "exportedAt": "2026-12-11T20:00:00.000Z",
  "matchId": "…",
  "playerNames": ["…", "…"],
  "viewSeat": 0,                      // seat of whoever exported; the opponent is the other one
  "includesOpponentHiddenInfo": true, // false: the opponent's hand, life and deck become "hidden" in the states
  "versions": {
    "recorded": { "engine": "…", "cardRules": "…" }, // version the game was played on
    "simulator": "…",                                 // version that recomputed the states
    "compatible": false                               // false: the states may diverge from the original game
  },
  "record": { },     // raw native replay: seed, decks, actions (intents), result…
  "replayInfo": { }, // events of each step (steps), turn of each step (turnOf), cards (insts)
  "states": [ ]      // state after each step; states[0] is the initial one. Null/empty fields are omitted
}
```

Hiding the opponent's hidden information is cosmetic: `record` is enough to reconstruct it (see [ADR 0001](docs/adr/0001-informacao-oculta-cosmetica.md)).

## Development

```sh
npm test            # unit tests (node --test)
npm run typecheck   # type-check, tests included
npm run watch       # recompile on save
sh scripts/icons.sh # regenerate the icons (requires ImageMagick)
```

Everything that depends on the site's internal channels lives in `src/extractor.ts` ([ADR 0002](docs/adr/0002-fonte-de-dados-interna.md)): when oplaytcg changes, that is the file to update.

## Release

1. Bump `version` in `extension/manifest.json` and in `package.json` (they must match).
2. Commit, then create and push the tag:
   ```sh
   git tag v0.2.0
   git push origin v0.2.0
   ```

The [`release.yml`](.github/workflows/release.yml) workflow runs the tests, type-check and build, and publishes `oplay-replays-v0.2.0.zip` as a GitHub Release. It fails if the tag doesn't match the version in both files. To install the zip, see [Install from a release](#install-from-a-release).
