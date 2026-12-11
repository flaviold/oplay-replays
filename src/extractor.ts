// Único módulo que conhece os canais internos do oplaytcg (docs/adr/0002).
// Quando o site mudar, é aqui que se mexe.

import type { ReplayInfo, ReplayPage, ReplayRecord, Seat, View } from "./types.ts";

const REPLAY_PATH = /^\/play\/replay\/[^/]+\/?$/;

export function isReplayPath(pathname: string): boolean {
  return REPLAY_PATH.test(pathname);
}

// ---------------------------------------------------------------------------
// Payload RSC da página de replay
// ---------------------------------------------------------------------------

/** Busca a página de replay como payload RSC (mesma sessão do usuário). */
export async function fetchReplayPage(pathname: string): Promise<ReplayPage> {
  const res = await fetch(pathname, { headers: { RSC: "1" }, credentials: "include" });
  if (!res.ok) throw new Error(`A página do replay respondeu ${res.status}.`);
  return parseReplayPage(await res.text());
}

/** Extrai as props do player de replay de um payload RSC. */
export function parseReplayPage(payload: string): ReplayPage {
  const rows = parseRscRows(payload);
  const props = findReplayProps(rows);
  if (!props) throw new Error("Replay não encontrado na página (o formato do site pode ter mudado).");

  const resolve = (v: unknown) => resolveRefs(v, rows);
  const net = resolve(props.net) as { ticket: { record: ReplayRecord; id?: string }; sig: unknown; wsUrl: string };
  const record = net.ticket.record;
  const viewSeat = resolve(props.viewSeat);
  if (viewSeat !== 0 && viewSeat !== 1) throw new Error(`viewSeat inesperado: ${JSON.stringify(viewSeat)}`);
  const matchId = resolve(props.matchId) ?? net.ticket.id;
  if (typeof matchId !== "string") throw new Error("matchId ausente no replay.");
  if (typeof net.wsUrl !== "string") throw new Error("wsUrl ausente no replay.");

  return {
    matchId,
    playerNames: resolve(props.playerNames),
    viewSeat: viewSeat as Seat,
    record,
    access: { wsUrl: net.wsUrl, ticket: net.ticket, sig: net.sig },
  };
}

type Rows = Map<string, unknown>;

/** Cada linha RSC é `<id hex>:<payload>`; só interessam as linhas JSON. */
function parseRscRows(payload: string): Rows {
  const rows: Rows = new Map();
  for (const line of payload.split("\n")) {
    const m = /^([0-9a-f]+):([[{].*)$/.exec(line);
    if (!m) continue;
    try {
      rows.set(m[1]!, JSON.parse(m[2]!));
    } catch {
      // linha que não é JSON puro (texto, módulo): ignorar
    }
  }
  return rows;
}

type Props = Record<string, unknown> & { net: unknown };

function findReplayProps(rows: Rows): Props | undefined {
  const seen = new Set<unknown>();
  const visit = (v: unknown, depth: number): Props | undefined => {
    if (!v || typeof v !== "object" || depth > 40 || seen.has(v)) return undefined;
    seen.add(v);
    const o = v as Record<string, unknown>;
    const net = o.net as { ticket?: { record?: unknown } } | undefined;
    if (net && typeof net === "object" && net.ticket && typeof net.ticket === "object" && net.ticket.record) {
      return o as Props;
    }
    for (const child of Array.isArray(v) ? v : Object.values(o)) {
      const found = visit(child, depth + 1);
      if (found) return found;
    }
    return undefined;
  };
  for (const row of rows.values()) {
    const found = visit(row, 0);
    if (found) return found;
  }
  return undefined;
}

/**
 * Resolve referências RSC do tipo "$<linha>:<caminho>" (valores deduplicados)
 * e o escape "$$". Outras formas ("$L…", "$S…") são deixadas como estão.
 */
function resolveRefs(value: unknown, rows: Rows, depth = 0): unknown {
  if (depth > 60) return value;
  if (typeof value === "string") {
    if (value.startsWith("$$")) return value.slice(1);
    if (value === "$undefined") return undefined;
    const m = /^\$([0-9a-f]+)(?::(.+))?$/.exec(value);
    if (!m || !rows.has(m[1]!)) return value;
    let cur: unknown = rows.get(m[1]!);
    for (const key of m[2] ? m[2].split(":") : []) {
      if (Array.isArray(cur) && cur[0] === "$" && key === "props") cur = cur[3];
      else cur = (cur as Record<string, unknown> | undefined)?.[key];
    }
    return resolveRefs(cur, rows, depth + 1);
  }
  if (Array.isArray(value)) return value.map((v) => resolveRefs(v, rows, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveRefs(v, rows, depth + 1)]));
  }
  return value;
}

