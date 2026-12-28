import { randomUUID } from "node:crypto";
import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";

const md3Dir = path.join(paths.dados, "md3");

export type Md3Game = {
  gameNumber: number;
  goalsA: number | null;
  goalsB: number | null;
  reportedBy: string | null;
  status: "pending" | "pending_confirm" | "confirmed";
};

export type Md3Series = {
  id: string;
  playerA: string;
  playerB: string;
  winsA: number;
  winsB: number;
  status: "pending_accept" | "in_progress";
  games: Md3Game[];
  createdAt: string;
};

function md3Path(groupId: string): string {
  return path.join(md3Dir, `${groupId.replace("@g.us", "")}.json`);
}

function normalizeSeriesList(value: unknown): Md3Series[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (s): s is Md3Series => Boolean(s && typeof s === "object" && typeof s.id === "string" && typeof s.playerA === "string" && typeof s.playerB === "string"),
  );
}

function storageOptions() {
  return {
    defaultValue: [] as Md3Series[],
    normalize: normalizeSeriesList,
  };
}

export function readMd3List(groupId: string): Promise<Md3Series[]> {
  return readJson(md3Path(groupId), storageOptions());
}

export async function createMd3Challenge(
  groupId: string,
  challenger: string,
  challenged: string,
): Promise<{ ok: true; series: Md3Series } | { ok: false; reason: "self_challenge" | "busy" }> {
  if (challenger === challenged) return { ok: false, reason: "self_challenge" };

  let result: { ok: true; series: Md3Series } | { ok: false; reason: "self_challenge" | "busy" } = {
    ok: false,
    reason: "busy",
  };

  await updateJson(md3Path(groupId), storageOptions(), (list) => {
    const busy = list.some(
      (s) => s.playerA === challenger || s.playerB === challenger || s.playerA === challenged || s.playerB === challenged,
    );
    if (busy) {
      result = { ok: false, reason: "busy" };
      return list;
    }

    const series: Md3Series = {
      id: randomUUID(),
      playerA: challenger,
      playerB: challenged,
      winsA: 0,
      winsB: 0,
      status: "pending_accept",
      games: [{ gameNumber: 1, goalsA: null, goalsB: null, reportedBy: null, status: "pending" }],
      createdAt: new Date().toISOString(),
    };
    list.push(series);
    result = { ok: true, series };
    return list;
  });

  return result;
}

export async function acceptMd3Challenge(
  groupId: string,
  userId: string,
): Promise<{ ok: true; series: Md3Series } | { ok: false; reason: "not_found" }> {
  let result: { ok: true; series: Md3Series } | { ok: false; reason: "not_found" } = { ok: false, reason: "not_found" };

  await updateJson(md3Path(groupId), storageOptions(), (list) => {
    const series = list.find((s) => s.status === "pending_accept" && s.playerB === userId);
    if (!series) return list;
    series.status = "in_progress";
    result = { ok: true, series };
    return list;
  });

  return result;
}

export async function cancelMd3Series(
  groupId: string,
  userId: string,
  isAdminAction = false,
): Promise<{ ok: true; series: Md3Series } | { ok: false; reason: "not_found" | "already_started" }> {
  let result: { ok: true; series: Md3Series } | { ok: false; reason: "not_found" | "already_started" } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(md3Path(groupId), storageOptions(), (list) => {
    const idx = list.findIndex((s) => s.playerA === userId || s.playerB === userId);
    if (idx === -1) return list;
    const target = list[idx];
    if (!isAdminAction && target.status !== "pending_accept") {
      result = { ok: false, reason: "already_started" };
      return list;
    }
    list.splice(idx, 1);
    result = { ok: true, series: target };
    return list;
  });

  return result;
}

export async function submitMd3GameResult(
  groupId: string,
  senderId: string,
  myGoals: number,
  oppGoals: number,
): Promise<
  | { ok: true; series: Md3Series; game: Md3Game }
  | { ok: false; reason: "not_found" | "draw_not_allowed" }
> {
  if (myGoals === oppGoals) return { ok: false, reason: "draw_not_allowed" };

  let result:
    | { ok: true; series: Md3Series; game: Md3Game }
    | { ok: false; reason: "not_found" | "draw_not_allowed" } = { ok: false, reason: "not_found" };

  await updateJson(md3Path(groupId), storageOptions(), (list) => {
    const series = list.find(
      (s) => s.status === "in_progress" && (s.playerA === senderId || s.playerB === senderId),
    );
    if (!series) return list;

    const game = series.games[series.games.length - 1];
    if (!game || game.status === "confirmed") return list;

    const isA = series.playerA === senderId;
    game.goalsA = isA ? myGoals : oppGoals;
    game.goalsB = isA ? oppGoals : myGoals;
    game.reportedBy = senderId;
    game.status = "pending_confirm";

    result = { ok: true, series, game };
    return list;
  });

  return result;
}

export async function confirmMd3GameResult(
  groupId: string,
  confirmerId: string,
): Promise<
  | { ok: true; series: Md3Series; game: Md3Game; finished: boolean; winnerId: string | null }
  | { ok: false; reason: "not_found" | "no_result_submitted" | "cannot_confirm_own" }
> {
  let result:
    | { ok: true; series: Md3Series; game: Md3Game; finished: boolean; winnerId: string | null }
    | { ok: false; reason: "not_found" | "no_result_submitted" | "cannot_confirm_own" } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(md3Path(groupId), storageOptions(), (list) => {
    const idx = list.findIndex(
      (s) => s.status === "in_progress" && (s.playerA === confirmerId || s.playerB === confirmerId),
    );
    if (idx === -1) return list;
    const series = list[idx];
    const game = series.games[series.games.length - 1];
    if (!game || game.status !== "pending_confirm" || game.goalsA === null || game.goalsB === null) {
      result = { ok: false, reason: "no_result_submitted" };
      return list;
    }
    if (game.reportedBy === confirmerId) {
      result = { ok: false, reason: "cannot_confirm_own" };
      return list;
    }

    game.status = "confirmed";
    if (game.goalsA > game.goalsB) series.winsA += 1;
    else series.winsB += 1;

    const finished = series.winsA >= 2 || series.winsB >= 2;
    const winnerId = finished ? (series.winsA > series.winsB ? series.playerA : series.playerB) : null;

    if (finished) {
      list.splice(idx, 1);
    } else {
      series.games.push({
        gameNumber: series.games.length + 1,
        goalsA: null,
        goalsB: null,
        reportedBy: null,
        status: "pending",
      });
    }

    result = { ok: true, series: { ...series }, game, finished, winnerId };
    return list;
  });

  return result;
}
