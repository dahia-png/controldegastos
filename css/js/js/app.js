/**
 * Capa de Negocio y Presentación
 * Gestiona validaciones, saneamiento de entradas, cálculos financieros y renderizado.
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

  const currencyFormatter = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  });

  // Saneamiento de entradas para prevenir XSS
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

  // Validación estricta de formulario
  function validateInput(type, description, category, amount) {
    if (!["income", "expense"].includes(type)) {
      return "Selecciona un tipo de movimiento válido.";
    }
    if (!description || description.trim().length < 2) {
      return "La descripción debe tener al menos 2 caracteres.";
    }
    if (!category) {
      return "Selecciona una categoría.";
    }
    if (isNaN(amount) || amount <= 0) {
      return "El monto debe ser un número mayor a 0.";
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

    // 1. Cálculos globales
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

    // 2. Renderizar distribución por categorías (solo egresos)
    renderCategoryBars(transactions, expense);

    // 3. Renderizar historial filtrado
    const filtered =
      filter === "all"
        ? transactions
        : transactions.filter((t) => t.type === filter);

    renderTransactionList(filtered);
  }

  function renderCategoryBars(transactions, totalExpense) {
    const expenses = transactions.filter((t) => t.type === "expense");

    if (expenses.length === 0 || totalExpense === 0) {
      categoryBarsEl.innerHTML =
        '<p class="empty-msg">Aún no hay egresos registrados.</p>';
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
        '<li class="empty-msg">No hay movimientos para mostrar.</li>';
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
              <button class="btn-delete" data-id="${tx.id}" aria-label="Eliminar movimiento">
                Eliminar
              </button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  // Evento de envío de formulario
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
      showFeedback("Movimiento registrado correctamente (200 OK).");
      renderApp();
    } else {
      showFeedback(result.message, true);
    }
  });

  // Delegación de eventos para eliminar registros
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

  // Carga inicial
  renderApp();
});
