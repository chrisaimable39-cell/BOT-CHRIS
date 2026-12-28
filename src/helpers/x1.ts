/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { randomUUID } from "node:crypto";
import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";

export type X1DivisionKey =
  | "supremo"
  | "imortal"
  | "graomestre"
  | "mestre"
  | "lenda"
  | "elite"
  | "ouro"
  | "prata"
  | "bronze";

export type X1PlayerStats = {
  userId: string;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  matches: number;
  currentStreak: number;
  bestStreak: number;
  lastMatchAt: string | null;
};

export type X1MatchStatus =
  | "pending_accept"
  | "accepted"
  | "pending_confirm"
  | "confirmed";

export type X1Match = {
  id: string;
  challenger: string;
  challenged: string;
  status: X1MatchStatus;
  createdAt: string;
  acceptedAt: string | null;
  challengerGoals: number | null;
  challengedGoals: number | null;
  reportedBy: string | null;
  reportedAt: string | null;
  confirmedBy: string | null;
  confirmedAt: string | null;
  counted: boolean;
};

export type X1SeasonArchive = {
  seasonNumber: number;
  startedAt: string;
  endedAt: string;
  totalMatches: number;
  totalGoals: number;
  champion: string | null;
  championPoints: number;
};

export type X1GroupData = {
  seasonNumber: number;
  startedAt: string;
  players: Record<string, X1PlayerStats>;
  activeMatches: X1Match[];
  confirmedMatches: X1Match[];
  pastSeasons: X1SeasonArchive[];
};

export type X1RivalryStats = {
  playerA: string;
  playerB: string;
  totalMatches: number;
  winsA: number;
  winsB: number;
  draws: number;
  goalsA: number;
  goalsB: number;
  recentMatches: Array<{
    goalsA: number;
    goalsB: number;
    confirmedAt: string | null;
  }>;
};

export type X1SeasonSummary = {
  seasonNumber: number;
  startedAt: string;
  totalMatches: number;
  totalGoals: number;
  totalPlayers: number;
  leader: X1PlayerStats | null;
  topScorer: X1PlayerStats | null;
  pastSeasonsCount: number;
};

export const X1_CHALLENGE_TTL_MS = 24 * 60 * 60 * 1000;
export const X1_MAX_GOALS = 99;
const MAX_PAST_SEASONS = 20;

const x1Dir = path.join(paths.dados, "x1");

function x1FilePath(groupId: string): string {
  return path.join(x1Dir, `${groupId.replace("@g.us", "")}.json`);
}

function asNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function asNullableGoals(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= X1_MAX_GOALS
    ? value
    : null;
}

function asIsoOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function emptyPlayerStats(userId: string): X1PlayerStats {
  return {
    userId,
    points: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    matches: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastMatchAt: null,
  };
}

function normalizePlayerStats(userId: string, raw: unknown): X1PlayerStats {
  const input = typeof raw === "object" && raw !== null ? (raw as Partial<X1PlayerStats>) : {};
  const wins = asNonNegativeInt(input.wins);
  const draws = asNonNegativeInt(input.draws);
  const losses = asNonNegativeInt(input.losses);
  const currentStreak = asNonNegativeInt(input.currentStreak);
  const bestStreak = Math.max(asNonNegativeInt(input.bestStreak), currentStreak);

  return {
    userId,
    points: asNonNegativeInt(input.points),
    wins,
    draws,
    losses,
    goalsFor: asNonNegativeInt(input.goalsFor),
    goalsAgainst: asNonNegativeInt(input.goalsAgainst),
    matches: asNonNegativeInt(input.matches, wins + draws + losses),
    currentStreak,
    bestStreak,
    lastMatchAt: asIsoOrNull(input.lastMatchAt),
  };
}

function normalizeMatch(raw: unknown): X1Match | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as Partial<X1Match>;
  if (typeof input.id !== "string" || !input.id.trim()) return null;
  if (typeof input.challenger !== "string" || !input.challenger.trim()) return null;
  if (typeof input.challenged !== "string" || !input.challenged.trim()) return null;
  if (input.challenger === input.challenged) return null;

  const validStatuses: X1MatchStatus[] = ["pending_accept", "accepted", "pending_confirm", "confirmed"];
  const status = validStatuses.includes(input.status as X1MatchStatus)
    ? (input.status as X1MatchStatus)
    : "pending_accept";

  return {
    id: input.id,
    challenger: input.challenger,
    challenged: input.challenged,
    status,
    createdAt: asIsoOrNull(input.createdAt) ?? new Date(0).toISOString(),
    acceptedAt: asIsoOrNull(input.acceptedAt),
    challengerGoals: asNullableGoals(input.challengerGoals),
    challengedGoals: asNullableGoals(input.challengedGoals),
    reportedBy: asIsoOrNull(input.reportedBy),
    reportedAt: asIsoOrNull(input.reportedAt),
    confirmedBy: asIsoOrNull(input.confirmedBy),
    confirmedAt: asIsoOrNull(input.confirmedAt),
    counted: Boolean(input.counted),
  };
}

function normalizeSeasonArchive(raw: unknown): X1SeasonArchive | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as Partial<X1SeasonArchive>;
  const seasonNumber = asNonNegativeInt(input.seasonNumber);
  if (seasonNumber < 1) return null;
  return {
    seasonNumber,
    startedAt: asIsoOrNull(input.startedAt) ?? new Date(0).toISOString(),
    endedAt: asIsoOrNull(input.endedAt) ?? new Date(0).toISOString(),
    totalMatches: asNonNegativeInt(input.totalMatches),
    totalGoals: asNonNegativeInt(input.totalGoals),
    champion: asIsoOrNull(input.champion),
    championPoints: asNonNegativeInt(input.championPoints),
  };
}

