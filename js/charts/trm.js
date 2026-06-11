import { formatDate, formatCOPFull, formatCOP } from '../formatters.js';
import { COLORS, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

export function renderTRMChart(canvasId, data, { from, to, movingAvg = false } = {}) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const { series, movingAvg: maSeries } = data.getTRM({ from, to, movingAvg });

  const datasets = [{
    label: 'TRM (COP)',
    data: series.map((d) => ({ x: d.date.getTime(), y: d.value })),
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(0, 240, 255, 0.08)',
    fill: true,
    tension: 0.1,
    pointRadius: 0,
    borderWidth: 1.5,
  }];

  if (movingAvg && maSeries) {
    datasets.push({
      label: 'Media móvil 30D',
      data: maSeries.map((d) => ({ x: d.date.getTime(), y: d.value })),
      borderColor: COLORS.warning,
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
    });
  }

  const chart = new Chart(canvas, {
    type: 'line',
    data: { datasets },
    options: mergeOptions({
      plugins: {
        title: { display: true, text: 'Tasa Representativa del Mercado (TRM)' },
        tooltip: {
          callbacks: {
            title: (items) => {
              if (!items.length) return '';
              return formatDate(new Date(items[0].parsed.x));
            },
            label: (ctx) => `${ctx.dataset.label}: ${formatCOPFull(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          ticks: {
            callback: (val) => formatDate(new Date(val)),
            maxTicksLimit: 8,
          },
          title: { display: true, text: 'Fecha' },
        },
        y: {
          title: { display: true, text: 'COP por USD' },
        },
      },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderTRMKPIs(container, data, { from, to } = {}) {
  const { series } = data.getTRM({ from, to });
  if (!series.length) {
    container.innerHTML = '<p>Sin datos TRM para el rango seleccionado.</p>';
    return;
  }

  const values = series.map((d) => d.value);
  const current = values[values.length - 1];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((s, v) => s + v, 0) / values.length;
  const first = values[0];
  const variation = first ? ((current - first) / first) * 100 : 0;

  const kpis = [
    { title: 'TRM Actual', value: formatCOPFull(current) },
    { title: 'Mínimo', value: formatCOPFull(min) },
    { title: 'Máximo', value: formatCOPFull(max) },
    { title: 'Promedio', value: formatCOPFull(Math.round(avg)) },
    { title: 'Variación período', value: `${variation >= 0 ? '+' : ''}${variation.toFixed(2)}%` },
  ];

  container.innerHTML = kpis.map((k) => `
    <div class="card">
      <div class="card__title">${k.title}</div>
      <div class="card__value card__value--sm">${k.value}</div>
    </div>
  `).join('');
}

export function getDatePresets(data) {
  const range = data.getTRMRange();
  const max = range.max;
  if (!max) return {};

  const presets = {
    '1A': new Date(max.getFullYear() - 1, max.getMonth(), max.getDate()),
    '3A': new Date(max.getFullYear() - 3, max.getMonth(), max.getDate()),
    '5A': new Date(max.getFullYear() - 5, max.getMonth(), max.getDate()),
    'Todo': range.min,
  };
  return { presets, max, min: range.min };
}

// Funciones de utilidad para Análisis de Correlación

function normalizeArray(arr) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const range = max - min;
  if (range === 0) return arr.map(() => 0.5);
  return arr.map((v) => (v - min) / range);
}

function calculatePearsonCorrelation(x, y) {
  const n = x.length;
  if (n === 0) return 0;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const diffX = x[i] - meanX;
    const diffY = y[i] - meanY;
    num += diffX * diffY;
    denX += diffX * diffX;
    denY += diffY * diffY;
  }
  if (denX === 0 || denY === 0) return 0;
  return num / Math.sqrt(denX * denY);
}

function getCorrelationInterpretation(r) {
  const absR = Math.abs(r);
  let label = '';
  let badgeClass = '';
  let desc = '';

  if (absR >= 0.8) {
    label = r > 0 ? 'Correlación positiva muy fuerte' : 'Correlación negativa muy fuerte';
    badgeClass = r > 0 ? 'badge--above' : 'badge--below';
    desc = 'Existe una asociación directa y sumamente estrecha entre la TRM y la facturación de la empresa. Los movimientos del tipo de cambio explican casi en su totalidad la dirección de los ingresos.';
  } else if (absR >= 0.5) {
    label = r > 0 ? 'Correlación positiva moderada-fuerte' : 'Correlación negativa moderada-fuerte';
    badgeClass = r > 0 ? 'badge--above' : 'badge--below';
    desc = `Existe una relación evidente. Los ingresos operacionales de la empresa tienden a ${r > 0 ? 'subir' : 'bajar'} cuando el dólar sube. Los factores macroeconómicos tienen una influencia material.`;
  } else if (absR >= 0.2) {
    label = r > 0 ? 'Correlación positiva débil' : 'Correlación negativa débil';
    badgeClass = 'badge--mid';
    desc = 'Hay una relación leve o marginal. Aunque existe cierta coincidencia en las tendencias generales, otros factores internos de facturación o el mercado explican la mayor parte de las ventas.';
  } else {
    label = 'Sin correlación estadística';
    badgeClass = 'badge--mid';
    desc = 'No se detecta relación lineal. Los movimientos en la TRM del dólar no guardan correspondencia directa con el volumen de ventas anual de la compañía.';
  }

  return { label, badgeClass, desc };
}

export function renderTRMCorrelation(canvasId, data) {
  const trmAll = data.getTRM().series;
  const incomeAll = data.getAllIncome();

  // Agrupar TRM por año
  const trmByYear = {};
  trmAll.forEach((d) => {
    const y = d.date.getFullYear();
    if (!trmByYear[y]) trmByYear[y] = [];
    trmByYear[y].push(d.value);
  });

  // Emparejar con ingresos
  const yearsData = [];
  incomeAll.forEach((inc) => {
    const y = inc.anio;
    const trmValues = trmByYear[y];
    if (trmValues && trmValues.length > 0) {
      const avgTrm = trmValues.reduce((s, v) => s + v, 0) / trmValues.length;
      yearsData.push({
        year: y,
        trmRaw: avgTrm,
        revenueRaw: inc.ingresos_operacionales,
      });
    }
  });

  // Ordenar por año
  yearsData.sort((a, b) => a.year - b.year);

  if (yearsData.length === 0) {
    const valEl = document.getElementById('correlation-value');
    if (valEl) valEl.textContent = 'N/A';
    return;
  }

  // Normalizar
  const trmRaws = yearsData.map((d) => d.trmRaw);
  const revRaws = yearsData.map((d) => d.revenueRaw);

  const trmNorms = normalizeArray(trmRaws);
  const revNorms = normalizeArray(revRaws);

  yearsData.forEach((d, idx) => {
    d.trmNorm = trmNorms[idx];
    d.revenueNorm = revNorms[idx];
  });

  // Calcular Pearson
  const r = calculatePearsonCorrelation(trmRaws, revRaws);

  // Actualizar UI
  const valEl = document.getElementById('correlation-value');
  const badgeEl = document.getElementById('correlation-badge');
  const descEl = document.getElementById('correlation-desc');

  if (valEl) valEl.textContent = r >= 0 ? `+${r.toFixed(3)}` : r.toFixed(3);

  const interpretation = getCorrelationInterpretation(r);
  if (badgeEl) {
    badgeEl.textContent = interpretation.label;
    badgeEl.className = `badge ${interpretation.badgeClass}`;
  }
  if (descEl) {
    descEl.textContent = interpretation.desc;
  }

  // Renderizar Scatter Plot
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const scatterData = yearsData.map((d) => ({
    x: d.trmNorm,
    y: d.revenueNorm,
    year: d.year,
    trmRaw: d.trmRaw,
    revenueRaw: d.revenueRaw,
  }));

  const chart = new Chart(canvas, {
    type: 'scatter',
    data: {
      datasets: [{
        label: 'Relación Anual TRM vs Ingresos',
        data: scatterData,
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
        pointRadius: 8,
        pointHoverRadius: 10,
      }],
    },
    options: mergeOptions({
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const item = ctx.raw;
              return [
                `Año: ${item.year}`,
                `TRM Promedio: ${formatCOPFull(Math.round(item.trmRaw))}`,
                `Ingresos: ${formatCOP(item.revenueRaw, true)} MM COP`,
                `TRM Normalizada (X): ${item.x.toFixed(2)}`,
                `Ingresos Normalizados (Y): ${item.y.toFixed(2)}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          min: -0.1,
          max: 1.1,
          title: { display: true, text: 'TRM Normalizada (0 = Mín, 1 = Máx)' },
          ticks: { stepSize: 0.2 },
        },
        y: {
          min: -0.1,
          max: 1.1,
          title: { display: true, text: 'Ingresos Normalizados (0 = Mín, 1 = Máx)' },
          ticks: { stepSize: 0.2 },
        },
      },
    }),
  });

  registerChart(canvasId, chart);
}
