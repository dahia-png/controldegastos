document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('gasto-form');
  const listaGastos = document.getElementById('lista-gastos');
  const totalGastosEl = document.getElementById('total-gastos');

  const formatearMoneda = (valor) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(valor);
  };

  const renderizarGastos = () => {
    const gastos = Storage.getGastos();
    if (!listaGastos) return;

    listaGastos.innerHTML = '';
    let total = 0;

    gastos.forEach((gasto) => {
      total += Number(gasto.monto);

      const item = document.createElement('li');
      item.className = 'gasto-item';
      item.innerHTML = `
        <div class="gasto-info">
          <strong>${gasto.descripcion}</strong>
          <span>${gasto.categoria || 'General'} - ${gasto.fecha || ''}</span>
        </div>
        <div class="gasto-acciones">
          <span class="gasto-monto">${formatearMoneda(gasto.monto)}</span>
          <button class="btn-eliminar" data-id="${gasto.id}">Eliminar</button>
        </div>
      `;
      listaGastos.appendChild(item);
    });

    if (totalGastosEl) {
      totalGastosEl.textContent = formatearMoneda(total);
    }
  };

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const descripcion = document.getElementById('descripcion').value.trim();
      const monto = parseFloat(document.getElementById('monto').value);
      const categoria = document.getElementById('categoria')?.value || 'General';
      const fecha = document.getElementById('fecha')?.value || new Date().toLocaleDateString('es-CO');

      if (!descripcion || isNaN(monto) || monto <= 0) return;

      Storage.addGasto({ descripcion, monto, categoria, fecha });
      form.reset();
      renderizarGastos();
    });
  }

  if (listaGastos) {
    listaGastos.addEventListener('click', (e) => {
      if (e.target.classList.contains('btn-eliminar')) {
        const id = e.target.getAttribute('data-id');
        Storage.deleteGasto(id);
        renderizarGastos();
      }
    });
  }

  renderizarGastos();
});
