import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, RefreshCw } from 'lucide-react';
import { sideName } from '../training/lessons.js';
import snapshot from './banditole-games.json';
import GameReview from './GameReview.jsx';
import { gameLimit, importLatestGames, latestGames, outcomeFor } from './games.js';

const libraryKey = 'chesster.games.v1';
const pageSize = 20;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

function loadLibrary() {
  try {
    const saved = JSON.parse(localStorage.getItem(libraryKey));
    if (Array.isArray(saved?.games) && saved.importedAt > snapshot.importedAt) return saved;
  } catch {
    // The verified snapshot covers browsers without local storage.
  }
  return snapshot;
}

export default function GameLibrary() {
  const [library, setLibrary] = useState(loadLibrary);
  const [gameId, setGameId] = useState(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const request = useRef(null);
  const review = useRef(null);
  const game = library.games.find(candidate => candidate.id === gameId) ?? library.games[0];
  const pageCount = Math.ceil(library.games.length / pageSize);

  useEffect(() => () => {
    const current = request.current;
    request.current = null;
    current?.abort();
  }, []);

  async function refresh() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    setStatus('Loading public games from Chess.com…');
    try {
      const updated = await importLatestGames({ signal: controller.signal });
      if (request.current !== controller) return;
      if (!updated.games.length) throw new Error('Chess.com returned no matching rated 10+0 games.');
      const result = { ...updated, games: latestGames([...library.games, ...updated.games]) };
      setLibrary(result);
      setPage(0);
      const refreshed = `Refreshed ${result.games.length} games.`;
      const skipped = updated.skipped ? ` Skipped ${updated.skipped} unreadable PGNs.` : '';
      try {
        localStorage.setItem(libraryKey, JSON.stringify(result));
        setStatus(refreshed + skipped);
      } catch {
        setStatus(refreshed + skipped + ' Browser storage is unavailable, so this refresh lasts for this session.');
      }
    } catch (issue) {
      if (request.current !== controller) return;
      setError(true);
      setStatus(`Refresh failed. ${issue.message} Your imported games are still available.`);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }

  function selectGame(id) {
    setGameId(id);
    review.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="game-library">
      <div className="game-library-toolbar">
        <div><strong>{library.games.length} imported games</strong><p>Rated 10+0 Rapid · BanditOle · Imported {dateFormat.format(new Date(library.importedAt))}</p></div>
        <button type="button" className="secondary-button" onClick={refresh} disabled={loading}>
          {loading ? <RefreshCw size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
          {loading ? 'Refreshing…' : `Refresh latest ${gameLimit}`}
        </button>
      </div>
      {status && <p role="status" className={`answer-feedback ${error ? 'error' : 'success'}`}>{status}</p>}

      <div ref={review}>{game && <GameReview key={game.id} record={game} />}</div>

      <section className="game-archive" aria-labelledby="archive-heading">
        <div className="section-heading">
          <h2 id="archive-heading">Imported games</h2>
          <div className="archive-pagination">
            <button type="button" className="icon-button" aria-label="Previous games" disabled={page === 0} onClick={() => setPage(current => current - 1)}><ArrowLeft size={17} /></button>
            <span>{page + 1} / {pageCount}</span>
            <button type="button" className="icon-button" aria-label="Next games" disabled={page + 1 === pageCount} onClick={() => setPage(current => current + 1)}><ArrowRight size={17} /></button>
          </div>
        </div>
        <div className="archive-games">
          {library.games.slice(page * pageSize, (page + 1) * pageSize).map(record => (
            <button key={record.id} type="button" className="archive-game" aria-pressed={game?.id === record.id} onClick={() => selectGame(record.id)}>
              <span><strong>{record.opponent}</strong><small>{dateFormat.format(record.playedAt * 1000)} · {sideName(record.playerColor)}</small></span>
              <span className={`game-outcome ${outcomeFor(record).toLowerCase()}`}>{outcomeFor(record)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
