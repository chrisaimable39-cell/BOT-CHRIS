import { randomUUID } from "node:crypto";
import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";
import type { X1Match } from "./x1.js";

export const MAX_CLAN_MEMBERS = 4;
export const COOP_TEAM_SIZE = 3;

const MAX_FRIENDLY_HISTORY = 50;
const clansDir = path.join(paths.dados, "clas");

export type Clan = {
  id: string;
  name: string;
  tag: string;
  leader: string;
  members: string[];
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  coopWins: number;
  coopDraws: number;
  coopLosses: number;
  friendlyWins: number;
  friendlyDraws: number;
  friendlyLosses: number;
  createdAt: string;
};

export type CoopMatch = {
  id: string;
  challengerClanId: string;
  challengedClanId: string;
  challengerLineup: string[];
  challengedLineup: string[];
  status: "pending_accept" | "accepted" | "pending_confirm";
  challengerGoals: number | null;
  challengedGoals: number | null;
  reportedBy: string | null;
  reportedByClanId: string | null;
  createdAt: string;
};

export type FriendlyDuel = {
  index: number;
  playerA: string;
  playerB: string;
  goalsA: number | null;
  goalsB: number | null;
  reportedBy: string | null;
  reportedBySide: "A" | "B" | null;
  confirmedBy: string | null;
  status: "pending" | "pending_confirm" | "confirmed";
};

export type ClanFriendly = {
  id: string;
  clanAId: string;
  clanATag: string;
  clanAName: string;
  clanBId: string;
  clanBTag: string;
  clanBName: string;
  duels: FriendlyDuel[];
  benchedA: string[];
  benchedB: string[];
  startedBy: string;
  createdAt: string;
};

export type FriendlyHistoryItem = {
  id: string;
  clanATag: string;
  clanAName: string;
  clanBTag: string;
  clanBName: string;
  winsA: number;
  winsB: number;
  draws: number;
  winnerTag: string | null;
  winnerName: string | null;
  finishedAt: string;
};

export type ClansGroupData = {
  seasonNumber: number;
  clans: Clan[];
  activeCoopMatches: CoopMatch[];
  activeFriendlies: ClanFriendly[];
  friendlyHistory: FriendlyHistoryItem[];
};

function clansPath(groupId: string): string {
  return path.join(clansDir, `${groupId.replace("@g.us", "")}.json`);
}

function asNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeClan(raw: unknown): Clan | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as Partial<Clan>;
  if (typeof input.id !== "string" || typeof input.name !== "string" || typeof input.tag !== "string") return null;
  const members = Array.isArray(input.members)
    ? [...new Set(input.members.filter((m): m is string => typeof m === "string"))]
    : [];
  return {
    id: input.id,
    name: input.name,
    tag: input.tag,
    leader: typeof input.leader === "string" && members.includes(input.leader) ? input.leader : (members[0] ?? ""),
    members,
    points: asNonNegativeInt(input.points),
    wins: asNonNegativeInt(input.wins),
    draws: asNonNegativeInt(input.draws),
    losses: asNonNegativeInt(input.losses),
    goalsFor: asNonNegativeInt(input.goalsFor),
    goalsAgainst: asNonNegativeInt(input.goalsAgainst),
    coopWins: asNonNegativeInt(input.coopWins),
    coopDraws: asNonNegativeInt(input.coopDraws),
    coopLosses: asNonNegativeInt(input.coopLosses),
    friendlyWins: asNonNegativeInt(input.friendlyWins),
    friendlyDraws: asNonNegativeInt(input.friendlyDraws),
    friendlyLosses: asNonNegativeInt(input.friendlyLosses),
    createdAt: typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString(),
  };
}

function normalizeCoopMatch(raw: unknown): CoopMatch | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<CoopMatch>;
  if (typeof input.id !== "string" || typeof input.challengerClanId !== "string" || typeof input.challengedClanId !== "string") {
    return null;
  }
  const validStatuses: CoopMatch["status"][] = ["pending_accept", "accepted", "pending_confirm"];
  const status = validStatuses.includes(input.status as CoopMatch["status"])
    ? (input.status as CoopMatch["status"])
    : "pending_accept";
  return {
    id: input.id,
    challengerClanId: input.challengerClanId,
    challengedClanId: input.challengedClanId,
    challengerLineup: Array.isArray(input.challengerLineup) ? input.challengerLineup.filter((x): x is string => typeof x === "string") : [],
    challengedLineup: Array.isArray(input.challengedLineup) ? input.challengedLineup.filter((x): x is string => typeof x === "string") : [],
    status,
    challengerGoals: typeof input.challengerGoals === "number" ? input.challengerGoals : null,
    challengedGoals: typeof input.challengedGoals === "number" ? input.challengedGoals : null,
    reportedBy: typeof input.reportedBy === "string" ? input.reportedBy : null,
    reportedByClanId: typeof input.reportedByClanId === "string" ? input.reportedByClanId : null,
    createdAt: typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString(),
  };
}

