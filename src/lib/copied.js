import { useSyncExternalStore } from 'react';

// CRNs copied during this visit (spec Motion: the button says "Copied" with a check for the rest of the visit).
// Memory only: nothing is stored.
const copied = new Set();
const listeners = new Set();

export function markCopied(crn) {
  copied.add(crn);
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useCopied(crn) {
  return useSyncExternalStore(subscribe, () => copied.has(crn), () => false);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers or no clipboard permission: select a hidden field and copy.
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    field.remove();
    return ok;
  }
}
