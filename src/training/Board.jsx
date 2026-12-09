import React, { useRef, useState } from 'react';
import { sideName } from './lessons.js';

const files = 'abcdefgh';
const pieceNames = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };

export const pieceUrl = (color, type) => `${import.meta.env.BASE_URL}pieces/${color}${type.toUpperCase()}.png`;

function coordinates(square, side) {
  const x = files.indexOf(square[0]);
  const y = Number(square[1]) - 1;
  return side === 'w' ? [x, 7 - y] : [7 - x, y];
}

const arrowKeys = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

export default function Board({ game, side, selected, targets = [], onSquare, hint, lastMove, interactive }) {
  const buttons = useRef([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const position = game.board();
  const ranks = side === 'w' ? position : position.toReversed().map(rank => rank.toReversed());
  const displayFiles = side === 'w' ? files : 'hgfedcba';

  function navigate(event, row, column) {
    const direction = arrowKeys[event.key];
    if (!direction) return;
    event.preventDefault();
    const [dy, dx] = direction;
    const nextRow = Math.max(0, Math.min(7, row + dy));
    const nextColumn = Math.max(0, Math.min(7, column + dx));
    buttons.current[nextRow * 8 + nextColumn]?.focus();
  }

  return (
    <div className="board" role="group" aria-label="Chessboard. Use the arrow keys to navigate squares."
      aria-disabled={!interactive}>
      {ranks.flatMap((rank, row) => rank.map((piece, column) => {
        const file = displayFiles[column];
        const rankNumber = side === 'w' ? 8 - row : row + 1;
        const square = file + rankNumber;
        const index = row * 8 + column;
        const moved = piece && lastMove?.to === square;
        const [fromX, fromY] = moved ? coordinates(lastMove.from, side) : [column, row];
        const classes = [
          'square',
          (row + column) % 2 ? 'dark' : 'light',
          (lastMove?.from === square || moved) && 'last-move',
          moved && 'moved-square',
          selected === square && 'selected',
          hint?.from === square && 'hint-origin',
          (targets.includes(square) || hint?.to === square) && (piece ? 'capture-target' : 'target'),
        ].filter(Boolean).join(' ');

        return (
          <button key={square} ref={element => { buttons.current[index] = element; }} className={classes}
            aria-label={piece ? `${square}, ${pieceNames[piece.type]} (${sideName(piece.color)})` : square}
            aria-pressed={selected === square} aria-disabled={!interactive}
            tabIndex={index === focusIndex ? 0 : -1}
            onFocus={() => setFocusIndex(index)} onKeyDown={event => navigate(event, row, column)}
            onClick={event => interactive && onSquare(square, event.currentTarget)}>
            {piece && <img className={moved ? 'piece moving' : 'piece'}
              key={moved ? lastMove.san : 'still'}
              src={pieceUrl(piece.color, piece.type)} alt="" draggable="false"
              style={moved ? {
                '--move-x': `${(fromX - column) * 100}%`,
                '--move-y': `${(fromY - row) * 100}%`,
              } : undefined} />}
            {column === 0 && <span className="coordinate rank" aria-hidden="true">{rankNumber}</span>}
            {row === 7 && <span className="coordinate file" aria-hidden="true">{file}</span>}
          </button>
        );
      }))}
    </div>
  );
}
