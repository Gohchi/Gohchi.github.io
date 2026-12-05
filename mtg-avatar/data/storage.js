// localStorage helpers for the collection doc (offline copy + "not pushed yet" flag).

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

// short unique id for lists / groups ("lz3k9x2a8f")
export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