function createDefaultGroupData(nowIso = new Date().toISOString()): X1GroupData {
  return {
    seasonNumber: 1,
    startedAt: nowIso,
    players: {},
    activeMatches: [],
    confirmedMatches: [],
    pastSeasons: [],
  };
}

function normalizeX1Data(value: unknown): X1GroupData {
  const input = typeof value === "object" && value !== null ? (value as Partial<X1GroupData>) : {};
  const seasonNumber = typeof input.seasonNumber === "number" && Number.isInteger(input.seasonNumber) && input.seasonNumber >= 1
    ? input.seasonNumber
    : 1;
  const startedAt = asIsoOrNull(input.startedAt) ?? new Date().toISOString();

  const rawPlayers = typeof input.players === "object" && input.players !== null ? input.players : {};
  const players: Record<string, X1PlayerStats> = {};
  for (const [userId, stats] of Object.entries(rawPlayers)) {
    if (userId) players[userId] = normalizePlayerStats(userId, stats);
  }

  const confirmedSeen = new Set<string>();
  const confirmedMatches: X1Match[] = [];
  for (const item of Array.isArray(input.confirmedMatches) ? input.confirmedMatches : []) {
    const match = normalizeMatch(item);
    if (!match || confirmedSeen.has(match.id)) continue;
    confirmedSeen.add(match.id);
    confirmedMatches.push({ ...match, status: "confirmed", counted: true });
  }

  const activeSeen = new Set<string>();
  const activeMatches: X1Match[] = [];
  for (const item of Array.isArray(input.activeMatches) ? input.activeMatches : []) {
    const match = normalizeMatch(item);
    if (!match || match.status === "confirmed" || match.counted || confirmedSeen.has(match.id) || activeSeen.has(match.id)) {
      continue;
    }
    activeSeen.add(match.id);
    activeMatches.push(match);
  }

  const pastSeasons = (Array.isArray(input.pastSeasons) ? input.pastSeasons : [])
    .map(normalizeSeasonArchive)
    .filter((entry): entry is X1SeasonArchive => entry !== null)
    .slice(-MAX_PAST_SEASONS);

  return {
    seasonNumber,
    startedAt,
    players,
    activeMatches,
    confirmedMatches,
    pastSeasons,
  };
}

function pruneExpiredPending(matches: X1Match[], nowMs: number): X1Match[] {
  return matches.filter((match) => {
    if (match.status !== "pending_accept") return true;
    const createdMs = Date.parse(match.createdAt);
    if (!Number.isFinite(createdMs)) return false;
    return nowMs - createdMs < X1_CHALLENGE_TTL_MS;
  });
}

function isInProgressMatch(match: X1Match): boolean {
  return match.status === "accepted" || match.status === "pending_confirm";
}

function findInProgressMatch(matches: X1Match[], userId: string): X1Match | undefined {
  return matches.find(
    (match) => isInProgressMatch(match) && (match.challenger === userId || match.challenged === userId),
  );
}

function storageOptions() {
  return {
    defaultValue: createDefaultGroupData(),
    normalize: normalizeX1Data,
  };
}

export function getX1DivisionKey(points: number): X1DivisionKey {
  if (points >= 300) return "supremo";
  if (points >= 230) return "imortal";
  if (points >= 170) return "graomestre";
  if (points >= 120) return "mestre";
  if (points >= 80) return "lenda";
  if (points >= 50) return "elite";
  if (points >= 30) return "ouro";
  if (points >= 15) return "prata";
  return "bronze";
}

export function getX1DivisionEmoji(division: X1DivisionKey): string {
  switch (division) {
    case "supremo": return "🏆";
    case "imortal": return "🔱";
    case "graomestre": return "🎖️";
    case "mestre": return "⚔️";
    case "lenda": return "👑";
    case "elite": return "💎";
    case "ouro": return "🥇";
    case "prata": return "🥈";
    case "bronze": return "🥉";
  }
}

export function parseX1Score(raw: string): { myGoals: number; opponentGoals: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2})\s*(?:[-xX:]|\s)\s*(\d{1,2})$/.exec(trimmed);
  if (!match) return null;
  const myGoals = Number(match[1]);
  const opponentGoals = Number(match[2]);
  if (!Number.isInteger(myGoals) || !Number.isInteger(opponentGoals)) return null;
  if (myGoals < 0 || myGoals > X1_MAX_GOALS || opponentGoals < 0 || opponentGoals > X1_MAX_GOALS) return null;
  return { myGoals, opponentGoals };
}

export function formatX1Mention(userId: string): string {
  return `@${userId.split("@")[0]}`;
}

export function rankX1Players(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((player) => player.matches > 0)
    .sort((a, b) => {
      const diffA = a.goalsFor - a.goalsAgainst;
      const diffB = b.goalsFor - b.goalsAgainst;
      return b.points - a.points
        || b.wins - a.wins
        || diffB - diffA
        || b.goalsFor - a.goalsFor
        || a.losses - b.losses
        || a.userId.localeCompare(b.userId);
    });
}

export function rankX1TopGoals(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((player) => player.matches > 0 && player.goalsFor > 0)
    .sort((a, b) => {
      const diffA = a.goalsFor - a.goalsAgainst;
      const diffB = b.goalsFor - b.goalsAgainst;
      return b.goalsFor - a.goalsFor
        || diffB - diffA
        || a.matches - b.matches
        || b.wins - a.wins
        || a.userId.localeCompare(b.userId);
    });
}

export function rankX1Undefeated(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((player) => player.matches > 0 && player.losses === 0)
    .sort((a, b) => {
      const diffA = a.goalsFor - a.goalsAgainst;
      const diffB = b.goalsFor - b.goalsAgainst;
      return b.wins - a.wins
        || b.points - a.points
        || diffB - diffA
        || b.goalsFor - a.goalsFor
        || a.matches - b.matches
        || a.userId.localeCompare(b.userId);
    });
}