function normalizeFriendlyDuel(raw: unknown, idx: number): FriendlyDuel | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<FriendlyDuel>;
  if (typeof input.playerA !== "string" || typeof input.playerB !== "string") return null;
  const validStatuses: FriendlyDuel["status"][] = ["pending", "pending_confirm", "confirmed"];
  const status = validStatuses.includes(input.status as FriendlyDuel["status"])
    ? (input.status as FriendlyDuel["status"])
    : "pending";
  return {
    index: asNonNegativeInt(input.index, idx + 1) || idx + 1,
    playerA: input.playerA,
    playerB: input.playerB,
    goalsA: typeof input.goalsA === "number" ? input.goalsA : null,
    goalsB: typeof input.goalsB === "number" ? input.goalsB : null,
    reportedBy: typeof input.reportedBy === "string" ? input.reportedBy : null,
    reportedBySide: input.reportedBySide === "A" || input.reportedBySide === "B" ? input.reportedBySide : null,
    confirmedBy: typeof input.confirmedBy === "string" ? input.confirmedBy : null,
    status,
  };
}

function normalizeFriendly(raw: unknown): ClanFriendly | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<ClanFriendly>;
  if (typeof input.id !== "string" || typeof input.clanAId !== "string" || typeof input.clanBId !== "string") return null;
  const duels = (Array.isArray(input.duels) ? input.duels : [])
    .map((d, i) => normalizeFriendlyDuel(d, i))
    .filter((d): d is FriendlyDuel => d !== null);
  if (duels.length === 0) return null;
  return {
    id: input.id,
    clanAId: input.clanAId,
    clanATag: typeof input.clanATag === "string" ? input.clanATag : "?",
    clanAName: typeof input.clanAName === "string" ? input.clanAName : "Clã A",
    clanBId: input.clanBId,
    clanBTag: typeof input.clanBTag === "string" ? input.clanBTag : "?",
    clanBName: typeof input.clanBName === "string" ? input.clanBName : "Clã B",
    duels,
    benchedA: Array.isArray(input.benchedA) ? input.benchedA.filter((x): x is string => typeof x === "string") : [],
    benchedB: Array.isArray(input.benchedB) ? input.benchedB.filter((x): x is string => typeof x === "string") : [],
    startedBy: typeof input.startedBy === "string" ? input.startedBy : "",
    createdAt: typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString(),
  };
}

function normalizeFriendlyHistoryItem(raw: unknown): FriendlyHistoryItem | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<FriendlyHistoryItem>;
  if (typeof input.id !== "string") return null;
  return {
    id: input.id,
    clanATag: typeof input.clanATag === "string" ? input.clanATag : "?",
    clanAName: typeof input.clanAName === "string" ? input.clanAName : "Clã A",
    clanBTag: typeof input.clanBTag === "string" ? input.clanBTag : "?",
    clanBName: typeof input.clanBName === "string" ? input.clanBName : "Clã B",
    winsA: asNonNegativeInt(input.winsA),
    winsB: asNonNegativeInt(input.winsB),
    draws: asNonNegativeInt(input.draws),
    winnerTag: typeof input.winnerTag === "string" ? input.winnerTag : null,
    winnerName: typeof input.winnerName === "string" ? input.winnerName : null,
    finishedAt: typeof input.finishedAt === "string" ? input.finishedAt : new Date().toISOString(),
  };
}

function normalizeClansData(value: unknown): ClansGroupData {
  const input = typeof value === "object" && value !== null ? (value as Partial<ClansGroupData>) : {};
  const clans = (Array.isArray(input.clans) ? input.clans : [])
    .map(normalizeClan)
    .filter((c): c is Clan => c !== null && c.members.length > 0);
  const activeCoopMatches = (Array.isArray(input.activeCoopMatches) ? input.activeCoopMatches : [])
    .map(normalizeCoopMatch)
    .filter((m): m is CoopMatch => m !== null);
  const activeFriendlies = (Array.isArray(input.activeFriendlies) ? input.activeFriendlies : [])
    .map(normalizeFriendly)
    .filter((f): f is ClanFriendly => f !== null);
  const friendlyHistory = (Array.isArray(input.friendlyHistory) ? input.friendlyHistory : [])
    .map(normalizeFriendlyHistoryItem)
    .filter((h): h is FriendlyHistoryItem => h !== null)
    .slice(0, MAX_FRIENDLY_HISTORY);

  return {
    seasonNumber: asNonNegativeInt(input.seasonNumber, 1) || 1,
    clans,
    activeCoopMatches,
    activeFriendlies,
    friendlyHistory,
  };
}

function storageOptions() {
  return {
    defaultValue: {
      seasonNumber: 1,
      clans: [],
      activeCoopMatches: [],
      activeFriendlies: [],
      friendlyHistory: [],
    } satisfies ClansGroupData,
    normalize: normalizeClansData,
  };
}

