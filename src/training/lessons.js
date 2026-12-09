import { Chess } from 'chess.js';
import { endgames, middlegames } from './exercises.js';
import { repertoire } from './openings.js';

const lessonGroups = {
  opening: repertoire,
  middlegame: middlegames,
  endgame: endgames,
};

export const lessons = Object.entries(lessonGroups).flatMap(([phase, definitions]) =>
  definitions.map(({ fen, moves, ...lesson }) => {
    const chess = new Chess(fen);
    const plies = moves.map(([san, title, explanation]) => {
      const moveNumber = chess.moveNumber();
      return { ...chess.move(san), moveNumber, title, explanation };
    });
    return {
      ...lesson,
      phase,
      plies,
      cards: plies.flatMap((move, ply) =>
        move.color === lesson.side ? [{ id: `${lesson.id}:${ply}`, lessonId: lesson.id, ply }] : []),
    };
  }),
);

export const lessonsByPhase = Object.fromEntries(Object.keys(lessonGroups).map(phase =>
  [phase, lessons.filter(lesson => lesson.phase === phase)],
));
export const cards = lessons.flatMap(lesson => lesson.cards);
export const lessonsById = Object.fromEntries(lessons.map(lesson => [lesson.id, lesson]));
export const sideName = color => color === 'w' ? 'Weiß' : 'Schwarz';

export function positionAt(lesson, ply, lastMove) {
  return new Chess(lastMove?.after ?? lesson.plies[ply]?.before ?? lesson.plies.at(-1).after);
}

export function acceptsMove(lesson, ply, move) {
  if (move.san === lesson.plies[ply].san) return true;
  return lesson.goal === 'mate' && ply === lesson.plies.length - 1 && new Chess(move.after).isCheckmate();
}

const germanPieces = { B: 'L', N: 'S', R: 'T', Q: 'D', K: 'K' };

export function germanSAN(san) {
  return san.replace(/[BNRQK]/g, piece => germanPieces[piece]);
}