export function rankX1Streaks(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((player) => player.matches > 0 && (player.currentStreak > 0 || player.bestStreak > 0))
    .sort((a, b) => {
      return b.currentStreak - a.currentStreak
        || b.bestStreak - a.bestStreak
        || b.points - a.points
        || b.wins - a.wins
        || a.userId.localeCompare(b.userId);
    });
}

export function rankX1TopLosses(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((player) => player.matches > 0 && player.losses > 0)
    .sort((a, b) => {
      return b.losses - a.losses
        || a.wins - b.wins
        || b.goalsAgainst - a.goalsAgainst
        || b.matches - a.matches
        || a.userId.localeCompare(b.userId);
    });
}

export type X1PairSummary = {
  playerA: string;
  playerB: string;
  totalMatches: number;
  winsA: number;
  winsB: number;
  draws: number;
  goalsA: number;
  goalsB: number;
};

function aggregateX1Pairs(data: X1GroupData): X1PairSummary[] {
  const pairs = new Map<string, X1PairSummary>();

  for (const match of data.confirmedMatches) {
    const [playerA, playerB] = match.challenger < match.challenged
      ? [match.challenger, match.challenged]
      : [match.challenged, match.challenger];
    const key = `${playerA}::${playerB}`;

    let entry = pairs.get(key);
    if (!entry) {
      entry = { playerA, playerB, totalMatches: 0, winsA: 0, winsB: 0, draws: 0, goalsA: 0, goalsB: 0 };
      pairs.set(key, entry);
    }

    const isAChallenger = match.challenger === playerA;
    const gA = (isAChallenger ? match.challengerGoals : match.challengedGoals) ?? 0;
    const gB = (isAChallenger ? match.challengedGoals : match.challengerGoals) ?? 0;

    entry.totalMatches += 1;
    entry.goalsA += gA;
    entry.goalsB += gB;
    if (gA > gB) entry.winsA += 1;
    else if (gB > gA) entry.winsB += 1;
    else entry.draws += 1;
  }

  return [...pairs.values()];
}

export function getX1Classics(data: X1GroupData): X1PairSummary[] {
  return aggregateX1Pairs(data)
    .filter((p) => p.totalMatches >= 2)
    .sort((a, b) => {
      return b.totalMatches - a.totalMatches
        || Math.abs(a.winsA - a.winsB) - Math.abs(b.winsA - b.winsB)
        || (b.goalsA + b.goalsB) - (a.goalsA + a.goalsB);
    });
}

export type X1FreguesEntry = {
  boss: string;
  fregues: string;
  totalMatches: number;
  bossWins: number;
  freguesWins: number;
  draws: number;
  bossGoals: number;
  freguesGoals: number;
};

export function getX1Fregueses(data: X1GroupData, targetBossId?: string): X1FreguesEntry[] {
  const entries: X1FreguesEntry[] = [];

  for (const p of aggregateX1Pairs(data)) {
    if (p.totalMatches < 2) continue;
    if (p.winsA === p.winsB) continue;

    const bossIsA = p.winsA > p.winsB;
    const boss = bossIsA ? p.playerA : p.playerB;
    const fregues = bossIsA ? p.playerB : p.playerA;
    if (targetBossId && boss !== targetBossId) continue;

    entries.push({
      boss,
      fregues,
      totalMatches: p.totalMatches,
      bossWins: bossIsA ? p.winsA : p.winsB,
      freguesWins: bossIsA ? p.winsB : p.winsA,
      draws: p.draws,
      bossGoals: bossIsA ? p.goalsA : p.goalsB,
      freguesGoals: bossIsA ? p.goalsB : p.goalsA,
    });
  }

  return entries.sort((a, b) => {
    const marginA = a.bossWins - a.freguesWins;
    const marginB = b.bossWins - b.freguesWins;
    return marginB - marginA
      || b.bossWins - a.bossWins
      || a.freguesWins - b.freguesWins
      || b.totalMatches - a.totalMatches;
  });
}

export function rankX1WorstDefense(players: Iterable<X1PlayerStats>): X1PlayerStats[] {
  return [...players]
    .filter((p) => p.matches > 0 && p.goalsAgainst > 0)
    .sort((a, b) => {
      const avgA = a.goalsAgainst / a.matches;
      const avgB = b.goalsAgainst / b.matches;
      return b.goalsAgainst - a.goalsAgainst
        || avgB - avgA
        || a.wins - b.wins
        || a.userId.localeCompare(b.userId);
    });
}

export function getX1Goleadas(data: X1GroupData, minDiff = 3): X1Match[] {
  return data.confirmedMatches
    .filter((m) => Math.abs((m.challengerGoals ?? 0) - (m.challengedGoals ?? 0)) >= minDiff)
    .sort((a, b) => {
      const diffA = Math.abs((a.challengerGoals ?? 0) - (a.challengedGoals ?? 0));
      const diffB = Math.abs((b.challengerGoals ?? 0) - (b.challengedGoals ?? 0));
      const totA = (a.challengerGoals ?? 0) + (a.challengedGoals ?? 0);
      const totB = (b.challengerGoals ?? 0) + (b.challengedGoals ?? 0);
      return diffB - diffA
        || totB - totA
        || Date.parse(b.confirmedAt ?? b.createdAt) - Date.parse(a.confirmedAt ?? a.createdAt);
    });
}

export type X1WinRateEntry = {
  stats: X1PlayerStats;
  pct: number;
};

export function rankX1WinRate(players: Iterable<X1PlayerStats>, minMatches = 3): X1WinRateEntry[] {
  const active = [...players].filter((p) => p.matches > 0);
  const eligible = active.filter((p) => p.matches >= minMatches);
  const pool = eligible.length > 0 ? eligible : active;

  return pool
    .map((stats) => ({
      stats,
      pct: Math.round((stats.points / (stats.matches * 3)) * 100),
    }))
    .sort((a, b) => {
      const diffA = a.stats.goalsFor - a.stats.goalsAgainst;
      const diffB = b.stats.goalsFor - b.stats.goalsAgainst;
      return b.pct - a.pct
        || b.stats.points - a.stats.points
        || b.stats.matches - a.stats.matches
        || diffB - diffA
        || a.stats.userId.localeCompare(b.stats.userId);
    });
}

