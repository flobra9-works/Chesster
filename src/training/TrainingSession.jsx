import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleCheck,
  Crosshair, Lightbulb, RotateCcw, Target,
} from 'lucide-react';
import Board, { pieceUrl } from './Board.jsx';
import { acceptsMove, positionAt, sideName } from './lessons.js';
import { phaseInfo } from './phases.js';
import { openingSampleLabel, openingWinLabel } from './LessonCatalog.jsx';
import stats from './opening-stats.json';

const initialState = ply => ({
  ply, selected: null, lastMove: null, feedback: null, rated: false, hint: false, promotions: [],
});
const promotionNames = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' };
const moveLabel = move => `${move.moveNumber}${move.color === 'w' ? '.' : '…'} ${move.san}`;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function MoveLine({ moves, ply, learning, lastMove, onJump }) {
  return (
    <ol className="move-line" aria-label="Move sequence">
      {moves.map((move, index) => {
        const visible = learning || index < ply;
        return (
          <li key={index}>
            {(move.color === 'w' || index === 0) && <span className="move-number">{move.moveNumber}{move.color === 'w' ? '.' : '…'}</span>}
            {learning ? (
              <button type="button" className={`notation ${index === ply ? 'current' : ''}`}
                onClick={() => onJump(index)}
                aria-current={index === ply ? 'step' : undefined}
                aria-label={`Go to position before ${moveLabel(move)}`}>
                {move.san}
              </button>
            ) : <span className={`notation ${index === ply ? 'current' : ''}`}>{visible ? (index === ply - 1 && lastMove ? lastMove.san : move.san) : '·'}</span>}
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
      const played = move.san === next.san ? next : { ...move, explanation: 'This move also checkmates.' };
      play(played, !learning);
      return;
    }
    grade(false);
    setState({
      ...state, selected: null, promotions: [], rated: true,
      feedback: {
        type: 'error',
        text: opening ? 'That move is legal. Try the move from this opening line.'
          : 'That move is legal. Try a move from the solution to this position.',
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
    ? review ? 'Position solved' : 'Lesson complete'
    : learning ? next.title
      : waiting ? `${sideName(otherSide)} is moving…` : 'Find the next move';
  const stepCount = review ? reviewLength : endPly;
  const step = review ? reviewIndex + Number(done) : ply;

  return (
    <div className="training-layout">
      <section className="board-card" aria-label="Board area">
        {!opening && <p className="board-prompt">{lesson.description}</p>}
        <div className="board-strip">
          <span className="board-side"><span className={`side-dot side-${otherSide}`} />{sideName(otherSide)}</span>
          <span className="board-caption">Opponent</span>
        </div>
        <div className="board-frame">
          <Board game={game} side={lesson.side} selected={selected} targets={legalMoves.map(move => move.to)}
            onSquare={clickSquare} hint={!done && (learning || hint) ? next : null}
            lastMove={lastMove} interactive={!done && !waiting && !promotions.length} />
        </div>
        {promotions.length > 0 && (
          <div className="promotion-picker" role="group" aria-label="Pawn promotion"
            onKeyDown={event => {
              if (event.key === 'Escape') cancelPromotion();
            }}>
            <strong>Promote to</strong>
            <div className="promotion-options">
              {promotions.map((move, index) => (
                <button key={move.promotion} type="button" autoFocus={index === 0}
                  aria-label={promotionNames[move.promotion]} onClick={() => {
                    submit(move);
                    promotionTrigger.current?.focus();
                  }}><img src={pieceUrl(move.color, move.promotion)} alt="" /></button>
              ))}
              <button type="button" onClick={cancelPromotion}>Cancel</button>
            </div>
          </div>
        )}
        <div className="board-strip">
          <span className="board-side"><span className={`side-dot side-${lesson.side}`} />{sideName(lesson.side)}</span>
          <span className="player-tag">You</span>
        </div>
      </section>

      <section className="lesson-panel" aria-label="Current lesson">
        {review ? (
          <div className="review-label"><RotateCcw size={17} /> Review {reviewIndex + 1} / {reviewLength}</div>
        ) : (
          <div className="mode-switch" role="group" aria-label="Training mode">
            <button type="button" aria-pressed={learning} onClick={() => onMode('learn')}><BookOpen size={17} /> Learn</button>
            <button type="button" aria-pressed={!learning} onClick={() => onMode('practice')}><Crosshair size={17} /> Practice</button>
          </div>
        )}

        <div className="lesson-heading">
          <div className="lesson-meta"><span className="eco">{lesson.eco ?? phaseInfo[lesson.phase].badge}</span><span>{sideName(lesson.side)} at the board</span></div>
          <h2>{lesson.name}</h2>
          <p className={opening ? undefined : "desktop-task"}>{lesson.description}</p>
          {openingStat && <p className="lesson-stat">
            {openingWinLabel(openingStat)} · {openingSampleLabel(openingStat)} · Lichess
          </p>}
        </div>

        <div className="lesson-progress">
          <div className="progress-label">
            <span>{review ? 'Review session' : 'Lesson progress'}</span>
            <strong>{step} / {stepCount}</strong>
          </div>
          <progress value={step} max={stepCount} aria-label={review ? 'Review session' : 'Lesson progress'} />
        </div>

        <div className="instruction">
          <span className="instruction-icon">
            {done ? <CircleCheck size={20} /> : learning ? <Lightbulb size={20} /> : <Target size={20} />}
          </span>
          <div className="instruction-copy" aria-live="polite">
            <div className="instruction-kicker">
              {done ? 'Complete' : learning ? `Move ${moveLabel(next)}` : `${sideName(game.turn())} to move`}
            </div>
            <h3>{instruction}</h3>
            <p>{done
              ? review ? 'Your first attempt determines when this position is due for review.'
                : learning ? 'Now try the position on your own.'
                  : 'Your answers have been scheduled for review.'
              : learning ? next.explanation
                : waiting ? 'Chesster is playing the reply.'
                  : 'Select a piece, then select its destination.'}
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
            <h3>Move sequence</h3>
            <MoveLine moves={lesson.plies} ply={ply} learning={learning} lastMove={lastMove} onJump={jump} />
          </div>
        )}

        <div className="session-actions">
          {learning && <button type="button" className="icon-button" disabled={ply === 0}
            aria-label="Previous position" title="Previous position" onClick={() => jump(ply - 1)}><ArrowLeft size={19} /></button>}
          {!review && <button type="button" className="icon-button" disabled={ply === 0 && !feedback}
            aria-label="Restart" title="Restart" onClick={() => jump(0)}><RotateCcw size={18} /></button>}
          {done ? (
            <button type="button" className="primary-button session-primary" onClick={learning ? () => onMode('practice') : onNext}>
              {learning ? 'Practice now' : review && reviewIndex + 1 === reviewLength ? 'Finish review' : review ? 'Next position' : phaseInfo[lesson.phase].nextLabel}
              <ArrowRight size={19} />
            </button>
          ) : learning ? (
            <button type="button" className="primary-button session-primary" onClick={() => play(next)}>
              Next move <ChevronRight size={19} />
            </button>
          ) : (
            <button type="button" className="secondary-button session-primary" onClick={showHint} disabled={waiting || hint || promotions.length > 0}>
              <Lightbulb size={18} /> Show hint
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
