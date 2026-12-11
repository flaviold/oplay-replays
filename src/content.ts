// Roda na página do oplaytcg: conduz a Exportação e baixa o arquivo.
// O trabalho fica aqui (e não no popup) para continuar se o popup fechar.

import { fetchReplayPage, isReplayPath, openReplaySession } from "./extractor.ts";
import { buildExport, exportFileName } from "./export.ts";
import type { JobStatus, Request, StatusResponse, StatusUpdate } from "./messages.ts";

let status: JobStatus = { kind: "idle" };

function setStatus(next: JobStatus) {
  status = next;
  const update: StatusUpdate = { type: "status", status };
  // O popup pode estar fechado: sem ninguém escutando, o envio falha e tudo bem.
  chrome.runtime.sendMessage(update).catch(() => {});
}

async function runExport(includeOpponentHiddenInfo: boolean) {
  try {
    setStatus({ kind: "running", phase: "page", done: 0, total: 0 });
    const page = await fetchReplayPage(location.pathname);

    setStatus({ kind: "running", phase: "connecting", done: 0, total: 0 });
    const session = await openReplaySession(page);
    let states;
    try {
      states = await session.fetchStates((done, total) => setStatus({ kind: "running", phase: "states", done, total }));
    } finally {
      session.close();
    }

    const now = new Date();
    const data = buildExport({ page, info: session.info, states, includeOpponentHiddenInfo, exportedAt: now });
    const fileName = exportFileName(page.record, page.matchId, now);
    download(JSON.stringify(data), fileName);
    setStatus({ kind: "done", fileName, compatible: session.info.compatible });
  } catch (err) {
    setStatus({ kind: "error", message: err instanceof Error ? err.message : String(err) });
  }
}

function download(json: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

chrome.runtime.onMessage.addListener((msg: Request, _sender, sendResponse) => {
  if (msg.type === "startExport" && status.kind !== "running" && isReplayPath(location.pathname)) {
    void runExport(msg.includeOpponentHiddenInfo);
  }
  const res: StatusResponse = { onReplayPage: isReplayPath(location.pathname), status };
  sendResponse(res);
});
