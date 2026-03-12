// ============================================
// journal.js — Daily mood & notes
// ============================================

const Journal = (() => {
  let entries = {};

  function load() {
    entries = Storage.load(Storage.KEYS.JOURNAL) || {};
  }

  function save() {
    Storage.save(Storage.KEYS.JOURNAL, entries);
  }

  function getEntry(date) {
    const key = date || Storage.getTodayKey();
    return entries[key] || null;
  }

  function saveEntry(mood, note, date) {
    const key = date || Storage.getTodayKey();
    entries[key] = { mood, note, savedAt: new Date().toISOString() };
    save();
  }

  return { load, getEntry, saveEntry };
})();