export type X1GroupRecords = {
  biggestBlowout: X1Match | null;
  highestScoring: X1Match | null;
  bestStreakPlayer: X1PlayerStats | null;
  topPointsPlayer: X1PlayerStats | null;
  bestHistoricalChampion: { userId: string; points: number; seasonNumber: number } | null;
  totalMatches: number;
  totalGoals: number;
};

export function getX1GroupRecords(data: X1GroupData): X1GroupRecords {
  let biggestBlowout: X1Match | null = null;
  let highestScoring: X1Match | null = null;
  let totalGoals = 0;

  for (const m of data.confirmedMatches) {
    const gC = m.challengerGoals ?? 0;
    const gD = m.challengedGoals ?? 0;
    const diff = Math.abs(gC - gD);
    const total = gC + gD;
    totalGoals += total;

    if (
      diff > 0
      && (!biggestBlowout
        || diff > Math.abs((biggestBlowout.challengerGoals ?? 0) - (biggestBlowout.challengedGoals ?? 0)))
    ) {
      biggestBlowout = m;
    }

    if (
      !highestScoring
      || total > (highestScoring.challengerGoals ?? 0) + (highestScoring.challengedGoals ?? 0)
    ) {
      highestScoring = m;
    }
  }

  const players = Object.values(data.players).filter((p) => p.matches > 0);
  const bestStreakPlayer = [...players].sort((a, b) => b.bestStreak - a.bestStreak || b.points - a.points)[0] ?? null;
  const topPointsPlayer = rankX1Players(players)[0] ?? null;

  let bestHistoricalChampion: { userId: string; points: number; seasonNumber: number } | null = null;
  for (const s of data.pastSeasons) {
    if (s.champion && (!bestHistoricalChampion || s.championPoints > bestHistoricalChampion.points)) {
      bestHistoricalChampion = { userId: s.champion, points: s.championPoints, seasonNumber: s.seasonNumber };
    }
  }

  return {
    biggestBlowout,
    highestScoring,
    bestStreakPlayer,
    topPointsPlayer,
    bestHistoricalChampion,
    totalMatches: data.confirmedMatches.length,
    totalGoals,
  };
}

export function getX1WeeklyPotw(data: X1GroupData, nowMs = Date.now()): X1PlayerStats[] {
  const cutoff = nowMs - 7 * 24 * 60 * 60 * 1000;
  const recentMatches = data.confirmedMatches.filter((m) => {
    const ts = Date.parse(m.confirmedAt ?? m.createdAt);
    return Number.isFinite(ts) && ts >= cutoff;
  });

  if (recentMatches.length === 0) return [];
  const weeklyPlayers = recomputePlayersFromConfirmedMatches(recentMatches);
  return rankX1Players(Object.values(weeklyPlayers));
}

export type X1ScoutReport = {
  stats: X1PlayerStats;
  recentForm: Array<"W" | "D" | "L">;
  biggestVictim: { userId: string; wins: number; draws: number; losses: number } | null;
  biggestNemesis: { userId: string; wins: number; draws: number; losses: number } | null;
  playStyle: string;
};

export function getX1PlayerScout(data: X1GroupData, playerId: string): X1ScoutReport | null {
  const stats = data.players[playerId];
  if (!stats || stats.matches === 0) return null;

  const playerMatches = data.confirmedMatches.filter(
    (m) => m.challenger === playerId || m.challenged === playerId,
  );

  const recentForm: Array<"W" | "D" | "L"> = playerMatches.slice(-5).map((m) => {
    const isC = m.challenger === playerId;
    const myG = (isC ? m.challengerGoals : m.challengedGoals) ?? 0;
    const oppG = (isC ? m.challengedGoals : m.challengerGoals) ?? 0;
    if (myG > oppG) return "W";
    if (myG < oppG) return "L";
    return "D";
  });

  const vsMap = new Map<string, { wins: number; draws: number; losses: number }>();
  for (const m of playerMatches) {
    const isC = m.challenger === playerId;
    const opp = isC ? m.challenged : m.challenger;
    const myG = (isC ? m.challengerGoals : m.challengedGoals) ?? 0;
    const oppG = (isC ? m.challengedGoals : m.challengerGoals) ?? 0;
    const rec = vsMap.get(opp) ?? { wins: 0, draws: 0, losses: 0 };
    if (myG > oppG) rec.wins += 1;
    else if (myG < oppG) rec.losses += 1;
    else rec.draws += 1;
    vsMap.set(opp, rec);
  }

  let biggestVictim: X1ScoutReport["biggestVictim"] = null;
  let biggestNemesis: X1ScoutReport["biggestNemesis"] = null;

  for (const [oppId, rec] of vsMap.entries()) {
    const net = rec.wins - rec.losses;
    if (net > 0 && (!biggestVictim || net > biggestVictim.wins - biggestVictim.losses || rec.wins > biggestVictim.wins)) {
      biggestVictim = { userId: oppId, ...rec };
    }
    if (net < 0 && (!biggestNemesis || net < biggestNemesis.wins - biggestNemesis.losses || rec.losses > biggestNemesis.losses)) {
      biggestNemesis = { userId: oppId, ...rec };
    }
  }

  const avgScored = stats.goalsFor / stats.matches;
  const avgConceded = stats.goalsAgainst / stats.matches;
  const drawRate = stats.draws / stats.matches;

  let playStyle = "⚖️ Equilibrado";
  if (avgScored >= 2.5 && avgConceded <= 1.2) playStyle = "👑 Completo / Dominante";
  else if (avgScored >= 2.5) playStyle = "🔥 Ataque Mortal";
  else if (avgConceded <= 1.0) playStyle = "🧱 Muralha Defensiva";
  else if (drawRate >= 0.4) playStyle = "🤝 Estrategista / Rei dos Empates";
  else if (avgConceded >= 2.5) playStyle = "⚡ Jogo Aberto (Tudo ou Nada)";

  return { stats, recentForm, biggestVictim, biggestNemesis, playStyle };
}

