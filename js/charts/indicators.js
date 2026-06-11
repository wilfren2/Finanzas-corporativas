import { formatPercent, formatRatio, formatDays, formatCOP, getSemaphore } from '../formatters.js';
import { COLORS, PALETTE, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

const CATEGORIES = {
  solvencia: {
    label: 'Solvencia y Liquidez',
    metrics: [
      { key: 'razon_corriente', label: 'Razón Corriente', formula: 'Activo Cte / Pasivo Cte', format: 'ratio' },
      { key: 'prueba_acida', label: 'Prueba Ácida', formula: '(Activo Cte − Inventarios) / Pasivo Cte', format: 'ratio' },
      { key: 'prueba_defensiva', label: 'Prueba Defensiva', formula: 'Efectivo / Pasivo Cte × 100', format: 'percent' },
      { key: 'solidez', label: 'Solidez', formula: 'Total Activos / Total Pasivos', format: 'ratio' },
    ],
  },
  capital: {
    label: 'Capital de Trabajo',
    metrics: [
      { key: 'capital_trabajo', label: 'Capital de Trabajo Neto', formula: 'Activo Cte − Pasivo Cte', format: 'cop' },
      { key: 'dias_cartera', label: 'Días de Cartera', formula: '(CxC / Ingresos) × 365', format: 'days' },
      { key: 'dias_proveedores', label: 'Días de Proveedores', formula: '(CxP / Costo Ventas) × 365', format: 'days' },
      { key: 'rotacion_cartera', label: 'Rotación de Cartera', formula: 'Ingresos / CxC', format: 'ratio' },
    ],
  },
  endeudamiento: {
    label: 'Endeudamiento',
    metrics: [
      { key: 'endeudamiento', label: 'Nivel de Endeudamiento', formula: '(Pasivos / Activos) × 100', format: 'percent' },
      { key: 'apalancamiento', label: 'Apalancamiento', formula: 'Activos / Patrimonio', format: 'ratio' },
      { key: 'concentracion_cp', label: 'Concentración C/P', formula: '(Pasivo Cte / Total Pasivos) × 100', format: 'percent' },
      { key: 'cobertura_intereses', label: 'Cobertura de Intereses', formula: 'U. Operacional / Costos Financieros', format: 'ratio' },
    ],
  },
  rentabilidad: {
    label: 'Rentabilidad',
    metrics: [
      { key: 'margen_bruto', label: 'Margen Bruto', formula: '(U. Bruta / Ingresos) × 100', format: 'percent' },
      { key: 'margen_operacional', label: 'Margen Operacional', formula: '(U. Operacional / Ingresos) × 100', format: 'percent' },
      { key: 'margen_neto', label: 'Margen Neto', formula: '(U. Neta / Ingresos) × 100', format: 'percent' },
      { key: 'roa', label: 'ROA', formula: '(U. Neta / Activos) × 100', format: 'percent' },
      { key: 'roe', label: 'ROE', formula: '(U. Neta / Patrimonio) × 100', format: 'percent' },
    ],
  },
};

function formatValue(value, format) {
  if (value == null) return '—';
  switch (format) {
    case 'percent': return formatPercent(value);
    case 'ratio': return formatRatio(value);
    case 'days': return formatDays(value);
    case 'cop': return `${formatCOP(value)} MM`;
    default: return String(value);
  }
}

export function getCategories() {
  return CATEGORIES;
}

export function renderIndicatorChart(canvasId, data, categoryKey) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const cat = CATEGORIES[categoryKey];
  if (!cat) return;

  const rows = data.getAllIndicators();
  const labels = rows.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: cat.metrics.map((m, i) => ({
        label: m.label,
        data: rows.map((r) => r[m.key]),
        borderColor: PALETTE[i % PALETTE.length],
        tension: 0.3,
        pointRadius: 4,
      })),
    },
    options: mergeOptions({
      plugins: { title: { display: true, text: cat.label } },
      scales: {
        y: {
          title: {
            display: true,
            text: cat.metrics[0]?.format === 'percent' ? '%' : 'Valor',
          },
        },
      },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderIndicatorTable(container, data, categoryKey, year) {
  const cat = CATEGORIES[categoryKey];
  if (!cat) return;

  const rows = data.getAllIndicators();
  const years = rows.map((r) => r.anio);
  const current = data.getIndicators(year);

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Indicador</th>
          <th>Fórmula</th>
          ${years.map((y) => `<th>${y}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${cat.metrics.map((m) => `
          <tr>
            <td>
              ${current ? `<span class="semaphore semaphore--${getSemaphore(m.key, current[m.key])}"></span>` : ''}
              ${m.label}
            </td>
            <td class="formula-col">${m.formula}</td>
            ${rows.map((r) => `<td>${formatValue(r[m.key], m.format)}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}
