// ============================================
// habits.js — Task CRUD + Streak logic
// ============================================

const Habits = (() => {
  let habits = [];
  let completions = {}; // { date: { taskId: "done"|"penalized" } }

  function load() {
    habits = Storage.load(Storage.KEYS.HABITS) || [];
    completions = Storage.load(Storage.KEYS.COMPLETIONS) || {};
    // Migrate old array-style completions to new object-style
    for (const date in completions) {
      if (Array.isArray(completions[date])) {
        const old = completions[date];
        completions[date] = {};
        old.forEach(id => { completions[date][id] = 'done'; });
      }
    }
  }

  function save() {
    Storage.save(Storage.KEYS.HABITS, habits);
    Storage.save(Storage.KEYS.COMPLETIONS, completions);
  }

  function getAll() {
    return habits;
  }

  function add(name, coinReward) {
    const habit = {
      id: Storage.uuid(),
      name: name.trim(),
      coinReward: parseInt(coinReward) || 5,
      createdAt: new Date().toISOString(),
    };
    habits.push(habit);
    save();
    return habit;
  }

  function remove(id) {
    habits = habits.filter(h => h.id !== id);
    for (const date in completions) {
      delete completions[date][id];
    }
    save();
  }

  // Returns tasks that are older than 48h and not yet handled today
  function getExpiredTasks() {
    const now = Date.now();
    const HOURS_48 = 48 * 60 * 60 * 1000;
    const expired = [];
    for (const h of habits) {
      const age = now - new Date(h.createdAt).getTime();
      if (age >= HOURS_48 && !isHandled(h.id)) {
        expired.push(h);
      }
    }
    return expired;
  }

  // Check if any task was completed (status 'done') on a specific date
  function hasAnyCompletionOnDate(date) {
    const key = date || Storage.getTodayKey();
    const dayData = completions[key];
    if (!dayData) return false;
    return Object.values(dayData).some(status => status === 'done');
  }

  function getStatus(id, date) {
    const key = date || Storage.getTodayKey();
    return (completions[key] && completions[key][id]) || 'none';
  }

  function isCompleted(id, date) {
    return getStatus(id, date) === 'done';
  }

  function isPenalized(id, date) {
    return getStatus(id, date) === 'penalized';
  }

  function isHandled(id, date) {
    const status = getStatus(id, date);
    return status === 'done' || status === 'penalized';
  }

  function completeTask(id, date) {
    const key = date || Storage.getTodayKey();
    if (!completions[key]) completions[key] = {};
    if (completions[key][id]) return false; // already handled
    completions[key][id] = 'done';
    save();
    return true;
  }

  function penalizeTask(id, date) {
    const key = date || Storage.getTodayKey();
    if (!completions[key]) completions[key] = {};
    if (completions[key][id]) return false; // already handled
    completions[key][id] = 'penalized';
    save();
    return true;
  }

  function resetTask(id, date) {
    const key = date || Storage.getTodayKey();
    if (completions[key] && completions[key][id]) {
      delete completions[key][id];
      save();
      return true;
    }
    return false;
  }

  function getStreak(id) {
    const today = Storage.getTodayKey();
    let streak = 0;

    if (isCompleted(id, today)) {
      streak = 1;
    }

    let d = new Date();
    d.setDate(d.getDate() - 1);

    while (true) {
      const key = Storage.getDateKey(d);
      if (completions[key] && completions[key][id] === 'done') {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  function getProgress(date) {
    const key = date || Storage.getTodayKey();
    const total = habits.length;
    const dayData = completions[key] || {};
    const done = total > 0
      ? Object.keys(dayData).filter(id => habits.some(h => h.id === id)).length
      : 0;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, total, percent };
  }

  function allCompletedToday() {
    const progress = getProgress();
    return progress.total > 0 && progress.done === progress.total;
  }

  function getLongestStreak() {
    let longest = 0;
    for (const h of habits) {
      const s = getStreak(h.id);
      if (s > longest) longest = s;
    }
    return longest;
  }

  function getTotalCompletionDays() {
    return Object.keys(completions).filter(date => {
      const dayData = completions[date];
      return dayData && Object.keys(dayData).length > 0;
    }).length;
  }

  function getTotalCompletions() {
    let count = 0;
    for (const date in completions) {
      const dayData = completions[date];
      if (dayData) {
        count += Object.values(dayData).filter(s => s === 'done').length;
      }
    }
    return count;
  }

  function resetAllStreaks() {
    completions = {};
    save();
  }

  return {
    load, getAll, add, remove,
    getStatus, isCompleted, isPenalized, isHandled,
    completeTask, penalizeTask, resetTask,
    getStreak, getProgress,
    allCompletedToday, getLongestStreak, getTotalCompletionDays,
    resetAllStreaks, getExpiredTasks, hasAnyCompletionOnDate, getTotalCompletions,
  };
})();