// ---------------------------------------------------------------------------
// WebSocket de reprodução
// ---------------------------------------------------------------------------

const TIMEOUT_MS = 20_000;
const PIPELINE = 8;
const PING_MS = 15_000;

export interface ReplaySession {
  info: ReplayInfo;
  /** Pede os Estados de todos os Passos, em ordem. */
  fetchStates(onProgress: (done: number, total: number) => void): Promise<View[]>;
  close(): void;
}

export function openReplaySession(page: ReplayPage): Promise<ReplaySession> {
  return new Promise((resolveSession, rejectSession) => {
    const ws = new WebSocket(page.access.wsUrl);
    const pending = new Map<number, { resolve: (v: View) => void; reject: (e: Error) => void }>();
    let info: ReplayInfo | undefined;
    let failure: Error | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;

    const fail = (err: Error) => {
      if (failure) return;
      failure = err;
      if (ping) clearInterval(ping);
      for (const p of pending.values()) p.reject(err);
      pending.clear();
      if (!info) rejectSession(err);
      ws.close();
    };

    const timer = setTimeout(() => fail(new Error("O servidor de replay não respondeu.")), TIMEOUT_MS);

    ws.addEventListener("open", () => {
      ws.send(JSON.stringify({ t: "replay", ticket: page.access.ticket, sig: page.access.sig }));
      ping = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send('{"t":"ping"}'), PING_MS);
    });
    ws.addEventListener("error", () => fail(new Error("Falha na conexão com o servidor de replay.")));
    ws.addEventListener("close", (ev) => fail(new Error(`Conexão de replay encerrada (código ${ev.code}).`)));

    ws.addEventListener("message", (ev) => {
      let msg: { t?: string; reqId?: number; view?: View; message?: unknown; [k: string]: unknown };
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.t === "error") {
        fail(new Error(`Servidor de replay: ${typeof msg.message === "string" ? msg.message : JSON.stringify(msg)}`));
      } else if (msg.t === "replayInfo" && !info) {
        clearTimeout(timer);
        info = { pack: msg.pack as ReplayInfo["pack"], compatible: msg.compatible === true, ver: String(msg.ver) };
        resolveSession({ info, fetchStates, close });
      } else if (msg.t === "state" && typeof msg.reqId === "number" && pending.has(msg.reqId)) {
        const p = pending.get(msg.reqId)!;
        pending.delete(msg.reqId);
        if (msg.view) p.resolve(msg.view);
        else p.reject(new Error(`Estado vazio na resposta ${msg.reqId}.`));
      }
    });

    let nextReqId = 1000;
    const requestState = (step: number) =>
      new Promise<View>((resolve, reject) => {
        if (failure) return reject(failure);
        const reqId = nextReqId++;
        const t = setTimeout(() => {
          pending.delete(reqId);
          fail(new Error(`O servidor não devolveu o Passo ${step}.`));
        }, TIMEOUT_MS);
        pending.set(reqId, {
          resolve: (v) => (clearTimeout(t), resolve(v)),
          reject: (e) => (clearTimeout(t), reject(e)),
        });
        ws.send(JSON.stringify({ t: "rp", step, reqId }));
      });

    async function fetchStates(onProgress: (done: number, total: number) => void): Promise<View[]> {
      const total = info!.pack.total;
      const states: View[] = new Array(total);
      let next = 0;
      let done = 0;
      const worker = async () => {
        while (next < total) {
          const step = next++;
          states[step] = await requestState(step);
          onProgress(++done, total);
        }
      };
      await Promise.all(Array.from({ length: Math.min(PIPELINE, total) }, worker));
      return states;
    }

    function close() {
      failure ??= new Error("Sessão encerrada.");
      if (ping) clearInterval(ping);
      ws.close();
    }
  });
}
