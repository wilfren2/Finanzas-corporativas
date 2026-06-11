import { toMillions, formatCOP } from '../formatters.js';
import { COLORS, PALETTE, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

export function renderIncomeChart(canvasId, data) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const rows = data.getAllIncome();
  const labels = rows.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Ingresos',
          data: rows.map((r) => toMillions(r.ingresos_operacionales)),
          backgroundColor: COLORS.accent,
        },
        {
          label: 'Costo de Ventas',
          data: rows.map((r) => toMillions(r.costo_ventas)),
          backgroundColor: COLORS.warning,
        },
        {
          label: 'Ganancia Bruta',
          data: rows.map((r) => toMillions(r.ganancia_bruta)),
          backgroundColor: COLORS.positive,
        },
      ],
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: 'Estado de Resultados — Ingresos y Costos (MM COP)' } },
      scales: { y: { title: { display: true, text: 'Millones COP' } } },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderProfitChart(canvasId, data) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const rows = data.getAllIncome();
  const labels = rows.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Ganancia Operacional',
          data: rows.map((r) => toMillions(r.ganancia_operacional)),
          borderColor: COLORS.accent,
          tension: 0.3,
        },
        {
          label: 'Ganancia Neta',
          data: rows.map((r) => toMillions(r.ganancia_neta)),
          borderColor: COLORS.positive,
          tension: 0.3,
        },
      ],
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: 'Evolución de Utilidades (MM COP)' } },
      scales: { y: { title: { display: true, text: 'Millones COP' } } },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderBalanceChart(canvasId, data) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const rows = data.getAllBalance();
  const labels = rows.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Activos Corrientes',
          data: rows.map((r) => toMillions(r.total_activos_corrientes)),
          backgroundColor: COLORS.accent,
        },
        {
          label: 'Activos No Corrientes',
          data: rows.map((r) => toMillions(r.total_activos_no_corrientes)),
          backgroundColor: COLORS.teal,
        },
        {
          label: 'Total Pasivos',
          data: rows.map((r) => toMillions(r.total_pasivos)),
          backgroundColor: COLORS.negative,
        },
        {
          label: 'Patrimonio',
          data: rows.map((r) => toMillions(r.patrimonio_total)),
          backgroundColor: COLORS.positive,
        },
      ],
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: 'Composición del Balance (MM COP)' } },
      scales: { y: { title: { display: true, text: 'Millones COP' } } },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderStructureDonut(canvasId, data, year) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const bal = data.getBalanceSheet(year);
  if (!bal) return;

  const chart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Pasivos', 'Patrimonio'],
      datasets: [{
        data: [toMillions(bal.total_pasivos), toMillions(bal.patrimonio_total)],
        backgroundColor: [COLORS.negative, COLORS.positive],
      }],
    },
    options: mergeOptions({
      plugins: {
        title: { display: true, text: `Estructura Financiera ${year} (MM COP)` },
        legend: { position: 'right' },
      },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderIncomeTable(container, data) {
  const rows = data.getAllIncome();
  const years = rows.map((r) => r.anio);

  const concepts = [
    { key: 'ingresos_operacionales', label: 'Ingresos operacionales' },
    { key: 'costo_ventas', label: 'Costo de ventas' },
    { key: 'ganancia_bruta', label: 'Ganancia bruta' },
    { key: 'gastos_administracion', label: 'Gastos administración' },
    { key: 'gastos_ventas', label: 'Gastos de ventas' },
    { key: 'ganancia_operacional', label: 'Ganancia operacional' },
    { key: 'ganancia_neta', label: 'Ganancia neta' },
  ];

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr><th>Concepto</th>${years.map((y) => `<th>${y}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${concepts.map((c) => `
          <tr>
            <td>${c.label}</td>
            ${rows.map((r) => `<td>${formatCOP(r[c.key])}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

export function renderBalanceTable(container, data) {
  const rows = data.getAllBalance();
  const years = rows.map((r) => r.anio);

  const concepts = [
    { key: 'total_activos_corrientes', label: 'Activos corrientes' },
    { key: 'total_activos_no_corrientes', label: 'Activos no corrientes' },
    { key: 'total_activos', label: 'Total activos' },
    { key: 'total_pasivos_corrientes', label: 'Pasivos corrientes' },
    { key: 'total_pasivos_no_corrientes', label: 'Pasivos no corrientes' },
    { key: 'total_pasivos', label: 'Total pasivos' },
    { key: 'patrimonio_total', label: 'Patrimonio' },
  ];

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr><th>Concepto</th>${years.map((y) => `<th>${y}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${concepts.map((c) => `
          <tr>
            <td>${c.label}</td>
            ${rows.map((r) => `<td>${formatCOP(r[c.key])}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}
