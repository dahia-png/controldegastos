/**
 * Capa de Negocio y Control del DOM
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("transaction-form");
  const feedback = document.getElementById("form-feedback");
  const filterSelect = document.getElementById("filter-type");

  const totalBalanceEl = document.getElementById("total-balance");
  const totalIncomeEl = document.getElementById("total-income");
  const totalExpenseEl = document.getElementById("total-expense");
  const transactionListEl = document.getElementById("transaction-list");
  const categoryBarsEl = document.getElementById("category-bars");

  const goalInput = document.getElementById("goal-amount");
  const saveGoalBtn = document.getElementById("save-goal-btn");
  const savedCurrentEl = document.getElementById("saved-current");
  const savedTargetEl = document.getElementById("saved-target");
  const goalBarFill = document.getElementById("goal-bar-fill");
  const goalStatusText = document.getElementById("goal-status-text");
  const quoteEl = document.getElementById("motivational-quote");

  const quotes = [
    "“El orden financiero es el primer paso hacia tus sueños ✨”",
    "“Cuida tus monedas, los billetes se cuidan solos 🌸”",
    "“Ahorrar es autocuidado para tu futuro 💖”",
    "“Un presupuesto te dice a dónde va tu dinero en vez de preguntar a dónde fue ✨”",
    "“Pasito a pasito se construyen grandes cosas 💌”"
  ];

  // Cambiar frase motivadora aleatoria al cargar
  quoteEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];

  const currencyFormatter = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  });

  function sanitizeText(text) {
    const div = document.createElement("div");
    div.textContent = text.trim();
    return div.innerHTML;
  }

  function showFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.className = `feedback ${isError ? "error" : "success"}`;
    setTimeout(() => {
      feedback.textContent = "";
      feedback.className = "feedback";
    }, 3000);
  }

  function validateInput(type, description, category, amount) {
    if (!["income", "expense"].includes(type)) {
      return "Selecciona si es un gasto o ingreso.";
    }
    if (!description || description.trim().length < 2) {
      return "Cuéntame brevemente en qué fue (mínimo 2 letras).";
    }
    if (!category) {
      return "Por favor elige una categoría.";
    }
    if (isNaN(amount) || amount <= 0) {
      return "Ingresa un monto mayor a $0.";
    }
    return null;
  }

  function renderApp() {
    const response = StorageService.getAll();
    if (response.status !== 200) {
      showFeedback(response.message, true);
      return;
    }

    const transactions = response.data;
    const filter = filterSelect.value;

    // 1. Cálculos
    const income = transactions
      .filter((t) => t.type === "income")
      .reduce((acc, t) => acc + t.amount, 0);

    const expense = transactions
      .filter((t) => t.type === "expense")
      .reduce((acc, t) => acc + t.amount, 0);

    const balance = income - expense;

    totalBalanceEl.textContent = currencyFormatter.format(balance);
    totalIncomeEl.textContent = currencyFormatter.format(income);
    totalExpenseEl.textContent = currencyFormatter.format(expense);

    // 2. Meta de Ahorro
    const targetGoal = StorageService.getGoal();
    goalInput.value = targetGoal;
    savedTargetEl.textContent = currencyFormatter.format(targetGoal);

    // Calculamos ahorro estimado (Saldo disponible si es positivo)
    const currentSaved = Math.max(0, balance);
    savedCurrentEl.textContent = currencyFormatter.format(currentSaved);

    const goalPercent = targetGoal > 0 ? Math.min(100, Math.round((currentSaved / targetGoal) * 100)) : 0;
    goalBarFill.style.width = `${goalPercent}%`;

    if (goalPercent >= 100) {
      goalStatusText.textContent = "¡Meta cumplida! Eres genial 🌸🏆";
    } else if (goalPercent >= 50) {
      goalStatusText.textContent = `¡Ya vas al ${goalPercent}%! ¡Sigue así! 💕`;
    } else if (goalPercent > 0) {
      goalStatusText.textContent = `Progreso: ${goalPercent}% • Paso a paso ✨`;
    } else {
      goalStatusText.textContent = "¡Tú puedes lograrlo! Empieza hoy ✨";
    }

    // 3. Distribución por categorías (gastos)
    renderCategoryBars(transactions, expense);

    // 4. Historial
    const filtered =
      filter === "all"
        ? transactions
        : transactions.filter((t) => t.type === filter);

    renderTransactionList(filtered);
  }

  function renderCategoryBars(transactions, totalExpense) {
    const expenses = transactions.filter((t) => t.type === "expense");

    if (expenses.length === 0 || totalExpense === 0) {
      categoryBarsEl.innerHTML = '<p class="empty-msg">Aún no hay gastos registrados.</p>';
      return;
    }

    const totalsByCategory = {};
    expenses.forEach((item) => {
      totalsByCategory[item.category] =
        (totalsByCategory[item.category] || 0) + item.amount;
    });

    categoryBarsEl.innerHTML = Object.entries(totalsByCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => {
        const percentage = Math.round((amount / totalExpense) * 100);
        return `
          <div class="bar-item">
            <div class="bar-label">
              <span>${category} (${percentage}%)</span>
              <span>${currencyFormatter.format(amount)}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderTransactionList(list) {
    if (list.length === 0) {
      transactionListEl.innerHTML =
        '<li class="empty-msg">No hay movimientos registrados hoy ✨</li>';
      return;
    }

    transactionListEl.innerHTML = list
      .map((tx) => {
        const sign = tx.type === "income" ? "+" : "-";
        const amountClass = tx.type === "income" ? "positive" : "negative";
        return `
          <li class="transaction-item ${tx.type}">
            <div class="tx-info">
              <strong>${tx.description}</strong>
              <span>${tx.category} • ${tx.date}</span>
            </div>
            <div class="tx-actions">
              <span class="tx-amount ${amountClass}">
                ${sign}${currencyFormatter.format(tx.amount)}
              </span>
              <button class="btn-delete" data-id="${tx.id}" aria-label="Eliminar">
                Borrar
              </button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const type = document.getElementById("type").value;
    const rawDescription = document.getElementById("description").value;
    const category = document.getElementById("category").value;
    const amount = parseFloat(document.getElementById("amount").value);

    const validationError = validateInput(type, rawDescription, category, amount);
    if (validationError) {
      showFeedback(validationError, true);
      return;
    }

    const newTransaction = {
      id: Date.now().toString(),
      type,
      description: sanitizeText(rawDescription),
      category,
      amount,
      date: new Date().toLocaleDateString("es-CO")
    };

    const result = StorageService.save(newTransaction);
    if (result.status === 200) {
      form.reset();
      showFeedback("¡Registro guardado con éxito! ✨");
      renderApp();
    } else {
      showFeedback(result.message, true);
    }
  });

  saveGoalBtn.addEventListener("click", () => {
    const value = parseFloat(goalInput.value);
    if (isNaN(value) || value < 0) {
      showFeedback("Ingresa un monto válido para la meta.", true);
      return;
    }
    StorageService.saveGoal(value);
    showFeedback("¡Meta de ahorro actualizada! 🎯");
    renderApp();
  });

  transactionListEl.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-delete")) {
      const id = event.target.getAttribute("data-id");
      const result = StorageService.remove(id);
      if (result.status === 200) {
        renderApp();
      } else {
        showFeedback(result.message, true);
      }
    }
  });

  filterSelect.addEventListener("change", renderApp);

  renderApp();
});
