import { test } from "node:test";
import assert from "node:assert/strict";
import { isReplayPath, parseReplayPage } from "./extractor.ts";

const record = { seed: 42, decks: { "0": { leader: "OP15-058", deck: [] }, "1": { leader: "OP18-060", deck: [] } }, intents: [], version: { engine: "e", cardRules: "r" } };

// Forma observada: a linha 15 tem o elemento do player; outras props referenciam valores dela.
const payload = [
  '0:["$","$L1",null,{}]',
  '1:I[897367,["/_next/static/chunks/a.js"],"default"]',
  '2:T12,texto qualquer',
  "15:" + JSON.stringify(["$", "$L36", null, {
    net: { ticket: { userId: "u", source: "match", id: "match-id", record, exp: 1 }, sig: "SIG", wsUrl: "wss://coliseum.oplaytcg.com/cpu/" },
    record: "$15:props:net:ticket:record",
    matchId: "match-id",
    playerNames: ["$$dollar", "Bob"],
    viewSeat: 1,
  }]),
].join("\n");

test("parseReplayPage extrai o Replay nativo e o acesso de reprodução", () => {
  const page = parseReplayPage(payload);
  assert.equal(page.matchId, "match-id");
  assert.equal(page.viewSeat, 1);
  assert.deepEqual(page.record, record);
  assert.deepEqual(page.playerNames, ["$dollar", "Bob"]);
  assert.equal(page.access.wsUrl, "wss://coliseum.oplaytcg.com/cpu/");
  assert.equal(page.access.sig, "SIG");
});

test("parseReplayPage resolve props que são referências a outras linhas", () => {
  const p = payload.replace('"viewSeat":1', '"viewSeat":"$21:seat"') + '\n21:{"seat":0}';
  assert.equal(parseReplayPage(p).viewSeat, 0);
});

test("parseReplayPage rejeita viewSeat inválido", () => {
  assert.throws(() => parseReplayPage(payload.replace('"viewSeat":1', '"viewSeat":7')), /viewSeat/);
});

test("parseReplayPage falha com mensagem clara quando não há replay", () => {
  assert.throws(() => parseReplayPage('0:["$","div",null,{}]'), /Replay não encontrado/);
});

test("isReplayPath reconhece só páginas de replay", () => {
  assert.ok(isReplayPath("/play/replay/66cf54e0-695a-4c32-a8c2-848140d64b3a"));
  assert.ok(!isReplayPath("/play"));
  assert.ok(!isReplayPath("/play/replay/"));
});
