// localStorage helpers for the synced docs (offline copy + "not pushed yet" flag).

export function loadLocal(key, sanitize) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? sanitize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota / privacy-mode errors
  }
}

export const hasPending = key => {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
};

export const setPending = (key, value) => {
  try {
    if (value) localStorage.setItem(key, 'true');
    else localStorage.removeItem(key);
  } catch {
    // ignore
  }
};