export function getX1InactivePlayers(
  data: X1GroupData,
  minDays = 7,
  nowMs = Date.now(),
): Array<{ stats: X1PlayerStats; daysInactive: number }> {
  const thresholdMs = minDays * 24 * 60 * 60 * 1000;
  const result: Array<{ stats: X1PlayerStats; daysInactive: number }> = [];

  for (const stats of Object.values(data.players)) {
    if (stats.matches === 0) continue;
    const lastMs = stats.lastMatchAt ? Date.parse(stats.lastMatchAt) : 0;
    const elapsed = Number.isFinite(lastMs) && lastMs > 0 ? nowMs - lastMs : thresholdMs;
    if (elapsed >= thresholdMs) {
      result.push({
        stats,
        daysInactive: Math.max(minDays, Math.floor(elapsed / (24 * 60 * 60 * 1000))),
      });
    }
  }

  return result.sort((a, b) => b.daysInactive - a.daysInactive || b.stats.points - a.stats.points);
}

export function readX1GroupData(groupId: string): Promise<X1GroupData> {
  return readJson(x1FilePath(groupId), storageOptions());
}

export type CreateChallengeResult =
  | { ok: true; match: X1Match }
  | {
    ok: false;
    reason:
      | "self_challenge"
      | "challenger_in_match"
      | "challenger_has_pending"
      | "challenged_in_match"
      | "already_challenged";
    match?: X1Match;
  };

export async function createX1Challenge(
  groupId: string,
  challenger: string,
  challenged: string,
  nowMs = Date.now(),
): Promise<CreateChallengeResult> {
  if (challenger === challenged) {
    return { ok: false, reason: "self_challenge" };
  }

  let result: CreateChallengeResult = { ok: false, reason: "self_challenge" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);

    const challengerInMatch = findInProgressMatch(data.activeMatches, challenger);
    if (challengerInMatch) {
      result = { ok: false, reason: "challenger_in_match", match: challengerInMatch };
      return data;
    }

    const outgoingPending = data.activeMatches.find(
      (match) => match.status === "pending_accept" && match.challenger === challenger,
    );
    if (outgoingPending) {
      if (outgoingPending.challenged === challenged) {
        result = { ok: false, reason: "already_challenged", match: outgoingPending };
      } else {
        result = { ok: false, reason: "challenger_has_pending", match: outgoingPending };
      }
      return data;
    }

    const challengedInMatch = findInProgressMatch(data.activeMatches, challenged);
    if (challengedInMatch) {
      result = { ok: false, reason: "challenged_in_match", match: challengedInMatch };
      return data;
    }

    const pairPending = data.activeMatches.find(
      (match) =>
        match.status === "pending_accept"
        && match.challenger === challenged
        && match.challenged === challenger,
    );
    if (pairPending) {
      result = { ok: false, reason: "already_challenged", match: pairPending };
      return data;
    }

    const match: X1Match = {
      id: randomUUID(),
      challenger,
      challenged,
      status: "pending_accept",
      createdAt: new Date(nowMs).toISOString(),
      acceptedAt: null,
      challengerGoals: null,
      challengedGoals: null,
      reportedBy: null,
      reportedAt: null,
      confirmedBy: null,
      confirmedAt: null,
      counted: false,
    };

    data.activeMatches.push(match);
    result = { ok: true, match };
    return data;
  });

  return result;
}

export type AcceptChallengeResult =
  | { ok: true; match: X1Match }
  | { ok: false; reason: "already_in_match" | "challenger_in_match" | "no_pending_challenge"; match?: X1Match };

export async function acceptX1Challenge(
  groupId: string,
  accepter: string,
  challengerFilter?: string,
  nowMs = Date.now(),
): Promise<AcceptChallengeResult> {
  let result: AcceptChallengeResult = { ok: false, reason: "no_pending_challenge" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);

    const existing = findInProgressMatch(data.activeMatches, accepter);
    if (existing) {
      result = { ok: false, reason: "already_in_match", match: existing };
      return data;
    }

    const candidates = data.activeMatches.filter(
      (match) =>
        match.status === "pending_accept"
        && match.challenged === accepter
        && (!challengerFilter || match.challenger === challengerFilter),
    );
    const chosen = candidates[candidates.length - 1];
    if (!chosen) {
      result = { ok: false, reason: "no_pending_challenge" };
      return data;
    }

    const challengerBusy = findInProgressMatch(data.activeMatches, chosen.challenger);
    if (challengerBusy) {
      result = { ok: false, reason: "challenger_in_match", match: challengerBusy };
      return data;
    }

    const acceptedMatch: X1Match = {
      ...chosen,
      status: "accepted",
      acceptedAt: new Date(nowMs).toISOString(),
    };

    data.activeMatches = data.activeMatches.filter((match) => {
      if (match.id === chosen.id) return false;
      if (
        match.status === "pending_accept"
        && (
          match.challenger === chosen.challenger
          || match.challenged === chosen.challenger
          || match.challenger === chosen.challenged
          || match.challenged === chosen.challenged
        )
      ) {
        return false;
      }
      return true;
    });
    data.activeMatches.push(acceptedMatch);

    result = { ok: true, match: acceptedMatch };
    return data;
  });

  return result;
}

