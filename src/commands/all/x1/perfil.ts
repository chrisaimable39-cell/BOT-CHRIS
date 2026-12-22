/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { formatX1Mention, getX1PlayerProfile } from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const perfilCommand: Command = {
  name: "perfil",
  aliases: ["perfilx1", "x1perfil"],
  description: "Shows a player's X1 profile and stats",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, t }) {
    const resolved = await resolveOptionalTargetLid(message, misa);
    if (resolved.status === "lid_failed") {
      await replyX1(misa, message, from, t("commands.x1.lidFailed"));
      return;
    }

    const target = resolved.status === "ok" ? resolved.lid : sender;
    const profile = await getX1PlayerProfile(from, target);
    const { stats, division, position, seasonNumber } = profile;
    const goalDiff = stats.goalsFor - stats.goalsAgainst;
    const goalDiffText = goalDiff > 0 ? `+${goalDiff}` : String(goalDiff);
    const winRate = stats.matches > 0 ? `${Math.round((stats.wins / stats.matches) * 100)}%` : "0%";
    const undefeated = stats.matches > 0 && stats.losses === 0
      ? t("commands.perfil.undefeatedYes")
      : t("commands.perfil.undefeatedNo");

    await replyX1(
      misa,
      message,
      from,
      t("commands.perfil.text", {
        season: String(seasonNumber),
        user: formatX1Mention(target),
        division: formatDivisionLabel(division, t),
        position: position ? `#${position}` : t("commands.perfil.unranked"),
        points: String(stats.points),
        matches: String(stats.matches),
        wins: String(stats.wins),
        draws: String(stats.draws),
        losses: String(stats.losses),
        goalsFor: String(stats.goalsFor),
        goalsAgainst: String(stats.goalsAgainst),
        goalDiff: goalDiffText,
        winRate,
        currentStreak: String(stats.currentStreak),
        bestStreak: String(stats.bestStreak),
        undefeated,
      }),
      [target],
    );
  },
};

export default perfilCommand;
