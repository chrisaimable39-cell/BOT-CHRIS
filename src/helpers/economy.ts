import path from "node:path";
import { paths } from "../config/paths.js";
import { readJson, updateJson } from "../storage/jsonStore.js";
import type { X1Match } from "./x1.js";

export const DAILY_REWARD = 100;
export const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const MIN_BET = 10;

const WIN_BASE_COINS = 40;
const DRAW_BASE_COINS = 15;
const LOSS_PARTICIPATION_COINS = 5;
const GOAL_DIFF_BONUS_PER_GOAL = 5;
const GOLEADA_DIFF_THRESHOLD = 3;
const GOLEADA_EXTRA_COINS = 25;
const DAILY_WIN_STEP_COINS = 10;
const DAILY_WIN_BONUS_CAP = 50;

const economyDir = path.join(paths.dados, "economia");

export type EconomyAccount = {
  userId: string;
  coins: number;
  lastDailyAt: string | null;
  totalBetWon: number;
  totalBetLost: number;
  dailyWinDate: string | null;
  dailyWins: number;
};

export type BetType =
  | "winner"
  | "draw"
  | "double_chance"
  | "handicap"
  | "exact_score"
  | "over"
  | "under"
  | "btts_yes"
  | "btts_no";

export type BetSpec = {
  type: BetType;
  predictedWinnerId?: string | null;
  line?: number | null;
  targetGoalsA?: number | null;
  targetGoalsB?: number | null;
  odd?: number | null;
};

export type X1Bet = {
  matchId: string;
  bettorId: string;
  type: BetType;
  predictedWinnerId: string | null;
  line: number | null;
  targetGoalsA: number | null;
  targetGoalsB: number | null;
  odd: number;
  amount: number;
};

export type EconomyData = {
  accounts: Record<string, EconomyAccount>;
  bets: X1Bet[];
};

function economyPath(groupId: string): string {
  return path.join(economyDir, `${groupId.replace("@g.us", "")}.json`);
}

function asNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function todayKey(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function getWinnerOdd(
  targetRank: number | null,
  opponentRank: number | null,
  totalPlayers: number,
): number {
  if (!targetRank || !opponentRank || totalPlayers < 2) return 2.0;
  const diff = opponentRank - targetRank; // positivo = favorito
  if (diff >= 10) return 1.25;
  if (diff >= 5) return 1.45;
  if (diff >= 2) return 1.7;
  if (diff <= -10) return 3.8;
  if (diff <= -5) return 2.9;
  if (diff <= -2) return 2.35;
  return 2.0;
}

export function getBetOdd(spec: BetSpec | string): number {
  if (typeof spec === "string") return 2.0;
  if (typeof spec.odd === "number" && spec.odd >= 1.1) return spec.odd;

  const { type } = spec;
  const line = spec.line ?? 0;

  if (type === "draw") return 3.4;
  if (type === "double_chance") return 1.35;
  if (type === "handicap") return 2.75;
  if (type === "exact_score") {
    const total = (spec.targetGoalsA ?? 0) + (spec.targetGoalsB ?? 0);
    if (total <= 2) return 5.5;
    if (total <= 4) return 7.5;
    return 10.0;
  }
  if (type === "over") {
    if (line <= 1.5) return 1.35;
    if (line <= 2.5) return 1.75;
    if (line <= 3.5) return 2.3;
    if (line <= 4.5) return 3.0;
    return 4.0;
  }
  if (type === "under") {
    if (line <= 1.5) return 3.2;
    if (line <= 2.5) return 2.2;
    if (line <= 3.5) return 1.65;
    if (line <= 4.5) return 1.35;
    return 1.2;
  }
  if (type === "btts_yes") return 1.7;
  if (type === "btts_no") return 2.25;
  return 2.0;
}

function emptyAccount(userId: string): EconomyAccount {
  return {
    userId,
    coins: 0,
    lastDailyAt: null,
    totalBetWon: 0,
    totalBetLost: 0,
    dailyWinDate: null,
    dailyWins: 0,
  };
}

function normalizeAccount(userId: string, raw: unknown): EconomyAccount {
  const input = typeof raw === "object" && raw !== null ? (raw as Partial<EconomyAccount>) : {};
  return {
    userId,
    coins: asNonNegativeInt(input.coins),
    lastDailyAt: typeof input.lastDailyAt === "string" ? input.lastDailyAt : null,
    totalBetWon: asNonNegativeInt(input.totalBetWon),
    totalBetLost: asNonNegativeInt(input.totalBetLost),
    dailyWinDate: typeof input.dailyWinDate === "string" ? input.dailyWinDate : null,
    dailyWins: asNonNegativeInt(input.dailyWins),
  };
}

function normalizeBet(raw: unknown): X1Bet | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Partial<X1Bet>;
  if (typeof input.matchId !== "string" || typeof input.bettorId !== "string") return null;
  const amount = asNonNegativeInt(input.amount);
  if (amount <= 0) return null;

  const validTypes: BetType[] = [
    "winner",
    "draw",
    "double_chance",
    "handicap",
    "exact_score",
    "over",
    "under",
    "btts_yes",
    "btts_no",
  ];
  const type: BetType = validTypes.includes(input.type as BetType) ? (input.type as BetType) : "winner";

  if ((type === "winner" || type === "double_chance" || type === "handicap") && typeof input.predictedWinnerId !== "string") {
    return null;
  }
  if ((type === "over" || type === "under") && (typeof input.line !== "number" || !Number.isFinite(input.line) || input.line <= 0)) {
    return null;
  }

  const line = typeof input.line === "number" ? input.line : null;
  const targetGoalsA = typeof input.targetGoalsA === "number" ? input.targetGoalsA : null;
  const targetGoalsB = typeof input.targetGoalsB === "number" ? input.targetGoalsB : null;
  const odd = typeof input.odd === "number" && input.odd >= 1
    ? input.odd
    : getBetOdd({ type, line, targetGoalsA, targetGoalsB });

  return {
    matchId: input.matchId,
    bettorId: input.bettorId,
    type,
    predictedWinnerId: typeof input.predictedWinnerId === "string" ? input.predictedWinnerId : null,
    line,
    targetGoalsA,
    targetGoalsB,
    odd,
    amount,
  };
}