export function sortClans(clans: Clan[]): Clan[] {
  return [...clans].sort((a, b) => {
    const diffA = a.goalsFor - a.goalsAgainst;
    const diffB = b.goalsFor - b.goalsAgainst;
    return b.points - a.points
      || b.wins - a.wins
      || diffB - diffA
      || b.goalsFor - a.goalsFor
      || a.losses - b.losses
      || a.name.localeCompare(b.name);
  });
}

export function sortClansByFriendlyWins(clans: Clan[]): Clan[] {
  return [...clans].sort((a, b) => {
    return b.friendlyWins - a.friendlyWins
      || a.friendlyLosses - b.friendlyLosses
      || b.points - a.points
      || a.name.localeCompare(b.name);
  });
}

export function readClansData(groupId: string): Promise<ClansGroupData> {
  return readJson(clansPath(groupId), storageOptions());
}

export async function getPlayerClan(groupId: string, userId: string): Promise<Clan | null> {
  const data = await readClansData(groupId);
  return data.clans.find((c) => c.members.includes(userId)) ?? null;
}

export async function findClanByQuery(groupId: string, query: string): Promise<Clan | null> {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const data = await readClansData(groupId);
  return data.clans.find((c) => c.tag.toLowerCase() === q || c.name.toLowerCase() === q) ?? null;
}

export type CreateClanResult =
  | { ok: true; clan: Clan }
  | { ok: false; reason: "invalid_tag" | "invalid_name" | "already_in_clan" | "tag_taken" | "name_taken" | "unknown" };

export async function createClan(
  groupId: string,
  leaderId: string,
  rawTag: string,
  rawName: string,
): Promise<CreateClanResult> {
  const tag = rawTag.replace(/[^a-zA-Z0-9_-]/g, "").toUpperCase();
  const name = rawName.trim();

  if (tag.length < 2 || tag.length > 5) return { ok: false, reason: "invalid_tag" };
  if (name.length < 2 || name.length > 24) return { ok: false, reason: "invalid_name" };

  let result: CreateClanResult = { ok: false, reason: "unknown" };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    if (data.clans.some((c) => c.members.includes(leaderId))) {
      result = { ok: false, reason: "already_in_clan" };
      return data;
    }
    if (data.clans.some((c) => c.tag.toLowerCase() === tag.toLowerCase())) {
      result = { ok: false, reason: "tag_taken" };
      return data;
    }
    if (data.clans.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      result = { ok: false, reason: "name_taken" };
      return data;
    }

    const clan: Clan = {
      id: randomUUID(),
      name,
      tag,
      leader: leaderId,
      members: [leaderId],
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      coopWins: 0,
      coopDraws: 0,
      coopLosses: 0,
      friendlyWins: 0,
      friendlyDraws: 0,
      friendlyLosses: 0,
      createdAt: new Date().toISOString(),
    };
    data.clans.push(clan);
    result = { ok: true, clan };
    return data;
  });
  return result;
}

export type JoinClanResult =
  | { ok: true; clan: Clan }
  | { ok: false; reason: "already_in_clan" | "not_found" | "clan_full" };

export async function joinClan(groupId: string, userId: string, query: string): Promise<JoinClanResult> {
  const q = query.trim().toLowerCase();
  if (!q) return { ok: false, reason: "not_found" };

  let result: JoinClanResult = { ok: false, reason: "not_found" };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    if (data.clans.some((c) => c.members.includes(userId))) {
      result = { ok: false, reason: "already_in_clan" };
      return data;
    }
    const clan = data.clans.find((c) => c.tag.toLowerCase() === q || c.name.toLowerCase() === q);
    if (!clan) {
      result = { ok: false, reason: "not_found" };
      return data;
    }
    if (clan.members.length >= MAX_CLAN_MEMBERS) {
      result = { ok: false, reason: "clan_full" };
      return data;
    }
    clan.members.push(userId);
    result = { ok: true, clan };
    return data;
  });
  return result;
}

export type LeaveClanResult =
  | { ok: true; disbanded: boolean; clan: Clan; newLeader?: string }
  | { ok: false; reason: "not_in_clan" };

export async function leaveClan(groupId: string, userId: string): Promise<LeaveClanResult> {
  let result: LeaveClanResult = { ok: false, reason: "not_in_clan" };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const clan = data.clans.find((c) => c.members.includes(userId));
    if (!clan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    clan.members = clan.members.filter((m) => m !== userId);
    if (clan.members.length === 0) {
      data.clans = data.clans.filter((c) => c.id !== clan.id);
      result = { ok: true, disbanded: true, clan };
      return data;
    }
    if (clan.leader === userId) {
      clan.leader = clan.members[0];
    }
    result = { ok: true, disbanded: false, clan, newLeader: clan.leader };
    return data;
  });
  return result;
}

export type KickClanResult =
  | { ok: true; clan: Clan }
  | { ok: false; reason: "self_kick" | "not_leader" | "not_member" };

