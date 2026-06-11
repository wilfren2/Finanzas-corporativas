import { toMillions, formatCOP } from '../formatters.js';
import { COLORS, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

export function renderCashflowBars(canvasId, data) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const rows = data.getAllCashFlow();
  const labels = rows.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Operación',
          data: rows.map((r) => toMillions(r.flujo_efectivo_operacion)),
          backgroundColor: COLORS.accent,
        },
        {
          label: 'Inversión',
          data: rows.map((r) => toMillions(r.flujo_efectivo_inversion)),
          backgroundColor: COLORS.warning,
        },
        {
          label: 'Financiación',
          data: rows.map((r) => toMillions(r.flujo_efectivo_financiacion)),
          backgroundColor: COLORS.teal,
        },
      ],
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: 'Flujos de Efectivo por Actividad (MM COP)' } },
      scales: { y: { title: { display: true, text: 'Millones COP' } } },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderWaterfall(canvasId, data, year) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const cf = data.getCashFlow(year);
  if (!cf) return;

  const inicio = toMillions(cf.efectivo_inicio_periodo);
  const oper = toMillions(cf.flujo_efectivo_operacion);
  const inv = toMillions(cf.flujo_efectivo_inversion);
  const fin = toMillions(cf.flujo_efectivo_financiacion);
  const finPeriodo = toMillions(cf.efectivo_fin_periodo);

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: ['Inicio', 'Operación', 'Inversión', 'Financiación', 'Fin'],
      datasets: [{
        label: 'MM COP',
        data: [inicio, oper, inv, fin, finPeriodo],
        backgroundColor: [
          COLORS.secondary,
          oper >= 0 ? COLORS.positive : COLORS.negative,
          inv >= 0 ? COLORS.positive : COLORS.negative,
          fin >= 0 ? COLORS.positive : COLORS.negative,
          COLORS.accent,
        ],
      }],
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: `Waterfall de Efectivo ${year} (MM COP)` } },
      scales: { y: { title: { display: true, text: 'Millones COP' } } },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderCashflowTable(container, data) {
  const rows = data.getAllCashFlow();
  const years = rows.map((r) => r.anio);

  const concepts = [
    { key: 'flujo_efectivo_operacion', label: 'Flujo operativo' },
    { key: 'flujo_efectivo_inversion', label: 'Flujo inversión' },
    { key: 'flujo_efectivo_financiacion', label: 'Flujo financiación' },
    { key: 'variacion_neta_efectivo', label: 'Variación neta' },
    { key: 'efectivo_inicio_periodo', label: 'Efectivo inicio' },
    { key: 'efectivo_fin_periodo', label: 'Efectivo fin' },
    { key: 'prestamos_recibidos', label: 'Préstamos recibidos' },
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

export function renderCashflowInsight(container, data, year) {
  const cf = data.getCashFlow(year);
  if (!cf) {
    container.innerHTML = '';
    return;
  }

  let text = '';
  if (cf.flujo_efectivo_operacion < 0 && cf.prestamos_recibidos > 0) {
    text = `La empresa presenta flujo operativo negativo (${formatCOP(cf.flujo_efectivo_operacion)} MM) compensado con préstamos recibidos por ${formatCOP(cf.prestamos_recibidos)} MM, lo que indica dependencia de financiación externa.`;
  } else if (cf.flujo_efectivo_operacion >= 0) {
    text = `Flujo operativo positivo de ${formatCOP(cf.flujo_efectivo_operacion)} MM en ${year}. La operación genera efectivo suficiente.`;
  } else {
    text = `Flujo operativo negativo de ${formatCOP(cf.flujo_efectivo_operacion)} MM en ${year}.`;
  }

  container.innerHTML = `<div class="insight-box">${text}</div>`;
}