function normalizeEconomyData(value: unknown): EconomyData {
  const input = typeof value === "object" && value !== null ? (value as Partial<EconomyData>) : {};
  const rawAccounts = typeof input.accounts === "object" && input.accounts !== null ? input.accounts : {};
  const accounts: Record<string, EconomyAccount> = {};
  for (const [userId, acc] of Object.entries(rawAccounts)) {
    if (userId) accounts[userId] = normalizeAccount(userId, acc);
  }

  const bets = (Array.isArray(input.bets) ? input.bets : [])
    .map(normalizeBet)
    .filter((b): b is X1Bet => b !== null);

  return { accounts, bets };
}

function storageOptions() {
  return {
    defaultValue: { accounts: {}, bets: [] } satisfies EconomyData,
    normalize: normalizeEconomyData,
  };
}

function getBetMarketGroup(type: BetType): string {
  if (type === "over" || type === "under") return "total_goals";
  if (type === "btts_yes" || type === "btts_no") return "btts";
  if (type === "exact_score") return "exact_score";
  return "outcome";
}

function calculateWinReward(acc: EconomyAccount, goalDiff: number, today: string): { total: number } {
  const prevWinsToday = acc.dailyWinDate === today ? acc.dailyWins : 0;
  const winsToday = prevWinsToday + 1;
  acc.dailyWinDate = today;
  acc.dailyWins = winsToday;

  const diffBonus = goalDiff * GOAL_DIFF_BONUS_PER_GOAL;
  const goleadaBonus = goalDiff >= GOLEADA_DIFF_THRESHOLD ? GOLEADA_EXTRA_COINS : 0;
  const dailyBonus = Math.min((winsToday - 1) * DAILY_WIN_STEP_COINS, DAILY_WIN_BONUS_CAP);
  const total = WIN_BASE_COINS + diffBonus + goleadaBonus + dailyBonus;

  acc.coins += total;
  return { total };
}

export async function getEconomyAccount(groupId: string, userId: string): Promise<EconomyAccount> {
  const data = await readJson(economyPath(groupId), storageOptions());
  return data.accounts[userId] ?? emptyAccount(userId);
}

export async function getTopCoins(groupId: string): Promise<EconomyAccount[]> {
  const data = await readJson(economyPath(groupId), storageOptions());
  return Object.values(data.accounts)
    .filter((acc) => acc.coins > 0)
    .sort((a, b) => b.coins - a.coins || a.userId.localeCompare(b.userId));
}

export async function claimDailyCoins(
  groupId: string,
  userId: string,
  nowMs = Date.now(),
): Promise<{ ok: boolean; remainingMs: number; coins: number }> {
  let result = { ok: false, remainingMs: 0, coins: 0 };

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const acc = data.accounts[userId] ?? emptyAccount(userId);
    const lastMs = acc.lastDailyAt ? Date.parse(acc.lastDailyAt) : 0;
    const elapsed = Number.isFinite(lastMs) ? nowMs - lastMs : DAILY_COOLDOWN_MS;

    if (acc.lastDailyAt && elapsed < DAILY_COOLDOWN_MS) {
      result = { ok: false, remainingMs: DAILY_COOLDOWN_MS - elapsed, coins: acc.coins };
      return data;
    }

    acc.coins += DAILY_REWARD;
    acc.lastDailyAt = new Date(nowMs).toISOString();
    data.accounts[userId] = acc;
    result = { ok: true, remainingMs: 0, coins: acc.coins };
    return data;
  });

  return result;
}