export async function kickClanMember(groupId: string, leaderId: string, targetId: string): Promise<KickClanResult> {
  if (leaderId === targetId) return { ok: false, reason: "self_kick" };
  let result: KickClanResult = { ok: false, reason: "not_leader" };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const clan = data.clans.find((c) => c.members.includes(leaderId));
    if (!clan || clan.leader !== leaderId) {
      result = { ok: false, reason: "not_leader" };
      return data;
    }
    if (!clan.members.includes(targetId)) {
      result = { ok: false, reason: "not_member" };
      return data;
    }
    clan.members = clan.members.filter((m) => m !== targetId);
    result = { ok: true, clan };
    return data;
  });
  return result;
}

export type XClanRecordResult =
  | { isXClan: false }
  | { isXClan: true; challengerClan: Clan; challengedClan: Clan; winnerClan: Clan | null };

export async function recordXClanMatch(groupId: string, match: X1Match): Promise<XClanRecordResult> {
  let outcome: XClanRecordResult = { isXClan: false };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const cClan = data.clans.find((c) => c.members.includes(match.challenger));
    const dClan = data.clans.find((c) => c.members.includes(match.challenged));
    if (!cClan || !dClan || cClan.id === dClan.id) {
      outcome = { isXClan: false };
      return data;
    }

    const cGoals = match.challengerGoals ?? 0;
    const dGoals = match.challengedGoals ?? 0;

    cClan.goalsFor += cGoals;
    cClan.goalsAgainst += dGoals;
    dClan.goalsFor += dGoals;
    dClan.goalsAgainst += cGoals;

    let winnerClan: Clan | null = null;
    if (cGoals > dGoals) {
      cClan.wins += 1;
      cClan.points += 3;
      dClan.losses += 1;
      winnerClan = cClan;
    } else if (dGoals > cGoals) {
      dClan.wins += 1;
      dClan.points += 3;
      cClan.losses += 1;
      winnerClan = dClan;
    } else {
      cClan.draws += 1;
      cClan.points += 1;
      dClan.draws += 1;
      dClan.points += 1;
    }

    outcome = { isXClan: true, challengerClan: cClan, challengedClan: dClan, winnerClan };
    return data;
  });
  return outcome;
}

export async function finishClanSeason(
  groupId: string,
): Promise<{ oldSeason: number; newSeason: number; champion: Clan | null }> {
  let outcome: { oldSeason: number; newSeason: number; champion: Clan | null } = {
    oldSeason: 1,
    newSeason: 2,
    champion: null,
  };
  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const ranked = sortClans(data.clans);
    const champion = ranked[0] && ranked[0].points > 0 ? { ...ranked[0] } : null;
    const oldSeason = data.seasonNumber;
    const newSeason = oldSeason + 1;

    data.seasonNumber = newSeason;
    data.clans = data.clans.map((c) => ({
      ...c,
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      coopWins: 0,
      coopDraws: 0,
      coopLosses: 0,
      friendlyWins: 0,
      friendlyDraws: 0,
      friendlyLosses: 0,
    }));

    outcome = { oldSeason, newSeason, champion };
    return data;
  });
  return outcome;
}

/* =========================================================
 * MODO COOP 3x3 ENTRE CLÃS
 * ========================================================= */

function pickCoopLineup(
  clan: Clan,
  selectedIds: string[],
): { ok: true; lineup: string[] } | { ok: false; reason: "not_enough_members" | "need_3_mentions" | "member_not_in_clan" } {
  if (clan.members.length < COOP_TEAM_SIZE) {
    return { ok: false, reason: "not_enough_members" };
  }
  if (clan.members.length === COOP_TEAM_SIZE) {
    return { ok: true, lineup: [...clan.members] };
  }
  const unique = [...new Set(selectedIds)];
  if (unique.length !== COOP_TEAM_SIZE) {
    return { ok: false, reason: "need_3_mentions" };
  }
  if (!unique.every((id) => clan.members.includes(id))) {
    return { ok: false, reason: "member_not_in_clan" };
  }
  return { ok: true, lineup: unique };
}

function applyCoopOutcome(
  data: ClansGroupData,
  match: CoopMatch,
): { challengerClan: Clan | null; challengedClan: Clan | null; winnerClan: Clan | null } {
  const cClan = data.clans.find((c) => c.id === match.challengerClanId) ?? null;
  const dClan = data.clans.find((c) => c.id === match.challengedClanId) ?? null;
  const cGoals = match.challengerGoals ?? 0;
  const dGoals = match.challengedGoals ?? 0;
  let winnerClan: Clan | null = null;

  if (cClan && dClan) {
    cClan.goalsFor += cGoals;
    cClan.goalsAgainst += dGoals;
    dClan.goalsFor += dGoals;
    dClan.goalsAgainst += cGoals;

    if (cGoals > dGoals) {
      cClan.wins += 1;
      cClan.coopWins += 1;
      cClan.points += 3;
      dClan.losses += 1;
      dClan.coopLosses += 1;
      winnerClan = cClan;
    } else if (dGoals > cGoals) {
      dClan.wins += 1;
      dClan.coopWins += 1;
      dClan.points += 3;
      cClan.losses += 1;
      cClan.coopLosses += 1;
      winnerClan = dClan;
    } else {
      cClan.draws += 1;
      cClan.coopDraws += 1;
      cClan.points += 1;
      dClan.draws += 1;
      dClan.coopDraws += 1;
      dClan.points += 1;
    }
  }

  data.activeCoopMatches = data.activeCoopMatches.filter((m) => m.id !== match.id);
  return { challengerClan: cClan, challengedClan: dClan, winnerClan };
}

