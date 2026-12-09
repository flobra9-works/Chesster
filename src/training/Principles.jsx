import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';
import Board, { pieceUrl } from './Board.jsx';

const pieceValues = [
  { type: 'p', name: 'Pawn', points: 1 },
  { type: 'n', name: 'Knight', points: 3 },
  { type: 'b', name: 'Bishop', points: 3 },
  { type: 'r', name: 'Rook', points: 5 },
  { type: 'q', name: 'Queen', points: 9 },
];
const pointsByPiece = Object.fromEntries(pieceValues.map(({ type, points }) => [type, points]));

const phases = [
  {
    title: 'Opening',
    tips: [
      'Occupy or control the center with pawns and pieces.',
      'Develop knights and bishops. Castle early if your king will be safe there.',
    ],
  },
  {
    title: 'Middlegame',
    tips: [
      'Look for threats and hanging pieces on both sides.',
      'If there are no urgent tactics, improve your least active piece or put a rook on an open file.',
    ],
  },
  {
    title: 'Endgame',
    tips: [
      'Bring your king into play once it is safe from mating attacks.',
      'Watch for passed pawns. In a pawn race, count the moves to promotion for both sides.',
    ],
  },
];

const calculation = [
  {
    title: 'Pick candidate moves',
    text: 'Look at checks, captures, and direct threats first. A quiet move can be the best defense.',
  },
  {
    title: 'Play both sides in your head',
    text: 'Calculate your move, the strongest reply, and your follow-up. Can your opponent give check before the expected recapture?',
  },
  {
    title: 'Evaluate the final position',
    text: 'Calculate the forcing captures to the end. Then compare material, king safety, and piece activity.',
  },
  {
    title: 'Double-check your chosen move',
    text: 'Look at the board again. After your move, can the opponent mate you, give a dangerous check, or win material?',
  },
];

const startingFen = '6k1/5ppp/2p5/3p4/4P3/8/5PPP/3R2K1 w - - 0 1';

const exchangeLines = [
  {
    label: 'Pawn first',
    moves: [
      ['exd5', 'The White pawn on e4 takes the Black pawn on d5.'],
      ['cxd5', 'Black recaptures with the c6-pawn. Both sides have lost a pawn.'],
      ['Rxd5', 'White takes the second Black pawn. Two pawns gained minus one lost leaves White one point ahead in the exchange.'],
    ],
  },
  {
    label: 'Rook first',
    moves: [
      ['Rxd5', 'The White rook on d1 takes the Black pawn on d5.'],
      ['cxd5', 'Black captures the rook with the c6-pawn. White has given up a rook for a pawn.'],
      ['exd5', 'White takes the second Black pawn. Two pawns for a rook leaves White three points down in the exchange.'],
    ],
  },
].map(({ label, moves }) => {
  const game = new Chess(startingFen);
  let balance = 0;
  const steps = moves.map(([san, explanation]) => {
    const move = game.move(san);
    balance += (move.color === 'w' ? 1 : -1) * pointsByPiece[move.captured];
    return { move, balance, explanation };
  });
  return { label, steps };
});

function ExchangeExample() {
  const [{ line, ply, animate }, setPosition] = useState({ line: 0, ply: 0, animate: false });
  const { steps } = exchangeLines[line];
  const step = steps[ply - 1];
  const position = new Chess(step?.move.after ?? startingFen);
  const balance = step?.balance ?? 0;
  const score = balance < 0 ? `−${-balance}` : balance > 0 ? `+${balance}` : '0';

  return (
    <section className="principle-card exchange" aria-labelledby="exchange-heading">
      <h2 id="exchange-heading">Counting attackers and defenders</h2>
      <p>Ask which pieces can legally capture on the square. Pins and checks can prevent a recapture.
        Look at the least valuable attacker first and count again after each capture. Open lines can bring new pieces into the exchange.</p>
      <div className="exchange-layout">
        <div className="board-card exchange-board">
          <div className="board-strip"><span>Exchange on d5</span><span className="board-caption">White at the bottom</span></div>
          <div className="board-frame">
            <Board game={position} side="w" targets={['d5']} lastMove={animate ? step?.move : undefined} interactive={false} />
          </div>
        </div>
        <div className="exchange-controls">
          <p>In the starting position, the <strong>e4-pawn</strong> and the <strong>d1-rook</strong> attack d5.
            The <strong>c6-pawn</strong> defends it. Compare the two capture orders.</p>
          <div className="mode-switch" role="group" aria-label="Capture order">
            {exchangeLines.map(({ label }, index) => (
              <button key={label} type="button" aria-pressed={line === index}
                onClick={() => setPosition({ line: index, ply: 0, animate: false })}>{label}</button>
            ))}
          </div>
          <div className="exchange-step" aria-live="polite">
            <div className="exchange-step-heading">
              <strong>{step ? step.move.san : 'Starting position'}</strong>
              <span>{ply} / {steps.length}</span>
            </div>
            <p>{step?.explanation ?? 'Step through the captures and compare the material balance.'}</p>
            <strong>Material balance for White: {score} {Math.abs(balance) === 1 ? 'point' : 'points'}</strong>
          </div>
          <div className="exchange-actions">
            <button type="button" className="secondary-button" disabled={ply === 0}
              onClick={() => setPosition({ line, ply: ply - 1, animate: false })}><ArrowLeft size={16} aria-hidden="true" /> Back</button>
            <button type="button" className="primary-button" disabled={ply === steps.length}
              onClick={() => setPosition({ line, ply: ply + 1, animate: true })}>Next move <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Principles({ onPractice }) {
  return (
    <div className="principles">
      <section className="principle-card move-routine" aria-labelledby="routine-heading">
        <h2 id="routine-heading">Before every move</h2>
        <ol>
          <li><strong>What is the threat?</strong><p>What changed on the last move? Look for mate threats and attacked pieces first.</p></li>
          <li><strong>What can I do?</strong><p>Deal with urgent threats, then compare two moves that fit your plan.</p></li>
          <li><strong>How can my opponent reply?</strong><p>Picture your move on the board. Look for the strongest reply before you play it.</p></li>
        </ol>
      </section>

      <section aria-labelledby="phase-principles-heading">
        <h2 id="phase-principles-heading">What matters in each phase</h2>
        <div className="principle-phases">
          {phases.map(({ title, tips }) => (
            <article key={title} className="principle-card">
              <h3>{title}</h3>
              <ul>{tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <div className="principle-reference">
        <section className="principle-card" aria-labelledby="calculation-heading">
          <h2 id="calculation-heading">How to calculate a line</h2>
          <ol className="calculation-steps">
            {calculation.map(({ title, text }) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}
          </ol>
          <p className="rapid-tip"><Clock3 size={17} aria-hidden="true" /><span><strong>In 10-minute rapid</strong>, a quick check is often enough in quiet positions. Spend longer on mate threats, sacrifices, and unclear exchanges.</span></p>
        </section>

        <section className="principle-card" aria-labelledby="material-heading">
          <h2 id="material-heading">Piece values as a rule of thumb</h2>
          <dl className="piece-values">
            {pieceValues.map(({ type, name, points }) => (
              <div key={type}>
                <dt><img src={pieceUrl('w', type)} alt="" />{name}</dt>
                <dd>{points} {points === 1 ? 'point' : 'points'}</dd>
              </div>
            ))}
          </dl>
          <p>Use these values to judge trades. King safety and mate threats come first, and an active piece may be worth more in a given position.</p>
        </section>
      </div>

      <ExchangeExample />
      <button className="text-button principle-practice" type="button" onClick={onPractice}>
        Practice hanging pieces <ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
