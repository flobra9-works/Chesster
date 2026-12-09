import { Chess } from 'chess.js';

export const trainingProfile = {
  username: 'BanditOle',
  timeClass: 'rapid',
  timeControl: '600',
  startingRating: 500,
  targetRating: 1500,
};

/**
 * Converts one entry from a Chess.com monthly archive into the format an
 * analysis adapter consumes. Returns null for out-of-scope games.
 */
export function normalizeChessComGame(entry, profile = trainingProfile) {
  if (entry?.time_class !== profile.timeClass || entry.time_control !== profile.timeControl
      || entry.rules !== 'chess' || typeof entry.url !== 'string' || typeof entry.pgn !== 'string') {
    return null;
  }

  const username = profile.username.toLowerCase();
  const playerColor = entry.white?.username?.toLowerCase() === username ? 'w'
    : entry.black?.username?.toLowerCase() === username ? 'b' : null;
  if (!playerColor) return null;

  const game = new Chess();
  game.loadPgn(entry.pgn);
  const moves = game.history({ verbose: true });
  return {
    id: entry.url,
    playerColor,
    pgn: entry.pgn,
    initialFen: moves[0]?.before ?? game.fen(),
    moves: moves.map(({ color, from, to, promotion, san, before, after }) => ({
      color, uci: `${from}${to}${promotion ?? ''}`, san, before, after,
    })),
  };
}

/**
 * @typedef {{ fen: string, depth: number, signal?: AbortSignal }} EngineRequest
 * @typedef {{ type: 'cp' | 'mate', value: number }} EngineScore From the side to move.
 * @typedef {{ bestMove: string | null, score: EngineScore, pv: string[] }} EngineResult
 * @typedef {{ evaluate(request: EngineRequest): Promise<EngineResult> }} AnalysisEngine
 */
