import { formatPuzzleDate } from './daily-puzzle';
import { BOARD_SIZE } from './game';

const DAY_MS = 86_400_000;

export interface DailyScores {
  readonly first: number;
  readonly best: number;
}

export interface DailyResult extends DailyScores {
  readonly attempts: number;
}

export type ResultHistory = Readonly<Partial<Record<string, DailyResult>>>;

export function recordScore(previous: DailyScores | null, lights: number): DailyScores {
  return {
    first: previous?.first ?? lights,
    best: Math.min(previous?.best ?? lights, lights),
  };
}

export function resultLabel(result: DailyResult): 'Perfect' | 'Assisted' | 'Completed' {
  if (result.best !== 0) return 'Completed';
  return result.attempts === 1 ? 'Perfect' : 'Assisted';
}

export function dailyStatistics(history: ResultHistory, today: string) {
  const played = Object.keys(history).filter((date) => date <= today && history[date]);
  const perfect = played.filter((date) => history[date]?.best === 0).sort();
  let previousPerfect = -Infinity;
  let streak = 0;
  let longestPerfectStreak = 0;

  for (const date of perfect) {
    const day = Date.parse(date);
    streak = day - previousPerfect === DAY_MS ? streak + 1 : 1;
    longestPerfectStreak = Math.max(longestPerfectStreak, streak);
    previousPerfect = day;
  }

  return {
    daysPlayed: played.length,
    perfectDays: perfect.length,
    currentPerfectStreak: Date.parse(today) - previousPerfect <= DAY_MS ? streak : 0,
    longestPerfectStreak,
  };
}

export function shareText(date: string, result: DailyResult, productionGameUrl: string): string {
  const lightCount = BOARD_SIZE ** 2;
  return [
    'Three Moves',
    `${formatPuzzleDate(date)} · ${resultLabel(result)}`,
    `💡 First: ${result.first}/${lightCount}`,
    `🎯 Best: ${result.best}/${lightCount} lights left`,
    `🔁 ${result.attempts} ${result.attempts === 1 ? 'attempt' : 'attempts'}`,
    '',
    'Can you go lights out?',
    productionGameUrl,
  ].join('\n');
}
