const depthPattern = /\bdepth (\d+)/;
const scorePattern = /\bscore (cp|mate) (-?\d+)/;

export function parseEngineInfo(line) {
  const depth = line.match(depthPattern);
  const score = line.match(scorePattern);
  if (!line.startsWith('info ') || !depth || !score || /\b(?:lowerbound|upperbound)\b/.test(line)) return null;
  const pv = line.split(' pv ')[1]?.trim().split(/\s+/) ?? [];
  return { depth: Number(depth[1]), score: { type: score[1], value: Number(score[2]) }, pv };
}

export function createUciEngine(worker, { signal, timeout = 45_000 } = {}) {
  let pending;
  let closed = false;

  function close(reason = new DOMException('Analysis ended.', 'AbortError')) {
    if (closed) return;
    closed = true;
    signal?.removeEventListener('abort', abort);
    worker.terminate();
    pending?.finish(reason);
  }

  function abort() {
    close(signal.reason);
  }

  function request(commands, accept) {
    if (closed) return Promise.reject(signal?.reason ?? new Error('Stockfish is unavailable.'));
    if (pending) return Promise.reject(new Error('Stockfish is already searching.'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => close(new Error('Stockfish timed out. Please try again.')), timeout);
      pending = {
        accept,
        finish(error, result) {
          clearTimeout(timer);
          pending = undefined;
          if (error) reject(error);
          else resolve(result);
        },
      };
      for (const command of commands) worker.postMessage(command);
    });
  }

  worker.onmessage = ({ data }) => {
    if (typeof data !== 'string') return;
    for (const message of data.split(/\r?\n/)) {
      const result = pending?.accept(message.trim());
      if (result !== undefined) pending.finish(null, result);
    }
  };
  worker.onerror = () => close(new Error('Stockfish could not start or stopped unexpectedly.'));
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });

  return {
    close,
    async start() {
      await request(['uci'], line => line === 'uciok' ? true : undefined);
      await request(['setoption name Hash value 16', 'ucinewgame', 'isready'],
        line => line === 'readyok' ? true : undefined);
    },
    evaluate(fen, depth) {
      let latest = null;
      return request([`position fen ${fen}`, `go depth ${depth}`], line => {
        const info = parseEngineInfo(line);
        if (info && (!latest || info.depth >= latest.depth)) latest = info;
        if (!line.startsWith('bestmove ')) return undefined;
        const bestMove = line.split(/\s+/)[1];
        return { ...latest, bestMove: /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(bestMove) ? bestMove : null };
      });
    },
  };
}
