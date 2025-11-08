let locked = false;
const listeners = new Set();

export function lockAuthStack() {
  locked = true;
  for (const fn of listeners) fn(locked);
}

export function unlockAuthStack() {
  locked = false;
  for (const fn of listeners) fn(locked);
}

export function isAuthLocked() {
  return locked;
}

export function subscribeAuthLock(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