export async function placeX1Bet(
  groupId: string,
  bettorId: string,
  matchId: string,
  spec: BetSpec | string,
  amount: number,
): Promise<
  | { ok: true; coins: number; bet: X1Bet }
  | { ok: false; reason: "min_bet" | "already_bet" | "insufficient_funds" | "invalid_amount"; coins?: number; bet?: X1Bet }
> {
  if (!Number.isInteger(amount) || amount < MIN_BET) {
    return { ok: false, reason: "min_bet" };
  }

  const normalizedSpec: BetSpec = typeof spec === "string"
    ? { type: "winner", predictedWinnerId: spec }
    : spec;
  const marketGroup = getBetMarketGroup(normalizedSpec.type);
  const odd = getBetOdd(normalizedSpec);

  let result:
    | { ok: true; coins: number; bet: X1Bet }
    | { ok: false; reason: "min_bet" | "already_bet" | "insufficient_funds" | "invalid_amount"; coins?: number; bet?: X1Bet } = {
    ok: false,
    reason: "invalid_amount",
  };

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const alreadyBet = data.bets.find(
      (b) => b.matchId === matchId && b.bettorId === bettorId && getBetMarketGroup(b.type) === marketGroup,
    );
    if (alreadyBet) {
      result = { ok: false, reason: "already_bet", bet: alreadyBet };
      return data;
    }

    const acc = data.accounts[bettorId] ?? emptyAccount(bettorId);
    if (acc.coins < amount) {
      result = { ok: false, reason: "insufficient_funds", coins: acc.coins };
      return data;
    }

    acc.coins -= amount;
    data.accounts[bettorId] = acc;

    const bet: X1Bet = {
      matchId,
      bettorId,
      type: normalizedSpec.type,
      predictedWinnerId: normalizedSpec.predictedWinnerId ?? null,
      line: normalizedSpec.line ?? null,
      targetGoalsA: normalizedSpec.targetGoalsA ?? null,
      targetGoalsB: normalizedSpec.targetGoalsB ?? null,
      odd,
      amount,
    };
    data.bets.push(bet);
    result = { ok: true, coins: acc.coins, bet };
    return data;
  });

  return result;
}

export async function settleMatchEconomy(
  groupId: string,
  match: X1Match,
  nowMs = Date.now(),
): Promise<{
  challengerCoins: number;
  challengedCoins: number;
  payouts: Array<{ bettorId: string; payout: number; bet: X1Bet }>;
  refunded: X1Bet[];
}> {
  const cGoals = match.challengerGoals ?? 0;
  const dGoals = match.challengedGoals ?? 0;
  const totalGoals = cGoals + dGoals;
  const bothScored = cGoals > 0 && dGoals > 0;
  const winnerId = cGoals === dGoals ? null : (cGoals > dGoals ? match.challenger : match.challenged);
  const goalDiff = Math.abs(cGoals - dGoals);
  const today = todayKey(nowMs);

  let challengerCoins = 0;
  let challengedCoins = 0;
  const payouts: Array<{ bettorId: string; payout: number; bet: X1Bet }> = [];
  const refunded: X1Bet[] = [];

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const cAcc = data.accounts[match.challenger] ?? emptyAccount(match.challenger);
    const dAcc = data.accounts[match.challenged] ?? emptyAccount(match.challenged);

    if (winnerId === match.challenger) {
      challengerCoins = calculateWinReward(cAcc, goalDiff, today).total;
      dAcc.coins += LOSS_PARTICIPATION_COINS;
      challengedCoins = LOSS_PARTICIPATION_COINS;
    } else if (winnerId === match.challenged) {
      challengedCoins = calculateWinReward(dAcc, goalDiff, today).total;
      cAcc.coins += LOSS_PARTICIPATION_COINS;
      challengerCoins = LOSS_PARTICIPATION_COINS;
    } else {
      cAcc.coins += DRAW_BASE_COINS;
      dAcc.coins += DRAW_BASE_COINS;
      challengerCoins = DRAW_BASE_COINS;
      challengedCoins = DRAW_BASE_COINS;
    }

    data.accounts[match.challenger] = cAcc;
    data.accounts[match.challenged] = dAcc;

    const matchBets = data.bets.filter((b) => b.matchId === match.id);
    data.bets = data.bets.filter((b) => b.matchId !== match.id);

    for (const bet of matchBets) {
      const acc = data.accounts[bet.bettorId] ?? emptyAccount(bet.bettorId);
      let won = false;
      let isRefund = false;

      if (bet.type === "winner") {
        if (!winnerId) isRefund = true;
        else won = bet.predictedWinnerId === winnerId;
      } else if (bet.type === "draw") {
        won = winnerId === null;
      } else if (bet.type === "double_chance") {
        won = winnerId === null || bet.predictedWinnerId === winnerId;
      } else if (bet.type === "handicap") {
        const pickedGoals = bet.predictedWinnerId === match.challenger ? cGoals : dGoals;
        const otherGoals = bet.predictedWinnerId === match.challenger ? dGoals : cGoals;
        won = pickedGoals - otherGoals >= 2;
      } else if (bet.type === "exact_score") {
        won = (bet.targetGoalsA === cGoals && bet.targetGoalsB === dGoals)
          || (bet.targetGoalsA === dGoals && bet.targetGoalsB === cGoals);
      } else if (bet.type === "over") {
        won = totalGoals > (bet.line ?? 0);
      } else if (bet.type === "under") {
        won = totalGoals < (bet.line ?? 0);
      } else if (bet.type === "btts_yes") {
        won = bothScored;
      } else if (bet.type === "btts_no") {
        won = !bothScored;
      }

      if (isRefund) {
        acc.coins += bet.amount;
        refunded.push(bet);
      } else if (won) {
        const payout = Math.round(bet.amount * bet.odd);
        acc.coins += payout;
        acc.totalBetWon += payout - bet.amount;
        payouts.push({ bettorId: bet.bettorId, payout, bet });
      } else {
        acc.totalBetLost += bet.amount;
      }

      data.accounts[bet.bettorId] = acc;
    }

    return data;
  });

  return { challengerCoins, challengedCoins, payouts, refunded };
}