export type DeclineChallengeResult =
  | {
    ok: true;
    action: "declined_challenge" | "cancelled_challenge" | "rejected_result" | "withdrew_result";
    match: X1Match;
    previousReporter?: string | null;
  }
  | { ok: false; reason: "no_pending_challenge" | "match_already_accepted"; match?: X1Match };

export async function declineX1Challenge(
  groupId: string,
  actor: string,
  targetFilter?: string,
  nowMs = Date.now(),
): Promise<DeclineChallengeResult> {
  let result: DeclineChallengeResult = { ok: false, reason: "no_pending_challenge" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);

    const incomingCandidates = data.activeMatches.filter(
      (match) =>
        match.status === "pending_accept"
        && match.challenged === actor
        && (!targetFilter || match.challenger === targetFilter),
    );
    const incoming = incomingCandidates[incomingCandidates.length - 1];
    if (incoming) {
      data.activeMatches = data.activeMatches.filter((match) => match.id !== incoming.id);
      result = { ok: true, action: "declined_challenge", match: incoming };
      return data;
    }

    const outgoing = data.activeMatches.find(
      (match) =>
        match.status === "pending_accept"
        && match.challenger === actor
        && (!targetFilter || match.challenged === targetFilter),
    );
    if (outgoing) {
      data.activeMatches = data.activeMatches.filter((match) => match.id !== outgoing.id);
      result = { ok: true, action: "cancelled_challenge", match: outgoing };
      return data;
    }

    const inProgress = findInProgressMatch(data.activeMatches, actor);
    if (inProgress?.status === "pending_confirm") {
      const previousReporter = inProgress.reportedBy;
      const reverted: X1Match = {
        ...inProgress,
        status: "accepted",
        challengerGoals: null,
        challengedGoals: null,
        reportedBy: null,
        reportedAt: null,
      };
      data.activeMatches = data.activeMatches.map((match) => (match.id === inProgress.id ? reverted : match));
      result = {
        ok: true,
        action: previousReporter === actor ? "withdrew_result" : "rejected_result",
        match: reverted,
        previousReporter,
      };
      return data;
    }

    if (inProgress?.status === "accepted") {
      result = { ok: false, reason: "match_already_accepted", match: inProgress };
      return data;
    }

    result = { ok: false, reason: "no_pending_challenge" };
    return data;
  });

  return result;
}

export type SubmitResultOutcome =
  | { ok: true; match: X1Match }
  | { ok: false; reason: "no_active_match" | "awaiting_your_confirmation"; match?: X1Match };

export async function submitX1Result(
  groupId: string,
  submitter: string,
  submitterGoals: number,
  opponentGoals: number,
  nowMs = Date.now(),
): Promise<SubmitResultOutcome> {
  let result: SubmitResultOutcome = { ok: false, reason: "no_active_match" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);

    const active = findInProgressMatch(data.activeMatches, submitter);
    if (!active) {
      result = { ok: false, reason: "no_active_match" };
      return data;
    }

    if (active.status === "pending_confirm" && active.reportedBy && active.reportedBy !== submitter) {
      result = { ok: false, reason: "awaiting_your_confirmation", match: active };
      return data;
    }

    const isChallenger = submitter === active.challenger;
    const updated: X1Match = {
      ...active,
      status: "pending_confirm",
      challengerGoals: isChallenger ? submitterGoals : opponentGoals,
      challengedGoals: isChallenger ? opponentGoals : submitterGoals,
      reportedBy: submitter,
      reportedAt: new Date(nowMs).toISOString(),
    };

    data.activeMatches = data.activeMatches.map((match) => (match.id === active.id ? updated : match));
    result = { ok: true, match: updated };
    return data;
  });

  return result;
}

function applyMatchToPlayer(
  current: X1PlayerStats,
  goalsFor: number,
  goalsAgainst: number,
  confirmedAt: string,
): X1PlayerStats {
  const next = { ...current };
  next.matches += 1;
  next.goalsFor += goalsFor;
  next.goalsAgainst += goalsAgainst;
  next.lastMatchAt = confirmedAt;

  if (goalsFor > goalsAgainst) {
    next.wins += 1;
    next.points += 3;
    next.currentStreak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.currentStreak);
  } else if (goalsFor === goalsAgainst) {
    next.draws += 1;
    next.points += 1;
    next.currentStreak = 0;
  } else {
    next.losses += 1;
    next.currentStreak = 0;
  }

  return next;
}

export type ConfirmResultOutcome =
  | {
    ok: true;
    match: X1Match;
    challengerStats: X1PlayerStats;
    challengedStats: X1PlayerStats;
    challengerPreviousDivision: X1DivisionKey;
    challengedPreviousDivision: X1DivisionKey;
  }
  | {
    ok: false;
    reason:
      | "no_active_match"
      | "no_result_submitted"
      | "cannot_confirm_own_result"
      | "already_counted";
    match?: X1Match;
  };

