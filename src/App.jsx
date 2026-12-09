import React, { useEffect, useState } from 'react';
import {
  ArrowRight, BarChart3, BookOpen, Check, ChevronRight, CircleCheck, Clock3,
  Crosshair, LibraryBig, RotateCcw, Target, TrendingUp,
} from 'lucide-react';
import { trainingProfile } from './analysis/games.js';
import TrainingSession from './training/TrainingSession.jsx';
import { pieceUrl } from './training/Board.jsx';
import { cards, lessons, lessonsById, sideName } from './training/lessons.js';
import { completeLesson, dueCards, recordAnswer } from './training/progress.js';
import { useProgress } from './training/useProgress.js';

const navigation = [
  { id: 'training', label: 'Eröffnungstraining', icon: Crosshair },
  { id: 'repertoire', label: 'Mein Repertoire', icon: LibraryBig },
  { id: 'progress', label: 'Lernfortschritt', icon: BarChart3 },
];

const dateFormat = new Intl.DateTimeFormat('de-AT', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

function Sidebar({ page, onNavigate }) {
  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('training')} aria-label="Chesster – Eröffnungstraining">
        <span className="brand-symbol" aria-hidden="true">♞</span>
        <span>Chesster<span className="brand-period">.</span></span>
      </button>
      <nav className="navigation" aria-label="Hauptnavigation">
        <p>Training</p>
        {navigation.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} onClick={() => onNavigate(id)}
            aria-current={page === id ? 'page' : undefined}>
            <Icon size={19} aria-hidden="true" /><span>{label}</span>
            {page === id && <ChevronRight className="nav-chevron" size={16} aria-hidden="true" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-goal">
        <span className="goal-icon"><Target size={19} aria-hidden="true" /></span>
        <div>
          <div className="goal-title">Dein Rapid-Ziel</div>
          <div className="goal-rating">~{trainingProfile.startingRating} <ArrowRight size={14} /> {trainingProfile.targetRating} Elo</div>
        </div>
      </div>
    </aside>
  );
}

function ReviewButton({ count, onClick }) {
  return (
    <button type="button" className="review-button" onClick={onClick} disabled={!count}>
      <span className="review-button-icon"><RotateCcw size={19} aria-hidden="true" /></span>
      <span><strong>Wiederholen</strong><small>{count === 1 ? '1 Zug bereit' : `${count} Züge bereit`}</small></span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  );
}