export async function refundMatchBets(groupId: string, matchId: string): Promise<number> {
  let refundedCount = 0;

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const matchBets = data.bets.filter((b) => b.matchId === matchId);
    if (matchBets.length === 0) return data;
    data.bets = data.bets.filter((b) => b.matchId !== matchId);
    for (const bet of matchBets) {
      const acc = data.accounts[bet.bettorId] ?? emptyAccount(bet.bettorId);
      acc.coins += bet.amount;
      data.accounts[bet.bettorId] = acc;
      refundedCount += 1;
    }
    return data;
  });

  return refundedCount;
}

export async function transferCoins(
  groupId: string,
  fromId: string,
  toId: string,
  amount: number,
): Promise<
  | { ok: true; fromCoins: number; toCoins: number }
  | { ok: false; reason: "self_transfer" | "invalid_amount" | "insufficient_funds"; coins?: number }
> {
  if (fromId === toId) return { ok: false, reason: "self_transfer" };
  if (!Number.isInteger(amount) || amount < 1) return { ok: false, reason: "invalid_amount" };

  let result:
    | { ok: true; fromCoins: number; toCoins: number }
    | { ok: false; reason: "self_transfer" | "invalid_amount" | "insufficient_funds"; coins?: number } = {
    ok: false,
    reason: "invalid_amount",
  };

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const fromAcc = data.accounts[fromId] ?? emptyAccount(fromId);
    if (fromAcc.coins < amount) {
      result = { ok: false, reason: "insufficient_funds", coins: fromAcc.coins };
      return data;
    }
    const toAcc = data.accounts[toId] ?? emptyAccount(toId);
    fromAcc.coins -= amount;
    toAcc.coins += amount;
    data.accounts[fromId] = fromAcc;
    data.accounts[toId] = toAcc;
    result = { ok: true, fromCoins: fromAcc.coins, toCoins: toAcc.coins };
    return data;
  });

  return result;
}

export async function adminAdjustCoins(
  groupId: string,
  targetId: string,
  delta: number,
): Promise<{ ok: true; coins: number; applied: number } | { ok: false; reason: "invalid_amount" }> {
  if (!Number.isInteger(delta) || delta === 0) return { ok: false, reason: "invalid_amount" };

  let result: { ok: true; coins: number; applied: number } = { ok: true, coins: 0, applied: 0 };

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    const acc = data.accounts[targetId] ?? emptyAccount(targetId);
    const prev = acc.coins;
    acc.coins = Math.max(0, acc.coins + delta);
    data.accounts[targetId] = acc;
    result = { ok: true, coins: acc.coins, applied: acc.coins - prev };
    return data;
  });

  return result;
}

export async function resetAllCoins(groupId: string): Promise<{ resetCount: number }> {
  let resetCount = 0;

  await updateJson(economyPath(groupId), storageOptions(), (data) => {
    resetCount = Object.keys(data.accounts).length;
    data.accounts = {};
    data.bets = [];
    return data;
  });

  return { resetCount };
}
