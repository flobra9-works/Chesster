import React from 'react';
import { ArrowUpRight, ChevronRight, CircleCheck } from 'lucide-react';
import { pieceUrl } from './Board.jsx';
import { lessonsById, lessonsByPhase, sideName } from './lessons.js';
import stats from './opening-stats.json';

const percent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 });
const number = new Intl.NumberFormat('en-GB');

export function openingWinLabel(entry) {
  return `${percent.format(entry.wins / entry.games)} wins`;
}

export function openingSampleLabel(entry) {
  return `${number.format(entry.games)} games`;
}

export function LessonArt({ lesson }) {
  return <span className={`opening-art ${lesson.theme}`}><img src={pieceUrl(lesson.side, lesson.piece)} alt="" /></span>;
}

export function LessonCards({ lessons, activeLesson, progress, onSelect, showStats = false }) {
  return (
    <div className={`opening-grid ${showStats ? 'ranked-grid' : ''}`}>
      {lessons.map(lesson => {
        const active = lesson.id === activeLesson;
        const complete = progress.completedLessons.includes(lesson.id);
        const entry = showStats && stats.entries[lesson.id];
        return (
          <button key={lesson.id} type="button" className={`opening-card ${active ? 'opening-active' : ''}`}
            onClick={() => onSelect(lesson.id)} aria-current={active ? 'true' : undefined}>
            <LessonArt lesson={lesson} />
            <span className="opening-info"><strong>{lesson.name}</strong>
              {entry
                ? <small>{sequenceLabel(entry.sequence)}<br />{openingWinLabel(entry)} · {openingSampleLabel(entry)}</small>
                : <small>{sideName(lesson.side)} <span aria-hidden="true">·</span> {lesson.cards.length} {lesson.cards.length === 1 ? 'practice move' : 'practice moves'}</small>}
            </span>
            {complete ? <CircleCheck size={17} aria-label="Completed" /> : <ChevronRight size={17} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function sequenceLabel(sequence) {
  return sequence.map((move, index) =>
    `${index % 2 === 0 ? `${index / 2 + 1}. ` : ''}${move}`,
  ).join(' ');
}

const recommendedIds = [...stats.recommended.w, ...stats.recommended.b];
export const recommendedOpenings = recommendedIds.map(id => lessonsById[id]);

export function OpeningCatalog({ activeLesson, progress, onSelect }) {
  const props = { activeLesson, progress, onSelect, showStats: true };
  const additional = lessonsByPhase.opening.filter(lesson => !recommendedIds.includes(lesson.id));
  return (
    <>
      <details className="stats-summary">
        <summary>How were the openings selected?</summary>
        <p>The sample covers {number.format(stats.games)} rated Lichess 10+0 rapid games.
          Both players had a Lichess rating between 400 and 1,199. Each card shows the opening sequence,
          the win percentage for that color, and the number of matching games.</p>
        <p>Rankings require at least {stats.minimumGames} games per sequence and use the lower Wilson bound of the win rate.
          The Black selections include four replies to 1. e4 and one to 1. d4. Win rates describe this Lichess sample.</p>
        <a href="https://database.lichess.org/" target="_blank" rel="noreferrer">Lichess games database <ArrowUpRight size={14} /></a>
      </details>
      {['w', 'b'].map(side => (
        <section key={side} className="openings" aria-label={`Recommendations for ${sideName(side)}`}>
          <div className="section-heading"><h2>For {sideName(side)}</h2></div>
          <LessonCards lessons={stats.recommended[side].map(id => lessonsById[id])} {...props} />
        </section>
      ))}
      <section className="openings" aria-label="Additional openings">
        <div className="section-heading"><h2>Additional openings</h2></div>
        <LessonCards lessons={additional} {...props} />
      </section>
    </>
  );
}
