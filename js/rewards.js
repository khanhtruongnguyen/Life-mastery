// ============================================
// rewards.js — Coin & Level system
// ============================================

const Rewards = (() => {
  const LEVEL_TITLES = [
    { min: 1, max: 4, title: '🌱 Người mới', color: '#10b981' },
    { min: 5, max: 9, title: '⚔️ Chiến binh', color: '#7c3aed' },
    { min: 10, max: 19, title: '🦅 Bậc thầy', color: '#f59e0b' },
    { min: 20, max: Infinity, title: '👑 Huyền thoại', color: '#ec4899' },
  ];

  const DEFAULT_COIN_RULES = {
    ALL_CLEAR_BONUS: 20,
    STREAK_7: 50,
    STREAK_30: 200,
    JOURNAL_ENTRY: 3,
    XP_PER_LEVEL: 200,
  };

  let COIN_RULES = { ...DEFAULT_COIN_RULES };

  let data = {
    coins: 0,
    totalCoinsEarned: 0,
    rewards: [],
    history: [],
    claimedStreakMilestones: {},
    journalCoinDates: [],
  };

  function load() {
    const saved = Storage.load(Storage.KEYS.REWARDS);
    if (saved) {
      data = { ...data, ...saved };
    }
    const savedRules = Storage.load('lm_coin_rules');
    if (savedRules) {
      COIN_RULES = { ...DEFAULT_COIN_RULES, ...savedRules };
    }
  }

  function save() {
    Storage.save(Storage.KEYS.REWARDS, data);
  }

  function getCoinRules() {
    return { ...COIN_RULES };
  }

  function updateCoinRules(newRules) {
    COIN_RULES = { ...DEFAULT_COIN_RULES, ...newRules };
    Storage.save('lm_coin_rules', COIN_RULES);
  }

  function getCoins() {
    return data.coins;
  }

  function getTotalEarned() {
    return data.totalCoinsEarned;
  }

  function getLevel() {
    const xpPerLevel = COIN_RULES.XP_PER_LEVEL || 200;
    const level = Math.max(1, Math.floor(data.totalCoinsEarned / xpPerLevel) + 1);
    const xpCurrent = data.totalCoinsEarned % xpPerLevel;
    const xpNeeded = xpPerLevel;
    const titleObj = LEVEL_TITLES.find(t => level >= t.min && level <= t.max) || LEVEL_TITLES[0];
    return { level, title: titleObj.title, color: titleObj.color, xpCurrent, xpNeeded };
  }

  function getLevelBonus() {
    const { level } = getLevel();
    const bonusPercent = Math.min((level - 1) * 1, 100);
    return { level, bonusPercent };
  }

  function getBoostedReward(baseAmount) {
    const { bonusPercent } = getLevelBonus();
    if (bonusPercent <= 0) return baseAmount;
    return Math.round(baseAmount * (1 + bonusPercent / 100));
  }

  function earnCoins(amount, reason) {
    const prevLevel = getLevel().level;
    data.coins += amount;
    data.totalCoinsEarned += amount;
    data.history.push({
      date: new Date().toISOString(),
      type: 'earn',
      amount,
      reason,
    });
    save();
    const newLevel = getLevel().level;
    return { leveledUp: newLevel > prevLevel, newLevel, coinsEarned: amount };
  }

  function addCoinsNoXP(amount, reason) {
    data.coins += amount;
    data.history.push({
      date: new Date().toISOString(),
      type: 'earn',
      amount,
      reason,
    });
    save();
  }

  function penalizeCoins(amount, reason, xpPenalty) {
    const penalty = Math.max(0, amount);
    const xpLoss = Math.max(0, xpPenalty || 0);
    const coinsBankrupt = penalty > data.coins;
    const xpBankrupt = xpLoss > 0 && xpLoss > data.totalCoinsEarned;
    data.coins = Math.max(0, data.coins - penalty);
    data.totalCoinsEarned = Math.max(0, data.totalCoinsEarned - xpLoss);
    data.history.push({
      date: new Date().toISOString(),
      type: 'penalty',
      amount: penalty,
      reason,
    });
    save();
    return { penalized: penalty, xpLost: xpLoss, remainingCoins: data.coins, wentBankrupt: coinsBankrupt || xpBankrupt };
  }

  function getStreakDiscount() {
    const longestStreak = Habits.getLongestStreak();
    const discountPercent = Math.min(longestStreak * 0.5, 60);
    return { streak: longestStreak, discountPercent };
  }

  function getDiscountedCost(originalCost) {
    const { discountPercent } = getStreakDiscount();
    if (discountPercent <= 0) return originalCost;
    return Math.max(1, Math.round(originalCost * (1 - discountPercent / 100)));
  }

  function spendCoins(rewardId) {
    const reward = data.rewards.find(r => r.id === rewardId);
    if (!reward) return { success: false, reason: 'Phần thưởng không tồn tại' };

    const discountedCost = getDiscountedCost(reward.cost);
    if (data.coins < discountedCost) return { success: false, reason: 'Không đủ xu' };

    data.coins -= discountedCost;
    reward.redeemedCount = (reward.redeemedCount || 0) + 1;
    data.history.push({
      date: new Date().toISOString(),
      type: 'spend',
      amount: discountedCost,
      reason: `Đổi: ${reward.name}`,
    });
    save();
    return { success: true, saved: reward.cost - discountedCost, discountedCost };
  }

  function addReward(name, icon, cost) {
    const reward = {
      id: Storage.uuid(),
      name: name.trim(),
      icon,
      cost: parseInt(cost) || 10,
      redeemedCount: 0,
    };
    data.rewards.push(reward);
    save();
    return reward;
  }

  function deleteReward(id) {
    data.rewards = data.rewards.filter(r => r.id !== id);
    save();
  }

  function getAllRewards() {
    return data.rewards;
  }

  function checkStreakMilestone(habitId, streak) {
    if (!data.claimedStreakMilestones[habitId]) {
      data.claimedStreakMilestones[habitId] = [];
    }
    const claimed = data.claimedStreakMilestones[habitId];
    const results = [];

    if (streak >= 7 && !claimed.includes(7)) {
      claimed.push(7);
      results.push(earnCoins(COIN_RULES.STREAK_7, `Streak 7 ngày!`));
    }
    if (streak >= 30 && !claimed.includes(30)) {
      claimed.push(30);
      results.push(earnCoins(COIN_RULES.STREAK_30, `Streak 30 ngày!`));
    }
    save();
    return results;
  }

  function canEarnJournalCoins(date) {
    return !data.journalCoinDates.includes(date);
  }

  function markJournalCoinsEarned(date) {
    if (!data.journalCoinDates.includes(date)) {
      data.journalCoinDates.push(date);
      save();
    }
  }

  function resetAll() {
    data.coins = 0;
    data.totalCoinsEarned = 0;
    data.history = [];
    data.claimedStreakMilestones = {};
    data.journalCoinDates = [];
    save();
  }

  function getHistory() {
    return data.history;
  }

  return {
    get COIN_RULES() { return COIN_RULES; },
    load, getCoins, getTotalEarned, getLevel, getLevelBonus, getBoostedReward,
    earnCoins, addCoinsNoXP, penalizeCoins, spendCoins,
    addReward, deleteReward, getAllRewards,
    checkStreakMilestone, canEarnJournalCoins, markJournalCoinsEarned,
    getCoinRules, updateCoinRules, getStreakDiscount, getDiscountedCost,
    resetAll, getHistory,
  };
})();
