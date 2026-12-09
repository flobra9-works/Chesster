import { Chess } from 'chess.js';

export const trainingProfile = {
  username: 'BanditOle',
  timeClass: 'rapid',
  timeControl: '600',
  startingRating: 500,
  targetRating: 1500,
};

export const gameLimit = 100;
export const chessComApi = 'https://api.chess.com/pub/player/banditole/games/archives';
const gameUrl = /^https:\/\/(?:www\.)?chess\.com\/game\/live\/\d+$/;
const archiveUrl = /^https:\/\/api\.chess\.com\/pub\/player\/banditole\/games\/\d{4}\/\d{2}$/i;

export function normalizeChessComGame(entry, profile = trainingProfile) {
  if (
    entry?.rated !== true || entry.time_class !== profile.timeClass || entry.time_control !== profile.timeControl
    || entry.rules !== 'chess' || !gameUrl.test(entry.url) || typeof entry.pgn !== 'string'
    || !Number.isSafeInteger(entry.end_time) || entry.end_time <= 0
  ) return null;

  const username = profile.username.toLowerCase();
  const playerColor = entry.white?.username?.toLowerCase() === username ? 'w'
    : entry.black?.username?.toLowerCase() === username ? 'b' : null;
  if (!playerColor) return null;

  const game = new Chess();
  game.loadPgn(entry.pgn);
  const moves = game.history({ verbose: true });
  const result = game.getHeaders().Result;
  if (!moves.length || !['1-0', '0-1', '1/2-1/2'].includes(result)) return null;

  return {
    id: entry.url,
    playerColor,
    opponent: playerColor === 'w' ? entry.black?.username ?? 'Unknown opponent' : entry.white?.username ?? 'Unknown opponent',
    playedAt: entry.end_time,
    result,
    initialFen: moves[0].before,
    moves: moves.map(move => move.san),
  };
}

export function replayGame(record) {
  const chess = new Chess(record.initialFen);
  return record.moves.map(san => chess.move(san));
}

export function outcomeFor(record) {
  if (record.result === '1/2-1/2') return 'Draw';
  return record.result === (record.playerColor === 'w' ? '1-0' : '0-1') ? 'Win' : 'Loss';
}

export function latestGames(games) {
  return [...new Map(games.map(game => [game.id, game])).values()]
    .sort((a, b) => b.playedAt - a.playedAt || b.id.localeCompare(a.id))
    .slice(0, gameLimit);
}

async function getJson(url, { signal, fetcher }) {
  let response;
  try {
    response = await fetcher(url, { signal, headers: { Accept: 'application/json' } });
  } catch (issue) {
    if (signal?.aborted) throw issue;
    throw new Error('Could not connect to Chess.com.');
  }
  if (!response.ok) throw new Error(`Chess.com returned HTTP ${response.status}.`);
  return response.json();
}

export async function importLatestGames({ signal, fetcher = fetch } = {}) {
  const options = { signal, fetcher };
  const index = await getJson(chessComApi, options);
  if (!Array.isArray(index.archives)) throw new Error('Chess.com returned an invalid archive list.');
  const archives = [...new Set(index.archives.filter(url => archiveUrl.test(url)))].sort().reverse();
  if (index.archives.length && !archives.length) throw new Error('Chess.com returned unexpected archive URLs.');

  let games = [];
  let skipped = 0;
  for (const archive of archives) {
    const month = await getJson(archive, options);
    if (!Array.isArray(month.games)) throw new Error('Chess.com returned an invalid monthly archive.');
    const normalized = [];
    for (const entry of month.games) {
      try {
        const game = normalizeChessComGame(entry);
        if (game) normalized.push(game);
      } catch {
        skipped += 1;
      }
    }
    games = latestGames([...games, ...normalized]);
    if (games.length === gameLimit) break;
  }
  return { games, skipped, importedAt: new Date().toISOString() };
}
