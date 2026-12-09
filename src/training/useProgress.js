import { useEffect, useState } from 'react';
import { decodeProgress, emptyProgress, STORAGE_KEY } from './progress.js';

export function useProgress() {
  const [progress, setProgress] = useState(() => {
    try {
      return decodeProgress(localStorage.getItem(STORAGE_KEY));
    } catch {
      return emptyProgress();
    }
  });
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [progress]);

  return { progress, setProgress, storageAvailable };
}
