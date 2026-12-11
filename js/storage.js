const STORAGE_KEY = 'controldegastos_items';

const Storage = {
  getGastos() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveGastos(gastos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gastos));
  },

  addGasto(gasto) {
    const gastos = this.getGastos();
    gastos.push({
      id: Date.now().toString(),
      ...gasto
    });
    this.saveGastos(gastos);
    return gastos;
  },

  deleteGasto(id) {
    const gastos = this.getGastos().filter(g => g.id !== id);
    this.saveGastos(gastos);
    return gastos;
  }
};
