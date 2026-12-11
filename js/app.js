document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('transaction-form');
  const typeInput = document.getElementById('type');
  const descInput = document.getElementById('description');
  const catInput = document.getElementById('category');
  const amountInput = document.getElementById('amount');
  const feedbackEl = document.getElementById('form-feedback');

  const balanceEl = document.getElementById('total-balance');
  const incomeEl = document.getElementById('total-income');
  const expenseEl = document.getElementById('total-expense');

  const goalInput = document.getElementById('goal-amount');
  const saveGoalBtn = document.getElementById('save-goal-btn');
  const savedCurrentEl = document.getElementById('saved-current');
  const savedTargetEl = document.getElementById('saved-target');
  const goalBarFill = document.getElementById('goal-bar-fill');
  const goalStatusEl = document.getElementById('goal-status-text');

  const categoryBarsEl = document.getElementById('category-bars');
  const filterSelect = document.getElementById('filter-type');
  const listEl = document.getElementById('transaction-list');

  const formatMoney = (value) => {
    const num = Number(value) || 0;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(num);
  };

  const showFeedback = (msg, isError = false) => {
    if (!feedbackEl) return;
    feedbackEl.textContent = msg;
    feedbackEl.style.color = isError ? '#c92a2a' : '#862e9c';
  };

  const renderSummary = (transactions) => {
    let incomeTotal = 0;
    let expenseTotal = 0;

    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') {
        incomeTotal += amt;
      } else {
        expenseTotal += amt;
      }
    });

    const balance = incomeTotal - expenseTotal;

    if (balanceEl) balanceEl.textContent = formatMoney(balance);
    if (incomeEl) incomeEl.textContent = formatMoney(incomeTotal);
    if (expenseEl) expenseEl.textContent = formatMoney(expenseTotal);

    return { balance, incomeTotal, expenseTotal };
  };

  const renderGoal = (goal, balance) => {
    const target = Number(goal) || 0;
    const saved = Math.max(0, Number(balance) || 0);
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

    if (goalInput && document.activeElement !== goalInput) {
      goalInput.value = target;
    }
    if (savedCurrentEl) savedCurrentEl.textContent = formatMoney(saved);
    if (savedTargetEl) savedTargetEl.textContent = formatMoney(target);
    if (goalBarFill) goalBarFill.style.width = `${pct}%`;

    if (goalStatusEl) {
      if (target <= 0) {
        goalStatusEl.textContent = 'Define una meta para empezar ✨';
      } else if (pct >= 100) {
        goalStatusEl.textContent = '¡Meta alcanzada! Qué orgullo 💖';
      } else {
        goalStatusEl.textContent = `Llevas el ${pct}% de tu meta ✨`;
      }
    }
  };

  const renderCategories = (transactions) => {
    if (!categoryBarsEl) return;

    const expenses = transactions.filter((tx) => tx.type === 'expense');
    if (expenses.length === 0) {
      categoryBarsEl.innerHTML = '<p class="empty-msg">Aún no hay gastos registrados.</p>';
      return;
    }

    const totalsByCategory = {};
    let totalExpenses = 0;

    expenses.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const cat = tx.category || 'Otros';
      totalsByCategory[cat] = (totalsByCategory[cat] || 0) + amt;
      totalExpenses += amt;
    });

    const sortedCategories = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);

    categoryBarsEl.innerHTML = sortedCategories
      .map(([cat, amt]) => {
        const pct = totalExpenses > 0 ? Math.round((amt / totalExpenses) * 100) : 0;
        return `
          <div class="category-row" style="margin-bottom: 12px;">
            <div style="display:flex; justify-content:space-between; font-size:0.9rem; margin-bottom:4px;">
              <span><strong>${cat}</strong> (${pct}%)</span>
              <span>${formatMoney(amt)}</span>
            </div>
            <div class="progress-track" style="height:8px;">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  };

  const renderTransactions = (transactions) => {
    if (!listEl) return;

    const filterVal = filterSelect ? filterSelect.value : 'all';
    const filtered = transactions.filter((tx) => {
      if (filterVal === 'all') return true;
      return tx.type === filterVal;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<li class="empty-msg">No hay movimientos registrados hoy ✨</li>';
      return;
    }

    listEl.innerHTML = filtered
      .map((tx) => {
        const isIncome = tx.type === 'income';
        const sign = isIncome ? '+' : '-';
        const badgeLabel = isIncome ? 'Ingreso' : 'Gasto';
        return `
          <li class="transaction-item" data-id="${tx.id}" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid rgba(0,0,0,0.06);">
            <div>
              <div><strong>${tx.description}</strong></div>
              <small>${badgeLabel} • ${tx.category} • ${tx.date || ''}</small>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              <strong>${sign}${formatMoney(tx.amount)}</strong>
              <button type="button" class="btn-delete" data-delete-id="${tx.id}" aria-label="Eliminar movimiento" style="cursor:pointer;">✕</button>
            </div>
          </li>
        `;
      })
      .join('');
  };

  const renderAll = () => {
    const data = Storage.loadData();
    const { balance } = renderSummary(data.transactions);
    renderGoal(data.goal, balance);
    renderCategories(data.transactions);
    renderTransactions(data.transactions);
  };

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const type = typeInput ? typeInput.value : 'expense';
      const description = descInput ? descInput.value.trim() : '';
      const category = catInput ? catInput.value : 'Otros';
      const amount = amountInput ? parseFloat(amountInput.value) : NaN;

      if (!description) {
        showFeedback('Escribe en qué fue el movimiento ✨', true);
        descInput?.focus();
        return;
      }

      if (isNaN(amount) || amount <= 0) {
        showFeedback('Ingresa un monto mayor a 0 ✨', true);
        amountInput?.focus();
        return;
      }

      Storage.addTransaction({ type, description, category, amount });
      form.reset();
      if (typeInput) typeInput.value = type;
      showFeedback('¡Movimiento guardado! 💕', false);
      renderAll();
    });
  }

  if (saveGoalBtn && goalInput) {
    saveGoalBtn.addEventListener('click', () => {
      const val = parseFloat(goalInput.value);
      if (isNaN(val) || val < 0) {
        showFeedback('Ingresa una meta válida ✨', true);
        return;
      }
      Storage.saveGoal(val);
      showFeedback('¡Meta actualizada! 🎯', false);
      renderAll();
    });
  }

  if (filterSelect) {
    filterSelect.addEventListener('change', () => {
      renderAll();
    });
  }

  if (listEl) {
    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delete-id]');
      if (!btn) return;
      const id = btn.getAttribute('data-delete-id');
      Storage.deleteTransaction(id);
      renderAll();
    });
  }

  renderAll();
});