export async function confirmX1Result(
  groupId: string,
  confirmer: string,
  nowMs = Date.now(),
): Promise<ConfirmResultOutcome> {
  let result: ConfirmResultOutcome = { ok: false, reason: "no_active_match" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);

    const active = findInProgressMatch(data.activeMatches, confirmer);
    if (!active) {
      result = { ok: false, reason: "no_active_match" };
      return data;
    }

    if (active.status === "accepted" || active.challengerGoals === null || active.challengedGoals === null) {
      result = { ok: false, reason: "no_result_submitted", match: active };
      return data;
    }

    if (active.reportedBy === confirmer) {
      result = { ok: false, reason: "cannot_confirm_own_result", match: active };
      return data;
    }

    if (active.counted || data.confirmedMatches.some((match) => match.id === active.id)) {
      data.activeMatches = data.activeMatches.filter((match) => match.id !== active.id);
      result = { ok: false, reason: "already_counted", match: active };
      return data;
    }

    const confirmedAt = new Date(nowMs).toISOString();
    const confirmedMatch: X1Match = {
      ...active,
      status: "confirmed",
      confirmedBy: confirmer,
      confirmedAt,
      counted: true,
    };

    const prevChallenger = data.players[active.challenger] ?? emptyPlayerStats(active.challenger);
    const prevChallenged = data.players[active.challenged] ?? emptyPlayerStats(active.challenged);
    const challengerPreviousDivision = getX1DivisionKey(prevChallenger.points);
    const challengedPreviousDivision = getX1DivisionKey(prevChallenged.points);

    const challengerStats = applyMatchToPlayer(
      prevChallenger,
      active.challengerGoals,
      active.challengedGoals,
      confirmedAt,
    );
    const challengedStats = applyMatchToPlayer(
      prevChallenged,
      active.challengedGoals,
      active.challengerGoals,
      confirmedAt,
    );

    data.players[active.challenger] = challengerStats;
    data.players[active.challenged] = challengedStats;
    data.activeMatches = data.activeMatches.filter((match) => match.id !== active.id);
    data.confirmedMatches.push(confirmedMatch);

    result = {
      ok: true,
      match: confirmedMatch,
      challengerStats,
      challengedStats,
      challengerPreviousDivision,
      challengedPreviousDivision,
    };
    return data;
  });

  return result;
}

export async function getX1PlayerProfile(groupId: string, userId: string): Promise<{
  stats: X1PlayerStats;
  division: X1DivisionKey;
  position: number | null;
  totalRanked: number;
  seasonNumber: number;
}> {
  const data = await readX1GroupData(groupId);
  const ranked = rankX1Players(Object.values(data.players));
  const positionIndex = ranked.findIndex((player) => player.userId === userId);
  const stats = data.players[userId] ?? emptyPlayerStats(userId);
  return {
    stats,
    division: getX1DivisionKey(stats.points),
    position: positionIndex >= 0 ? positionIndex + 1 : null,
    totalRanked: ranked.length,
    seasonNumber: data.seasonNumber,
  };
}

export async function getX1Rivalry(
  groupId: string,
  playerA: string,
  playerB: string,
): Promise<X1RivalryStats> {
  const data = await readX1GroupData(groupId);
  const h2hMatches = data.confirmedMatches.filter(
    (match) =>
      (match.challenger === playerA && match.challenged === playerB)
      || (match.challenger === playerB && match.challenged === playerA),
  );

  let winsA = 0;
  let winsB = 0;
  let draws = 0;
  let goalsA = 0;
  let goalsB = 0;
  const recentMatches: X1RivalryStats["recentMatches"] = [];

  for (const match of h2hMatches) {
    const aIsChallenger = match.challenger === playerA;
    const scoreA = (aIsChallenger ? match.challengerGoals : match.challengedGoals) ?? 0;
    const scoreB = (aIsChallenger ? match.challengedGoals : match.challengerGoals) ?? 0;
    goalsA += scoreA;
    goalsB += scoreB;
    if (scoreA > scoreB) winsA += 1;
    else if (scoreB > scoreA) winsB += 1;
    else draws += 1;
    recentMatches.push({ goalsA: scoreA, goalsB: scoreB, confirmedAt: match.confirmedAt });
  }

  return {
    playerA,
    playerB,
    totalMatches: h2hMatches.length,
    winsA,
    winsB,
    draws,
    goalsA,
    goalsB,
    recentMatches: recentMatches.slice(-5).reverse(),
  };
}

export async function getX1SeasonSummary(groupId: string): Promise<X1SeasonSummary> {
  const data = await readX1GroupData(groupId);
  const ranked = rankX1Players(Object.values(data.players));
  const topGoals = rankX1TopGoals(Object.values(data.players));
  const totalGoals = data.confirmedMatches.reduce(
    (sum, match) => sum + (match.challengerGoals ?? 0) + (match.challengedGoals ?? 0),
    0,
  );

  return {
    seasonNumber: data.seasonNumber,
    startedAt: data.startedAt,
    totalMatches: data.confirmedMatches.length,
    totalGoals,
    totalPlayers: ranked.length,
    leader: ranked[0] ?? null,
    topScorer: topGoals[0] ?? null,
    pastSeasonsCount: data.pastSeasons.length,
  };
}

export async function resetX1Season(
  groupId: string,
  nowMs = Date.now(),
): Promise<{ previousSeason: X1SeasonArchive; newSeasonNumber: number }> {
  const nowIso = new Date(nowMs).toISOString();
  let outcome: { previousSeason: X1SeasonArchive; newSeasonNumber: number } | null = null;

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    const ranked = rankX1Players(Object.values(data.players));
    const totalGoals = data.confirmedMatches.reduce(
      (sum, match) => sum + (match.challengerGoals ?? 0) + (match.challengedGoals ?? 0),
      0,
    );
    const leader = ranked[0] ?? null;

    const previousSeason: X1SeasonArchive = {
      seasonNumber: data.seasonNumber,
      startedAt: data.startedAt,
      endedAt: nowIso,
      totalMatches: data.confirmedMatches.length,
      totalGoals,
      champion: leader?.userId ?? null,
      championPoints: leader?.points ?? 0,
    };

    const newSeasonNumber = data.seasonNumber + 1;
    data.pastSeasons = [...data.pastSeasons, previousSeason].slice(-MAX_PAST_SEASONS);
    data.seasonNumber = newSeasonNumber;
    data.startedAt = nowIso;
    data.players = {};
    data.activeMatches = [];
    data.confirmedMatches = [];

    outcome = { previousSeason, newSeasonNumber };
    return data;
  });

  return outcome!;
}

export type AdminCancelResult =
  | { ok: true; match: X1Match }
  | { ok: false; reason: "no_match" };

