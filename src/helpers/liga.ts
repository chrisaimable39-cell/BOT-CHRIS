import { randomUUID } from "node:crypto";
import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";

const ligaDir = path.join(paths.dados, "ligas");

export type LeagueMatch = {
  index: number;
  playerA: string;
  playerB: string;
  goalsA: number | null;
  goalsB: number | null;
  reportedBy: string | null;
  status: "pending" | "pending_confirm" | "confirmed";
};

export type LeaguePlayerRow = {
  userId: string;
  points: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
};

export type LeagueData = {
  id: string;
  name: string;
  status: "registration" | "in_progress" | "finished";
  participants: string[];
  matches: LeagueMatch[];
  championId: string | null;
  createdBy: string;
  createdAt: string;
};

function ligaPath(groupId: string): string {
  return path.join(ligaDir, `${groupId.replace("@g.us", "")}.json`);
}

function normalizeLeague(value: unknown): LeagueData | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<LeagueData>;
  if (typeof input.id !== "string" || typeof input.name !== "string") return null;
  return {
    id: input.id,
    name: input.name,
    status: input.status === "in_progress" || input.status === "finished" ? input.status : "registration",
    participants: Array.isArray(input.participants) ? input.participants.filter((x): x is string => typeof x === "string") : [],
    matches: Array.isArray(input.matches) ? input.matches : [],
    championId: typeof input.championId === "string" ? input.championId : null,
    createdBy: typeof input.createdBy === "string" ? input.createdBy : "",
    createdAt: typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString(),
  };
}

function storageOptions() {
  return {
    defaultValue: null as LeagueData | null,
    normalize: normalizeLeague,
  };
}

export function computeLeagueStandings(league: LeagueData): LeaguePlayerRow[] {
  const map = new Map<string, LeaguePlayerRow>();
  for (const id of league.participants) {
    map.set(id, { userId: id, points: 0, matches: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 });
  }

  for (const m of league.matches) {
    if (m.status !== "confirmed" || m.goalsA === null || m.goalsB === null) continue;
    const rowA = map.get(m.playerA);
    const rowB = map.get(m.playerB);
    if (!rowA || !rowB) continue;

    rowA.matches += 1;
    rowB.matches += 1;
    rowA.goalsFor += m.goalsA;
    rowA.goalsAgainst += m.goalsB;
    rowB.goalsFor += m.goalsB;
    rowB.goalsAgainst += m.goalsA;

    if (m.goalsA > m.goalsB) {
      rowA.wins += 1;
      rowA.points += 3;
      rowB.losses += 1;
    } else if (m.goalsB > m.goalsA) {
      rowB.wins += 1;
      rowB.points += 3;
      rowA.losses += 1;
    } else {
      rowA.draws += 1;
      rowB.draws += 1;
      rowA.points += 1;
      rowB.points += 1;
    }
  }

  return [...map.values()].sort((a, b) => {
    const diffA = a.goalsFor - a.goalsAgainst;
    const diffB = b.goalsFor - b.goalsAgainst;
    return b.points - a.points
      || b.wins - a.wins
      || diffB - diffA
      || b.goalsFor - a.goalsFor
      || a.userId.localeCompare(b.userId);
  });
}

export function readLeagueData(groupId: string): Promise<LeagueData | null> {
  return readJson(ligaPath(groupId), storageOptions());
}

export async function createLeague(
  groupId: string,
  name: string,
  createdBy: string,
): Promise<{ ok: true; league: LeagueData } | { ok: false; reason: "already_active" | "invalid_name" }> {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 40) return { ok: false, reason: "invalid_name" };

  let result: { ok: true; league: LeagueData } | { ok: false; reason: "already_active" | "invalid_name" } = {
    ok: false,
    reason: "already_active",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (data && data.status !== "finished") {
      result = { ok: false, reason: "already_active" };
      return data;
    }
    const league: LeagueData = {
      id: randomUUID(),
      name: cleanName,
      status: "registration",
      participants: [],
      matches: [],
      championId: null,
      createdBy,
      createdAt: new Date().toISOString(),
    };
    result = { ok: true, league };
    return league;
  });

  return result;
}

export async function joinLeague(
  groupId: string,
  userId: string,
): Promise<{ ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "already_joined" }> {
  let result: { ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "already_joined" } = {
    ok: false,
    reason: "no_league",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data) return data;
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (data.participants.includes(userId)) {
      result = { ok: false, reason: "already_joined" };
      return data;
    }
    data.participants.push(userId);
    result = { ok: true, league: data };
    return data;
  });

  return result;
}

export async function leaveLeague(
  groupId: string,
  userId: string,
): Promise<{ ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "not_joined" }> {
  let result: { ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "not_joined" } = {
    ok: false,
    reason: "no_league",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data) return data;
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (!data.participants.includes(userId)) {
      result = { ok: false, reason: "not_joined" };
      return data;
    }
    data.participants = data.participants.filter((p) => p !== userId);
    result = { ok: true, league: data };
    return data;
  });

  return result;
}

