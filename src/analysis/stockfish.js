import scriptUrl from 'stockfish/bin/stockfish-18-lite-single.js?url';
import wasmUrl from 'stockfish/bin/stockfish-18-lite-single.wasm?url';
import { createUciEngine } from './uci.js';

export function createStockfish(signal) {
  const script = new URL(scriptUrl, window.location.href);
  script.hash = encodeURIComponent(new URL(wasmUrl, window.location.href).href);
  return createUciEngine(new Worker(script), { signal });
}
