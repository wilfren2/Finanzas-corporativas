import { toMillions, formatCOP, formatPercent, formatRatio, getDeltaColor, calcDelta } from '../formatters.js';
import { COLORS, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

function buildAlerts(data, year) {
  const ind = data.getIndicators(year);
  const prevInd = data.getIndicators(year - 1);
  const cf = data.getCashFlow(year);
  const alerts = [];

  if (ind?.prueba_defensiva < 5) {
    alerts.push({
      type: 'danger',
      text: `Liquidez baja: prueba defensiva ${ind.prueba_defensiva.toFixed(1)}% (efectivo insuficiente vs pasivos corrientes).`,
    });
  }

  if (cf?.flujo_efectivo_operacion < 0) {
    alerts.push({
      type: 'warning',
      text: `Flujo operativo negativo: ${formatCOP(cf.flujo_efectivo_operacion)} MM COP en ${year}.`,
    });
  }

  if (prevInd && ind && ind.margen_neto < prevInd.margen_neto) {
    alerts.push({
      type: 'warning',
      text: `Caída del margen neto: ${formatPercent(ind.margen_neto)} vs ${formatPercent(prevInd.margen_neto)} en ${year - 1}.`,
    });
  }

  if (cf?.flujo_efectivo_operacion < 0 && cf?.prestamos_recibidos > 0) {
    alerts.push({
      type: 'info',
      text: `Dependencia de financiación externa: préstamos recibidos ${formatCOP(cf.prestamos_recibidos)} MM COP.`,
    });
  }

  if (!alerts.length) {
    alerts.push({ type: 'info', text: 'Sin alertas críticas para el año seleccionado.' });
  }

  return alerts;
}

export function renderKPIs(container, data, year) {
  const inc = data.getIncomeStatement(year);
  const bal = data.getBalanceSheet(year);
  const ind = data.getIndicators(year);
  const cf = data.getCashFlow(year);
  const prevInc = data.getIncomeStatement(year - 1);
  const prevInd = data.getIndicators(year - 1);

  const kpis = [
    {
      title: 'Ingresos Operacionales',
      value: `${formatCOP(inc?.ingresos_operacionales)} MM`,
      delta: calcDelta(inc?.ingresos_operacionales, prevInc?.ingresos_operacionales),
    },
    {
      title: 'Ganancia Neta',
      value: `${formatCOP(inc?.ganancia_neta)} MM`,
      delta: calcDelta(inc?.ganancia_neta, prevInc?.ganancia_neta),
    },
    {
      title: 'Total Activos',
      value: `${formatCOP(bal?.total_activos)} MM`,
      delta: null,
    },
    {
      title: 'ROE',
      value: formatPercent(ind?.roe),
      delta: ind?.roe != null && prevInd?.roe != null ? ind.roe - prevInd.roe : null,
      deltaSuffix: ' pp',
    },
    {
      title: 'ROA',
      value: formatPercent(ind?.roa),
      delta: ind?.roa != null && prevInd?.roa != null ? ind.roa - prevInd.roa : null,
      deltaSuffix: ' pp',
    },
    {
      title: 'Endeudamiento',
      value: formatPercent(ind?.endeudamiento),
      delta: null,
    },
    {
      title: 'Flujo Operativo',
      value: cf ? `${formatCOP(cf.flujo_efectivo_operacion)} MM` : '—',
      delta: null,
    },
    {
      title: 'Margen Neto',
      value: formatPercent(ind?.margen_neto),
      delta: ind?.margen_neto != null && prevInd?.margen_neto != null
        ? ind.margen_neto - prevInd.margen_neto
        : null,
      deltaSuffix: ' pp',
    },
  ];

  container.innerHTML = kpis.map((k) => {
    const color = k.delta != null
      ? (k.deltaSuffix === ' pp'
        ? (k.delta >= 0 ? 'positive' : 'negative')
        : getDeltaColor(k.delta + 100, 100))
      : 'neutral';
    const deltaText = k.delta != null
      ? `<div class="card__delta ${color}">${k.delta >= 0 ? '+' : ''}${k.deltaSuffix === ' pp' ? k.delta.toFixed(1) + k.deltaSuffix : k.delta.toFixed(1) + '%'} vs año anterior</div>`
      : '';
    return `<div class="card"><div class="card__title">${k.title}</div><div class="card__value">${k.value}</div>${deltaText}</div>`;
  }).join('');
}

export function renderAlerts(container, data, year) {
  const alerts = buildAlerts(data, year);
  container.innerHTML = `<ul class="alert-list">${alerts.map((a) =>
    `<li class="alert-item alert-item--${a.type}">${a.text}</li>`
  ).join('')}</ul>`;
}

export function renderSparkline(canvasId, data) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const income = data.getAllIncome();
  const labels = income.map((r) => r.anio);

  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Ingresos (MM)',
          data: income.map((r) => toMillions(r.ingresos_operacionales)),
          borderColor: COLORS.primary,
          backgroundColor: 'rgba(0, 240, 255, 0.12)',
          fill: true,
          tension: 0.3,
        },
        {
          label: 'Ganancia Neta (MM)',
          data: income.map((r) => toMillions(r.ganancia_neta)),
          borderColor: COLORS.positive,
          backgroundColor: 'rgba(0, 255, 157, 0.06)',
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: mergeOptions({
      plugins: {
        title: { display: true, text: 'Evolución Ingresos y Utilidad Neta (2020–2024)', font: { size: 13 } },
      },
      scales: {
        y: { title: { display: true, text: 'Millones COP' } },
      },
    }),
  });

  registerChart(canvasId, chart);
}
