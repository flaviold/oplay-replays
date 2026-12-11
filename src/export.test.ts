import { test } from "node:test";
import assert from "node:assert/strict";
import { buildExport, compactView, exportFileName, hideOpponentHiddenInfo } from "./export.ts";
import type { CardInstance, ReplayInfo, ReplayPage, ReplayRecord, View } from "./types.ts";

const card = (id: string, owner: number, zone: string, code = "OP01-001"): CardInstance => ({
  instanceId: id, code, owner, zone, attachedDon: [], powerModifiers: [], enteredTurn: null, orientation: "active",
});

function sampleView(): View {
  return {
    turnNumber: 3,
    battle: null,
    pendingEffect: null,
    effectQueue: [],
    deckRelabel: { next: [50, 50] },
    players: {
      "0": { hand: ["p0-c1"], life: ["p0-c2"], deck: ["p0-c3"], trash: [] },
      "1": { hand: ["p1-c1"], life: ["p1-c2"], deck: ["p1-c9", "p1-c10", "p1-c3"], trash: [] },
    },
    instances: {
      "p0-c1": card("p0-c1", 0, "hand", "OP15-058"),
      "p0-c2": card("p0-c2", 0, "life"),
      "p0-c3": card("p0-c3", 0, "deck"),
      "p1-c1": card("p1-c1", 1, "hand", "OP18-060"),
      "p1-c2": card("p1-c2", 1, "life"),
      "p1-c3": card("p1-c3", 1, "deck"),
      "p1-c9": card("p1-c9", 1, "deck"),
      "p1-c10": card("p1-c10", 1, "deck"),
      "p1-c4": card("p1-c4", 1, "character", "OP18-065"),
    },
  };
}

test("hideOpponentHiddenInfo esconde mão, vida e deck só do adversário", () => {
  const v = hideOpponentHiddenInfo(sampleView(), 0);
  assert.equal(v.instances["p1-c1"]!.code, "hidden");
  assert.equal(v.instances["p1-c2"]!.code, "hidden");
  assert.equal(v.instances["p1-c3"]!.code, "hidden");
  assert.equal(v.instances["p1-c4"]!.code, "OP18-065", "campo continua visível");
  assert.equal(v.instances["p0-c1"]!.code, "OP15-058", "a própria mão continua visível");
});

test("hideOpponentHiddenInfo apaga a ordem do deck do adversário", () => {
  const v = hideOpponentHiddenInfo(sampleView(), 0);
  assert.deepEqual(v.players["1"]!.deck, ["p1-c10", "p1-c3", "p1-c9"]);
  assert.deepEqual(v.players["0"]!.deck, ["p0-c3"]);
});

test("hideOpponentHiddenInfo respeita o assento de quem assiste", () => {
  const v = hideOpponentHiddenInfo(sampleView(), 1);
  assert.equal(v.instances["p0-c1"]!.code, "hidden");
  assert.equal(v.instances["p1-c1"]!.code, "OP18-060");
});

test("hideOpponentHiddenInfo não altera o Estado original", () => {
  const original = sampleView();
  hideOpponentHiddenInfo(original, 0);
  assert.equal(original.instances["p1-c1"]!.code, "OP18-060");
  assert.deepEqual(original.players["1"]!.deck, ["p1-c9", "p1-c10", "p1-c3"]);
});

test("compactView remove campos vazios mas preserva zonas vazias", () => {
  const v = compactView(sampleView());
  assert.ok(!("battle" in v) && !("pendingEffect" in v) && !("effectQueue" in v));
  assert.equal(v.turnNumber, 3);
  assert.deepEqual(v.deckRelabel, { next: [50, 50] });
  assert.deepEqual(v.players["0"]!.trash, [], "zona vazia é informação");
  assert.deepEqual(v.instances["p0-c1"], { instanceId: "p0-c1", code: "OP15-058", owner: 0, zone: "hand", orientation: "active" });
});

const record: ReplayRecord = {
  seed: 1, intents: [], version: { engine: "0.3.423", cardRules: "0.393.0" },
  decks: { "0": { leader: "OP15-058", deck: [] }, "1": { leader: "OP18-060", deck: [] } },
};
const page: ReplayPage = {
  matchId: "66cf54e0-695a-4c32-a8c2-848140d64b3a", playerNames: ["A", "B"], viewSeat: 0, record,
  access: { wsUrl: "wss://x", ticket: { secret: 1 }, sig: "sig" },
};
const info: ReplayInfo = { pack: { total: 1, turnOf: [1], steps: [], insts: {} }, compatible: false, ver: "0.3.430::0.400.0::c47" };

test("buildExport monta o envelope sem credenciais", () => {
  const out = buildExport({ page, info, states: [sampleView()], includeOpponentHiddenInfo: true, exportedAt: new Date("2026-12-11T12:00:00Z") });
  assert.equal(out.format, "oplay-replays/1");
  assert.equal(out.exportedAt, "2026-12-11T12:00:00.000Z");
  assert.deepEqual(out.versions, { recorded: record.version, simulator: info.ver, compatible: false });
  assert.equal(out.record, record);
  assert.equal(out.states[0]!.instances["p1-c1"]!.code, "OP18-060");
  const json = JSON.stringify(out);
  assert.ok(!json.includes("secret") && !json.includes("wss://x") && !json.includes('"sig"'));
});

test("buildExport sem informação oculta esconde só nos Estados", () => {
  const out = buildExport({ page, info, states: [sampleView()], includeOpponentHiddenInfo: false, exportedAt: new Date() });
  assert.equal(out.includesOpponentHiddenInfo, false);
  assert.equal(out.states[0]!.instances["p1-c1"]!.code, "hidden");
  assert.equal(out.record, record, "o Replay nativo fica intacto (ADR 0001)");
});

test("exportFileName segue oplay-<data>-<líder0>-vs-<líder1>-<id>", () => {
  assert.equal(exportFileName(record, page.matchId, new Date(2026, 11, 1)), "oplay-2026-12-01-OP15-058-vs-OP18-060-66cf54e0.json");
});
