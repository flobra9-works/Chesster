import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';
import Board, { pieceUrl } from './Board.jsx';
import { germanSAN } from './lessons.js';

const pieceValues = [
  { type: 'p', name: 'Bauer', points: 1 },
  { type: 'n', name: 'Springer', points: 3 },
  { type: 'b', name: 'Läufer', points: 3 },
  { type: 'r', name: 'Turm', points: 5 },
  { type: 'q', name: 'Dame', points: 9 },
];
const pointsByPiece = Object.fromEntries(pieceValues.map(({ type, points }) => [type, points]));

const phases = [
  {
    title: 'Eröffnung',
    tips: [
      'Besetze oder kontrolliere das Zentrum mit Bauern und Figuren.',
      'Entwickle Springer und Läufer. Rochiere früh, wenn dein König dort sicher steht.',
    ],
  },
  {
    title: 'Mittelspiel',
    tips: [
      'Prüfe Drohungen und ungedeckte Figuren auf beiden Seiten.',
      'Wenn taktisch nichts ansteht, verbessere deine schlechteste Figur oder bring einen Turm auf eine offene Linie.',
    ],
  },
  {
    title: 'Endspiel',
    tips: [
      'Aktiviere deinen König, sobald er vor Mattangriffen sicher ist.',
      'Achte auf Freibauern. Zähle im Bauernrennen die Züge zur Umwandlung für beide Seiten.',
    ],
  },
];

const calculation = [
  {
    title: 'Wähle Kandidaten',
    text: 'Prüfe Schachs, Schlagzüge und direkte Drohungen zuerst. Ein ruhiger Zug kann die beste Verteidigung sein.',
  },
  {
    title: 'Spiele beide Seiten im Kopf',
    text: 'Rechne deinen Zug, dann die stärkste Antwort des Gegners und deinen nächsten Zug. Kann der Gegner vor dem erwarteten Rückschlag noch Schach geben?',
  },
  {
    title: 'Bewerte die Endstellung',
    text: 'Rechne die erzwungenen Schläge zu Ende. Vergleiche dann Material, Königssicherheit und aktive Figuren.',
  },
  {
    title: 'Prüfe deinen gewählten Zug',
    text: 'Sieh noch einmal aufs Brett. Kann der Gegner nach deinem Zug mattsetzen, gefährlich Schach geben oder Material gewinnen?',
  },
];

const startingFen = '6k1/5ppp/2p5/3p4/4P3/8/5PPP/3R2K1 w - - 0 1';

