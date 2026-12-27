import { randomUUID } from "node:crypto";
import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";

const torneioDir = path.join(paths.dados, "torneios");

export type TournamentMatch = {
  id: string;
  round: number;
  playerA: string | null;
  playerB: string | null;
  goalsA: number | null;
  goalsB: number | null;
  reportedBy?: string | null;
  winnerId: string | null;
  status: "pending" | "pending_confirm" | "finished";
};

export type TournamentData = {
  id: string;
  name: string;
  status: "registration" | "in_progress" | "finished";
  participants: string[];
  currentRound: number;
  matches: TournamentMatch[];
  championId: string | null;
  createdBy: string;
  createdAt: string;
};

function torneioPath(groupId: string): string {
  return path.join(torneioDir, `${groupId.replace("@g.us", "")}.json`);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeTournament(value: unknown): TournamentData | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<TournamentData>;
  if (typeof input.id !== "string" || typeof input.name !== "string") return null;
  return {
    id: input.id,
    name: input.name,
    status: input.status === "in_progress" || input.status === "finished" ? input.status : "registration",
    participants: Array.isArray(input.participants) ? input.participants.filter((x): x is string => typeof x === "string") : [],
    currentRound: typeof input.currentRound === "number" ? input.currentRound : 0,
    matches: Array.isArray(input.matches) ? input.matches : [],
    championId: typeof input.championId === "string" ? input.championId : null,
    createdBy: typeof input.createdBy === "string" ? input.createdBy : "",
    createdAt: typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString(),
  };
}

function storageOptions() {
  return {
    defaultValue: null as TournamentData | null,
    normalize: normalizeTournament,
  };
}

function buildRoundMatches(players: string[], round: number): TournamentMatch[] {
  const shuffled = shuffle(players);
  const matches: TournamentMatch[] = [];
  for (let i = 0; i < shuffled.length; i += 2) {
    const playerA = shuffled[i];
    const playerB = shuffled[i + 1] ?? null;
    if (!playerB) {
      matches.push({
        id: randomUUID(),
        round,
        playerA,
        playerB: null,
        goalsA: null,
        goalsB: null,
        winnerId: playerA,
        status: "finished",
      });
    } else {
      matches.push({
        id: randomUUID(),
        round,
        playerA,
        playerB,
        goalsA: null,
        goalsB: null,
        winnerId: null,
        status: "pending",
      });
    }
  }
  return matches;
}

export function readTournamentData(groupId: string): Promise<TournamentData | null> {
  return readJson(torneioPath(groupId), storageOptions());
}

export async function createTournament(
  groupId: string,
  name: string,
  createdBy: string,
): Promise<{ ok: true; tournament: TournamentData } | { ok: false; reason: "already_active" | "invalid_name" }> {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 40) return { ok: false, reason: "invalid_name" };

  let result: { ok: true; tournament: TournamentData } | { ok: false; reason: "already_active" | "invalid_name" } = {
    ok: false,
    reason: "already_active",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (data && data.status !== "finished") {
      result = { ok: false, reason: "already_active" };
      return data;
    }
    const tournament: TournamentData = {
      id: randomUUID(),
      name: cleanName,
      status: "registration",
      participants: [],
      currentRound: 0,
      matches: [],
      championId: null,
      createdBy,
      createdAt: new Date().toISOString(),
    };
    result = { ok: true, tournament };
    return tournament;
  });

  return result;
}

export async function joinTournament(
  groupId: string,
  userId: string,
): Promise<{ ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "already_joined" }> {
  let result: { ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "already_joined" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (data.participants.includes(userId)) {
      result = { ok: false, reason: "already_joined" };
      return data;
    }
    data.participants.push(userId);
    result = { ok: true, tournament: data };
    return data;
  });

  return result;
}

export async function leaveTournament(
  groupId: string,
  userId: string,
): Promise<{ ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "not_joined" }> {
  let result: { ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "not_joined" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (!data.participants.includes(userId)) {
      result = { ok: false, reason: "not_joined" };
      return data;
    }
    data.participants = data.participants.filter((p) => p !== userId);
    result = { ok: true, tournament: data };
    return data;
  });

  return result;
}

export async function startTournament(
  groupId: string,
): Promise<{ ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "not_enough_players" }> {
  let result: { ok: true; tournament: TournamentData } | { ok: false; reason: "no_tournament" | "not_open" | "not_enough_players" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (data.participants.length < 2) {
      result = { ok: false, reason: "not_enough_players" };
      return data;
    }
    data.status = "in_progress";
    data.currentRound = 1;
    data.matches = buildRoundMatches(data.participants, 1);
    result = { ok: true, tournament: data };
    return data;
  });

  return result;
}

export async function reportTournamentMatch(
  groupId: string,
  targetUserId: string,
  goalsTarget: number,
  goalsOpponent: number,
): Promise<
  | {
    ok: true;
    tournament: TournamentData;
    match: TournamentMatch;
    roundAdvanced: boolean;
    finished: boolean;
  }
  | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "draw_not_allowed" }