export async function createCoopChallenge(
  groupId: string,
  userId: string,
  targetClanQuery: string,
  selectedIds: string[],
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan; challengedClan: Clan }
  | { ok: false; reason: string; clan?: Clan }
> {
  const q = targetClanQuery.trim().toLowerCase();
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan; challengedClan: Clan }
    | { ok: false; reason: string; clan?: Clan } = { ok: false, reason: "unknown" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const myClan = data.clans.find((c) => c.members.includes(userId));
    if (!myClan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    const targetClan = data.clans.find((c) => c.tag.toLowerCase() === q || c.name.toLowerCase() === q);
    if (!targetClan) {
      result = { ok: false, reason: "target_not_found" };
      return data;
    }
    if (targetClan.id === myClan.id) {
      result = { ok: false, reason: "same_clan" };
      return data;
    }
    if (targetClan.members.length < COOP_TEAM_SIZE) {
      result = { ok: false, reason: "target_not_enough_members", clan: targetClan };
      return data;
    }
    if (data.activeCoopMatches.some((m) => m.challengerClanId === myClan.id || m.challengedClanId === myClan.id)) {
      result = { ok: false, reason: "my_clan_busy" };
      return data;
    }
    if (data.activeCoopMatches.some((m) => m.challengerClanId === targetClan.id || m.challengedClanId === targetClan.id)) {
      result = { ok: false, reason: "target_clan_busy" };
      return data;
    }

    const lineupCheck = pickCoopLineup(myClan, selectedIds);
    if (!lineupCheck.ok) {
      result = lineupCheck;
      return data;
    }

    const match: CoopMatch = {
      id: randomUUID(),
      challengerClanId: myClan.id,
      challengedClanId: targetClan.id,
      challengerLineup: lineupCheck.lineup,
      challengedLineup: [],
      status: "pending_accept",
      challengerGoals: null,
      challengedGoals: null,
      reportedBy: null,
      reportedByClanId: null,
      createdAt: new Date().toISOString(),
    };

    data.activeCoopMatches.push(match);
    result = { ok: true, match, challengerClan: myClan, challengedClan: targetClan };
    return data;
  });

  return result;
}

export async function acceptCoopChallenge(
  groupId: string,
  userId: string,
  selectedIds: string[],
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan }
  | { ok: false; reason: string }
> {
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan }
    | { ok: false; reason: string } = { ok: false, reason: "no_challenge" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const myClan = data.clans.find((c) => c.members.includes(userId));
    if (!myClan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    const match = data.activeCoopMatches.find(
      (m) => m.challengedClanId === myClan.id && m.status === "pending_accept",
    );
    if (!match) {
      result = { ok: false, reason: "no_challenge" };
      return data;
    }

    const lineupCheck = pickCoopLineup(myClan, selectedIds);
    if (!lineupCheck.ok) {
      result = lineupCheck;
      return data;
    }

    match.challengedLineup = lineupCheck.lineup;
    match.status = "accepted";

    const challengerClan = data.clans.find((c) => c.id === match.challengerClanId) ?? null;
    result = { ok: true, match, challengerClan, challengedClan: myClan };
    return data;
  });

  return result;
}

export async function declineCoopChallenge(
  groupId: string,
  userId: string,
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null }
  | { ok: false; reason: string }
> {
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null }
    | { ok: false; reason: string } = { ok: false, reason: "no_challenge" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const myClan = data.clans.find((c) => c.members.includes(userId));
    if (!myClan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    const idx = data.activeCoopMatches.findIndex(
      (m) => m.status === "pending_accept" && (m.challengedClanId === myClan.id || m.challengerClanId === myClan.id),
    );
    if (idx === -1) {
      result = { ok: false, reason: "no_challenge" };
      return data;
    }

    const [removed] = data.activeCoopMatches.splice(idx, 1);
    const challengerClan = data.clans.find((c) => c.id === removed.challengerClanId) ?? null;
    const challengedClan = data.clans.find((c) => c.id === removed.challengedClanId) ?? null;
    result = { ok: true, match: removed, challengerClan, challengedClan };
    return data;
  });

  return result;
}

export async function submitCoopResult(
  groupId: string,
  userId: string,
  myGoals: number,
  oppGoals: number,
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null }
  | { ok: false; reason: string }