const exchangeLines = [
  {
    label: 'Bauer zuerst',
    moves: [
      ['exd5', 'Der weiße Bauer von e4 schlägt den schwarzen Bauern auf d5.'],
      ['cxd5', 'Schwarz schlägt mit dem Bauern von c6 zurück. Beide Seiten haben einen Bauern verloren.'],
      ['Rxd5', 'Weiß schlägt den zweiten schwarzen Bauern. Zwei gewonnene Bauern minus ein verlorener Bauer ergeben einen Punkt für Weiß.'],
    ],
  },
  {
    label: 'Turm zuerst',
    moves: [
      ['Rxd5', 'Der weiße Turm von d1 schlägt den schwarzen Bauern auf d5.'],
      ['cxd5', 'Schwarz schlägt den Turm mit dem Bauern von c6. Weiß hat einen Turm für einen Bauern abgegeben.'],
      ['exd5', 'Weiß schlägt den zweiten schwarzen Bauern. Zwei gewonnene Bauern kosten einen Turm. Die Bilanz für Weiß ist minus drei Punkte.'],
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
      <h2 id="exchange-heading">Angreifer und Verteidiger zählen</h2>
      <p>Frage, wer auf dem Feld legal schlagen kann. Fesselungen und Schachs können einen Rückschlag verhindern.
        Prüfe zuerst den Schlag mit der günstigsten Figur und zähle nach jedem Schlag neu. Geöffnete Linien können weitere Figuren ins Spiel bringen.</p>
      <div className="exchange-layout">
        <div className="board-card exchange-board">
          <div className="board-strip"><span>Abtausch auf d5</span><span className="board-caption">Weiß unten</span></div>
          <div className="board-frame">
            <Board game={position} side="w" targets={['d5']} lastMove={animate ? step?.move : undefined} interactive={false} />
          </div>
        </div>
        <div className="exchange-controls">
          <p>In der Startstellung greifen der <strong>Bauer auf e4</strong> und der <strong>Turm auf d1</strong> an.
            Der <strong>Bauer auf c6</strong> verteidigt. Vergleiche beide Schlagfolgen.</p>
          <div className="mode-switch" role="group" aria-label="Schlagreihenfolge">
            {exchangeLines.map(({ label }, index) => (
              <button key={label} type="button" aria-pressed={line === index}
                onClick={() => setPosition({ line: index, ply: 0, animate: false })}>{label}</button>
            ))}
          </div>
          <div className="exchange-step" aria-live="polite">
            <div className="exchange-step-heading">
              <strong>{step ? germanSAN(step.move.san) : 'Startstellung'}</strong>
              <span>{ply} / {steps.length}</span>
            </div>
            <p>{step?.explanation ?? 'Spiele die Schlagzüge einzeln durch und vergleiche die Materialbilanz.'}</p>
            <strong>Materialbilanz für Weiß: {score} {Math.abs(balance) === 1 ? 'Punkt' : 'Punkte'}</strong>
          </div>
          <div className="exchange-actions">
            <button type="button" className="secondary-button" disabled={ply === 0}
              onClick={() => setPosition({ line, ply: ply - 1, animate: false })}><ArrowLeft size={16} aria-hidden="true" /> Zurück</button>
            <button type="button" className="primary-button" disabled={ply === steps.length}
              onClick={() => setPosition({ line, ply: ply + 1, animate: true })}>Nächster Zug <ArrowRight size={16} aria-hidden="true" /></button>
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
        <h2 id="routine-heading">Vor jedem Zug</h2>
        <ol>
          <li><strong>Was droht?</strong><p>Was hat der letzte Zug verändert? Suche zuerst nach Mattgefahr und angegriffenen Figuren.</p></li>
          <li><strong>Was kann ich tun?</strong><p>Beantworte zuerst akute Drohungen. Vergleiche dann zwei sinnvolle Züge für deinen Plan.</p></li>
          <li><strong>Was kann der Gegner erwidern?</strong><p>Stell dir den Zug auf dem Brett vor. Suche die stärkste Antwort, bevor du ziehst.</p></li>
        </ol>
      </section>

      <section aria-labelledby="phase-principles-heading">
        <h2 id="phase-principles-heading">Worauf es in jeder Partiephase ankommt</h2>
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
          <h2 id="calculation-heading">So rechnest du eine Variante</h2>
          <ol className="calculation-steps">
            {calculation.map(({ title, text }) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}
          </ol>
          <p className="rapid-tip"><Clock3 size={17} aria-hidden="true" /><span><strong>Bei 10-Minuten-Rapid</strong> reicht in ruhigen Stellungen oft der kurze Check. Nimm dir bei Mattdrohungen, Opfern und unklaren Abtäuschen mehr Zeit.</span></p>
        </section>

        <section className="principle-card" aria-labelledby="material-heading">
          <h2 id="material-heading">Figurenwerte als Faustregel</h2>
          <dl className="piece-values">
            {pieceValues.map(({ type, name, points }) => (
              <div key={type}>
                <dt><img src={pieceUrl('w', type)} alt="" />{name}</dt>
                <dd>{points} {points === 1 ? 'Punkt' : 'Punkte'}</dd>
              </div>
            ))}
          </dl>
          <p>Die Werte helfen, Abtäusche einzuschätzen. Königssicherheit und Mattgefahr haben Vorrang. Ein aktiver Stein kann in der konkreten Stellung mehr wert sein.</p>
        </section>
      </div>

      <ExchangeExample />
      <button className="text-button principle-practice" type="button" onClick={onPractice}>
        Ungedeckte Figuren üben <ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
