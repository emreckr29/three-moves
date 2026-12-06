import { createDailyGame } from './daily-puzzle';
import {
  BOARD_SIZE,
  gameStatus,
  lightsRemaining,
  MOVE_LIMIT,
  playMove,
  type GameState,
  type Move,
} from './game';
import { recordScore, type DailyResult, type DailyScores, type ResultHistory } from './results';

type SaveKind = 'attempt' | 'win';

export interface DailyProgress {
  readonly game: GameState;
  readonly scores: DailyScores | null;
  readonly attempts: number;
}

export function dailyResult({ scores, attempts }: DailyProgress): DailyResult | null {
  return scores && { ...scores, attempts };
}

export function progressKey(date: string, kind: SaveKind): string {
  return `three-moves:v0.3:${date}:${kind}`;
}

export function loadProgress(date: string): DailyProgress {
  const initial = createDailyGame(date);
  const win =
    readProgress(progressKey(date, 'win'), initial) ??
    readProgress(`three-moves:v0.2:${date}:win`, initial);
  if (win && gameStatus(win.game) === 'perfect') return win;

  return (
    readProgress(progressKey(date, 'attempt'), initial) ??
    readProgress(`three-moves:v0.2:${date}:attempt`, initial) ?? {
      game: initial,
      scores: null,
      attempts: 0,
    }
  );
}

function readProgress(key: string, initial: GameState): DailyProgress | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    const moves = saved && typeof saved === 'object' && 'moves' in saved ? saved.moves : saved;
    if (Array.isArray(moves) && moves.length <= MOVE_LIMIT && moves.every(isMove)) {
      const game = moves.reduce((game, [row, column]) => playMove(game, row, column), initial);
      if (Array.isArray(saved)) {
        if (gameStatus(game) === 'playing') return { game, scores: null, attempts: 0 };
        return { game, scores: recordScore(null, lightsRemaining(game)), attempts: 1 };
      }
      if (saved && typeof saved === 'object' && 'result' in saved) {
        if (isDailyResult(saved.result)) {
          const { first, best, attempts } = saved.result;
          return { game, scores: { first, best }, attempts };
        }
        if (saved.result === null && gameStatus(game) === 'playing') {
          const attempts = 'attempts' in saved ? saved.attempts : 0;
          if (isAttemptCount(attempts)) return { game, scores: null, attempts };
        }
      }
    }
  } catch {
    // The puzzle is still playable when storage is unavailable or the save is invalid.
  }

  return null;
}

export function saveProgress(
  date: string,
  previous: DailyProgress,
  game: GameState,
): DailyProgress {
  const saved = loadProgress(date);
  if (gameStatus(saved.game) === 'perfect' || saved.attempts > previous.attempts) {
    return saved;
  }

  const previousStatus = gameStatus(previous.game);
  if (
    previousStatus === 'perfect' ||
    (game.moves.length === 0 && previous.game.moves.length === 0) ||
    (game.moves.length > 0 && previousStatus !== 'playing')
  )
    return previous;

  const status = gameStatus(game);
  const completed = status !== 'playing';
  const abandoned = game.moves.length === 0 && previousStatus === 'playing';
  const next = {
    game,
    scores: completed ? recordScore(previous.scores, lightsRemaining(game)) : previous.scores,
    attempts: previous.attempts + Number(completed || abandoned),
  };
  const result = dailyResult(next);

  try {
    // Retain the existing win key so an older attempt cannot overwrite a Perfect result.
    const kind = status === 'perfect' ? 'win' : 'attempt';
    const snapshot = { moves: game.moves, result };
    localStorage.setItem(
      progressKey(date, kind),
      JSON.stringify(
        result || next.attempts === 0 ? snapshot : { ...snapshot, attempts: next.attempts },
      ),
    );
  } catch {
    // Keep the current attempt in memory when the browser cannot save it.
  }

  return next;
}

export function loadResultHistory(): ResultHistory {
  const dates = new Set<string>();
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      const date = key?.match(/^three-moves:v0\.[23]:(\d{4}-\d{2}-\d{2}):(attempt|win)$/)?.[1];
      if (date && Number.isFinite(Date.parse(date))) dates.add(date);
    }
  } catch {
    // Statistics can still include the current in-memory result.
  }

  const history: Partial<Record<string, DailyResult>> = {};
  for (const date of dates) {
    const result = dailyResult(loadProgress(date));
    if (result) history[date] = result;
  }
  return history;
}

export function isProgressKey(key: string | null): boolean {
  return key === null || /^three-moves:v0\.[23]:/.test(key);
}

function isDailyResult(value: unknown): value is DailyResult {
  if (typeof value !== 'object' || value === null) return false;
  const { first, best, attempts } = value as Partial<DailyResult>;
  return (
    typeof first === 'number' &&
    Number.isInteger(first) &&
    first <= BOARD_SIZE ** 2 &&
    typeof best === 'number' &&
    Number.isInteger(best) &&
    best >= 0 &&
    best <= first &&
    isAttemptCount(attempts) &&
    attempts > 0
  );
}

function isAttemptCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isMove(value: unknown): value is Move {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((index) => Number.isInteger(index) && index >= 0 && index < BOARD_SIZE)
  );
}