export async function adminCancelX1Match(
  groupId: string,
  targetUserId: string,
  nowMs = Date.now(),
): Promise<AdminCancelResult> {
  let result: AdminCancelResult = { ok: false, reason: "no_match" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);
    const match = findInProgressMatch(data.activeMatches, targetUserId)
      ?? data.activeMatches.find((m) => m.challenger === targetUserId || m.challenged === targetUserId);
    if (!match) {
      result = { ok: false, reason: "no_match" };
      return data;
    }

    data.activeMatches = data.activeMatches.filter((m) => m.id !== match.id);
    result = { ok: true, match };
    return data;
  });

  return result;
}

export type AdminForceConfirmResult =
  | {
    ok: true;
    match: X1Match;
    challengerStats: X1PlayerStats;
    challengedStats: X1PlayerStats;
  }
  | { ok: false; reason: "no_active_match" | "no_result_submitted" | "already_counted"; match?: X1Match };

export async function adminForceConfirmX1(
  groupId: string,
  targetUserId: string,
  adminId: string,
  overrideScore: { myGoals: number; opponentGoals: number } | null = null,
  nowMs = Date.now(),
): Promise<AdminForceConfirmResult> {
  let result: AdminForceConfirmResult = { ok: false, reason: "no_active_match" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    data.activeMatches = pruneExpiredPending(data.activeMatches, nowMs);
    const active = findInProgressMatch(data.activeMatches, targetUserId);
    if (!active) {
      result = { ok: false, reason: "no_active_match" };
      return data;
    }

    if (active.counted || data.confirmedMatches.some((m) => m.id === active.id)) {
      data.activeMatches = data.activeMatches.filter((m) => m.id !== active.id);
      result = { ok: false, reason: "already_counted", match: active };
      return data;
    }

    let challengerGoals = active.challengerGoals;
    let challengedGoals = active.challengedGoals;
    if (overrideScore) {
      const isTargetChallenger = targetUserId === active.challenger;
      challengerGoals = isTargetChallenger ? overrideScore.myGoals : overrideScore.opponentGoals;
      challengedGoals = isTargetChallenger ? overrideScore.opponentGoals : overrideScore.myGoals;
    }

    if (challengerGoals === null || challengedGoals === null) {
      result = { ok: false, reason: "no_result_submitted", match: active };
      return data;
    }

    const confirmedAt = new Date(nowMs).toISOString();
    const confirmedMatch: X1Match = {
      ...active,
      status: "confirmed",
      challengerGoals,
      challengedGoals,
      confirmedBy: adminId,
      confirmedAt,
      counted: true,
    };

    const prevChallenger = data.players[active.challenger] ?? emptyPlayerStats(active.challenger);
    const prevChallenged = data.players[active.challenged] ?? emptyPlayerStats(active.challenged);
    const challengerStats = applyMatchToPlayer(prevChallenger, challengerGoals, challengedGoals, confirmedAt);
    const challengedStats = applyMatchToPlayer(prevChallenged, challengedGoals, challengerGoals, confirmedAt);

    data.players[active.challenger] = challengerStats;
    data.players[active.challenged] = challengedStats;
    data.activeMatches = data.activeMatches.filter((m) => m.id !== active.id);
    data.confirmedMatches.push(confirmedMatch);

    result = { ok: true, match: confirmedMatch, challengerStats, challengedStats };
    return data;
  });

  return result;
}

function recomputePlayersFromConfirmedMatches(confirmedMatches: X1Match[]): Record<string, X1PlayerStats> {
  const players: Record<string, X1PlayerStats> = {};
  for (const match of confirmedMatches) {
    const cGoals = match.challengerGoals ?? 0;
    const dGoals = match.challengedGoals ?? 0;
    const confirmedAt = match.confirmedAt ?? match.createdAt;
    const prevC = players[match.challenger] ?? emptyPlayerStats(match.challenger);
    const prevD = players[match.challenged] ?? emptyPlayerStats(match.challenged);
    players[match.challenger] = applyMatchToPlayer(prevC, cGoals, dGoals, confirmedAt);
    players[match.challenged] = applyMatchToPlayer(prevD, dGoals, cGoals, confirmedAt);
  }
  return players;
}

export type RemoveMatchResult =
  | { ok: true; match: X1Match }
  | { ok: false; reason: "not_found" };

export async function removeConfirmedX1Match(groupId: string, matchId: string): Promise<RemoveMatchResult> {
  let result: RemoveMatchResult = { ok: false, reason: "not_found" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    const idx = data.confirmedMatches.findIndex((m) => m.id === matchId || m.id.startsWith(matchId));
    if (idx === -1) {
      result = { ok: false, reason: "not_found" };
      return data;
    }

    const [removed] = data.confirmedMatches.splice(idx, 1);
    data.players = recomputePlayersFromConfirmedMatches(data.confirmedMatches);
    result = { ok: true, match: removed };
    return data;
  });

  return result;
}

export type RemoveRivalryResult =
  | { ok: true; removedCount: number }
  | { ok: false; reason: "not_found" };

export async function removeRivalryX1Matches(
  groupId: string,
  playerA: string,
  playerB: string,
): Promise<RemoveRivalryResult> {
  let result: RemoveRivalryResult = { ok: false, reason: "not_found" };

  await updateJson(x1FilePath(groupId), storageOptions(), (data) => {
    const remaining: X1Match[] = [];
    let removedCount = 0;

    for (const match of data.confirmedMatches) {
      const isPair =
        (match.challenger === playerA && match.challenged === playerB)
        || (match.challenger === playerB && match.challenged === playerA);
      if (isPair) {
        removedCount += 1;
      } else {
        remaining.push(match);
      }
    }

    if (removedCount === 0) {
      result = { ok: false, reason: "not_found" };
      return data;
    }

    data.confirmedMatches = remaining;
    data.players = recomputePlayersFromConfirmedMatches(remaining);
    result = { ok: true, removedCount };
    return data;
  });

  return result;
}