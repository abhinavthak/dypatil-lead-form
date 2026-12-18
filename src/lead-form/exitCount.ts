/**
 * How many times the exit screen has been shown in this browser session (one tab; survives reloads and
 * moving between pages of the same site). Falls back to memory when storage is blocked.
 */
const KEY = 'lf-exit-shown';
let memory = 0;

export function getExitCount(): number {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return memory;
  }
}

function setExitCount(n: number) {
  memory = n;
  try {
    sessionStorage.setItem(KEY, String(n));
  } catch {
    /* storage unavailable: the in-memory count still applies */
  }
}

export const bumpExitCount = () => setExitCount(getExitCount() + 1);
export const resetExitCount = () => setExitCount(0);
