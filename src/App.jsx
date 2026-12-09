import React, { useEffect, useState } from 'react';
import {
  ArrowRight, BarChart3, BookOpen, Check, ChevronRight, CircleCheck, Clock3, Compass,
  Crosshair, Flag, LibraryBig, RotateCcw, Swords, Target, TrendingUp,
} from 'lucide-react';
import { trainingProfile } from './analysis/games.js';
import TrainingSession from './training/TrainingSession.jsx';
import { LessonArt, LessonCards, OpeningCatalog, recommendedOpenings } from './training/LessonCatalog.jsx';
import Principles from './training/Principles.jsx';
import { cards, lessons, lessonsById, lessonsByPhase } from './training/lessons.js';
import { phaseInfo } from './training/phases.js';
import { completeLesson, dueCards, recordAnswer } from './training/progress.js';
import { useProgress } from './training/useProgress.js';

const navigation = [
  { id: 'principles', label: 'Schachprinzipien', short: 'Prinzipien', icon: Compass },
  { id: 'opening', label: 'Eröffnungstraining', short: 'Eröffnung', icon: Crosshair },
  { id: 'middlegame', label: 'Mittelspieltraining', short: 'Mittelspiel', icon: Swords },
  { id: 'endgame', label: 'Endspieltraining', short: 'Endspiel', icon: Flag },
  { id: 'repertoire', label: 'Mein Repertoire', short: 'Repertoire', icon: LibraryBig },
  { id: 'progress', label: 'Lernfortschritt', short: 'Fortschritt', icon: BarChart3 },
];

const principlesHash = '#schachprinzipien';
const referencePages = {
  principles: { title: 'Schachprinzipien', description: 'Prüfe Drohungen, rechne Varianten und zähle Abtäusche, bevor du ziehst.' },
  repertoire: { title: 'Mein Repertoire', description: 'Fünf datenbasierte Empfehlungen pro Farbe für deine Rapid-Partien.' },
  progress: { title: 'Lernfortschritt', description: 'Deine Übungen und die nächsten fälligen Züge.' },
};

const initialLessons = Object.fromEntries(Object.entries(lessonsByPhase).map(([phase, group]) => [phase, group[0].id]));

const dateFormat = new Intl.DateTimeFormat('de-AT', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

function Sidebar({ page, onNavigate }) {
  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('opening')} aria-label="Chesster – Eröffnungstraining">
        <span className="brand-symbol" aria-hidden="true">♞</span>
        <span>Chesster<span className="brand-period">.</span></span>
      </button>
      <nav className="navigation" aria-label="Hauptnavigation">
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
                    ? `${count} ${count === 1 ? 'Zug' : 'Züge'} bereit`
                    : `Nächste Wiederholung am ${dateFormat.format(upcoming)}`}</small></span>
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
  const [page, setPage] = useState(() => window.location.hash === principlesHash ? 'principles' : 'opening');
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
      const opensPrinciples = window.location.hash === principlesHash;
      if (!opensPrinciples && page !== 'principles') return;
      setReview(null);
      setPage(opensPrinciples ? 'principles' : 'opening');
      setMode('learn');
      window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', openLinkedPage);
    return () => window.removeEventListener('hashchange', openLinkedPage);
  }, [page]);

  function goTo(nextPage) {
    if (nextPage === 'principles') {
      window.history.replaceState(window.history.state, '', principlesHash);
    } else if (window.location.hash === principlesHash) {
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
  const title = review ? 'Wiederholen' : pageInfo.title;
  const subtitle = review ? 'Rufe gelernte Züge in einzelnen Stellungen ab.' : pageInfo.description;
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
              <span><strong>{trainingProfile.username}</strong><small>Rapid <span aria-hidden="true">·</span> 10 Min.</small></span>
            </div>
          </div>
        </header>

        <main className="main-content">
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            {!review && page !== 'principles' && <ReviewButton count={pageDue.length} onClick={startReview} />}
            {review && <button className="text-button" type="button" onClick={() => goTo(page)}>Runde verlassen <ArrowRight size={16} /></button>}
          </div>

          {(phase || review) && (reviewComplete ? (
            <section className="round-complete">
              <CircleCheck size={36} /><h2>Wiederholungsrunde abgeschlossen</h2>
              <p>{review.queue.length} {review.queue.length === 1 ? 'Stellung geübt' : 'Stellungen geübt'}. Deine nächsten Termine stehen im Lernfortschritt.</p>
              <button className="primary-button" type="button" onClick={() => goTo('progress')}>Zum Lernfortschritt <ArrowRight size={19} /></button>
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
                {page === 'opening' && <button type="button" className="text-button" onClick={() => goTo('repertoire')}>Alle Eröffnungen <ChevronRight size={16} /></button>}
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