> {
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null }
    | { ok: false; reason: string } = { ok: false, reason: "no_match" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const myClan = data.clans.find((c) => c.members.includes(userId));
    if (!myClan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    const match = data.activeCoopMatches.find(
      (m) => (m.status === "accepted" || m.status === "pending_confirm")
        && (m.challengerLineup.includes(userId) || m.challengedLineup.includes(userId)),
    );
    if (!match) {
      result = { ok: false, reason: "no_match" };
      return data;
    }

    const isChallenger = match.challengerClanId === myClan.id;
    match.challengerGoals = isChallenger ? myGoals : oppGoals;
    match.challengedGoals = isChallenger ? oppGoals : myGoals;
    match.reportedBy = userId;
    match.reportedByClanId = myClan.id;
    match.status = "pending_confirm";

    const challengerClan = data.clans.find((c) => c.id === match.challengerClanId) ?? null;
    const challengedClan = data.clans.find((c) => c.id === match.challengedClanId) ?? null;
    result = { ok: true, match, challengerClan, challengedClan };
    return data;
  });

  return result;
}

export async function confirmCoopResult(
  groupId: string,
  userId: string,
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null; winnerClan: Clan | null }
  | { ok: false; reason: string }
> {
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null; winnerClan: Clan | null }
    | { ok: false; reason: string } = { ok: false, reason: "no_match" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const myClan = data.clans.find((c) => c.members.includes(userId));
    if (!myClan) {
      result = { ok: false, reason: "not_in_clan" };
      return data;
    }
    const match = data.activeCoopMatches.find(
      (m) => m.challengerLineup.includes(userId) || m.challengedLineup.includes(userId),
    );
    if (!match) {
      result = { ok: false, reason: "no_match" };
      return data;
    }
    if (match.status !== "pending_confirm") {
      result = { ok: false, reason: "no_result_submitted" };
      return data;
    }
    if (match.reportedByClanId === myClan.id) {
      result = { ok: false, reason: "cannot_confirm_own_clan" };
      return data;
    }

    const outcome = applyCoopOutcome(data, match);
    result = { ok: true, match, ...outcome };
    return data;
  });

  return result;
}

export async function adminForceCoop(
  groupId: string,
  clanQuery: string,
  overrideScore: { myGoals: number; opponentGoals: number } | null = null,
): Promise<
  | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null; winnerClan: Clan | null }
  | { ok: false; reason: string }
> {
  const q = clanQuery.trim().toLowerCase();
  let result:
    | { ok: true; match: CoopMatch; challengerClan: Clan | null; challengedClan: Clan | null; winnerClan: Clan | null }
    | { ok: false; reason: string } = { ok: false, reason: "no_match" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const clan = data.clans.find((c) => c.tag.toLowerCase() === q || c.name.toLowerCase() === q);
    if (!clan) {
      result = { ok: false, reason: "clan_not_found" };
      return data;
    }
    const match = data.activeCoopMatches.find(
      (m) => (m.challengerClanId === clan.id || m.challengedClanId === clan.id) && m.status !== "pending_accept",
    );
    if (!match) {
      result = { ok: false, reason: "no_match" };
      return data;
    }
    if (overrideScore) {
      const isChallenger = match.challengerClanId === clan.id;
      match.challengerGoals = isChallenger ? overrideScore.myGoals : overrideScore.opponentGoals;
      match.challengedGoals = isChallenger ? overrideScore.opponentGoals : overrideScore.myGoals;
    } else if (match.status !== "pending_confirm") {
      result = { ok: false, reason: "no_result_submitted" };
      return data;
    }

    const outcome = applyCoopOutcome(data, match);
    result = { ok: true, match, ...outcome };
    return data;
  });

  return result;
}

export async function adminCancelCoop(
  groupId: string,
  clanQuery: string,
): Promise<{ ok: true; clan: Clan } | { ok: false; reason: string }> {
  const q = clanQuery.trim().toLowerCase();
  let result: { ok: true; clan: Clan } | { ok: false; reason: string } = { ok: false, reason: "no_match" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const clan = data.clans.find((c) => c.tag.toLowerCase() === q || c.name.toLowerCase() === q);
    if (!clan) {
      result = { ok: false, reason: "clan_not_found" };
      return data;
    }
    const idx = data.activeCoopMatches.findIndex(
      (m) => m.challengerClanId === clan.id || m.challengedClanId === clan.id,
    );
    if (idx === -1) {
      result = { ok: false, reason: "no_match" };
      return data;
    }
    data.activeCoopMatches.splice(idx, 1);
    result = { ok: true, clan };
    return data;
  });

  return result;
}

/* =========================================================
 * AMISTOSO DE CLÃS COM SORTEIO X1
 * ========================================================= */

export type FriendlySummary = FriendlyHistoryItem & { winnerSide: "A" | "B" | "draw" };