> {
  if (goalsTarget === goalsOpponent) {
    return { ok: false, reason: "draw_not_allowed" };
  }

  let result:
    | { ok: true; tournament: TournamentData; match: TournamentMatch; roundAdvanced: boolean; finished: boolean }
    | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "draw_not_allowed" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }

    const match = data.matches.find(
      (m) => m.round === data.currentRound && m.status !== "finished" && (m.playerA === targetUserId || m.playerB === targetUserId),
    );
    if (!match || !match.playerA || !match.playerB) {
      result = { ok: false, reason: "match_not_found" };
      return data;
    }

    const isA = match.playerA === targetUserId;
    match.goalsA = isA ? goalsTarget : goalsOpponent;
    match.goalsB = isA ? goalsOpponent : goalsTarget;
    match.winnerId = match.goalsA > match.goalsB ? match.playerA : match.playerB;
    match.status = "finished";

    const roundMatches = data.matches.filter((m) => m.round === data.currentRound);
    let roundAdvanced = false;
    let finished = false;

    if (roundMatches.every((m) => m.status === "finished")) {
      const winners = roundMatches.map((m) => m.winnerId).filter((id): id is string => Boolean(id));
      if (winners.length === 1) {
        data.status = "finished";
        data.championId = winners[0];
        finished = true;
      } else {
        data.currentRound += 1;
        data.matches.push(...buildRoundMatches(winners, data.currentRound));
        roundAdvanced = true;
      }
    }

    result = { ok: true, tournament: data, match, roundAdvanced, finished };
    return data;
  });

  return result;
}

export async function submitTournamentMatchResult(
  groupId: string,
  senderId: string,
  myGoals: number,
  opponentGoals: number,
): Promise<
  | { ok: true; tournament: TournamentData; match: TournamentMatch }
  | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "draw_not_allowed" }
> {
  if (myGoals === opponentGoals) {
    return { ok: false, reason: "draw_not_allowed" };
  }

  let result:
    | { ok: true; tournament: TournamentData; match: TournamentMatch }
    | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "draw_not_allowed" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }

    const match = data.matches.find(
      (m) => m.round === data.currentRound && m.status !== "finished" && (m.playerA === senderId || m.playerB === senderId),
    );
    if (!match || !match.playerA || !match.playerB) {
      result = { ok: false, reason: "match_not_found" };
      return data;
    }

    const isA = match.playerA === senderId;
    match.goalsA = isA ? myGoals : opponentGoals;
    match.goalsB = isA ? opponentGoals : myGoals;
    match.reportedBy = senderId;
    match.status = "pending_confirm";

    result = { ok: true, tournament: data, match };
    return data;
  });

  return result;
}

export async function confirmTournamentMatchResult(
  groupId: string,
  confirmerId: string,
): Promise<
  | {
    ok: true;
    tournament: TournamentData;
    match: TournamentMatch;
    roundAdvanced: boolean;
    finished: boolean;
  }
  | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "no_result_submitted" | "cannot_confirm_own" }
> {
  let result:
    | { ok: true; tournament: TournamentData; match: TournamentMatch; roundAdvanced: boolean; finished: boolean }
    | { ok: false; reason: "no_tournament" | "not_running" | "match_not_found" | "no_result_submitted" | "cannot_confirm_own" } = {
    ok: false,
    reason: "no_tournament",
  };

  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data) {
      result = { ok: false, reason: "no_tournament" };
      return data;
    }
    if (data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }

    const match = data.matches.find(
      (m) => m.round === data.currentRound && m.status !== "finished" && (m.playerA === confirmerId || m.playerB === confirmerId),
    );
    if (!match || !match.playerA || !match.playerB) {
      result = { ok: false, reason: "match_not_found" };
      return data;
    }
    if (match.status !== "pending_confirm" || match.goalsA === null || match.goalsB === null) {
      result = { ok: false, reason: "no_result_submitted" };
      return data;
    }
    if (match.reportedBy === confirmerId) {
      result = { ok: false, reason: "cannot_confirm_own" };
      return data;
    }

    match.winnerId = match.goalsA > match.goalsB ? match.playerA : match.playerB;
    match.status = "finished";

    const roundMatches = data.matches.filter((m) => m.round === data.currentRound);
    let roundAdvanced = false;
    let finished = false;

    if (roundMatches.every((m) => m.status === "finished")) {
      const winners = roundMatches.map((m) => m.winnerId).filter((id): id is string => Boolean(id));
      if (winners.length === 1) {
        data.status = "finished";
        data.championId = winners[0];
        finished = true;
      } else {
        data.currentRound += 1;
        data.matches.push(...buildRoundMatches(winners, data.currentRound));
        roundAdvanced = true;
      }
    }

    result = { ok: true, tournament: data, match, roundAdvanced, finished };
    return data;
  });

  return result;
}

export async function cancelTournament(groupId: string): Promise<{ ok: boolean }> {
  let ok = false;
  await updateJson(torneioPath(groupId), storageOptions(), (data) => {
    if (!data || data.status === "finished") return data;
    ok = true;
    return null;
  });
  return { ok };
}
