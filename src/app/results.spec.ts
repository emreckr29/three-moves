import { describe, expect, it } from 'vitest';
import { dailyStatistics, recordScore, resultLabel, shareText } from './results';

describe('daily results', () => {
  it('preserves the first score across better and worse retries', () => {
    const first = recordScore(null, 8);
    const better = recordScore(first, 4);
    const worse = recordScore(better, 6);
    const solved = recordScore(worse, 0);

    expect(first).toEqual({ first: 8, best: 8 });
    expect(better).toEqual({ first: 8, best: 4 });
    expect(worse).toEqual({ first: 8, best: 4 });
    expect(solved).toEqual({ first: 8, best: 0 });
  });

  it('counts participation separately from Perfect days and UTC Perfect streaks', () => {
    const perfect = { first: 0, best: 0, attempts: 1 };
    const history = {
      '2026-10-30': perfect,
      '2026-10-31': perfect,
      '2026-11-01': perfect,
      '2026-11-02': { first: 4, best: 4, attempts: 1 },
      '2026-11-04': { first: 8, best: 0, attempts: 2 },
    };

    expect(dailyStatistics({}, '2026-11-01')).toEqual({
      daysPlayed: 0,
      perfectDays: 0,
      currentPerfectStreak: 0,
      longestPerfectStreak: 0,
    });
    expect(dailyStatistics(history, '2026-11-02')).toEqual({
      daysPlayed: 4,
      perfectDays: 3,
      currentPerfectStreak: 3,
      longestPerfectStreak: 3,
    });
    expect(dailyStatistics(history, '2026-11-03').currentPerfectStreak).toBe(0);
    expect(dailyStatistics(history, '2026-11-04')).toEqual({
      daysPlayed: 5,
      perfectDays: 4,
      currentPerfectStreak: 1,
      longestPerfectStreak: 3,
    });
  });

  it('shares the first and best scores and the total attempt count even with lights left', () => {
    const result = { first: 8, best: 4, attempts: 3 };
    const text = shareText('2026-11-19', result, 'https://minutepuff.com/');
    expect(text.split('\n')).toEqual([
      'Three Moves',
      'November 19, 2026 · Completed',
      '💡 First: 8/16',
      '🎯 Best: 4/16 lights left',
      '🔁 3 attempts',
      '',
      'Can you go lights out?',
      'https://minutepuff.com/',
    ]);
  });

  it('labels a first-attempt solve Perfect and a later solve Assisted', () => {
    expect(resultLabel({ first: 0, best: 0, attempts: 1 })).toBe('Perfect');
    expect(resultLabel({ first: 0, best: 0, attempts: 2 })).toBe('Assisted');
    expect(resultLabel({ first: 4, best: 0, attempts: 2 })).toBe('Assisted');
  });
});