function finalizeFriendlyIfComplete(
  data: ClansGroupData,
  friendly: ClanFriendly,
): { finished: false } | { finished: true; summary: FriendlySummary } {
  if (!friendly.duels.every((d) => d.status === "confirmed")) {
    return { finished: false };
  }

  let winsA = 0;
  let winsB = 0;
  let draws = 0;

  for (const d of friendly.duels) {
    if ((d.goalsA ?? 0) > (d.goalsB ?? 0)) winsA += 1;
    else if ((d.goalsB ?? 0) > (d.goalsA ?? 0)) winsB += 1;
    else draws += 1;
  }

  const clanA = data.clans.find((c) => c.id === friendly.clanAId) ?? null;
  const clanB = data.clans.find((c) => c.id === friendly.clanBId) ?? null;

  let winnerSide: "A" | "B" | "draw" = "draw";
  let winnerTag: string | null = null;
  let winnerName: string | null = null;

  if (winsA > winsB) {
    winnerSide = "A";
    winnerTag = friendly.clanATag;
    winnerName = friendly.clanAName;
    if (clanA) {
      clanA.friendlyWins += 1;
      clanA.points += 5;
    }
    if (clanB) {
      clanB.friendlyLosses += 1;
    }
  } else if (winsB > winsA) {
    winnerSide = "B";
    winnerTag = friendly.clanBTag;
    winnerName = friendly.clanBName;
    if (clanB) {
      clanB.friendlyWins += 1;
      clanB.points += 5;
    }
    if (clanA) {
      clanA.friendlyLosses += 1;
    }
  } else {
    if (clanA) {
      clanA.friendlyDraws += 1;
      clanA.points += 2;
    }
    if (clanB) {
      clanB.friendlyDraws += 1;
      clanB.points += 2;
    }
  }

  const historyItem: FriendlyHistoryItem = {
    id: friendly.id,
    clanATag: friendly.clanATag,
    clanAName: friendly.clanAName,
    clanBTag: friendly.clanBTag,
    clanBName: friendly.clanBName,
    winsA,
    winsB,
    draws,
    winnerTag,
    winnerName,
    finishedAt: new Date().toISOString(),
  };

  data.friendlyHistory.unshift(historyItem);
  data.friendlyHistory = data.friendlyHistory.slice(0, MAX_FRIENDLY_HISTORY);
  data.activeFriendlies = data.activeFriendlies.filter((f) => f.id !== friendly.id);

  return { finished: true, summary: { ...historyItem, winnerSide } };
}

export async function startClanFriendly(
  groupId: string,
  queryA: string,
  queryB: string,
  startedBy: string,
): Promise<{ ok: true; friendly: ClanFriendly } | { ok: false; reason: string }> {
  const qA = queryA.trim().toLowerCase();
  const qB = queryB.trim().toLowerCase();
  let result: { ok: true; friendly: ClanFriendly } | { ok: false; reason: string } = { ok: false, reason: "unknown" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const clanA = data.clans.find((c) => c.tag.toLowerCase() === qA || c.name.toLowerCase() === qA);
    const clanB = data.clans.find((c) => c.tag.toLowerCase() === qB || c.name.toLowerCase() === qB);
    if (!clanA || !clanB) {
      result = { ok: false, reason: "clan_not_found" };
      return data;
    }
    if (clanA.id === clanB.id) {
      result = { ok: false, reason: "same_clan" };
      return data;
    }
    const busy = data.activeFriendlies.some(
      (f) => f.clanAId === clanA.id || f.clanBId === clanA.id || f.clanAId === clanB.id || f.clanBId === clanB.id,
    );
    if (busy) {
      result = { ok: false, reason: "clan_busy" };
      return data;
    }

    const shuffledA = shuffleArray(clanA.members);
    const shuffledB = shuffleArray(clanB.members);
    const pairCount = Math.min(shuffledA.length, shuffledB.length);
    if (pairCount < 1) {
      result = { ok: false, reason: "empty_clan" };
      return data;
    }

    const duels: FriendlyDuel[] = [];
    for (let i = 0; i < pairCount; i += 1) {
      duels.push({
        index: i + 1,
        playerA: shuffledA[i],
        playerB: shuffledB[i],
        goalsA: null,
        goalsB: null,
        reportedBy: null,
        reportedBySide: null,
        confirmedBy: null,
        status: "pending",
      });
    }

    const friendly: ClanFriendly = {
      id: randomUUID(),
      clanAId: clanA.id,
      clanATag: clanA.tag,
      clanAName: clanA.name,
      clanBId: clanB.id,
      clanBTag: clanB.tag,
      clanBName: clanB.name,
      duels,
      benchedA: shuffledA.slice(pairCount),
      benchedB: shuffledB.slice(pairCount),
      startedBy,
      createdAt: new Date().toISOString(),
    };

    data.activeFriendlies.push(friendly);
    result = { ok: true, friendly };
    return data;
  });

  return result;
}

