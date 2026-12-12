'use client';

const STORAGE_KEY = 'bamboeTimes.lastEmployerId';
const CHANGE_EVENT = 'bamboe-times-employer-preference';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  return localStorage.getItem(STORAGE_KEY);
}

function getServerSnapshot() {
  return null;
}

export function useLastEmployerPreference() {
  return { subscribe, getSnapshot, getServerSnapshot };
}

export function saveLastEmployerPreference(id: string) {
  localStorage.setItem(STORAGE_KEY, id);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
