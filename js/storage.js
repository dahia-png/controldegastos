const BLOOM_STORAGE_KEY = 'bloom_finanzas_data_v1';

const defaultData = {
  transactions: [],
  goal: 200000
};

const Storage = {
  loadData() {
    try {
      const raw = localStorage.getItem(BLOOM_STORAGE_KEY);
      if (!raw) return { ...defaultData, transactions: [] };
      const parsed = JSON.parse(raw);
      return {
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        goal: typeof parsed.goal === 'number' && parsed.goal >= 0 ? parsed.goal : 200000
      };
    } catch (e) {
      return { ...defaultData, transactions: [] };
    }
  },

  saveData(data) {
    localStorage.setItem(BLOOM_STORAGE_KEY, JSON.stringify(data));
  },

  addTransaction(tx) {
    const data = this.loadData();
    const newTx = {
      id: Date.now().toString() + '-' + Math.random().toString(36).slice(2, 6),
      type: tx.type === 'income' ? 'income' : 'expense',
      description: String(tx.description).trim(),
      category: String(tx.category).trim(),
      amount: Number(tx.amount),
      date: new Date().toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short'
      })
    };
    data.transactions.unshift(newTx);
    this.saveData(data);
    return data;
  },

  deleteTransaction(id) {
    const data = this.loadData();
    data.transactions = data.transactions.filter((item) => item.id !== id);
    this.saveData(data);
    return data;
  },

  saveGoal(goalAmount) {
    const data = this.loadData();
    data.goal = Number(goalAmount) >= 0 ? Number(goalAmount) : 0;
    this.saveData(data);
    return data;
  }
};
