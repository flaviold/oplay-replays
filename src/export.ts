// Montagem do arquivo exportado. Funções puras, sem acesso ao site.

import { EXPORT_FORMAT } from "./types.ts";
import type { CardInstance, ReplayExport, ReplayInfo, ReplayPage, ReplayRecord, Seat, View } from "./types.ts";

/** Zonas cujo conteúdo é Informação oculta para o adversário. */
const HIDDEN_ZONES = new Set(["hand", "life", "deck"]);
const HIDDEN_CODE = "hidden";

/**
 * Esconde a Informação oculta do adversário num Estado, como o servidor faz
 * durante o Jogo: o código das cartas vira "hidden" e a ordem do deck é
 * embaralhada por ordenação dos ids. Cosmético: ver docs/adr/0001.
 */
export function hideOpponentHiddenInfo(view: View, viewSeat: Seat): View {
  const opponent = viewSeat === 0 ? 1 : 0;
  const instances: Record<string, CardInstance> = {};
  for (const [id, inst] of Object.entries(view.instances)) {
    instances[id] = inst.owner === opponent && HIDDEN_ZONES.has(inst.zone) ? { ...inst, code: HIDDEN_CODE } : inst;
  }
  const players = { ...view.players };
  const opp = players[String(opponent)];
  if (opp) players[String(opponent)] = { ...opp, deck: [...opp.deck].sort() };
  return { ...view, players, instances };
}

const isEmpty = (v: unknown) =>
  v === null ||
  v === undefined ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).length === 0);

const dropEmpty = <T extends Record<string, unknown>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => !isEmpty(v))) as T;

/**
 * Remove campos nulos ou vazios do Estado (no nível do Estado e de cada carta).
 * As zonas dos jogadores ficam intactas, mesmo vazias.
 */
export function compactView(view: View): View {
  const instances: Record<string, CardInstance> = {};
  for (const [id, inst] of Object.entries(view.instances)) instances[id] = dropEmpty(inst);
  return { ...dropEmpty(view), players: view.players, instances };
}

export interface BuildExportInput {
  page: ReplayPage;
  info: ReplayInfo;
  states: View[];
  includeOpponentHiddenInfo: boolean;
  exportedAt: Date;
}

export function buildExport({ page, info, states, includeOpponentHiddenInfo, exportedAt }: BuildExportInput): ReplayExport {
  const prepare = (v: View) => compactView(includeOpponentHiddenInfo ? v : hideOpponentHiddenInfo(v, page.viewSeat));
  return {
    format: EXPORT_FORMAT,
    exportedAt: exportedAt.toISOString(),
    matchId: page.matchId,
    playerNames: page.playerNames,
    viewSeat: page.viewSeat,
    includesOpponentHiddenInfo: includeOpponentHiddenInfo,
    versions: { recorded: page.record.version, simulator: info.ver, compatible: info.compatible },
    record: page.record,
    replayInfo: info.pack,
    states: states.map(prepare),
  };
}

const safe = (s: string) => s.replace(/[^A-Za-z0-9-]+/g, "_");

/** oplay-<data>-<líder0>-vs-<líder1>-<matchId curto>.json */
export function exportFileName(record: ReplayRecord, matchId: string, date: Date): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const leader = (seat: string) => safe(record.decks[seat]?.leader ?? "desconhecido");
  return `oplay-${day}-${leader("0")}-vs-${leader("1")}-${safe(matchId.slice(0, 8))}.json`;
}
