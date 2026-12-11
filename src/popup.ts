import type { JobStatus, Request, StatusResponse, StatusUpdate } from "./messages.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const button = $<HTMLButtonElement>("export");
const hidden = $<HTMLInputElement>("hidden-info");
const message = $<HTMLParagraphElement>("message");
const warning = $<HTMLParagraphElement>("warning");
const progress = $<HTMLProgressElement>("progress");

let tabId: number | undefined;

function render(onReplayPage: boolean, status: JobStatus) {
  const running = status.kind === "running";
  button.disabled = !onReplayPage || running;
  hidden.disabled = running;
  progress.hidden = !running;
  warning.hidden = true;
  message.className = "";

  if (!onReplayPage) {
    message.textContent = "Abra a página de um replay no oplaytcg.com (/play/replay/…).";
    return;
  }
  switch (status.kind) {
    case "idle":
      message.textContent = "";
      break;
    case "running":
      if (status.phase === "states") {
        message.textContent = `Baixando Passo ${status.done}/${status.total}…`;
        progress.max = status.total;
        progress.value = status.done;
      } else {
        message.textContent = status.phase === "page" ? "Lendo o replay…" : "Conectando ao servidor de replay…";
        progress.removeAttribute("value");
      }
      break;
    case "done":
      message.textContent = `Salvo: ${status.fileName}`;
      if (!status.compatible) {
        warning.textContent =
          "Os Estados foram recalculados com uma versão mais nova do simulador e podem divergir do jogo original.";
        warning.hidden = false;
      }
      break;
    case "error":
      message.textContent = `Erro: ${status.message}`;
      message.className = "error";
      button.textContent = "Tentar de novo";
      break;
  }
}

async function send(req: Request): Promise<StatusResponse | undefined> {
  if (tabId === undefined) return undefined;
  try {
    return (await chrome.tabs.sendMessage(tabId, req)) as StatusResponse;
  } catch {
    return undefined; // sem content script: não é o oplaytcg, ou a aba foi aberta antes da extensão
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id;
  const res = await send({ type: "getStatus" });
  if (!res) {
    render(false, { kind: "idle" });
    message.textContent = "Abra um replay no oplaytcg.com. Se a página já estava aberta, recarregue-a.";
    return;
  }
  render(res.onReplayPage, res.status);
}

button.addEventListener("click", async () => {
  button.textContent = "Baixar replay (JSON)";
  const res = await send({ type: "startExport", includeOpponentHiddenInfo: hidden.checked });
  if (res) render(res.onReplayPage, res.status);
});

chrome.runtime.onMessage.addListener((msg: StatusUpdate, sender) => {
  if (msg.type === "status" && sender.tab?.id === tabId) render(true, msg.status);
});

void init();