function OpeningCards({ activeLesson, progress, onSelect }) {
  return (
    <div className="opening-grid">
      {lessons.map(lesson => {
        const active = lesson.id === activeLesson;
        const complete = progress.completedLessons.includes(lesson.id);
        return (
          <button key={lesson.id} type="button" className={`opening-card ${active ? 'opening-active' : ''}`}
            onClick={() => onSelect(lesson.id)} aria-current={active ? 'true' : undefined}>
            <span className={`opening-art ${lesson.theme}`}><img src={pieceUrl(lesson.side, lesson.piece)} alt="" /></span>
            <span className="opening-info"><strong>{lesson.name}</strong>
              <small>{sideName(lesson.side)} <span aria-hidden="true">·</span> {lesson.cards.length} Übungszüge</small>
            </span>
            {complete ? <CircleCheck size={17} aria-label="Abgeschlossen" /> : <ChevronRight size={17} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function ProgressView({ progress, due, now, onSelect }) {
  const started = cards.filter(card => progress.cards[card.id]);
  const answers = started.map(card => progress.cards[card.id]);
  const successes = answers.reduce((sum, entry) => sum + entry.successes, 0);
  const attempts = answers.reduce((sum, entry) => sum + entry.successes + entry.misses, 0);
  const complete = lessons.filter(lesson => progress.completedLessons.includes(lesson.id)).length;

  return (
    <>
      <div className="metrics">
        <article className="metric"><BookOpen size={20} /><strong>{complete} / {lessons.length}</strong><span>Abgeschlossene Lektionen</span></article>
        <article className="metric"><Target size={20} /><strong>{started.length} / {cards.length}</strong><span>Geübte Stellungen</span></article>
        <article className="metric"><TrendingUp size={20} /><strong>{attempts ? `${Math.round(100 * successes / attempts)} %` : '–'}</strong><span>Beim ersten Versuch richtig</span></article>
      </div>
      <section className="progress-list">
        <h2>Wiederholungsplan</h2>
        <p>Neue und fällige Stellungen warten in der Wiederholungsrunde auf dich.</p>
        {lessons.map(lesson => {
          const count = due.filter(card => card.lessonId === lesson.id).length;
          const upcoming = lesson.cards.map(card => progress.cards[card.id]?.dueAt)
            .filter(date => date > now).sort((a, b) => a - b)[0];
          return (
            <button type="button" className="progress-row" key={lesson.id} onClick={() => onSelect(lesson.id)}>
              <span className={`opening-art ${lesson.theme}`}><img src={pieceUrl(lesson.side, lesson.piece)} alt="" /></span>
              <span><strong>{lesson.name}</strong><small>{count
                ? `${count} ${count === 1 ? 'Zug' : 'Züge'} bereit`
                : `Nächste Wiederholung am ${dateFormat.format(upcoming)}`}</small></span>
              <ChevronRight size={18} />
            </button>
          );
        })}
      </section>
    </>
  );
}

export default function App() {
  const { progress, setProgress, storageAvailable } = useProgress();
  const [page, setPage] = useState('training');
  const [lessonId, setLessonId] = useState(lessons[0].id);
  const [mode, setMode] = useState('learn');
  const [review, setReview] = useState(null);
  const [session, setSession] = useState(0);
  const [now, setNow] = useState(Date.now);
  const due = dueCards(cards, progress, now);
  const reviewCard = review?.queue[review.index];
  const lesson = lessonsById[reviewCard?.lessonId ?? lessonId];
  const reviewComplete = review && !reviewCard;

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  function goTo(nextPage) {
    setPage(nextPage);
    setReview(null);
    window.scrollTo(0, 0);
  }

  function openLesson(id, nextMode = 'learn') {
    setLessonId(id);
    setMode(nextMode);
    setSession(number => number + 1);
    goTo('training');
  }

  function startReview() {
    const queue = dueCards(cards, progress, Date.now());
    if (!queue.length) return;
    goTo('training');
    setReview({ queue, index: 0 });
  }

  function next() {
    if (reviewCard) {
      setReview({ ...review, index: review.index + 1 });
      return;
    }
    const index = lessons.indexOf(lesson);
    openLesson(lessons[(index + 1) % lessons.length].id);
  }

  function saveAnswer(cardId, correct) {
    const answeredAt = Date.now();
    setProgress(current => recordAnswer(current, cardId, correct, answeredAt));
    setNow(answeredAt);
  }

  const title = page === 'progress' ? 'Lernfortschritt' : page === 'repertoire' ? 'Mein Repertoire'
    : review ? 'Wiederholen' : 'Eröffnungstraining';
  const subtitle = page === 'progress' ? 'Deine Übungen und die nächsten fälligen Züge.'
    : page === 'repertoire' ? 'Vier Einstiege für Weiß und Schwarz in deinen Rapid-Partien.'
      : review ? 'Rufe gelernte Züge in einzelnen Stellungen ab.'
        : 'Verstehe die ersten Züge und spiele sie aus dem Gedächtnis.';

  return (
    <div className="app-shell">
      <Sidebar page={page} onNavigate={goTo} />
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="breadcrumb"><span>Chesster</span><ChevronRight size={14} aria-hidden="true" /><strong>{title}</strong></div>
            <div className="profile"><span className="profile-avatar" aria-hidden="true">BO</span>
              <span><strong>{trainingProfile.username}</strong><small>Rapid <span aria-hidden="true">·</span> 10 Min.</small></span>
            </div>
          </div>
        </header>

        <main className="main-content">
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            {!review && <ReviewButton count={due.length} onClick={startReview} />}
            {review && <button className="text-button" type="button" onClick={() => goTo('training')}>Zum Training <ArrowRight size={16} /></button>}
          </div>

          {page === 'training' && (reviewComplete ? (
            <section className="round-complete">
              <CircleCheck size={36} /><h2>Wiederholungsrunde abgeschlossen</h2>
              <p>{review.queue.length} {review.queue.length === 1 ? 'Stellung geübt' : 'Stellungen geübt'}. Deine nächsten Termine stehen im Lernfortschritt.</p>
              <button className="primary-button" type="button" onClick={() => goTo('progress')}>Zum Lernfortschritt <ArrowRight size={19} /></button>
            </section>
          ) : (
            <TrainingSession key={reviewCard ? reviewCard.id : `${session}:${lessonId}:${mode}`}
              lesson={lesson} mode={review ? 'practice' : mode} onMode={setMode}
              review={reviewCard} reviewIndex={review?.index} reviewLength={review?.queue.length}
              onAnswer={saveAnswer} onNext={next}
              onComplete={id => setProgress(current => completeLesson(current, id))} />
          ))}

          {(page === 'repertoire' || (page === 'training' && !review)) && (
            <section className="openings" aria-label="Eröffnungen">
              {page === 'training' && <div className="section-heading">
                <h2>Dein Repertoire</h2>
                <button type="button" className="text-button" onClick={() => goTo('repertoire')}>Alle Eröffnungen <ChevronRight size={16} /></button>
              </div>}
              <OpeningCards activeLesson={lessonId} progress={progress} onSelect={openLesson} />
            </section>
          )}

          {page === 'progress' && <ProgressView progress={progress} due={due} now={now} onSelect={openLesson} />}

          <footer className="footer">
            {storageAvailable
              ? <><Check size={15} aria-hidden="true" /> Dein Fortschritt wird in diesem Browser gespeichert.</>
              : <><Clock3 size={15} aria-hidden="true" /> Der Browser blockiert das Speichern. Fortschritt gilt für diese Sitzung.</>}
          </footer>
        </main>
      </div>
    </div>
  );
}
