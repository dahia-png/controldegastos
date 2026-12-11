/**
 * Capa de Persistencia (StorageService)
 * Simula respuestas tipo API REST (200 OK, 400 Bad Request, 500 Internal Error)
 */
const StorageService = (() => {
  const STORAGE_KEY = "bloom_finance_transactions_v1";
  const GOAL_KEY = "bloom_finance_goal_v1";

  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return { status: 200, data };
    } catch (error) {
      return { status: 500, message: "Error al leer los datos." };
    }
  }

  function save(transaction) {
    try {
      if (!transaction || !transaction.description || transaction.amount <= 0) {
        return { status: 400, message: "Por favor revisa los datos ingresados." };
      }
      const current = getAll().data || [];
      current.unshift(transaction);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      return { status: 200, data: transaction };
    } catch (error) {
      return { status: 500, message: "No se pudo guardar el movimiento." };
    }
  }

  function remove(id) {
    try {
      const current = getAll().data || [];
      const updated = current.filter((item) => item.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return { status: 200, data: updated };
    } catch (error) {
      return { status: 500, message: "Error al eliminar el registro." };
    }
  }

  function getGoal() {
    const raw = localStorage.getItem(GOAL_KEY);
    return raw ? parseFloat(raw) : 200000;
  }

  function saveGoal(value) {
    localStorage.setItem(GOAL_KEY, value.toString());
    return { status: 200, data: value };
  }

  return {
    getAll,
    save,
    remove,
    getGoal,
    saveGoal
  };
})();
