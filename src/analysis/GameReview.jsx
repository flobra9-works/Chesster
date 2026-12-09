import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronsLeft, ChevronsRight, Cpu } from 'lucide-react';
import { Chess } from 'chess.js';
import licenseUrl from 'stockfish/Copying.txt?url';
import Board from '../training/Board.jsx';
import { sideName } from '../training/lessons.js';
import { outcomeFor, replayGame, trainingProfile } from './games.js';
import { evaluatePosition, evaluationLabel, lineAsSan, reviewGame } from './review.js';
import { createStockfish } from './stockfish.js';

const stockfishSource = 'https://github.com/nmrugg/stockfish.js/tree/32d4b5ae40c01db88219bfbe2b82dbe6dec93832';
const positionDepth = 14;
const gameDepth = 10;

export function moveLabel(move) {
  const number = move.before.split(' ').at(-1);
  return `${number}${move.color === 'w' ? '.' : '…'} ${move.san}`;
}

export default function GameReview({ record }) {
  const moves = useMemo(() => replayGame(record), [record]);
  const [{ ply, animate }, setPosition] = useState({ ply: 0, animate: false });
  const lastMove = moves[ply - 1];
  const fen = lastMove?.after ?? record.initialFen;
  const game = useMemo(() => new Chess(fen), [fen]);

  const [job, setJob] = useState(null);
  const [positionResult, setPositionResult] = useState(null);
  const [turningPoints, setTurningPoints] = useState(null);
  const [error, setError] = useState('');
  const activeJob = useRef(null);
  const board = useRef(null);

  useEffect(() => () => {
    const current = activeJob.current;
    activeJob.current = null;
    current?.abort();
  }, []);

  function stop() {
    const current = activeJob.current;
    activeJob.current = null;
    current?.abort();
    setJob(null);
  }

  async function analyze(kind) {
    if (activeJob.current) return;
    const controller = new AbortController();
    activeJob.current = controller;
    setError('');
    setJob({ kind, checked: 0, total: 0 });
    let engine;
    try {
      engine = createStockfish(controller.signal);
      await engine.start();
      if (kind === 'position') {
        const result = await evaluatePosition(engine, fen, positionDepth);
        if (activeJob.current === controller) {
          setPositionResult({
            ply,
            label: evaluationLabel(result, game.turn()),
            line: lineAsSan(fen, (result.pv ?? []).slice(0, 8)),
          });
        }
      } else {
        const findings = await reviewGame(engine, moves, record.playerColor, (checked, total) => {
          if (activeJob.current === controller) setJob({ kind, checked, total });
        }, gameDepth);
        if (activeJob.current === controller) setTurningPoints(findings);
      }
    } catch (issue) {
      if (activeJob.current === controller) setError(issue.message || 'Stockfish analysis failed.');
    } finally {
      engine?.close();
      if (activeJob.current === controller) {
        activeJob.current = null;
        setJob(null);
      }
    }
  }

  const otherSide = record.playerColor === 'w' ? 'b' : 'w';
  const review = ply === positionResult?.ply ? positionResult : null;

  return (
    <section className="game-review" aria-label="Game review">
      <div className="game-review-heading">
        <div>
          <h2>{trainingProfile.username} vs {record.opponent}</h2>
          <p>{outcomeFor(record)} as {sideName(record.playerColor)} · {record.result}</p>
        </div>
        <a className="text-button" href={record.id} target="_blank" rel="noreferrer">View on Chess.com <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <div className="training-layout">
        <div ref={board} className="board-card">
          <div className="board-strip"><span className="board-side"><span className={`side-dot side-${otherSide}`} />{sideName(otherSide)}</span><span className="board-caption">{record.opponent}</span></div>
          <div className="board-frame">
            <Board game={game} side={record.playerColor} lastMove={animate ? lastMove : undefined} interactive={false} />
          </div>
          <div className="board-strip"><span className="board-side"><span className={`side-dot side-${record.playerColor}`} />{sideName(record.playerColor)}</span><span className="player-tag">You</span></div>
        </div>
        <div className="lesson-panel game-panel">
          <div>
            <h3>Game moves</h3>
            <div className="game-moves" role="group" aria-label="Game move list">
              {moves.map((move, index) => (
                <button key={index} type="button" className={`notation ${index + 1 === ply ? 'current' : ''}`}
                  aria-current={index + 1 === ply ? 'step' : undefined}
                  onClick={() => setPosition({ ply: index + 1, animate: false })}>{moveLabel(move)}</button>
              ))}
            </div>
          </div>
          <div className="game-controls">
            <button type="button" className="icon-button" disabled={!ply} aria-label="Starting position" onClick={() => setPosition({ ply: 0, animate: false })}><ChevronsLeft size={17} /></button>
            <button type="button" className="icon-button" disabled={!ply} aria-label="Previous move" onClick={() => setPosition({ ply: ply - 1, animate: false })}><ArrowLeft size={17} /></button>
            <button type="button" className="icon-button" disabled={ply === moves.length} aria-label="Next move" onClick={() => setPosition({ ply: ply + 1, animate: true })}><ArrowRight size={17} /></button>
            <button type="button" className="icon-button" disabled={ply === moves.length} aria-label="Final position" onClick={() => setPosition({ ply: moves.length, animate: false })}><ChevronsRight size={17} /></button>
            <span aria-live="polite">{lastMove ? moveLabel(lastMove) : 'Start of game'}</span>
          </div>

          <section className="stockfish-panel" aria-label="Stockfish analysis">
            <h3><Cpu size={18} aria-hidden="true" /> Stockfish 18</h3>
            <div className="stockfish-actions">
              <button type="button" className="primary-button" disabled={Boolean(job)} onClick={() => analyze('position')}>Analyze position</button>
              <button type="button" className="secondary-button" disabled={Boolean(job)} onClick={() => analyze('game')}>Find turning points</button>
              {job && <button type="button" className="text-button" onClick={stop}>Cancel analysis</button>}
            </div>
            <p className="engine-note">Position search uses depth {positionDepth}. Turning points scan your moves at depth {gameDepth}.</p>
            <div aria-live="polite">
              {job && <p>{job.total ? `Checked ${job.checked} of ${job.total} moves` : job.kind === 'position' ? 'Analyzing position…' : 'Starting Stockfish…'}</p>}
              {job?.total > 0 && <progress aria-label="Game analysis progress" value={job.checked} max={job.total} />}
              {error && <p className="answer-feedback error">{error}</p>}
              {review && <p className="position-evaluation"><strong>{review.label}</strong>{review.line && <span>Suggested line: {review.line}</span>}</p>}
            </div>
            {turningPoints && (
              <div className="turning-points">
                <h4>Turning points</h4>
                {turningPoints.length === 0 && <p>Stockfish found no large evaluation drops on your moves at this depth.</p>}
                {turningPoints.map(point => (
                  <button type="button" className="turning-point" key={point.ply}
                    onClick={() => {
                      setPosition({ ply: point.ply, animate: false });
                      board.current?.scrollIntoView({ block: 'nearest' });
                    }}>
                    <strong>{moveLabel(moves[point.ply])} · {point.label}</strong>
                    <span>{point.line ? `Suggested line: ${point.line}` : `Suggested move: ${point.best}`}</span>
                  </button>
                ))}
              </div>
            )}
            <p className="engine-note"><a href={stockfishSource} target="_blank" rel="noreferrer">Stockfish source</a> · <a href={licenseUrl}>GPLv3 license</a></p>
          </section>
        </div>
      </div>
    </section>
  );
}
