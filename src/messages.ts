// Mensagens entre o popup e o content script.

export type JobStatus =
  | { kind: "idle" }
  | { kind: "running"; phase: "page" | "connecting" | "states"; done: number; total: number }
  | { kind: "done"; fileName: string; compatible: boolean }
  | { kind: "error"; message: string };

export type Request =
  | { type: "getStatus" }
  | { type: "startExport"; includeOpponentHiddenInfo: boolean };

export interface StatusResponse {
  onReplayPage: boolean;
  status: JobStatus;
}

/** Enviada pelo content script a cada mudança de progresso. */
export interface StatusUpdate {
  type: "status";
  status: JobStatus;
}
