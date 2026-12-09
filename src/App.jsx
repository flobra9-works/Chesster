import React, { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowRight, BarChart3, BookOpen, Check, ChevronRight, CircleCheck, Clock3, Compass,
  Crosshair, Flag, History, LibraryBig, RotateCcw, Swords, Target, TrendingUp,
} from 'lucide-react';
import { trainingProfile } from './analysis/games.js';
import TrainingSession from './training/TrainingSession.jsx';
import { LessonArt, LessonCards, OpeningCatalog, recommendedOpenings } from './training/LessonCatalog.jsx';
import Principles from './training/Principles.jsx';
import { cards, lessons, lessonsById, lessonsByPhase } from './training/lessons.js';
import { phaseInfo } from './training/phases.js';
import { completeLesson, dueCards, recordAnswer } from './training/progress.js';
import { useProgress } from './training/useProgress.js';

const GameLibrary = lazy(() => import('./analysis/GameLibrary.jsx'));

const navigation = [
  { id: 'games', label: 'My Games', short: 'My Games', icon: History },
  { id: 'principles', label: 'Chess Principles', short: 'Principles', icon: Compass },
  { id: 'opening', label: 'Opening Training', short: 'Openings', icon: Crosshair },
  { id: 'middlegame', label: 'Middlegame Training', short: 'Middlegame', icon: Swords },
  { id: 'endgame', label: 'Endgame Training', short: 'Endgame', icon: Flag },
  { id: 'repertoire', label: 'My Repertoire', short: 'Repertoire', icon: LibraryBig },
  { id: 'progress', label: 'Progress', short: 'Progress', icon: BarChart3 },
];

const sharedLinks = { games: '#games', principles: '#principles' };

function linkedPage() {
  const hash = window.location.hash;
  if (hash === '#schachprinzipien') return 'principles';
  return Object.keys(sharedLinks).find(page => sharedLinks[page] === hash);
}

const referencePages = {
  games: { title: 'My Games', description: 'Replay your Chess.com games and find turning points with Stockfish.' },
  principles: { title: 'Chess Principles', description: 'Spot threats, calculate lines, and count exchanges before you move.' },
  repertoire: { title: 'My Repertoire', description: 'Five data-based opening recommendations per color for your rapid games.' },
  progress: { title: 'Progress', description: 'See what you have practiced and what is due next.' },
};

const initialLessons = Object.fromEntries(Object.entries(lessonsByPhase).map(([phase, group]) => [phase, group[0].id]));

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