export async function startLeague(
  groupId: string,
  doubleRound = false,
): Promise<{ ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "not_enough_players" }> {
  let result: { ok: true; league: LeagueData } | { ok: false; reason: "no_league" | "not_open" | "not_enough_players" } = {
    ok: false,
    reason: "no_league",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data) return data;
    if (data.status !== "registration") {
      result = { ok: false, reason: "not_open" };
      return data;
    }
    if (data.participants.length < 3) {
      result = { ok: false, reason: "not_enough_players" };
      return data;
    }

    const matches: LeagueMatch[] = [];
    let index = 1;
    const players = [...data.participants];

    for (let i = 0; i < players.length; i += 1) {
      for (let j = i + 1; j < players.length; j += 1) {
        matches.push({
          index: index++,
          playerA: players[i],
          playerB: players[j],
          goalsA: null,
          goalsB: null,
          reportedBy: null,
          status: "pending",
        });
      }
    }

    if (doubleRound) {
      for (let i = 0; i < players.length; i += 1) {
        for (let j = i + 1; j < players.length; j += 1) {
          matches.push({
            index: index++,
            playerA: players[j],
            playerB: players[i],
            goalsA: null,
            goalsB: null,
            reportedBy: null,
            status: "pending",
          });
        }
      }
    }

    data.status = "in_progress";
    data.matches = matches;
    result = { ok: true, league: data };
    return data;
  });

  return result;
}

export async function submitLeagueMatchResult(
  groupId: string,
  senderId: string,
  matchNumber: number,
  myGoals: number,
  oppGoals: number,
): Promise<{ ok: true; league: LeagueData; match: LeagueMatch } | { ok: false; reason: string }> {
  let result: { ok: true; league: LeagueData; match: LeagueMatch } | { ok: false; reason: string } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data || data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }
    const match = data.matches.find(
      (m) => m.index === matchNumber && (m.playerA === senderId || m.playerB === senderId),
    );
    if (!match) {
      result = { ok: false, reason: "not_found" };
      return data;
    }
    if (match.status === "confirmed") {
      result = { ok: false, reason: "already_confirmed" };
      return data;
    }

    const isA = match.playerA === senderId;
    match.goalsA = isA ? myGoals : oppGoals;
    match.goalsB = isA ? oppGoals : myGoals;
    match.reportedBy = senderId;
    match.status = "pending_confirm";

    result = { ok: true, league: data, match };
    return data;
  });

  return result;
}

export async function confirmLeagueMatchResult(
  groupId: string,
  confirmerId: string,
  matchNumber: number,
): Promise<{ ok: true; league: LeagueData; match: LeagueMatch; finished: boolean } | { ok: false; reason: string }> {
  let result: { ok: true; league: LeagueData; match: LeagueMatch; finished: boolean } | { ok: false; reason: string } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data || data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }
    const match = data.matches.find(
      (m) => m.index === matchNumber && (m.playerA === confirmerId || m.playerB === confirmerId),
    );
    if (!match) {
      result = { ok: false, reason: "not_found" };
      return data;
    }
    if (match.status === "confirmed") {
      result = { ok: false, reason: "already_confirmed" };
      return data;
    }
    if (match.status !== "pending_confirm") {
      result = { ok: false, reason: "no_result_submitted" };
      return data;
    }
    if (match.reportedBy === confirmerId) {
      result = { ok: false, reason: "cannot_confirm_own" };
      return data;
    }

    match.status = "confirmed";
    let finished = false;
    if (data.matches.every((m) => m.status === "confirmed")) {
      data.status = "finished";
      const standings = computeLeagueStandings(data);
      data.championId = standings[0]?.userId ?? null;
      finished = true;
    }

    result = { ok: true, league: data, match, finished };
    return data;
  });

  return result;
}

export async function adminForceLeagueMatch(
  groupId: string,
  matchNumber: number,
  goalsA: number,
  goalsB: number,
): Promise<{ ok: true; league: LeagueData; match: LeagueMatch; finished: boolean } | { ok: false; reason: string }> {
  let result: { ok: true; league: LeagueData; match: LeagueMatch; finished: boolean } | { ok: false; reason: string } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data || data.status !== "in_progress") {
      result = { ok: false, reason: "not_running" };
      return data;
    }
    const match = data.matches.find((m) => m.index === matchNumber);
    if (!match) {
      result = { ok: false, reason: "not_found" };
      return data;
    }
    if (match.status === "confirmed") {
      result = { ok: false, reason: "already_confirmed" };
      return data;
    }

    match.goalsA = goalsA;
    match.goalsB = goalsB;
    match.status = "confirmed";
    let finished = false;
    if (data.matches.every((m) => m.status === "confirmed")) {
      data.status = "finished";
      const standings = computeLeagueStandings(data);
      data.championId = standings[0]?.userId ?? null;
      finished = true;
    }

    result = { ok: true, league: data, match, finished };
    return data;
  });

  return result;
}

export async function cancelLeague(groupId: string): Promise<{ ok: boolean }> {
  let ok = false;
  await updateJson(ligaPath(groupId), storageOptions(), (data) => {
    if (!data || data.status === "finished") return data;
    ok = true;
    return null;
  });
  return { ok };
}
