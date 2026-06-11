import { toMillions, formatPercent, formatCOP, getPercentilePosition, benchmarkToPercent } from '../formatters.js';
import { COLORS, CHART_THEME, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

const METRICS = [
  { key: 'ingresos', benchKey: 'ingresos', p25: 'p25_ingresos', p50: 'p50_ingresos', p75: 'p75_ingresos', label: 'Ingresos (MM)', isMoney: true, isPercent: false },
  { key: 'activos', benchKey: 'activos', p25: 'p25_activos', p50: 'p50_activos', p75: 'p75_activos', label: 'Activos (MM)', isMoney: true, isPercent: false },
  { key: 'margen_operacional', benchKey: 'margen_operacional', p25: 'p25_margen_operacional', p50: 'p50_margen_operacional', p75: 'p75_margen_operacional', label: 'Margen Operacional', isMoney: false, isPercent: true },
  { key: 'margen_neto', benchKey: 'margen_neto', p25: 'p25_margen_neto', p50: 'p50_margen_neto', p75: 'p75_margen_neto', label: 'Margen Neto', isMoney: false, isPercent: true },
  { key: 'roa', benchKey: 'roa', p25: 'p25_roa', p50: 'p50_roa', p75: 'p75_roa', label: 'ROA', isMoney: false, isPercent: true },
  { key: 'roe', benchKey: 'roe', p25: 'p25_roe', p50: 'p50_roe', p75: 'p75_roe', label: 'ROE', isMoney: false, isPercent: true },
  { key: 'endeudamiento', benchKey: 'endeudamiento', p25: 'p25_endeudamiento', p50: 'p50_endeudamiento', p75: 'p75_endeudamiento', label: 'Endeudamiento', isMoney: false, isPercent: true },
];

const LEVEL_LABELS = {
  clase: 'Clase 6493',
  division: 'División 64',
  seccion: 'Sección K',
};

function getCompanyValue(metrics, m) {
  const val = metrics[m.benchKey];
  if (val == null) return null;
  if (m.isMoney) return toMillions(val);
  return val;
}

function getBenchValue(bench, m, percentile) {
  const val = bench[m[percentile]];
  if (val == null) return null;
  if (m.isMoney) return toMillions(val);
  if (m.isPercent) return benchmarkToPercent(val);
  return val;
}

function formatMetricValue(value, m) {
  if (value == null) return '—';
  return m.isMoney ? `${formatCOP(value * 1e6)} MM` : formatPercent(value);
}

function toIndex(value, p50) {
  if (value == null || p50 == null || p50 === 0) return 0;
  return (value / p50) * 100;
}

function showEmptyState(canvasId, message) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const parent = canvas.parentElement;
  let msg = parent.querySelector('.chart-empty');
  if (!msg) {
    msg = document.createElement('p');
    msg.className = 'chart-empty';
    msg.style.cssText = 'text-align:center;color:var(--color-text-muted);padding:2rem;';
    parent.appendChild(msg);
  }
  msg.textContent = message;
  canvas.style.display = 'none';
}

function hideEmptyState(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  canvas.style.display = 'block';
  canvas.parentElement?.querySelector('.chart-empty')?.remove();
}

