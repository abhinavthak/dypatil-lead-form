/**
 * Browser sessions this visitor has had on the site (localStorage), counted once per session (sessionStorage).
 * 2 or more = a return visit. Falls back to 1 when storage is blocked.
 */
const VISITS = 'lf-visits';
const SESSION = 'lf-session';

export function countVisit(): number {
  try {
    let n = Number(localStorage.getItem(VISITS)) || 0;
    if (!sessionStorage.getItem(SESSION)) {
      sessionStorage.setItem(SESSION, '1');
      n += 1;
      localStorage.setItem(VISITS, String(n));
    }
    return n;
  } catch {
    return 1;
  }
}

/** Ends the current session, so the next page view counts as a new visit (playground "Restart"). */
export function endSession() {
  try {
    sessionStorage.removeItem(SESSION);
  } catch {
    /* ignore */
  }
}

/** Forgets the visitor entirely (playground "Reset"). */
export function forgetVisitor() {
  try {
    localStorage.removeItem(VISITS);
    sessionStorage.removeItem(SESSION);
  } catch {
    /* ignore */
  }
}