export async function submitFriendlyResult(
  groupId: string,
  userId: string,
  duelNumber: number,
  myGoals: number,
  oppGoals: number,
): Promise<{ ok: true; friendly: ClanFriendly; duel: FriendlyDuel } | { ok: false; reason: string }> {
  let result: { ok: true; friendly: ClanFriendly; duel: FriendlyDuel } | { ok: false; reason: string } = {
    ok: false,
    reason: "not_found",
  };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    for (const friendly of data.activeFriendlies) {
      const duel = friendly.duels.find(
        (d) => d.index === duelNumber && (d.playerA === userId || d.playerB === userId),
      );
      if (!duel) continue;

      if (duel.status === "confirmed") {
        result = { ok: false, reason: "already_confirmed" };
        return data;
      }

      const isA = duel.playerA === userId;
      duel.goalsA = isA ? myGoals : oppGoals;
      duel.goalsB = isA ? oppGoals : myGoals;
      duel.reportedBy = userId;
      duel.reportedBySide = isA ? "A" : "B";
      duel.status = "pending_confirm";

      result = { ok: true, friendly, duel };
      return data;
    }
    return data;
  });

  return result;
}

export async function confirmFriendlyResult(
  groupId: string,
  userId: string,
  duelNumber: number,
): Promise<
  | { ok: true; friendly: ClanFriendly; duel: FriendlyDuel; finished: boolean; summary?: FriendlySummary }
  | { ok: false; reason: string }
> {
  let result:
    | { ok: true; friendly: ClanFriendly; duel: FriendlyDuel; finished: boolean; summary?: FriendlySummary }
    | { ok: false; reason: string } = { ok: false, reason: "not_found" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    for (const friendly of data.activeFriendlies) {
      const duel = friendly.duels.find(
        (d) => d.index === duelNumber && (d.playerA === userId || d.playerB === userId),
      );
      if (!duel) continue;

      if (duel.status === "confirmed") {
        result = { ok: false, reason: "already_confirmed" };
        return data;
      }
      if (duel.status !== "pending_confirm") {
        result = { ok: false, reason: "no_result_submitted" };
        return data;
      }
      if (duel.reportedBy === userId) {
        result = { ok: false, reason: "cannot_confirm_own" };
        return data;
      }

      duel.status = "confirmed";
      duel.confirmedBy = userId;
      const completion = finalizeFriendlyIfComplete(data, friendly);
      result = { ok: true, friendly, duel, ...completion };
      return data;
    }
    return data;
  });

  return result;
}

export async function adminForceFriendlyDuel(
  groupId: string,
  duelNumber: number,
  goalsA: number,
  goalsB: number,
  clanQuery = "",
): Promise<
  | { ok: true; friendly: ClanFriendly; duel: FriendlyDuel; finished: boolean; summary?: FriendlySummary }
  | { ok: false; reason: string }
> {
  const q = clanQuery.trim().toLowerCase();
  let result:
    | { ok: true; friendly: ClanFriendly; duel: FriendlyDuel; finished: boolean; summary?: FriendlySummary }
    | { ok: false; reason: string } = { ok: false, reason: "not_found" };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const friendly = q
      ? data.activeFriendlies.find((f) => f.clanATag.toLowerCase() === q || f.clanBTag.toLowerCase() === q)
      : (data.activeFriendlies.length === 1 ? data.activeFriendlies[0] : null);

    if (!friendly) {
      result = {
        ok: false,
        reason: data.activeFriendlies.length > 1 ? "specify_clan" : "no_active_friendly",
      };
      return data;
    }

    const duel = friendly.duels.find((d) => d.index === duelNumber);
    if (!duel) {
      result = { ok: false, reason: "duel_not_found" };
      return data;
    }
    if (duel.status === "confirmed") {
      result = { ok: false, reason: "already_confirmed" };
      return data;
    }

    duel.goalsA = goalsA;
    duel.goalsB = goalsB;
    duel.status = "confirmed";
    duel.confirmedBy = "admin";
    const completion = finalizeFriendlyIfComplete(data, friendly);
    result = { ok: true, friendly, duel, ...completion };
    return data;
  });

  return result;
}

export async function adminCancelFriendly(
  groupId: string,
  clanQuery = "",
): Promise<{ ok: true; friendly: ClanFriendly } | { ok: false; reason: string }> {
  const q = clanQuery.trim().toLowerCase();
  let result: { ok: true; friendly: ClanFriendly } | { ok: false; reason: string } = {
    ok: false,
    reason: "no_active_friendly",
  };

  await updateJson(clansPath(groupId), storageOptions(), (data) => {
    const idx = q
      ? data.activeFriendlies.findIndex((f) => f.clanATag.toLowerCase() === q || f.clanBTag.toLowerCase() === q)
      : (data.activeFriendlies.length === 1 ? 0 : -1);

    if (idx === -1) {
      result = {
        ok: false,
        reason: data.activeFriendlies.length > 1 ? "specify_clan" : "no_active_friendly",
      };
      return data;
    }
    const [removed] = data.activeFriendlies.splice(idx, 1);
    result = { ok: true, friendly: removed };
    return data;
  });

  return result;
}
