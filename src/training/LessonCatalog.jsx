import React from 'react';
import { ArrowUpRight, ChevronRight, CircleCheck } from 'lucide-react';
import { pieceUrl } from './Board.jsx';
import { germanSAN, lessonsById, lessonsByPhase, sideName } from './lessons.js';
import stats from './opening-stats.json';

const percent = new Intl.NumberFormat('de-AT', { style: 'percent', maximumFractionDigits: 1 });
const number = new Intl.NumberFormat('de-AT');

export function openingWinLabel(entry) {
  return `${percent.format(entry.wins / entry.games)} Siege`;
}

export function openingSampleLabel(entry) {
  return `${number.format(entry.games)} Partien`;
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
                : <small>{sideName(lesson.side)} <span aria-hidden="true">·</span> {lesson.cards.length} {lesson.cards.length === 1 ? 'Übungszug' : 'Übungszüge'}</small>}
            </span>
            {complete ? <CircleCheck size={17} aria-label="Abgeschlossen" /> : <ChevronRight size={17} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function sequenceLabel(sequence) {
  return sequence.map((move, index) =>
    `${index % 2 === 0 ? `${index / 2 + 1}. ` : ''}${germanSAN(move)}`,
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
        <summary>Wie wurden die Eröffnungen ausgewählt?</summary>
        <p>Die Stichprobe umfasst {number.format(stats.games)} gewertete Lichess-Rapidpartien mit 10 Minuten ohne Zuschlag.
          Beide Spieler hatten ein Lichess-Rating von 400 bis 1.199. Jede Karte zeigt die ausgewertete Zugfolge,
          den Anteil der Siege für die gewählte Farbe und die Anzahl passender Partien.</p>
        <p>Die Rangliste berücksichtigt mindestens {stats.minimumGames} Partien pro Zugfolge und ordnet nach
          der unteren Wilson-Grenze der Gewinnquote. Für Schwarz sind vier Antworten auf 1. e4 und eine
          auf 1. d4 ausgewählt. Die Quoten beziehen sich auf die Lichess-Stichprobe.</p>
        <a href="https://database.lichess.org/" target="_blank" rel="noreferrer">Lichess-Partiendatenbank <ArrowUpRight size={14} /></a>
      </details>
      {['w', 'b'].map(side => (
        <section key={side} className="openings" aria-label={`Empfehlungen für ${sideName(side)}`}>
          <div className="section-heading"><h2>Für {sideName(side)}</h2></div>
          <LessonCards lessons={stats.recommended[side].map(id => lessonsById[id])} {...props} />
        </section>
      ))}
      <section className="openings" aria-label="Weitere Eröffnungen">
        <div className="section-heading"><h2>Weitere Eröffnungen</h2></div>
        <LessonCards lessons={additional} {...props} />
      </section>
    </>
  );
}
