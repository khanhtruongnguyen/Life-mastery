// ============================================
// app.js — Main controller: init, render, events
// ============================================

const App = (() => {
  // ---- Toast & Effects ----
  function showCoinToast(amount, reason, isNegative) {
    const toast = document.createElement('div');
    toast.className = 'coin-toast' + (isNegative ? ' negative' : '');
    const sign = isNegative ? '' : '+';
    toast.innerHTML = `<span class="coin-toast-amount">${sign}${amount} 🪙</span><span class="coin-toast-reason">${reason || ''}</span>`;
    document.getElementById('toast-container').appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 400);
    }, 1800);
  }

  function showLevelUpEffect(level, title) {
    const overlay = document.getElementById('level-up-overlay');
    overlay.querySelector('.level-up-level').textContent = `Level ${level}`;
    overlay.querySelector('.level-up-title').textContent = title;
    overlay.classList.add('show');
    createConfetti();
    setTimeout(() => overlay.classList.remove('show'), 3000);
  }

  function createConfetti() {
    const container = document.getElementById('confetti-container');
    container.innerHTML = '';
    const colors = ['#7c3aed', '#a78bfa', '#f59e0b', '#10b981', '#ec4899', '#eab308'];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = Math.random() * 0.5 + 's';
      piece.style.animationDuration = (1.5 + Math.random() * 2) + 's';
      container.appendChild(piece);
    }
    setTimeout(() => container.innerHTML = '', 4000);
  }

  // ---- Render Functions ----
  function renderDate() {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = today.toLocaleDateString('vi-VN', options);
  }

  function renderProgress() {
    const { done, total, percent } = Habits.getProgress();
    document.getElementById('progress-fill').style.width = percent + '%';
    document.getElementById('progress-text').textContent = total > 0 ? `${done}/${total} hoàn thành` : 'Chưa có nhiệm vụ';
    document.getElementById('progress-percent').textContent = percent + '%';
  }

  function renderHabits() {
    const container = document.getElementById('habit-list');
    const tasks = Habits.getAll();

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎯</div>
          <p>Chưa có nhiệm vụ nào</p>
          <p class="empty-sub">Nhấn nút bên dưới để thêm nhiệm vụ đầu tiên!</p>
        </div>`;
      return;
    }

    container.innerHTML = tasks.map(h => {
      const status = Habits.getStatus(h.id);
      const isHandled = status === 'done' || status === 'penalized';
      const streak = Habits.getStreak(h.id);
      const penaltyAmount = Math.ceil((h.coinReward || 5) / 2);

      let statusClass = '';
      let statusBadge = '';
      if (status === 'done') {
        statusClass = 'completed';
        statusBadge = '<span class="task-status-badge done">✓ Hoàn thành</span>';
      } else if (status === 'penalized') {
        statusClass = 'penalized';
        statusBadge = `<span class="task-status-badge penalty">⚠️ Phạt -${penaltyAmount}🪙</span>`;
      }

      const baseReward = h.coinReward || 5;
      const boostedReward = Rewards.getBoostedReward(baseReward);
      const hasBonus = boostedReward > baseReward;
      const rewardBadgeHTML = hasBonus
        ? `<span class="task-reward-badge"><span class="task-reward-original">${baseReward}</span> +${boostedReward} 🪙</span>`
        : `<span class="task-reward-badge">+${baseReward} 🪙</span>`;

      return `
        <div class="habit-card ${statusClass}" data-id="${h.id}">
          <div class="task-main">
            <div class="habit-info">
              <span class="habit-name">${h.name}</span>
              ${rewardBadgeHTML}
            </div>
            <div class="habit-streak ${streak > 0 ? 'active' : ''}">
              <span class="streak-fire">🔥</span>
              <span class="streak-count">${streak}</span>
            </div>
          </div>
          ${statusBadge}
          <div class="task-actions">
            ${isHandled ? `
              <button class="task-retry-btn" data-action="retry-task" data-id="${h.id}">
                🔄 Thử lại
              </button>
              <button class="task-delete-btn" data-action="delete-task" data-id="${h.id}">
                🗑️ Xóa
              </button>
            ` : `
              <button class="task-complete-btn" data-action="complete-task" data-id="${h.id}">
                ✓ Hoàn thành
              </button>
              <button class="task-penalty-btn" data-action="penalize-task" data-id="${h.id}">
                ⚠️ Phạt
              </button>
            `}
          </div>
        </div>`;
    }).join('');
  }

  function renderRewards() {
    const coins = Rewards.getCoins();
    const levelInfo = Rewards.getLevel();
    const rewards = Rewards.getAllRewards();
    const { streak, discountPercent } = Rewards.getStreakDiscount();

    document.getElementById('coin-balance').textContent = coins;
    document.getElementById('level-number').textContent = `Lv.${levelInfo.level}`;
    document.getElementById('level-title').textContent = levelInfo.title;
    document.getElementById('level-title').style.color = levelInfo.color;

    const xpPercent = Math.round((levelInfo.xpCurrent / levelInfo.xpNeeded) * 100);
    document.getElementById('xp-fill').style.width = xpPercent + '%';
    document.getElementById('xp-text').textContent = `${levelInfo.xpCurrent}/${levelInfo.xpNeeded} XP`;

    const container = document.getElementById('reward-list');
    let discountBanner = '';
    if (discountPercent > 0) {
      discountBanner = `
        <div class="discount-banner">
          <span class="discount-fire">🔥</span>
          <span>Streak <strong>${streak} ngày</strong> — Giảm <strong>${discountPercent}%</strong> khi đổi thưởng${discountPercent >= 60 ? ' (tối đa!)' : ''}</span>
        </div>`;
    }

    if (rewards.length === 0) {
      container.innerHTML = discountBanner + `<p class="reward-empty">Tạo phần thưởng để tự thưởng cho bản thân!</p>`;
    } else {
      container.innerHTML = discountBanner + rewards.map(r => {
        const discountedCost = Rewards.getDiscountedCost(r.cost);
        const hasDiscount = discountedCost < r.cost;
        const priceHTML = hasDiscount
          ? `<span class="reward-original-price">${r.cost}</span> ${discountedCost} 🪙`
          : `${r.cost} 🪙`;
        return `
        <div class="reward-card" data-id="${r.id}">
          <span class="reward-icon">${r.icon}</span>
          <div class="reward-info">
            <span class="reward-name">${r.name}</span>
            <span class="reward-redeemed">Đã đổi: ${r.redeemedCount || 0} lần</span>
          </div>
          <button class="reward-buy ${coins >= discountedCost ? '' : 'disabled'}" data-action="buy-reward" data-id="${r.id}">
            ${priceHTML}
          </button>
          <button class="reward-delete-btn" data-action="delete-reward" data-id="${r.id}" aria-label="Xóa">✕</button>
        </div>`;
      }).join('');
    }
  }

  function renderJournal() {
    const today = Storage.getTodayKey();
    const entry = Journal.getEntry(today);

    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));

    if (entry) {
      document.getElementById('journal-note').value = entry.note || '';
      const moodBtn = document.querySelector(`.mood-btn[data-mood="${entry.mood}"]`);
      if (moodBtn) moodBtn.classList.add('selected');
    } else {
      document.getElementById('journal-note').value = '';
    }
  }

  function renderStats() {
    document.getElementById('stat-longest-streak').textContent = Habits.getLongestStreak() + ' ngày';
    document.getElementById('stat-total-days').textContent = Habits.getTotalCompletionDays() + ' ngày';
    document.getElementById('stat-total-coins').textContent = Rewards.getTotalEarned() + ' xu';

    const levelInfo = Rewards.getLevel();
    document.getElementById('stat-level').textContent = `Lv.${levelInfo.level} ${levelInfo.title}`;
  }

  function renderSettings() {
    const rules = Rewards.getCoinRules();
    document.getElementById('setting-allclear').textContent = rules.ALL_CLEAR_BONUS;
    document.getElementById('setting-streak7').textContent = rules.STREAK_7;
    document.getElementById('setting-streak30').textContent = rules.STREAK_30;
    document.getElementById('setting-journal').textContent = rules.JOURNAL_ENTRY;
    document.getElementById('setting-xplevel').textContent = rules.XP_PER_LEVEL;
  }

  function renderAll() {
    renderDate();
    renderProgress();
    renderHabits();
    renderRewards();
    renderPenalties();
    renderJournal();
    renderStats();
    renderSettings();
    renderCheckIn();
    updateSpinCounter();
    renderBankDeposits();
    renderBankLoans();
    renderVndExchange();
    renderCalendar();
    renderStocks();
  }

  // ---- Event Handlers ----
  function handleCompleteTask(id) {
    const task = Habits.getAll().find(h => h.id === id);
    if (!task || Habits.isHandled(id)) return;

    const success = Habits.completeTask(id);
    if (!success) return;

    const baseCoinReward = task.coinReward || 5;
    const coinReward = Rewards.getBoostedReward(baseCoinReward);
    const bonus = coinReward - baseCoinReward;
    const result = Rewards.earnCoins(coinReward, `Hoàn thành: ${task.name}`);
    const bonusText = bonus > 0 ? ` (+${bonus} bonus Lv)` : '';
    showCoinToast(coinReward, `Hoàn thành! ✓${bonusText}`);
    if (result.leveledUp) {
      const li = Rewards.getLevel();
      showLevelUpEffect(li.level, li.title);
    }

    // Check streak milestones
    const streak = Habits.getStreak(id);
    const milestoneResults = Rewards.checkStreakMilestone(id, streak);
    milestoneResults.forEach(mr => {
      if (mr.leveledUp) {
        const li = Rewards.getLevel();
        showLevelUpEffect(li.level, li.title);
      }
    });

    // Check all-clear bonus
    if (Habits.allCompletedToday()) {
      const bonusResult = Rewards.earnCoins(Rewards.COIN_RULES.ALL_CLEAR_BONUS, 'Bonus: hoàn thành tất cả!');
      setTimeout(() => showCoinToast(Rewards.COIN_RULES.ALL_CLEAR_BONUS, '🎉 All Clear!'), 600);
      if (bonusResult.leveledUp) {
        const li = Rewards.getLevel();
        showLevelUpEffect(li.level, li.title);
      }
    }

    renderAll();
  }

  function handlePenalizeTask(id) {
    const task = Habits.getAll().find(h => h.id === id);
    if (!task || Habits.isHandled(id)) return;

    const coinReward = task.coinReward || 5;
    const penaltyAmount = Math.ceil(coinReward / 2);

    if (!confirm(`Phạt nhiệm vụ "${task.name}"?\nBạn sẽ mất ${penaltyAmount} 🪙 + 80 XP`)) return;

    const success = Habits.penalizeTask(id);
    if (!success) return;

    const penResult = Rewards.penalizeCoins(penaltyAmount, `Phạt: ${task.name}`, 80);
    showCoinToast(`-${penaltyAmount}`, '⚠️ Phạt! -80 XP', true);

    if (penResult.wentBankrupt) {
      Habits.resetAllStreaks();
      resetCheckInToday();
      setTimeout(() => showCoinToast(0, '💥 Phá sản! Mất hết streak', true), 800);
    }

    renderAll();
  }

  function handleRetryTask(id) {
    const task = Habits.getAll().find(h => h.id === id);
    if (!task) return;
    if (!confirm(`Thử lại nhiệm vụ "${task.name}"?`)) return;
    Habits.resetTask(id);
    renderAll();
  }

  function handleDeleteTask(id) {
    const task = Habits.getAll().find(h => h.id === id);
    if (!task) return;
    if (!confirm(`Xóa nhiệm vụ "${task.name}"?`)) return;
    Habits.remove(id);
    renderAll();
  }

  function handleAddHabit() {
    const nameInput = document.getElementById('new-habit-input');
    const coinInput = document.getElementById('new-task-coin');
    const name = nameInput.value.trim();
    const coinReward = parseInt(coinInput.value) || 5;
    if (!name) return;
    Habits.add(name, coinReward);
    nameInput.value = '';
    coinInput.value = '';
    closeModal('add-habit-modal');
    renderAll();
  }

  function handleDeleteHabit(id) {
    const habit = Habits.getAll().find(h => h.id === id);
    if (!habit) return;
    if (confirm(`Xóa nhiệm vụ "${habit.name}"?`)) {
      Habits.remove(id);
      renderAll();
    }
  }

  function handleBuyReward(id) {
    const result = Rewards.spendCoins(id);
    if (result.success) {
      if (result.saved > 0) {
        showCoinToast(0, `🎁 Đã đổi thưởng! Tiết kiệm ${result.saved}🪙`);
      } else {
        showCoinToast(0, '🎁 Đã đổi thưởng!');
      }
      renderAll();
    } else {
      alert(result.reason);
    }
  }

  function handleAddReward() {
    const nameInput = document.getElementById('new-reward-name');
    const iconInput = document.getElementById('new-reward-icon');
    const costInput = document.getElementById('new-reward-cost');

    const name = nameInput.value.trim();
    const icon = iconInput.value || '🎁';
    const cost = parseInt(costInput.value) || 10;

    if (!name) return;

    Rewards.addReward(name, icon, cost);
    nameInput.value = '';
    iconInput.value = '';
    costInput.value = '';
    closeModal('add-reward-modal');
    renderAll();
  }

  function handleDeleteReward(id) {
    if (confirm('Xóa phần thưởng này?')) {
      Rewards.deleteReward(id);
      renderAll();
    }
  }

  // ---- Custom Penalties ----
  function getPenalties() {
    return Storage.load('lm_penalties') || [];
  }

  function savePenalties(penalties) {
    Storage.save('lm_penalties', penalties);
  }

  function handleAddPenalty() {
    const nameInput = document.getElementById('new-penalty-name');
    const iconInput = document.getElementById('new-penalty-icon');
    const costInput = document.getElementById('new-penalty-cost');
    const xpInput = document.getElementById('new-penalty-xp');

    const name = nameInput.value.trim();
    const icon = iconInput.value || '⚡';
    const cost = parseInt(costInput.value) || 10;
    const xp = parseInt(xpInput.value) || 0;

    if (!name) return;

    const penalties = getPenalties();
    penalties.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      icon,
      cost,
      xp,
      appliedCount: 0,
    });
    savePenalties(penalties);

    nameInput.value = '';
    iconInput.value = '';
    costInput.value = '';
    xpInput.value = '';
    closeModal('add-penalty-modal');
    renderAll();
  }

  function handleApplyPenalty(id) {
    const penalties = getPenalties();
    const pen = penalties.find(p => p.id === id);
    if (!pen) return;

    const xpText = pen.xp > 0 ? ` + ${pen.xp} XP` : '';
    if (!confirm(`Áp dụng hình phạt "${pen.name}"?\nBạn sẽ mất ${pen.cost}🪙${xpText}`)) return;

    const penResult = Rewards.penalizeCoins(pen.cost, `⚡ Phạt: ${pen.name}`, pen.xp);
    showCoinToast(`-${pen.cost}`, `⚡ ${pen.name}${pen.xp > 0 ? ` -${pen.xp} XP` : ''}`, true);

    pen.appliedCount = (pen.appliedCount || 0) + 1;
    savePenalties(penalties);

    if (penResult.wentBankrupt) {
      Habits.resetAllStreaks();
      resetCheckInToday();
      setTimeout(() => showCoinToast(0, '💥 Phá sản! Mất hết streak', true), 800);
    }

    renderAll();
  }

  function handleDeletePenalty(id) {
    if (confirm('Xóa hình phạt này?')) {
      const penalties = getPenalties().filter(p => p.id !== id);
      savePenalties(penalties);
      renderAll();
    }
  }

  function renderPenalties() {
    const container = document.getElementById('penalty-list');
    if (!container) return;
    const penalties = getPenalties();

    if (penalties.length === 0) {
      container.innerHTML = '<p class="penalty-empty">Tạo hình phạt để tự kỷ luật bản thân!</p>';
      return;
    }

    container.innerHTML = penalties.map(p => {
      const xpText = p.xp > 0 ? ` · -${p.xp} XP` : '';
      return `
        <div class="penalty-card" data-id="${p.id}">
          <span class="penalty-icon">${p.icon}</span>
          <div class="penalty-info">
            <span class="penalty-name">${p.name}</span>
            <span class="penalty-detail">-${p.cost}🪙${xpText}</span>
            <span class="penalty-applied-count">Đã phạt: ${p.appliedCount || 0} lần</span>
          </div>
          <button class="penalty-apply-btn" data-action="apply-penalty" data-id="${p.id}">⚡ Phạt</button>
          <button class="penalty-delete-btn" data-action="delete-penalty" data-id="${p.id}" aria-label="Xóa">✕</button>
        </div>`;
    }).join('');
  }

  function handleOpenSettings() {
    const rules = Rewards.getCoinRules();
    document.getElementById('input-allclear-coin').value = rules.ALL_CLEAR_BONUS;
    document.getElementById('input-streak7-coin').value = rules.STREAK_7;
    document.getElementById('input-streak30-coin').value = rules.STREAK_30;
    document.getElementById('input-journal-coin').value = rules.JOURNAL_ENTRY;
    document.getElementById('input-xp-level').value = rules.XP_PER_LEVEL;
    openModal('settings-modal');
  }

  function handleSaveSettings() {
    const newRules = {
      ALL_CLEAR_BONUS: parseInt(document.getElementById('input-allclear-coin').value) || 0,
      STREAK_7: parseInt(document.getElementById('input-streak7-coin').value) || 0,
      STREAK_30: parseInt(document.getElementById('input-streak30-coin').value) || 0,
      JOURNAL_ENTRY: parseInt(document.getElementById('input-journal-coin').value) || 0,
      XP_PER_LEVEL: Math.max(10, parseInt(document.getElementById('input-xp-level').value) || 200),
    };
    Rewards.updateCoinRules(newRules);
    closeModal('settings-modal');
    renderAll();
  }

  function handleGiveUp() {
    const confirmMsg = '🏳️ BỎ CUỘC?\n\nBạn sẽ mất TẤT CẢ:\n• Toàn bộ xu, XP, level\n• Toàn bộ streak\n• Lịch sử hoàn thành\n• Điểm danh & lượt quay\n• Nhật ký cảm xúc\n• Tiền gửi ngân hàng\n\nHành động này KHÔNG THỂ hoàn tác!\n\nBạn chắc chắn muốn bỏ cuộc?';
    if (!confirm(confirmMsg)) return;
    if (!confirm('Xác nhận lần cuối: BỎ CUỘC và reset tất cả?')) return;

    // Clear everything
    Rewards.resetAll();
    Habits.resetAllStreaks();
    Storage.save('lm_checkin_dates', []);
    Storage.save('lm_slot_spins', {});
    Storage.save(Storage.KEYS.JOURNAL, []);
    Storage.save('lm_bank_deposits', []);
    Storage.save('lm_bank_loans', []);
    Storage.save('lm_penalties', []);
    Storage.save('lm_calendar_events', []);
    Storage.save('lm_stock_data', null);
    Storage.save('lm_vnd_data', null);

    showCoinToast(0, '🏳️ Đã reset tất cả...', true);
    renderAll();
  }

  function handleSaveJournal() {
    const moodBtn = document.querySelector('.mood-btn.selected');
    const mood = moodBtn ? moodBtn.dataset.mood : '';
    const note = document.getElementById('journal-note').value.trim();

    if (!mood && !note) return;

    const today = Storage.getTodayKey();
    Journal.saveEntry(mood, note, today);

    // Earn coins for journal
    if (Rewards.canEarnJournalCoins(today)) {
      Rewards.markJournalCoinsEarned(today);
      const result = Rewards.earnCoins(Rewards.COIN_RULES.JOURNAL_ENTRY, 'Ghi chú cảm xúc');
      showCoinToast(Rewards.COIN_RULES.JOURNAL_ENTRY, 'Ghi chú 📝');
      if (result.leveledUp) {
        const li = Rewards.getLevel();
        showLevelUpEffect(li.level, li.title);
      }
    }

    // Show saved feedback
    const btn = document.getElementById('save-journal-btn');
    btn.textContent = '✓ Đã lưu!';
    btn.classList.add('saved');
    setTimeout(() => {
      btn.textContent = 'Lưu ghi chú';
      btn.classList.remove('saved');
    }, 1500);

    renderStats();
    renderRewards();
  }

  // ---- Modal Helpers ----
  function openModal(id) {
    document.getElementById(id).classList.add('show');
    document.body.classList.add('modal-open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('show');
    document.body.classList.remove('modal-open');
  }

  // ---- Calendar Sidebar ----
  let calendarDate = new Date();
  let selectedDate = null; // dateKey of selected date
  let selectedEventColor = '#ef4444';

  function getCalendarEvents() {
    return Storage.load('lm_calendar_events') || [];
  }

  function saveCalendarEvents(events) {
    Storage.save('lm_calendar_events', events);
  }

  function formatDateKey(year, month, day) {
    return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }

  function formatDateDisplay(dateKey) {
    const [y, m, d] = dateKey.split('-');
    return `${parseInt(d)}/${parseInt(m)}/${y}`;
  }

  function renderCalendar() {
    const titleEl = document.getElementById('cal-month-title');
    const daysEl = document.getElementById('cal-days');
    if (!titleEl || !daysEl) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const monthNames = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];
    titleEl.textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrev = new Date(year, month, 0).getDate();

    const today = new Date();
    const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
    const checkinDates = getCheckInDates();
    const events = getCalendarEvents();

    // Set default selected date to today if none
    if (!selectedDate) {
      selectedDate = todayKey;
    }

    let html = '';

    // Previous month filler days
    for (let i = firstDay - 1; i >= 0; i--) {
      html += `<div class="cal-day other-month">${daysInPrev - i}</div>`;
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = formatDateKey(year, month, d);
      const isToday = dateKey === todayKey;
      const isCheckin = checkinDates.includes(dateKey);
      const isSelected = dateKey === selectedDate;
      const dayEvents = events.filter(e => e.date === dateKey);

      let cls = 'cal-day';
      if (isToday) cls += ' today';
      if (isCheckin) cls += ' checkin';
      if (isSelected) cls += ' selected';
      if (dayEvents.length > 0) cls += ' has-event';

      // Use the first event's color as the day background ring
      let styleAttr = '';
      if (dayEvents.length > 0) {
        const color = dayEvents[0].color;
        styleAttr = ` style="--event-color: ${color}"`;
      }

      html += `<div class="${cls}" data-action="cal-select-day" data-date="${dateKey}"${styleAttr}>${d}</div>`;
    }

    // Next month filler days
    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= remaining; i++) {
      html += `<div class="cal-day other-month">${i}</div>`;
    }

    daysEl.innerHTML = html;

    // Also render events panel and history
    renderCalendarEvents();
    renderCoinHistory();
  }

  function renderCalendarEvents() {
    const listEl = document.getElementById('cal-events-list');
    const titleEl = document.getElementById('cal-events-title');
    if (!listEl || !titleEl) return;

    const dateDisplay = selectedDate ? formatDateDisplay(selectedDate) : '';
    titleEl.textContent = `📌 ${dateDisplay}`;

    const events = getCalendarEvents().filter(e => e.date === selectedDate);

    if (events.length === 0) {
      listEl.innerHTML = '<p class="cal-events-empty">Không có sự kiện. Nhấn "+ Thêm" để tạo.</p>';
      return;
    }

    listEl.innerHTML = events.map(ev => `
      <div class="cal-event-item" style="border-left-color: ${ev.color}">
        <span class="cal-event-color" style="background: ${ev.color}"></span>
        <div class="cal-event-info">
          <span class="cal-event-name">${ev.title}</span>
        </div>
        <button class="cal-event-delete" data-action="delete-event" data-id="${ev.id}">✕</button>
      </div>
    `).join('');
  }

  function renderCoinHistory() {
    const listEl = document.getElementById('cal-history-list');
    const titleEl = document.getElementById('cal-history-title');
    if (!listEl || !titleEl) return;

    const dateDisplay = selectedDate ? formatDateDisplay(selectedDate) : '';
    titleEl.textContent = `🪙 ${dateDisplay}`;

    const allHistory = Rewards.getHistory();
    // Filter by selected date
    const dayHistory = allHistory.filter(h => {
      const d = new Date(h.date);
      const hKey = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      return hKey === selectedDate;
    }).reverse(); // newest first

    if (dayHistory.length === 0) {
      listEl.innerHTML = '<p class="cal-history-empty">Chưa có giao dịch.</p>';
      return;
    }

    // Summary totals
    let totalEarned = 0, totalSpent = 0;
    dayHistory.forEach(h => {
      if (h.type === 'earn') totalEarned += h.amount;
      else totalSpent += h.amount;
    });

    let html = `
      <div class="cal-history-summary">
        <span class="cal-history-earned">+${totalEarned}🪙</span>
        <span class="cal-history-spent">-${totalSpent}🪙</span>
      </div>`;

    html += dayHistory.map(h => {
      const d = new Date(h.date);
      const time = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
      const isEarn = h.type === 'earn';
      const sign = isEarn ? '+' : '-';
      return `
        <div class="cal-history-item">
          <span class="cal-history-amount ${h.type}">${sign}${h.amount}🪙</span>
          <span class="cal-history-reason" title="${h.reason || ''}">${h.reason || ''}</span>
          <span class="cal-history-time">${time}</span>
        </div>`;
    }).join('');

    listEl.innerHTML = html;
  }

  function handleCalSelectDay(dateKey) {
    selectedDate = dateKey;
    renderCalendar();
  }

  function handleOpenAddEvent() {
    if (!selectedDate) {
      const today = new Date();
      selectedDate = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
    }
    document.getElementById('event-modal-date').textContent = `📅 ${formatDateDisplay(selectedDate)}`;
    document.getElementById('new-event-title').value = '';
    // Reset color selection
    selectedEventColor = '#ef4444';
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    const first = document.querySelector('.color-swatch[data-color="#ef4444"]');
    if (first) first.classList.add('active');
    openModal('add-event-modal');
  }

  function handleAddEvent() {
    const titleInput = document.getElementById('new-event-title');
    const title = titleInput.value.trim();
    if (!title) return;

    const events = getCalendarEvents();
    events.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title,
      color: selectedEventColor,
      date: selectedDate,
    });
    saveCalendarEvents(events);

    titleInput.value = '';
    closeModal('add-event-modal');
    renderCalendar();
  }

  function handleDeleteEvent(id) {
    const events = getCalendarEvents().filter(e => e.id !== id);
    saveCalendarEvents(events);
    renderCalendar();
  }

  function handleCalPrev() {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
  }

  function handleCalNext() {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
  }

  // ---- Check-in System ----
  function getCheckInDates() {
    return Storage.load('lm_checkin_dates') || [];
  }

  function saveCheckInDates(dates) {
    Storage.save('lm_checkin_dates', dates);
  }

  function isCheckedInToday() {
    return getCheckInDates().includes(Storage.getTodayKey());
  }

  function resetCheckInToday() {
    const dates = getCheckInDates().filter(d => d !== Storage.getTodayKey());
    saveCheckInDates(dates);
  }

  function renderCheckIn() {
    const btn = document.getElementById('checkin-btn');
    if (!btn) return;
    if (isCheckedInToday()) {
      btn.textContent = '✅ Đã nộp thuế hôm nay';
      btn.classList.add('checked');
      btn.disabled = true;
    } else {
      btn.textContent = '💰 Nộp thuế — Điểm danh (-125🪙)';
      btn.classList.remove('checked');
      btn.disabled = false;
    }
  }

  function handleCheckIn() {
    if (isCheckedInToday()) return;
    if (!confirm('Nộp thuế 125🪙 để điểm danh?\n(Không điểm danh = mất hết streak)')) return;
    const dates = getCheckInDates();
    dates.push(Storage.getTodayKey());
    saveCheckInDates(dates);

    const penResult = Rewards.penalizeCoins(125, 'Nộp thuế điểm danh', 0);
    showCoinToast('-125', '💰 Đã nộp thuế!', true);

    if (penResult.wentBankrupt) {
      Habits.resetAllStreaks();
      resetCheckInToday();
      setTimeout(() => showCoinToast(0, '💥 Phá sản! Mất hết streak', true), 800);
    }

    renderAll();
  }

  // ---- Slot Machine ----
  let currentSlotMode = 1;

  function getSpinsToday() {
    const data = Storage.load('lm_slot_spins') || {};
    return data[Storage.getTodayKey()] || 0;
  }

  function addSpinToday() {
    const data = Storage.load('lm_slot_spins') || {};
    const today = Storage.getTodayKey();
    data[today] = (data[today] || 0) + 1;
    Storage.save('lm_slot_spins', data);
  }

  function updateSpinCounter() {
    const btn = document.getElementById('slot-spin-btn');
    if (!btn) return;
    btn.textContent = '🎰 QUAY!';
    btn.disabled = false;
    const betInput = document.getElementById('slot-bet');
    if (betInput) {
      const coins = Rewards.getCoins();
      betInput.max = coins;
      betInput.placeholder = `Đặt cược (tối đa ${coins}🪙)`;
    }
  }

  function handleSlotMode(mode) {
    currentSlotMode = parseInt(mode);
    document.querySelectorAll('.slot-mode-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`slot-mode-${mode}`).classList.add('active');
    const infoText = currentSlotMode === 1
      ? 'Thắng: +1x cược · Thua: mất trắng · 🌟 Nổ hũ 0.5%: +15x'
      : 'Thắng: +2x cược · Thua: mất trắng · 🌟 Nổ hũ 0.5%: +15x';
    document.getElementById('slot-info-text').textContent = infoText;
  }

  function handleSlotSpin() {
    const betInput = document.getElementById('slot-bet');
    const bet = parseInt(betInput.value);
    if (!bet || bet < 1) { alert('Nh\u1eadp s\u1ed1 xu c\u01b0\u1ee3c!'); return; }
    if (bet > Rewards.getCoins()) { alert('Kh\u00f4ng \u0111\u1ee7 xu!'); return; }
    addSpinToday();

    const resultEl = document.getElementById('slot-result');
    const spinBtn = document.getElementById('slot-spin-btn');
    spinBtn.disabled = true;
    resultEl.className = 'slot-result spinning';
    resultEl.innerHTML = '🎰 Đang quay...';

    setTimeout(() => {
      const roll = Math.random() * 100;
      let outcome;

      // Police check first (0.75%)
      if (roll < 0.75) {
        outcome = 'police';
      // Jackpot check (0.75% - 1.25%)
      } else if (roll < 1.25) {
        outcome = 'jackpot';
      } else if (currentSlotMode === 1) {
        outcome = roll < 41.25 ? 'win' : 'lose';
      } else {
        outcome = roll < 26.25 ? 'win' : 'lose';
      }

      if (outcome === 'police') {
        const penResult = Rewards.penalizeCoins(150, '\ud83d\ude94 B\u1ecb c\u00f4ng an b\u1eaft!', 150);
        resultEl.className = 'slot-result police';
        resultEl.innerHTML = '\ud83d\ude94 B\u1ecb b\u1eaft! -150\ud83e\ude99 -150 XP';
        showCoinToast('-150', '\ud83d\ude94 C\u00f4ng an b\u1eaft! -150 XP', true);
        if (penResult.wentBankrupt) {
          Habits.resetAllStreaks();
          resetCheckInToday();
          setTimeout(() => showCoinToast(0, '\ud83d\udca5 Ph\u00e1 s\u1ea3n! M\u1ea5t h\u1ebft streak', true), 800);
        }
      } else if (outcome === 'jackpot') {
        const winAmount = bet * 15;
        Rewards.earnCoins(winAmount, `\ud83c\udf1f N\u1ed5 h\u0169! x15 c\u01b0\u1ee3c ${bet}`);
        resultEl.className = 'slot-result jackpot';
        resultEl.innerHTML = `\ud83c\udf1f N\u1ed4 H\u0168! +${winAmount}\ud83e\ude99`;
        showCoinToast(winAmount, '\ud83c\udf1f\ud83c\udf1f\ud83c\udf1f N\u1ed4 H\u0168!!!');
        createConfetti();
      } else if (outcome === 'win') {
        const multiplier = currentSlotMode === 1 ? 1 : 2;
        const winAmount = bet * multiplier;
        Rewards.earnCoins(winAmount, `🎰 Thắng x${multiplier} cược ${bet}`);
        resultEl.className = 'slot-result win';
        resultEl.innerHTML = `🎉 Thắng! +${winAmount}🪙`;
        showCoinToast(winAmount, `🎰 Thắng x${multiplier}!`);
      } else {
        const penResult = Rewards.penalizeCoins(bet, `🎰 Thua cược ${bet}`, 0);
        resultEl.className = 'slot-result lose';
        resultEl.innerHTML = `💨 Thua! -${bet}🪙`;
        showCoinToast(`-${bet}`, '🎰 Thua rồi...', true);
        if (penResult.wentBankrupt) {
          Habits.resetAllStreaks();
          resetCheckInToday();
          setTimeout(() => showCoinToast(0, '💥 Phá sản! Mất hết streak', true), 800);
        }
      }

      betInput.value = '';
      updateSpinCounter();
      renderRewards();
      renderStats();
    }, 1200);
  }

  // ---- Bank Savings ----
  const MAX_BANK_SLOTS = 12;
  const BANK_TERMS = {
    1: { days: 1, rate: 0.005, label: '1 ngày' },
    3: { days: 3, rate: 0.03, label: '3 ngày' },
    7: { days: 7, rate: 0.10, label: '7 ngày' },
    14: { days: 14, rate: 0.20, label: '14 ngày' },
    30: { days: 30, rate: 0.40, label: '30 ngày' },
  };
  let currentBankTerm = 1;

  function getBankDeposits() {
    return Storage.load('lm_bank_deposits') || [];
  }

  function saveBankDeposits(deposits) {
    Storage.save('lm_bank_deposits', deposits);
  }

  function handleBankTerm(days) {
    currentBankTerm = parseInt(days);
    document.querySelectorAll('.bank-term-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`bank-term-${days}`).classList.add('active');
  }

  function handleBankDeposit() {
    const deposits = getBankDeposits();
    if (deposits.length >= MAX_BANK_SLOTS) {
      alert('Đã đầy 12 slot! Hãy rút tiền để mở slot trống.');
      return;
    }
    const amountInput = document.getElementById('bank-amount');
    const amount = parseInt(amountInput.value);
    if (!amount || amount < 1) { alert('Nhập số xu muốn gửi!'); return; }
    if (amount > Rewards.getCoins()) { alert('Không đủ xu!'); return; }

    const term = BANK_TERMS[currentBankTerm];
    const interest = Math.floor(amount * term.rate);

    if (!confirm(`Gửi ${amount}🪙 kỳ hạn ${term.label}?\nLãi: +${interest}🪙 (${term.rate * 100}%)\n⚠️ Không thể rút trước hạn!`)) return;

    // Deduct coins
    Rewards.penalizeCoins(amount, `🏦 Gửi tiết kiệm ${term.label}`, 0);

    // Create deposit record
    const deposit = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      amount: amount,
      termDays: term.days,
      rate: term.rate,
      interest: interest,
      depositDate: new Date().toISOString(),
      matureDate: new Date(Date.now() + term.days * 24 * 60 * 60 * 1000).toISOString(),
    };
    deposits.push(deposit);
    saveBankDeposits(deposits);

    amountInput.value = '';
    showCoinToast(`-${amount}`, `🏦 Gửi ${term.label}: lãi +${interest}🪙`, true);
    renderAll();
  }

  function handleBankWithdraw(depositId) {
    const deposits = getBankDeposits();
    const idx = deposits.findIndex(d => d.id === depositId);
    if (idx === -1) return;

    const dep = deposits[idx];
    const now = new Date();
    const matureDate = new Date(dep.matureDate);
    const isMatured = now >= matureDate;

    if (!isMatured) {
      const daysLeft = Math.ceil((matureDate - now) / (24 * 60 * 60 * 1000));
      alert(`Chưa đến hạn rút! Còn ${daysLeft} ngày nữa.`);
      return;
    }

    const totalReturn = dep.amount + dep.interest;
    if (!confirm(`Rút tiền đáo hạn!\nGốc: ${dep.amount}🪙 + Lãi: ${dep.interest}🪙\nTổng nhận: ${totalReturn}🪙`)) return;

    deposits.splice(idx, 1);
    saveBankDeposits(deposits);

    Rewards.earnCoins(totalReturn, `🏦 Rút đáo hạn +${dep.interest} lãi`);
    showCoinToast(totalReturn, `🏦 Đáo hạn! +${dep.interest} lãi`);
    renderAll();
  }

  function renderBankDeposits() {
    const deposits = getBankDeposits();
    const container = document.getElementById('bank-deposits-list');
    const countEl = document.getElementById('bank-slot-count');
    if (!container || !countEl) return;

    countEl.textContent = deposits.length;

    // Update max for amount input
    const amountInput = document.getElementById('bank-amount');
    if (amountInput) {
      const coins = Rewards.getCoins();
      amountInput.max = coins;
      amountInput.placeholder = `Số xu gửi (tối đa ${coins}🪙)`;
    }

    // Disable deposit button if full
    const depBtn = document.getElementById('bank-deposit-btn');
    if (depBtn) {
      depBtn.disabled = deposits.length >= MAX_BANK_SLOTS;
      if (deposits.length >= MAX_BANK_SLOTS) {
        depBtn.textContent = '❌ Đầy slot';
      } else {
        depBtn.textContent = '🏦 Gửi tiền';
      }
    }

    if (deposits.length === 0) {
      container.innerHTML = '<p class="bank-empty">Chưa có sổ tiết kiệm nào. Hãy gửi tiền để sinh lãi!</p>';
      return;
    }

    const now = new Date();
    container.innerHTML = deposits.map(dep => {
      const depositDate = new Date(dep.depositDate);
      const matureDate = new Date(dep.matureDate);
      const totalMs = matureDate - depositDate;
      const elapsedMs = Math.min(now - depositDate, totalMs);
      const progress = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
      const isMatured = now >= matureDate;
      const daysLeft = Math.max(0, Math.ceil((matureDate - now) / (24 * 60 * 60 * 1000)));

      const termInfo = BANK_TERMS[dep.termDays];
      const statusText = isMatured ? '✅ Đáo hạn!' : `⏳ Còn ${daysLeft} ngày`;

      const withdrawBtnHTML = isMatured
        ? `<button class="bank-withdraw-btn matured" data-action="bank-withdraw" data-id="${dep.id}">💰 Rút: ${dep.amount + dep.interest}🪙 (gốc + lãi)</button>`
        : `<div class="bank-locked">🔒 Chưa đến hạn — không thể rút</div>`;

      return `
        <div class="bank-deposit-card ${isMatured ? 'matured' : ''}">
          <div class="bank-deposit-top">
            <span class="bank-deposit-amount">${dep.amount}🪙</span>
            <span class="bank-deposit-term">${termInfo.label} · +${termInfo.rate * 100}%</span>
          </div>
          <div class="bank-deposit-details">
            <span>${statusText}</span>
            <span class="bank-deposit-interest">Lãi: +${dep.interest}🪙</span>
          </div>
          <div class="bank-progress-bar">
            <div class="bank-progress-fill" style="width: ${progress}%"></div>
          </div>
          ${withdrawBtnHTML}
        </div>`;
    }).join('');
  }
  // ---- Bank Loans ----
  const MAX_LOAN_SLOTS = 2;
  const LOAN_TERMS = {
    1:  { days: 1,  rate: 0.05, label: '1 ngày' },
    7:  { days: 7,  rate: 0.15, label: '7 ngày' },
    15: { days: 15, rate: 0.35, label: '15 ngày' },
    30: { days: 30, rate: 0.55, label: '30 ngày' },
  };
  let currentLoanTerm = 1;

  function getBankLoans() {
    return Storage.load('lm_bank_loans') || [];
  }

  function saveBankLoans(loans) {
    Storage.save('lm_bank_loans', loans);
  }

  function handleLoanTerm(days) {
    currentLoanTerm = parseInt(days);
    document.querySelectorAll('[data-action="loan-term"]').forEach(b => b.classList.remove('active'));
    document.getElementById(`loan-term-${days}`).classList.add('active');
  }

  function handleBankLoan() {
    const loans = getBankLoans();
    if (loans.length >= MAX_LOAN_SLOTS) {
      alert('Đã đầy 2 khoản vay! Hãy trả nợ trước.');
      return;
    }
    const amountInput = document.getElementById('loan-amount');
    const amount = parseInt(amountInput.value);
    if (!amount || amount < 50 || amount > 1500) {
      alert('Số xu vay phải từ 50 đến 1500!');
      return;
    }

    const term = LOAN_TERMS[currentLoanTerm];
    const interest = Math.ceil(amount * term.rate);
    const totalOwed = amount + interest;

    if (!confirm(
      `Vay ${amount}🪙 kỳ hạn ${term.label}?\n` +
      `Lãi suất: ${term.rate * 100}%\n` +
      `Tổng phải trả: ${totalOwed}🪙\n` +
      `━━━━━━━━━━━━\n` +
      `⚠️ Quá hạn → nợ x2\n` +
      `⚠️ Quá hạn lần 2 → PHÁ SẢN!`
    )) return;

    // Give coins to user
    Rewards.addCoinsNoXP(amount, `💳 Vay ngân hàng ${term.label}`);

    // Create loan record
    const loan = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      amount: amount,
      termDays: term.days,
      rate: term.rate,
      interest: interest,
      totalOwed: totalOwed,
      loanDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + term.days * 24 * 60 * 60 * 1000).toISOString(),
      overdueCount: 0,
    };
    loans.push(loan);
    saveBankLoans(loans);

    amountInput.value = '';
    showCoinToast(amount, `💳 Vay ${term.label}: trả ${totalOwed}🪙`);
    renderAll();
  }

  function handleLoanRepay(loanId) {
    const loans = getBankLoans();
    const idx = loans.findIndex(l => l.id === loanId);
    if (idx === -1) return;

    const loan = loans[idx];
    const coins = Rewards.getCoins();

    if (coins < loan.totalOwed) {
      alert(`Không đủ xu! Cần ${loan.totalOwed}🪙, bạn có ${coins}🪙`);
      return;
    }

    if (!confirm(`Trả nợ ${loan.totalOwed}🪙?\n(Gốc: ${loan.amount}🪙 + Lãi/phạt: ${loan.totalOwed - loan.amount}🪙)`)) return;

    // Deduct coins
    Rewards.penalizeCoins(loan.totalOwed, `💳 Trả nợ vay`, 0);

    // Remove loan
    loans.splice(idx, 1);
    saveBankLoans(loans);

    showCoinToast(`-${loan.totalOwed}`, '💳 Đã trả nợ!', true);
    renderAll();
  }

  function checkLoansOverdue() {
    const loans = getBankLoans();
    if (loans.length === 0) return;

    const now = new Date();
    let triggerBankruptcy = false;
    let updated = false;

    for (let i = loans.length - 1; i >= 0; i--) {
      const loan = loans[i];
      const dueDate = new Date(loan.dueDate);
      if (now < dueDate) continue; // not overdue

      if (loan.overdueCount >= 1) {
        // Second overdue → BANKRUPTCY
        triggerBankruptcy = true;
        break;
      } else {
        // First overdue → double the debt, extend due date
        loan.overdueCount = 1;
        loan.totalOwed = loan.totalOwed * 2;
        loan.dueDate = new Date(Date.now() + loan.termDays * 24 * 60 * 60 * 1000).toISOString();
        updated = true;
        setTimeout(() => showCoinToast(0, `⚠️ Quá hạn! Nợ nhân đôi → ${loan.totalOwed}🪙`, true), 600);
      }
    }

    if (triggerBankruptcy) {
      // BANKRUPTCY: lose everything
      Rewards.resetAll();
      Habits.resetAllStreaks();
      Storage.save('lm_checkin_dates', []);
      Storage.save('lm_bank_loans', []);
      setTimeout(() => showCoinToast(0, '💀 PHÁ SẢN! Mất hết xu, XP, streak vì không trả nợ!', true), 400);
      setTimeout(() => {
        alert('💀 PHÁ SẢN!\n\nBạn đã không trả nợ đúng hạn 2 lần liên tiếp.\nHậu quả:\n• Mất hết xu\n• Mất hết XP\n• Mất hết streak\n• Xoá tất cả khoản vay');
      }, 800);
    } else if (updated) {
      saveBankLoans(loans);
    }
  }

  function renderBankLoans() {
    const loans = getBankLoans();
    const container = document.getElementById('bank-loans-list');
    const countEl = document.getElementById('loan-slot-count');
    if (!container || !countEl) return;

    countEl.textContent = loans.length;

    // Disable borrow button if full
    const borrowBtn = document.getElementById('loan-borrow-btn');
    if (borrowBtn) {
      borrowBtn.disabled = loans.length >= MAX_LOAN_SLOTS;
      borrowBtn.textContent = loans.length >= MAX_LOAN_SLOTS ? '❌ Đầy slot' : '💳 Vay tiền';
    }

    if (loans.length === 0) {
      container.innerHTML = '<p class="bank-empty">Chưa có khoản vay nào.</p>';
      return;
    }

    const now = new Date();
    container.innerHTML = loans.map(loan => {
      const loanDate = new Date(loan.loanDate);
      const dueDate = new Date(loan.dueDate);
      const totalMs = dueDate - loanDate;
      const elapsedMs = Math.min(now - loanDate, totalMs);
      const progress = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
      const isOverdue = now >= dueDate;
      const daysLeft = Math.max(0, Math.ceil((dueDate - now) / (24 * 60 * 60 * 1000)));

      const termInfo = LOAN_TERMS[loan.termDays];
      const statusText = isOverdue
        ? (loan.overdueCount >= 1 ? '💀 QUÁ HẠN LẦN 2 — SẮP PHÁ SẢN!' : '⚠️ QUÁ HẠN!')
        : `⏳ Còn ${daysLeft} ngày`;

      const overdueClass = loan.overdueCount >= 1 ? 'loan-overdue loan-critical' : (isOverdue ? 'loan-overdue' : '');
      const dangerBadge = loan.overdueCount >= 1
        ? '<span class="loan-danger-badge">💀 NGUY HIỂM — Nợ đã x2</span>'
        : '';

      return `
        <div class="bank-deposit-card loan-card ${overdueClass}">
          <div class="bank-deposit-top">
            <span class="bank-deposit-amount">💳 Vay ${loan.amount}🪙</span>
            <span class="bank-deposit-term">${termInfo ? termInfo.label : loan.termDays + ' ngày'} · lãi ${loan.rate * 100}%</span>
          </div>
          ${dangerBadge}
          <div class="bank-deposit-details">
            <span>${statusText}</span>
            <span class="bank-deposit-interest loan-owed">Phải trả: <strong>${loan.totalOwed}🪙</strong></span>
          </div>
          <div class="bank-progress-bar ${overdueClass}">
            <div class="bank-progress-fill ${loan.overdueCount >= 1 ? 'loan-progress-danger' : ''}" style="width: ${progress}%"></div>
          </div>
          <button class="bank-withdraw-btn loan-repay-btn" data-action="loan-repay" data-id="${loan.id}">💰 Trả nợ: ${loan.totalOwed}🪙</button>
        </div>`;
    }).join('');
  }

  // ---- VND Exchange ----
  function getVndData() {
    return Storage.load('lm_vnd_data') || { balance: 0, rate: 0, history: [] };
  }

  function saveVndData(d) {
    Storage.save('lm_vnd_data', d);
  }

  function generateVndRate() {
    return Math.floor(Math.random() * (300 - 70 + 1)) + 70;
  }

  function initVndRate() {
    const d = getVndData();
    const today = Storage.getTodayKey();
    if (!d.rate || d.rate < 70 || d.rateDate !== today) {
      d.rate = generateVndRate();
      d.rateDate = today;
      saveVndData(d);
    }
    return d;
  }

  function handleVndBuy() {
    const d = initVndRate();
    const qtyInput = document.getElementById('vnd-buy-qty');
    const qty = parseInt(qtyInput.value) || 1;
    if (qty < 1) { alert('Số lượng phải ít nhất 1!'); return; }

    const totalCost = d.rate * qty;
    const vndAmount = qty * 10000;
    const coins = Rewards.getCoins();

    if (coins < totalCost) {
      alert(`Không đủ xu!\nCần ${totalCost}🪙 (${qty} x ${d.rate}🪙)\nBạn có: ${coins}🪙`);
      return;
    }

    const vndFormatted = vndAmount.toLocaleString('vi-VN');
    if (!confirm(
      `Mua ${vndFormatted}₫?\n` +
      `Tỷ giá: ${d.rate} xu = 10.000₫\n` +
      `Tổng: ${totalCost}🪙\n` +
      `━━━━━━━━━━━━\n` +
      `Sau khi mua, số dư ảo sẽ tăng ${vndFormatted}₫`
    )) return;

    Rewards.penalizeCoins(totalCost, `💵 Đổi xu → ${vndFormatted}₫`, 0);
    d.balance += vndAmount;
    d.history.unshift({
      type: 'buy',
      amount: vndAmount,
      coinSpent: totalCost,
      rate: d.rate,
      date: new Date().toISOString(),
    });
    // Keep last 20 entries
    if (d.history.length > 20) d.history = d.history.slice(0, 20);
    saveVndData(d);

    showCoinToast(`-${totalCost}`, `💵 +${vndFormatted}₫`, true);
    qtyInput.value = '1';
    renderAll();
  }

  function handleVndWithdraw() {
    const d = getVndData();
    if (d.balance <= 0) {
      alert('Số dư ảo là 0₫! Hãy đổi xu trước.');
      return;
    }

    const vndFormatted = d.balance.toLocaleString('vi-VN');
    if (!confirm(
      `🏧 RÚT TIỀN\n\n` +
      `Số dư ảo: ${vndFormatted}₫\n\n` +
      `Bạn sẽ tự thưởng cho mình ${vndFormatted}₫ tiền thật ngoài đời!\n\n` +
      `Hãy chắc chắn bạn xứng đáng nhận phần thưởng này! 🎉`
    )) return;

    d.history.unshift({
      type: 'withdraw',
      amount: d.balance,
      date: new Date().toISOString(),
    });
    if (d.history.length > 20) d.history = d.history.slice(0, 20);

    const withdrawAmount = d.balance;
    d.balance = 0;
    saveVndData(d);

    const wFormatted = withdrawAmount.toLocaleString('vi-VN');
    showCoinToast(0, `🏧 Đã rút ${wFormatted}₫! Tự thưởng ngoài đời!`);
    alert(`🎉 THÀNH CÔNG!\n\nBạn đã rút ${wFormatted}₫\n\nHãy tự thưởng cho mình ${wFormatted}₫ tiền thật ngoài đời nhé!\n\n💪 Bạn xứng đáng!`);
    renderAll();
  }

  function renderVndExchange() {
    const d = initVndRate();

    // Balance display
    const balEl = document.getElementById('vnd-balance');
    if (balEl) balEl.textContent = d.balance.toLocaleString('vi-VN');

    // Rate display
    const rateEl = document.getElementById('vnd-rate');
    if (rateEl) rateEl.textContent = d.rate;

    // Cost preview
    const previewEl = document.getElementById('vnd-cost-preview');
    const qtyInput = document.getElementById('vnd-buy-qty');
    if (previewEl && qtyInput) {
      const qty = parseInt(qtyInput.value) || 1;
      const cost = d.rate * qty;
      const vnd = (qty * 10000).toLocaleString('vi-VN');
      previewEl.textContent = `${qty} x ${d.rate}🪙 = ${cost}🪙 → ${vnd}₫`;
    }

    // Withdraw button state
    const wBtn = document.getElementById('vnd-withdraw-btn');
    if (wBtn) {
      wBtn.disabled = d.balance <= 0;
      wBtn.textContent = d.balance > 0
        ? `🏧 Rút ${d.balance.toLocaleString('vi-VN')}₫ — Tự thưởng ngoài đời`
        : '🏧 Rút tiền — Chưa có số dư';
    }

    // History
    const histEl = document.getElementById('vnd-history-list');
    if (!histEl) return;

    if (!d.history || d.history.length === 0) {
      histEl.innerHTML = '<p class="vnd-history-empty">Chưa có giao dịch nào.</p>';
      return;
    }

    histEl.innerHTML = d.history.map(h => {
      const date = new Date(h.date);
      const time = `${String(date.getDate()).padStart(2,'0')}/${String(date.getMonth()+1).padStart(2,'0')} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
      const vndF = h.amount.toLocaleString('vi-VN');
      if (h.type === 'buy') {
        return `<div class="vnd-history-item buy">
          <span class="vnd-history-icon">💵</span>
          <span class="vnd-history-detail">Mua +${vndF}₫ (${h.coinSpent}🪙, tỷ giá ${h.rate})</span>
          <span class="vnd-history-time">${time}</span>
        </div>`;
      } else {
        return `<div class="vnd-history-item withdraw">
          <span class="vnd-history-icon">🏧</span>
          <span class="vnd-history-detail">Rút ${vndF}₫</span>
          <span class="vnd-history-time">${time}</span>
        </div>`;
      }
    }).join('');
  }

  // ---- Stock Market ----
  const STOCKS = [
    { id: 'VNM', name: 'Vinamilk', basePrice: 500 },
    { id: 'VHM', name: 'Vinhomes', basePrice: 800 },
    { id: 'FPT', name: 'FPT Corp', basePrice: 350 },
    { id: 'MBB', name: 'MB Bank', basePrice: 250 },
    { id: 'HPG', name: 'Hoà Phát', basePrice: 600 },
    { id: 'MSN', name: 'Masan Group', basePrice: 1200 },
    { id: 'VIC', name: 'Vingroup', basePrice: 2000 },
    { id: 'TCB', name: 'Techcombank', basePrice: 450 },
    { id: 'SAB', name: 'Sabeco', basePrice: 1500 },
    { id: 'GAS', name: 'PV Gas', basePrice: 900 },
  ];

  const MIN_PRICE = 50;
  const MAX_PRICE = 50000;
  const MAX_NORMAL_CHANGE = 400;
  const SPECIAL_EVENT_CHANCE = 0.005; // <0.5%
  const MIN_SPECIAL_CHANGE = 3000;
  const TICK_INTERVAL = 3600000; // 1 hour in ms
  let stockTickTimer = null;

  function getStockData() {
    return Storage.load('lm_stock_data') || null;
  }

  function saveStockData(data) {
    Storage.save('lm_stock_data', data);
  }

  function initStockData() {
    let data = getStockData();
    if (!data || !data.prices || data.version !== 5) {
      // Reset: news + interest rate version
      data = {
        version: 5,
        prices: {},
        prevPrices: {},
        holdings: {},
        momentum: {},
        phase: {},
        lastEvent: null,
      };
      STOCKS.forEach(s => {
        const variance = s.basePrice * (0.5 + Math.random());
        data.prices[s.id] = Math.round(Math.max(MIN_PRICE, Math.min(MAX_PRICE, variance)));
        data.prevPrices[s.id] = data.prices[s.id];
        data.holdings[s.id] = { qty: 0, avgCost: 0 };
        data.momentum[s.id] = 0;
        data.phase[s.id] = Math.random() * Math.PI * 2;
      });
      data.lastEvent = null;
      saveStockData(data);
    }
    // Ensure all fields exist
    if (!data.momentum) data.momentum = {};
    if (!data.phase) data.phase = {};
    STOCKS.forEach(s => {
      if (data.momentum[s.id] === undefined) data.momentum[s.id] = 0;
      if (data.phase[s.id] === undefined) data.phase[s.id] = Math.random() * Math.PI * 2;
      if (!data.holdings[s.id]) data.holdings[s.id] = { qty: 0, avgCost: 0 };
    });
    return data;
  }

  const HOLDING_FEE_RATE = 0.05;
  const DELIST_CHANCE = 0.008;
  const NEGATIVE_DRIFT = -80;

  // News system
  const NORMAL_NEWS_CHANCE = 0.15; // 15% per tick
  const SHOCK_NEWS_CHANCE = 0.03;  // 3% per tick

  const GOOD_NEWS = [
    '{stock} ký hợp đồng lớn với đối tác quốc tế',
    '{stock} công bố lợi nhuận vượt kỳ vọng',
    '{stock} được nâng xếp hạng tín nhiệm',
    '{stock} ra mắt sản phẩm mới gây sốt thị trường',
    '{stock} mở rộng thị trường sang châu Âu',
    'Quỹ ngoại mua ròng mạnh cổ phiếu {stock}',
    '{stock} trả cổ tức cao kỷ lục',
    'CEO {stock} công bố kế hoạch tăng trưởng đột phá',
  ];
  const BAD_NEWS = [
    '{stock} bị phạt vi phạm thuế',
    '{stock} bị kiện bởi đối tác cũ',
    'Sản phẩm {stock} bị thu hồi hàng loạt',
    '{stock} mất hợp đồng lớn',
    '{stock} công bố lỗ quý này',
    'CEO {stock} từ chức bất ngờ',
    '{stock} bị điều tra gian lận tài chính',
    'Nhà đầu tư lớn bán tháo cổ phiếu {stock}',
  ];
  const SHOCK_GOOD_NEWS = [
    '🚀 {stock} sáp nhập với tập đoàn đa quốc gia!',
    '🚀 {stock} phát hiện mỏ tài nguyên khổng lồ!',
    '🚀 {stock} được chính phủ chọn cho dự án quốc gia!',
    '🚀 {stock} IPO công ty con với định giá tỷ đô!',
  ];
  const SHOCK_BAD_NEWS = [
    '💥 {stock} bị phát hiện gian lận sổ sách kế toán!',
    '💥 Nhà máy chính của {stock} bị cháy!',
    '💥 {stock} bị cấm hoạt động bởi cơ quan quản lý!',
    '💥 Chủ tịch {stock} bị bắt vì tham nhũng!',
  ];

  function getRandomNews(templates, stockName) {
    const t = templates[Math.floor(Math.random() * templates.length)];
    return t.replace('{stock}', stockName);
  }

  function tickStockPrices() {
    const data = initStockData();
    data.lastEvent = null;
    if (!data.news) data.news = [];
    if (!data.interestRate) data.interestRate = 5;

    // Fluctuate interest rate (2% - 15%)
    data.interestRate += (Math.random() - 0.45) * 2; // slight upward bias
    data.interestRate = Math.max(2, Math.min(15, Math.round(data.interestRate * 10) / 10));

    // Interest rate effect: higher rate = stronger negative drift
    const interestPenalty = -(data.interestRate - 5) * 8; // at 15% rate: -80 extra drift

    // 1. Charge holding fees for all owned stocks
    let totalHoldingFee = 0;
    STOCKS.forEach(s => {
      const h = data.holdings[s.id];
      if (h && h.qty > 0) {
        const holdingValue = h.qty * data.prices[s.id];
        const fee = Math.ceil(holdingValue * HOLDING_FEE_RATE);
        totalHoldingFee += fee;
      }
    });
    if (totalHoldingFee > 0 && Rewards.getCoins() > 0) {
      const actual = Math.min(totalHoldingFee, Rewards.getCoins());
      Rewards.penalizeCoins(actual, `🏦 Phí lưu ký cổ phiếu (${HOLDING_FEE_RATE*100}%/h)`, 0);
    }

    // 2. Update prices + generate news
    const newNews = [];
    STOCKS.forEach(s => {
      const currentPrice = data.prices[s.id];
      data.prevPrices[s.id] = currentPrice;

      // Delisting/bankruptcy check (0.8%)
      if (Math.random() < DELIST_CHANCE) {
        const crashTo = MIN_PRICE + Math.floor(Math.random() * 100);
        data.prices[s.id] = crashTo;
        data.momentum[s.id] = -0.5;
        newNews.push({ type: 'shock-bad', ticker: s.id, text: `💀 ${s.name} phá sản! Cổ phiếu gần như mất giá trị!`, impact: crashTo - currentPrice });
        data.lastEvent = { stockId: s.id, stockName: s.name, change: crashTo - currentPrice, type: 'crash' };
        return;
      }

      // NEWS EVENTS — check per stock
      // Shocking news (3%)
      if (Math.random() < SHOCK_NEWS_CHANCE) {
        const isGood = Math.random() < 0.4; // 40% good, 60% bad
        const impactPct = (0.15 + Math.random() * 0.25) * (isGood ? 1 : -1); // ±15-40%
        const change = Math.round(currentPrice * impactPct);
        const newPrice = Math.max(MIN_PRICE, Math.min(MAX_PRICE, currentPrice + change));
        data.prices[s.id] = newPrice;
        data.momentum[s.id] = impactPct > 0 ? 0.4 : -0.4;

        const headline = isGood
          ? getRandomNews(SHOCK_GOOD_NEWS, s.name)
          : getRandomNews(SHOCK_BAD_NEWS, s.name);
        const pctText = `${impactPct > 0 ? '+' : ''}${Math.round(impactPct * 100)}%`;
        newNews.push({ type: isGood ? 'shock-good' : 'shock-bad', ticker: s.id, text: headline, impact: pctText });
        data.lastEvent = { stockId: s.id, stockName: s.name, change, type: isGood ? 'boom' : 'crash' };
        return;
      }

      // Normal news (15%)
      let newsImpact = 0;
      if (Math.random() < NORMAL_NEWS_CHANCE) {
        const isGood = Math.random() < 0.45; // slight bad bias
        const impactPct = (0.05 + Math.random() * 0.05) * (isGood ? 1 : -1); // ±5-10%
        newsImpact = Math.round(currentPrice * impactPct);
        const headline = isGood
          ? getRandomNews(GOOD_NEWS, s.name)
          : getRandomNews(BAD_NEWS, s.name);
        const pctText = `${impactPct > 0 ? '+' : ''}${Math.round(impactPct * 100)}%`;
        newNews.push({ type: isGood ? 'good' : 'bad', ticker: s.id, text: headline, impact: pctText });
      }

      // Normal fluctuation
      data.phase[s.id] += 0.1 + Math.random() * 0.3;
      const wave = Math.sin(data.phase[s.id]) * (50 + Math.random() * 100);
      const noise = (Math.random() - 0.5) * 2 * MAX_NORMAL_CHANGE * 0.6;

      data.momentum[s.id] = data.momentum[s.id] * 0.7 + (Math.random() - 0.5) * 0.3;
      const trend = data.momentum[s.id] * MAX_NORMAL_CHANGE * 0.4;

      // Negative drift + interest rate penalty
      const drift = NEGATIVE_DRIFT + interestPenalty + (Math.random() - 0.7) * 40;

      // Mean reversion (only DOWN from high)
      const midPoint = s.basePrice * 2.5;
      const distFromMid = currentPrice - midPoint;
      const normalizedDist = distFromMid / (MAX_PRICE / 2);
      const reversionForce = normalizedDist > 0
        ? -normalizedDist * Math.abs(normalizedDist) * MAX_NORMAL_CHANGE * 1.5
        : 0;

      // Dead zone
      let deadZonePenalty = 0;
      let fluctuationScale = 1;
      if (currentPrice < 500) {
        fluctuationScale = 0.05;
        deadZonePenalty = -20 - Math.random() * 30;
      }

      let edgePush = 0;
      if (currentPrice > 40000) {
        edgePush = -(currentPrice - 40000) * 2;
      }

      let rawChange = (wave + noise + trend) * fluctuationScale + drift + deadZonePenalty + reversionForce + edgePush + newsImpact;
      rawChange = Math.max(-MAX_NORMAL_CHANGE, Math.min(MAX_NORMAL_CHANGE, rawChange));
      const newPrice = Math.max(MIN_PRICE, Math.min(MAX_PRICE, Math.round(currentPrice + rawChange)));
      data.prices[s.id] = newPrice;
    });

    // Store news (keep last 5)
    data.news = [...newNews, ...(data.news || [])].slice(0, 5);

    data.lastTickTime = Date.now();
    saveStockData(data);
    renderStocks();
  }

  // Update lastTickTime after each tick
  function tickStockPricesWrapped() {
    tickStockPrices();
  }

  const STOCK_FEE_RATE = 0.12;       // 12% transaction fee each way
  const STOCK_TAX_RATE = 0.25;       // 25% capital gains tax on profit
  const STOCK_SLIPPAGE = 0.05;       // 5% price slippage

  function handleBuyStock(stockId) {
    const data = initStockData();
    const displayPrice = data.prices[stockId];
    // Slippage: actual buy price is slightly higher
    const actualPrice = Math.ceil(displayPrice * (1 + STOCK_SLIPPAGE));
    const fee = Math.ceil(actualPrice * STOCK_FEE_RATE);
    const totalCostToBuy = actualPrice + fee;
    const coins = Rewards.getCoins();

    if (coins < totalCostToBuy) {
      alert(`Không đủ xu!\nGiá mua: ${actualPrice}🪙 + Phí: ${fee}🪙 = ${totalCostToBuy}🪙\nBạn có: ${coins}🪙`);
      return;
    }

    if (!confirm(`Mua 1 cổ phiếu ${stockId}?\n` +
      `Giá niêm yết: ${displayPrice}🪙\n` +
      `Giá thực (trượt giá +5%): ${actualPrice}🪙\n` +
      `Phí giao dịch (12%): ${fee}🪙\n` +
      `━━━━━━━━━━━━\n` +
      `Tổng trả: ${totalCostToBuy}🪙`)) return;

    const holding = data.holdings[stockId];
    const prevTotal = holding.qty * holding.avgCost;
    holding.qty += 1;
    holding.avgCost = Math.round((prevTotal + actualPrice) / holding.qty);
    saveStockData(data);

    Rewards.penalizeCoins(totalCostToBuy, `📈 Mua ${stockId} x1 (phí ${fee})`, 0);
    showCoinToast(`-${totalCostToBuy}`, `📈 Mua ${stockId} (gồm phí)`, true);
    renderStocks();
    renderAll();
  }

  function handleSellStock(stockId) {
    const data = initStockData();
    const holding = data.holdings[stockId];

    if (!holding || holding.qty <= 0) {
      alert('Bạn không sở hữu cổ phiếu này!');
      return;
    }

    const displayPrice = data.prices[stockId];
    // Slippage: actual sell price is slightly lower
    const actualPrice = Math.floor(displayPrice * (1 - STOCK_SLIPPAGE));
    const fee = Math.ceil(actualPrice * STOCK_FEE_RATE);
    const grossProfit = actualPrice - holding.avgCost;
    // Tax only on profit (if positive)
    const tax = grossProfit > 0 ? Math.ceil(grossProfit * STOCK_TAX_RATE) : 0;
    const netReceive = Math.max(1, actualPrice - fee - tax);

    const profitAfterAll = netReceive - holding.avgCost;
    const profitText = profitAfterAll >= 0 ? `+${profitAfterAll}🪙 lãi ròng` : `${profitAfterAll}🪙 lỗ ròng`;

    let taxLine = tax > 0 ? `Thuế lợi nhuận (25%): -${tax}🪙\n` : '';

    if (!confirm(`Bán 1 ${stockId}?\n` +
      `Giá niêm yết: ${displayPrice}🪙\n` +
      `Giá thực (trượt giá -5%): ${actualPrice}🪙\n` +
      `Phí giao dịch (12%): -${fee}🪙\n` +
      taxLine +
      `━━━━━━━━━━━━\n` +
      `Thực nhận: ${netReceive}🪙\n` +
      `Giá mua TB: ${holding.avgCost}🪙 → ${profitText}`)) return;

    holding.qty -= 1;
    if (holding.qty <= 0) {
      holding.qty = 0;
      holding.avgCost = 0;
    }
    saveStockData(data);

    Rewards.earnCoins(netReceive, `📉 Bán ${stockId} x1 (sau phí+thuế)`);
    showCoinToast(netReceive, `📉 Bán ${stockId} ${profitText}`);
    renderStocks();
    renderAll();
  }

  function renderStocks() {
    const data = initStockData();
    const listEl = document.getElementById('stock-list');
    const holdingsEl = document.getElementById('stock-holdings');
    const portfolioValEl = document.getElementById('stock-portfolio-value');
    const eventAlertEl = document.getElementById('stock-event-alert');
    const newsTickerEl = document.getElementById('stock-news-ticker');
    const interestRateEl = document.getElementById('stock-interest-rate');
    if (!listEl) return;

    // Interest rate display
    if (interestRateEl && data.interestRate) {
      interestRateEl.textContent = `${data.interestRate}%`;
      if (data.interestRate <= 5) interestRateEl.style.color = 'var(--success)';
      else if (data.interestRate <= 10) interestRateEl.style.color = 'var(--warning)';
      else interestRateEl.style.color = 'var(--danger)';
    }

    // News ticker
    if (newsTickerEl && data.news && data.news.length > 0) {
      newsTickerEl.innerHTML = data.news.map(n => `
        <div class="stock-news-item ${n.type}">
          <span class="stock-news-ticker-label">[${n.ticker}]</span>
          <span class="stock-news-text">${n.text}</span>
          <span class="stock-news-impact">${n.impact}</span>
        </div>`).join('');
    } else if (newsTickerEl) {
      newsTickerEl.innerHTML = '';
    }

    // Event alert
    if (data.lastEvent) {
      const ev = data.lastEvent;
      const sign = ev.change > 0 ? '+' : '';
      const emoji = ev.type === 'boom' ? '🚀' : '💥';
      eventAlertEl.textContent = `${emoji} ${ev.stockName}: ${sign}${ev.change}🪙!`;
      eventAlertEl.style.color = ev.type === 'boom' ? 'var(--success)' : 'var(--danger)';
    } else {
      eventAlertEl.textContent = '';
    }

    // Stock list
    listEl.innerHTML = STOCKS.map(s => {
      const price = data.prices[s.id];
      const prevPrice = data.prevPrices[s.id] || price;
      const change = price - prevPrice;
      const sign = change >= 0 ? '+' : '';
      const direction = change > 0 ? 'up' : change < 0 ? 'down' : '';
      const isEvent = data.lastEvent && data.lastEvent.stockId === s.id;
      const eventCls = isEvent ? (data.lastEvent.type === 'boom' ? 'event-up' : 'event-down') : '';

      return `
        <div class="stock-row ${direction} ${eventCls}">
          <span class="stock-ticker">${s.id}</span>
          <span class="stock-name">${s.name}</span>
          <span class="stock-price">${price}🪙</span>
          <span class="stock-change ${direction}">${sign}${change}</span>
          <div class="stock-actions">
            <button class="stock-buy-btn" data-action="buy-stock" data-id="${s.id}">Mua</button>
            <button class="stock-sell-btn" data-action="sell-stock" data-id="${s.id}">Bán</button>
          </div>
        </div>`;
    }).join('');

    // Portfolio
    let totalPortfolioValue = 0;
    const holdingItems = STOCKS.filter(s => data.holdings[s.id] && data.holdings[s.id].qty > 0);

    if (holdingItems.length === 0) {
      holdingsEl.innerHTML = '<p class="stock-holdings-empty">Chưa có cổ phiếu nào.</p>';
    } else {
      holdingsEl.innerHTML = holdingItems.map(s => {
        const h = data.holdings[s.id];
        const currentVal = h.qty * data.prices[s.id];
        const costVal = h.qty * h.avgCost;
        const pl = currentVal - costVal;
        totalPortfolioValue += currentVal;
        const plCls = pl >= 0 ? 'profit' : 'loss';
        const plSign = pl >= 0 ? '+' : '';
        return `
          <div class="stock-holding-item">
            <div class="stock-holding-info">
              <span class="stock-holding-ticker">${s.id}</span>
              <span class="stock-holding-qty">x${h.qty} · TB: ${h.avgCost}🪙</span>
            </div>
            <span class="stock-holding-value ${plCls}">${plSign}${pl}🪙 (${currentVal}🪙)</span>
          </div>`;
      }).join('');
    }

    portfolioValEl.textContent = totalPortfolioValue;
  }

  function startStockTicker() {
    if (stockTickTimer) clearInterval(stockTickTimer);

    // Catch-up: apply missed ticks since last visit
    const data = initStockData();
    if (data.lastTickTime) {
      const elapsed = Date.now() - data.lastTickTime;
      const missedTicks = Math.floor(elapsed / TICK_INTERVAL);
      if (missedTicks > 0) {
        const ticksToApply = Math.min(missedTicks, 24); // cap at 24h of catch-up
        for (let i = 0; i < ticksToApply; i++) {
          tickStockPrices();
        }
      }
    }
    // Save initial tick time
    const d = initStockData();
    if (!d.lastTickTime) {
      d.lastTickTime = Date.now();
      saveStockData(d);
    }

    stockTickTimer = setInterval(tickStockPrices, TICK_INTERVAL);
  }

  // ---- Auto Checks (48h penalty + check-in streak + loan overdue) ----
  function runAutoChecks() {
    // 1) Auto-penalize tasks older than 48h
    const expired = Habits.getExpiredTasks();
    expired.forEach(task => {
      const penaltyAmount = Math.ceil((task.coinReward || 5) / 2);
      Habits.penalizeTask(task.id);
      Rewards.penalizeCoins(penaltyAmount, `Tự động phạt (48h): ${task.name}`);
    });
    if (expired.length > 0) {
      setTimeout(() => showCoinToast(0, `⏰ ${expired.length} nhiệm vụ bị tự động phạt (quá 48h)`, true), 500);
    }

    // 2) If missed yesterday's check-in → reset all streaks (not coins)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = Storage.getDateKey(yesterday);
    const checkInDates = getCheckInDates();
    const hasHistory = checkInDates.length >= 2;
    if (hasHistory && !checkInDates.includes(yesterdayKey)) {
      Habits.resetAllStreaks();
      setTimeout(() => showCoinToast(0, '💥 Mất hết streak (quên điểm danh hôm qua!)', true), 1200);
    }

    // 3) Check overdue loans
    checkLoansOverdue();
  }

  // ---- Init & Wire Events ----
  function init() {
    Storage;
    Habits.load();
    Rewards.load();
    Journal.load();

    runAutoChecks();
    renderAll();
    startStockTicker();

    // Event delegation on body
    document.body.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;

      switch (action) {
        case 'complete-task': handleCompleteTask(id); break;
        case 'penalize-task': handlePenalizeTask(id); break;
        case 'retry-task': handleRetryTask(id); break;
        case 'delete-task': handleDeleteTask(id); break;
        case 'checkin': handleCheckIn(); break;
        case 'cal-prev': handleCalPrev(); break;
        case 'cal-next': handleCalNext(); break;
        case 'cal-select-day': handleCalSelectDay(btn.dataset.date); break;
        case 'open-add-event': handleOpenAddEvent(); break;
        case 'confirm-add-event': handleAddEvent(); break;
        case 'delete-event': handleDeleteEvent(btn.dataset.id); break;
        case 'slot-mode': handleSlotMode(btn.dataset.mode); break;
        case 'slot-spin': handleSlotSpin(); break;
        case 'bank-term': handleBankTerm(btn.dataset.days); break;
        case 'bank-deposit': handleBankDeposit(); break;
        case 'bank-withdraw': handleBankWithdraw(btn.dataset.id); break;
        case 'buy-stock': handleBuyStock(id); break;
        case 'sell-stock': handleSellStock(id); break;
        case 'buy-reward': handleBuyReward(id); break;
        case 'delete-reward': handleDeleteReward(id); break;
        case 'open-add-habit': openModal('add-habit-modal'); break;
        case 'open-add-reward': openModal('add-reward-modal'); break;
        case 'open-add-penalty': openModal('add-penalty-modal'); break;
        case 'open-settings': handleOpenSettings(); break;
        case 'confirm-save-settings': handleSaveSettings(); break;
        case 'loan-term': handleLoanTerm(btn.dataset.days); break;
        case 'bank-loan': handleBankLoan(); break;
        case 'loan-repay': handleLoanRepay(btn.dataset.id); break;
        case 'vnd-buy': handleVndBuy(); break;
        case 'vnd-withdraw': handleVndWithdraw(); break;
        case 'close-modal': closeModal(btn.dataset.modal); break;
        case 'confirm-add-habit': handleAddHabit(); break;
        case 'confirm-add-reward': handleAddReward(); break;
        case 'confirm-add-penalty': handleAddPenalty(); break;
        case 'apply-penalty': handleApplyPenalty(id); break;
        case 'delete-penalty': handleDeletePenalty(id); break;
        case 'save-journal': handleSaveJournal(); break;
        case 'give-up': handleGiveUp(); break;
      }
    });

    // VND quantity input: update cost preview
    const vndQtyInput = document.getElementById('vnd-buy-qty');
    if (vndQtyInput) {
      vndQtyInput.addEventListener('input', () => renderVndExchange());
    }

    // Mood button selection
    document.querySelectorAll('.mood-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('show');
          document.body.classList.remove('modal-open');
        }
      });
    });

    // Color swatch selection
    document.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        selectedEventColor = swatch.dataset.color;
      });
    });

    // Enter key on task input
    document.getElementById('new-habit-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddHabit();
    });

    // Enter key on reward input
    document.getElementById('new-reward-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddReward();
    });

    // Enter key on penalty input
    document.getElementById('new-penalty-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddPenalty();
    });

    // Enter key on event input
    document.getElementById('new-event-title').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddEvent();
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);