function Sidebar({ page, onNavigate }) {
  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('opening')} aria-label="Chesster – Opening Training">
        <span className="brand-symbol" aria-hidden="true">♞</span>
        <span>Chesster<span className="brand-period">.</span></span>
      </button>
      <nav className="navigation" aria-label="Main navigation">
        <p>Training</p>
        {navigation.map(({ id, label, short, icon: Icon }) => (
          <button type="button" key={id} onClick={() => onNavigate(id)}
            aria-current={page === id ? 'page' : undefined} aria-label={label}>
            <Icon size={19} aria-hidden="true" />
            <span className="nav-full">{label}</span><span className="nav-short" aria-hidden="true">{short}</span>
            {page === id && <ChevronRight className="nav-chevron" size={16} aria-hidden="true" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-goal">
        <span className="goal-icon"><Target size={19} aria-hidden="true" /></span>
        <div>
          <div className="goal-title">Your Rapid goal</div>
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
      <span><strong>Review</strong><small>{count === 1 ? '1 move ready' : `${count} moves ready`}</small></span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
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
        <article className="metric"><BookOpen size={20} /><strong>{complete} / {lessons.length}</strong><span>Completed lessons</span></article>
        <article className="metric"><Target size={20} /><strong>{started.length} / {cards.length}</strong><span>Positions practiced</span></article>
        <article className="metric"><TrendingUp size={20} /><strong>{attempts ? `${Math.round(100 * successes / attempts)} %` : '–'}</strong><span>Correct on the first try</span></article>
      </div>
      <section className="progress-list">
        <h2>Review schedule</h2>
        <p>Review new and due positions in a single session.</p>
        {Object.entries(lessonsByPhase).map(([phase, group]) => (
          <div key={phase} className="progress-phase">
            <h3>{phaseInfo[phase].name}</h3>
            {group.map(lesson => {
              const count = due.filter(card => card.lessonId === lesson.id).length;
              const upcoming = lesson.cards.map(card => progress.cards[card.id]?.dueAt)
                .filter(date => date > now).sort((a, b) => a - b)[0];
              return (
                <button type="button" className="progress-row" key={lesson.id} onClick={() => onSelect(lesson.id)}>
                  <LessonArt lesson={lesson} />
                  <span><strong>{lesson.name}</strong><small>{count
                    ? `${count} ${count === 1 ? 'move' : 'moves'} ready`
                    : `Next review on ${dateFormat.format(upcoming)}`}</small></span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </div>
        ))}
      </section>
    </>
  );
}

export default function App() {
  const { progress, setProgress, storageAvailable } = useProgress();
  const [page, setPage] = useState(() => linkedPage() ?? 'opening');
  const [activeLessons, setActiveLessons] = useState(initialLessons);
  const [mode, setMode] = useState('learn');
  const [review, setReview] = useState(null);
  const [session, setSession] = useState(0);
  const [now, setNow] = useState(Date.now);
  const due = dueCards(cards, progress, now);
  const phase = phaseInfo[page];
  const pageDue = phase ? due.filter(card => lessonsById[card.lessonId].phase === page) : due;
  const reviewCard = review?.queue[review.index];
  const lesson = lessonsById[reviewCard?.lessonId ?? activeLessons[page]];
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

  useEffect(() => {
    function openLinkedPage() {
      const linked = linkedPage();
      if (!linked && !sharedLinks[page]) return;
      setReview(null);
      setPage(linked ?? 'opening');
      setMode('learn');
      window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', openLinkedPage);
    return () => window.removeEventListener('hashchange', openLinkedPage);
  }, [page]);

  function goTo(nextPage) {
    if (sharedLinks[nextPage]) {
      window.history.replaceState(window.history.state, '', sharedLinks[nextPage]);
    } else if (linkedPage()) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    setPage(nextPage);
    setReview(null);
    setMode(nextPage === 'opening' ? 'learn' : 'practice');
    window.scrollTo(0, 0);
  }

  function openLesson(id) {
    const nextPage = lessonsById[id].phase;
    setActiveLessons(current => ({ ...current, [nextPage]: id }));
    setSession(number => number + 1);
    goTo(nextPage);
  }

  function startReview() {
    if (!pageDue.length) return;
    setReview({ queue: pageDue, index: 0 });
    window.scrollTo(0, 0);
  }

  function next() {
    if (reviewCard) {
      setReview({ ...review, index: review.index + 1 });
      window.scrollTo(0, 0);
      return;
    }
    const group = lessonsByPhase[page];
    openLesson(group[(group.indexOf(lesson) + 1) % group.length].id);
  }

  function saveAnswer(cardId, correct) {
    const answeredAt = Date.now();
    setProgress(current => recordAnswer(current, cardId, correct, answeredAt));
    setNow(answeredAt);
  }

  const pageInfo = phase ?? referencePages[page];
  const title = review ? 'Review' : pageInfo.title;
  const subtitle = review ? 'Recall the moves you learned in individual positions.' : pageInfo.description;
  const openingSelection = page === 'opening' ? [
    lesson,
    ...recommendedOpenings.filter(item => item.side === lesson.side && item !== lesson).slice(0, 1),
    ...recommendedOpenings.filter(item => item.side !== lesson.side).slice(0, 2),
  ] : [];

  return (
    <div className="app-shell">
      <Sidebar page={page} onNavigate={goTo} />
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="breadcrumb"><span>Chesster</span><ChevronRight size={14} aria-hidden="true" /><strong>{title}</strong></div>
            <div className="profile"><span className="profile-avatar" aria-hidden="true">BO</span>
              <span><strong>{trainingProfile.username}</strong><small>Rapid <span aria-hidden="true">·</span> 10 min</small></span>
            </div>
          </div>
        </header>

        <main className="main-content">
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            {!review && !sharedLinks[page] && <ReviewButton count={pageDue.length} onClick={startReview} />}
            {review && <button className="text-button" type="button" onClick={() => goTo(page)}>Exit review <ArrowRight size={16} /></button>}
          </div>

          {(phase || review) && (reviewComplete ? (
            <section className="round-complete">
              <CircleCheck size={36} /><h2>Review complete</h2>
              <p>{review.queue.length} {review.queue.length === 1 ? 'position practiced' : 'positions practiced'}. See your next reviews on the Progress page.</p>
              <button className="primary-button" type="button" onClick={() => goTo('progress')}>View progress <ArrowRight size={19} /></button>
            </section>
          ) : (
            <TrainingSession key={reviewCard ? reviewCard.id : `${session}:${lesson.id}:${mode}`}
              lesson={lesson} mode={review ? 'practice' : mode} onMode={setMode}
              review={reviewCard} reviewIndex={review?.index} reviewLength={review?.queue.length}
              onAnswer={saveAnswer} onNext={next}
              onComplete={id => setProgress(current => completeLesson(current, id))} />
          ))}

          {!review && phase && (
            <section className="openings" aria-label={phase.listTitle}>
              <div className="section-heading">
                <h2>{phase.listTitle}</h2>
                {page === 'opening' && <button type="button" className="text-button" onClick={() => goTo('repertoire')}>All openings <ChevronRight size={16} /></button>}
              </div>
              <LessonCards lessons={page === 'opening' ? openingSelection : lessonsByPhase[page]}
                activeLesson={lesson.id} progress={progress} onSelect={openLesson} />
            </section>
          )}

          {!review && page === 'repertoire' && (
            <OpeningCatalog activeLesson={activeLessons.opening} progress={progress} onSelect={openLesson} />
          )}
          {!review && page === 'progress' && <ProgressView progress={progress} due={due} now={now} onSelect={openLesson} />}
          {page === 'principles' && <Principles onPractice={() => openLesson('loose-bishop')} />}
          {page === 'games' && <Suspense fallback={<p role="status">Loading your games…</p>}><GameLibrary /></Suspense>}

          <footer className="footer">
            {storageAvailable
              ? <><Check size={15} aria-hidden="true" /> Your progress is saved in this browser.</>
              : <><Clock3 size={15} aria-hidden="true" /> Browser storage is blocked. Progress lasts for this session.</>}
          </footer>
        </main>
      </div>
    </div>
  );
}
