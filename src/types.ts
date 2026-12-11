// Formatos do simulador (observados, não documentados: ver docs/adr/0002)
// e o formato do arquivo exportado.

export type Seat = 0 | 1;

/** Replay nativo, exatamente como o simulador o guarda. */
export interface ReplayRecord {
  seed: number;
  decks: Record<string, { leader: string; deck: string[] }>;
  intents: unknown[];
  version: { engine: string; cardRules: string };
  result?: unknown;
  [key: string]: unknown;
}

/** O que a página /play/replay/<id> entrega. */
export interface ReplayPage {
  matchId: string;
  playerNames: unknown;
  viewSeat: Seat;
  record: ReplayRecord;
  /** Credenciais temporárias da reprodução. Nunca vão para o arquivo. */
  access: { wsUrl: string; ticket: unknown; sig: unknown };
}

/** Resposta `replayInfo` do WebSocket de reprodução. */
export interface ReplayInfo {
  pack: {
    total: number;
    turnOf: number[];
    steps: unknown[];
    insts: Record<string, unknown>;
    [key: string]: unknown;
  };
  compatible: boolean;
  ver: string;
}

export interface CardInstance {
  code: string;
  owner: number;
  zone: string;
  [key: string]: unknown;
}

export interface PlayerView {
  hand: string[];
  life: string[];
  deck: string[];
  [key: string]: unknown;
}

/** Estado do Jogo num Passo, no formato do servidor. */
export interface View {
  players: Record<string, PlayerView>;
  instances: Record<string, CardInstance>;
  [key: string]: unknown;
}

export const EXPORT_FORMAT = "oplay-replays/1";

/** Arquivo gerado pela Exportação. */
export interface ReplayExport {
  format: typeof EXPORT_FORMAT;
  exportedAt: string;
  matchId: string;
  playerNames: unknown;
  viewSeat: Seat;
  includesOpponentHiddenInfo: boolean;
  versions: {
    /** Versão do simulador em que o Jogo foi disputado. */
    recorded: ReplayRecord["version"];
    /** Versão do simulador que recalculou os Estados. */
    simulator: string;
    /** false: os Estados podem divergir do Jogo original. */
    compatible: boolean;
  };
  record: ReplayRecord;
  /** `replayInfo.pack` cru: eventos por Passo, turno de cada Passo, cartas. */
  replayInfo: ReplayInfo["pack"];
  /** Estado após cada Passo; states[0] é o Estado inicial. */
  states: View[];
}
