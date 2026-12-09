import { Chess } from 'chess.js';

export function lineAsSan(fen, uciMoves) {
  const chess = new Chess(fen);
  const moves = [];
  for (const uci of uciMoves) {
    const moveNumber = chess.moveNumber();
    try {
      const move = chess.move({
        from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4],
      });
      const prefix = move.color === 'w' ? `${moveNumber}. ` : moves.length === 0 ? `${moveNumber}… ` : '';
      moves.push(prefix + move.san);
    } catch {
      break;
    }
  }
  return moves.join(' ');
}

export async function evaluatePosition(engine, fen, depth) {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return { score: { type: 'mate', value: 0 }, bestMove: null, pv: [] };
  if (chess.isDraw()) return { score: { type: 'cp', value: 0 }, bestMove: null, pv: [] };
  return engine.evaluate(fen, depth);
}

export function evaluationDelta(before, after) {
  if (!before?.score || !after?.score) return null;
  // UCI scores are relative to the side to move. After the move that is the opponent.
  const prior = before.score;
  const reply = after.score;
  if (reply.type === 'mate' && reply.value > 0 && !(prior.type === 'mate' && prior.value < 0)) {
    return { label: 'Allowed a forced mate', severity: 10_000 };
  }
  if (prior.type === 'mate' && prior.value > 0 && !(reply.type === 'mate' && reply.value <= 0)) {
    return { label: 'Missed a forced mate', severity: 9_000 };
  }
  if (prior.type !== 'cp' || reply.type !== 'cp') return null;
  const loss = prior.value + reply.value;
  return loss >= 150 ? { label: `Evaluation dropped ${(loss / 100).toFixed(1)}`, severity: loss } : null;
}

export async function reviewGame(engine, moves, playerColor, onProgress, depth = 10) {
  const positions = moves.flatMap((move, ply) => move.color === playerColor ? [{ move, ply }] : []);
  const turningPoints = [];
  onProgress(0, positions.length);
  for (const [index, { move, ply }] of positions.entries()) {
    const before = await evaluatePosition(engine, move.before, depth);
    const after = await evaluatePosition(engine, move.after, depth);
    const change = evaluationDelta(before, after);
    if (change) {
      turningPoints.push({
        ...change, ply, played: move.san, best: lineAsSan(move.before, [before.bestMove].filter(Boolean)),
        line: lineAsSan(move.before, (before.pv ?? []).slice(0, 6)),
      });
    }
    onProgress(index + 1, positions.length);
  }
  return turningPoints.sort((a, b) => b.severity - a.severity).slice(0, 5);
}

export function evaluationLabel(result, side) {
  if (!result.score) return 'Evaluation unavailable';
  const { type, value } = result.score;
  if (type === 'mate') {
    if (value === 0) return `${side === 'w' ? 'White' : 'Black'} is checkmated`;
    const winning = value > 0 ? side : side === 'w' ? 'b' : 'w';
    return `${winning === 'w' ? 'White' : 'Black'} mates in ${Math.abs(value)}`;
  }
  const advantage = side === 'w' ? value : -value;
  return `${advantage > 0 ? '+' : ''}${(advantage / 100).toFixed(2)} for White`;
}