export function renderBenchmarkBars(canvasId, data, year, level) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const bench = data.getBenchmark(year, level);
  const metrics = data.getCompanyMetrics(year);
  if (!bench || !metrics) {
    showEmptyState(canvasId, `Sin datos de benchmark para ${year} — ${LEVEL_LABELS[level]}`);
    return;
  }
  hideEmptyState(canvasId);

  const labels = METRICS.map((m) => m.label);
  const rawValues = METRICS.map((m) => ({
    empresa: getCompanyValue(metrics, m),
    p25: getBenchValue(bench, m, 'p25'),
    p50: getBenchValue(bench, m, 'p50'),
    p75: getBenchValue(bench, m, 'p75'),
    metric: m,
  }));

  const empresa = rawValues.map((r) => toIndex(r.empresa, r.p50));
  const p25 = rawValues.map((r) => toIndex(r.p25, r.p50));
  const p50 = rawValues.map(() => 100);
  const p75 = rawValues.map((r) => toIndex(r.p75, r.p50));

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Empresa', data: empresa, backgroundColor: COLORS.primary },
        { label: 'P25', data: p25, backgroundColor: COLORS.secondary },
        { label: 'P50 (Mediana)', data: p50, backgroundColor: COLORS.warning },
        { label: 'P75', data: p75, backgroundColor: COLORS.teal },
      ],
    },
    options: mergeOptions({
      plugins: {
        title: {
          display: true,
          text: `Benchmark ${LEVEL_LABELS[level]} — ${year} (índice P50 = 100)`,
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const raw = rawValues[ctx.dataIndex];
              const key = ['empresa', 'p25', 'p50', 'p75'][ctx.datasetIndex];
              const val = raw[key];
              return `${ctx.dataset.label}: ${formatMetricValue(val, raw.metric)}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: 'Índice vs mediana (P50 = 100)', color: CHART_THEME.text },
        },
      },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderRadar(canvasId, data, year, level) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const bench = data.getBenchmark(year, level);
  const metrics = data.getCompanyMetrics(year);
  if (!bench || !metrics) {
    showEmptyState(canvasId, `Sin datos de radar para ${year} — ${LEVEL_LABELS[level]}`);
    return;
  }
  hideEmptyState(canvasId);

  const radarMetrics = METRICS.filter((m) => m.key !== 'ingresos' && m.key !== 'activos');
  const labels = radarMetrics.map((m) => m.label);

  const normalize = (val, p75) => (p75 > 0 ? Math.min((val / p75) * 100, 150) : 0);

  const empresaData = radarMetrics.map((m) => {
    const val = getCompanyValue(metrics, m);
    const p75 = getBenchValue(bench, m, 'p75');
    return normalize(val, p75);
  });

  const medianaData = radarMetrics.map((m) => {
    const p50 = getBenchValue(bench, m, 'p50');
    const p75 = getBenchValue(bench, m, 'p75');
    return normalize(p50, p75);
  });

  const chart = new Chart(canvas, {
    type: 'radar',
    data: {
      labels,
      datasets: [
        {
          label: 'Empresa (% del P75)',
          data: empresaData,
          borderColor: COLORS.primary,
          backgroundColor: 'rgba(0, 240, 255, 0.15)',
          pointBackgroundColor: COLORS.primary,
        },
        {
          label: 'Mediana (% del P75)',
          data: medianaData,
          borderColor: COLORS.accent,
          backgroundColor: 'rgba(168, 85, 247, 0.12)',
          pointBackgroundColor: COLORS.accent,
        },
      ],
    },
    options: mergeOptions({
      plugins: {
        title: {
          display: true,
          text: `Posición Relativa — ${LEVEL_LABELS[level]} ${year}`,
        },
      },
      scales: {
        r: {
          beginAtZero: true,
          max: 150,
          ticks: { stepSize: 30 },
        },
      },
    }),
  });
  registerChart(canvasId, chart);
}

export function renderBenchmarkTable(container, data, year, level) {
  if (!container) return;
  const bench = data.getBenchmark(year, level);
  const metrics = data.getCompanyMetrics(year);
  if (!bench || !metrics) {
    container.innerHTML = '<p style="color:var(--color-text-muted)">Sin datos de comparación disponibles.</p>';
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Métrica</th>
          <th>Empresa</th>
          <th>P25</th>
          <th>P50</th>
          <th>P75</th>
          <th>Posición</th>
        </tr>
      </thead>
      <tbody>
        ${METRICS.map((m) => {
          const empresa = getCompanyValue(metrics, m);
          const p25 = getBenchValue(bench, m, 'p25');
          const p50 = getBenchValue(bench, m, 'p50');
          const p75 = getBenchValue(bench, m, 'p75');
          const pos = getPercentilePosition(empresa, p25, p75);
          const fmt = (v) => formatMetricValue(v, m);
          return `
            <tr>
              <td>${m.label}</td>
              <td>${fmt(empresa)}</td>
              <td>${fmt(p25)}</td>
              <td>${fmt(p50)}</td>
              <td>${fmt(p75)}</td>
              <td><span class="badge badge--${pos.class}">${pos.label}</span></td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

export function renderPeersTable(container, data) {
  if (!container) return;
  const peers = data.getTopPeers().slice(0, 10);
  const companyNit = data.company.nit;

  if (!peers.length) {
    container.innerHTML = '<p style="color:var(--color-text-muted)">Sin datos de ranking disponibles.</p>';
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Empresa</th>
          <th>Ciudad</th>
          <th>Ingresos (MM)</th>
          <th>Activos (MM)</th>
          <th>Margen Op.</th>
          <th>Margen Neto</th>
        </tr>
      </thead>
      <tbody>
        ${peers.map((p, i) => {
          const margenOp = p.ingresos_operacionales
            ? (p.ganancia_operacional / p.ingresos_operacionales) * 100
            : 0;
          const margenNeto = p.ingresos_operacionales
            ? (p.ganancia_neta / p.ingresos_operacionales) * 100
            : 0;
          const isCurrent = p.nit === companyNit;
          return `
            <tr class="${isCurrent ? 'highlight-row' : ''}">
              <td>${i + 1}</td>
              <td>${p.razon_social}${isCurrent ? ' ◀' : ''}</td>
              <td>${p.ciudad}</td>
              <td>${formatCOP(p.ingresos_operacionales)}</td>
              <td>${formatCOP(p.total_activos)}</td>
              <td>${formatPercent(margenOp)}</td>
              <td>${formatPercent(margenNeto)}</td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}
