import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleCheck,
  Crosshair, Lightbulb, RotateCcw, Target,
} from 'lucide-react';
import Board, { pieceUrl } from './Board.jsx';
import { acceptsMove, germanSAN, positionAt, sideName } from './lessons.js';
import { phaseInfo } from './phases.js';
import { openingSampleLabel, openingWinLabel } from './LessonCatalog.jsx';
import stats from './opening-stats.json';

const initialState = ply => ({
  ply, selected: null, lastMove: null, feedback: null, rated: false, hint: false, promotions: [],
});
const promotionNames = { q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' };
const moveLabel = move => `${move.moveNumber}${move.color === 'w' ? '.' : '…'} ${germanSAN(move.san)}`;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function MoveLine({ moves, ply, learning, lastMove, onJump }) {
  return (
    <ol className="move-line" aria-label="Zugfolge">
      {moves.map((move, index) => {
        const visible = learning || index < ply;
        return (
          <li key={index}>
            {(move.color === 'w' || index === 0) && <span className="move-number">{move.moveNumber}{move.color === 'w' ? '.' : '…'}</span>}
            {learning ? (
              <button type="button" className={`notation ${index === ply ? 'current' : ''}`}
                onClick={() => onJump(index)}
                aria-current={index === ply ? 'step' : undefined}
                aria-label={`Zur Stellung vor ${moveLabel(move)}`}>
                {germanSAN(move.san)}
              </button>
            ) : <span className={`notation ${index === ply ? 'current' : ''}`}>{visible ? germanSAN(index === ply - 1 && lastMove ? lastMove.san : move.san) : '·'}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export default function TrainingSession({
  lesson, mode, onMode, review, onNext, onAnswer, onComplete, reviewIndex, reviewLength,
}) {
  const learning = mode === 'learn';
  const startPly = review?.ply ?? 0;
  const [state, setState] = useState(() => initialState(startPly));
  const { ply, selected, lastMove, rated, hint, feedback, promotions } = state;
  const opening = lesson.phase === 'opening';
  const openingStat = stats.entries[lesson.id];
  const promotionTrigger = useRef(null);
  const endPly = review ? review.ply + 1 : lesson.plies.length;
  const done = ply === endPly;
  const next = done ? null : lesson.plies[ply];
  const waiting = !learning && !done && next.color !== lesson.side;
  const game = useMemo(() => positionAt(lesson, ply, lastMove), [lesson, ply, lastMove]);
  const legalMoves = selected ? game.moves({ square: selected, verbose: true }) : [];

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => {
      setState(current => ({
        ...initialState(current.ply + 1),
        lastMove: next,
        feedback: current.feedback,
      }));
    }, prefersReducedMotion() ? 80 : 470);
    return () => clearTimeout(timer);
  }, [waiting, next]);

  function play(move, answered = false) {
    const nextPly = ply + 1;
    setState({
      ...initialState(nextPly),
      lastMove: move,
      feedback: answered
        ? { type: 'success', text: move.explanation }
        : null,
    });
    if (nextPly === lesson.plies.length && !review) onComplete(lesson.id);
  }

  function grade(correct) {
    if (!learning && !rated) onAnswer(`${lesson.id}:${ply}`, correct);
  }

  function submit(move) {
    if (acceptsMove(lesson, ply, move)) {
      grade(true);
      const played = move.san === next.san ? next : { ...move, explanation: 'Dieser Zug setzt ebenfalls matt.' };
      play(played, !learning);
      return;
    }
    grade(false);
    setState({
      ...state, selected: null, promotions: [], rated: true,
      feedback: {
        type: 'error',
        text: opening ? 'Der Zug ist legal. Gesucht ist der Zug aus dieser Eröffnungsvariante. Versuch es noch einmal.'
          : 'Der Zug ist legal. Gesucht ist ein Zug aus der Lösung dieser Stellung. Versuch es noch einmal.',
      },
    });
  }

  function clickSquare(square, button) {
    if (done || waiting || promotions.length) return;
    const candidates = legalMoves.filter(move => move.to === square);
    if (candidates.length > 1) {
      promotionTrigger.current = button;
      const byPiece = new Map(candidates.map(move => [move.promotion, move]));
      setState({ ...state, promotions: Object.keys(promotionNames).map(type => byPiece.get(type)).filter(Boolean) });
    } else if (candidates.length === 1) {
      submit(candidates[0]);
    } else {
      setState({ ...state, selected: square !== selected && game.get(square)?.color === game.turn() ? square : null });
    }
  }

  function cancelPromotion() {
    setState({ ...state, promotions: [], selected: null });
    promotionTrigger.current?.focus();
  }

  function showHint() {
    grade(false);
    setState({
      ...state, selected: null, hint: true, rated: true,
      feedback: { type: 'tip', text: next.explanation },
    });
  }

  function jump(nextPly) {
    setState(initialState(nextPly));
  }

  const otherSide = lesson.side === 'w' ? 'b' : 'w';
  const instruction = done
    ? review ? 'Stellung gelöst' : 'Lektion abgeschlossen'
    : learning ? next.title
      : waiting ? `${sideName(otherSide)} zieht …` : 'Finde den nächsten Zug';
  const stepCount = review ? reviewLength : endPly;
  const step = review ? reviewIndex + Number(done) : ply;

  return (
    <div className="training-layout">
      <section className="board-card" aria-label="Spielbereich">
        {!opening && <p className="board-prompt">{lesson.description}</p>}
        <div className="board-strip">
          <span className="board-side"><span className={`side-dot side-${otherSide}`} />{sideName(otherSide)}</span>
          <span className="board-caption">Gegenseite</span>
        </div>
        <div className="board-frame">
          <Board game={game} side={lesson.side} selected={selected} targets={legalMoves.map(move => move.to)}
            onSquare={clickSquare} hint={!done && (learning || hint) ? next : null}
            lastMove={lastMove} interactive={!done && !waiting && !promotions.length} />
        </div>
        {promotions.length > 0 && (
          <div className="promotion-picker" role="group" aria-label="Bauernumwandlung"
            onKeyDown={event => {
              if (event.key === 'Escape') cancelPromotion();
            }}>
            <strong>Umwandeln in</strong>
            <div className="promotion-options">
              {promotions.map((move, index) => (
                <button key={move.promotion} type="button" autoFocus={index === 0}
                  aria-label={promotionNames[move.promotion]} onClick={() => {
                    submit(move);
                    promotionTrigger.current?.focus();
                  }}><img src={pieceUrl(move.color, move.promotion)} alt="" /></button>
              ))}
              <button type="button" onClick={cancelPromotion}>Abbrechen</button>
            </div>
          </div>
        )}
        <div className="board-strip">
          <span className="board-side"><span className={`side-dot side-${lesson.side}`} />{sideName(lesson.side)}</span>
          <span className="player-tag">Du</span>
        </div>
      </section>

      <section className="lesson-panel" aria-label="Aktuelle Lektion">
        {review ? (
          <div className="review-label"><RotateCcw size={17} /> Wiederholung {reviewIndex + 1} / {reviewLength}</div>
        ) : (
          <div className="mode-switch" role="group" aria-label="Trainingsmodus">
            <button type="button" aria-pressed={learning} onClick={() => onMode('learn')}><BookOpen size={17} /> Lernen</button>
            <button type="button" aria-pressed={!learning} onClick={() => onMode('practice')}><Crosshair size={17} /> Üben</button>
          </div>
        )}

        <div className="lesson-heading">
          <div className="lesson-meta"><span className="eco">{lesson.eco ?? phaseInfo[lesson.phase].badge}</span><span>{sideName(lesson.side)} am Brett</span></div>
          <h2>{lesson.name}</h2>
          <p className={opening ? undefined : "desktop-task"}>{lesson.description}</p>
          {openingStat && <p className="lesson-stat">
            {openingWinLabel(openingStat)} · {openingSampleLabel(openingStat)} · Lichess
          </p>}
        </div>

        <div className="lesson-progress">
          <div className="progress-label">
            <span>{review ? 'Wiederholungsrunde' : 'Lektionsfortschritt'}</span>
            <strong>{step} / {stepCount}</strong>
          </div>
          <progress value={step} max={stepCount} aria-label={review ? 'Wiederholungsrunde' : 'Lektionsfortschritt'} />
        </div>

        <div className="instruction">
          <span className="instruction-icon">
            {done ? <CircleCheck size={20} /> : learning ? <Lightbulb size={20} /> : <Target size={20} />}
          </span>
          <div className="instruction-copy" aria-live="polite">
            <div className="instruction-kicker">
              {done ? 'Geschafft' : learning ? `Zug ${moveLabel(next)}` : `${sideName(game.turn())} am Zug`}
            </div>
            <h3>{instruction}</h3>
            <p>{done
              ? review ? 'Die nächste Wiederholung richtet sich nach deinem ersten Versuch.'
                : learning ? 'Jetzt kannst du die Aufgabe selbst lösen.'
                  : 'Deine Antworten wurden für die nächste Wiederholung eingeplant.'
              : learning ? next.explanation
                : waiting ? 'Chesster spielt den Gegenzug.'
                  : 'Wähle eine Figur und dann ihr Zielfeld.'}
            </p>
          </div>
        </div>
        <div aria-live="polite">
          {feedback && <p className={`answer-feedback ${feedback.type}`}>
            {feedback.type === 'success' && <Check size={16} aria-hidden="true" />} {feedback.text}
          </p>}
        </div>

        {!review && (
          <div className="notation-area">
            <h3>Zugfolge</h3>
            <MoveLine moves={lesson.plies} ply={ply} learning={learning} lastMove={lastMove} onJump={jump} />
          </div>
        )}

        <div className="session-actions">
          {learning && <button type="button" className="icon-button" disabled={ply === 0}
            aria-label="Vorherige Stellung" title="Vorherige Stellung" onClick={() => jump(ply - 1)}><ArrowLeft size={19} /></button>}
          {!review && <button type="button" className="icon-button" disabled={ply === 0 && !feedback}
            aria-label="Neu starten" title="Neu starten" onClick={() => jump(0)}><RotateCcw size={18} /></button>}
          {done ? (
            <button type="button" className="primary-button session-primary" onClick={learning ? () => onMode('practice') : onNext}>
              {learning ? 'Jetzt üben' : review && reviewIndex + 1 === reviewLength ? 'Runde abschließen' : review ? 'Nächste Stellung' : phaseInfo[lesson.phase].nextLabel}
              <ArrowRight size={19} />
            </button>
          ) : learning ? (
            <button type="button" className="primary-button session-primary" onClick={() => play(next)}>
              Nächster Zug <ChevronRight size={19} />
            </button>
          ) : (
            <button type="button" className="secondary-button session-primary" onClick={showHint} disabled={waiting || hint || promotions.length > 0}>
              <Lightbulb size={18} /> Tipp anzeigen
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
