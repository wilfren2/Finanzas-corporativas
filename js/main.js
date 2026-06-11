import { loadData } from './dataLoader.js';
import { renderKPIs, renderAlerts, renderSparkline } from './charts/overview.js';
import {
  renderIncomeChart, renderProfitChart, renderBalanceChart,
  renderStructureDonut, renderIncomeTable, renderBalanceTable,
} from './charts/financials.js';
import { getCategories, renderIndicatorChart, renderIndicatorTable } from './charts/indicators.js';
import {
  renderCashflowBars, renderWaterfall, renderCashflowTable, renderCashflowInsight,
} from './charts/cashflow.js';
import {
  renderBenchmarkBars, renderRadar, renderBenchmarkTable, renderPeersTable,
} from './charts/benchmark.js';
import { renderTRMChart, renderTRMKPIs, getDatePresets, renderTRMCorrelation } from './charts/trm.js';
import { renderValuation } from './charts/valuation.js';
import { getChart } from './charts/chartConfig.js';

let appData = null;
let selectedYear = 2024;
let indicatorCategory = 'solvencia';
let benchmarkYear = 2024;
let benchmarkLevel = 'clase';
let trmFrom = null;
let trmTo = null;
let trmMovingAvg = false;

const renderedSections = new Set();

function $(id) { return document.getElementById(id); }

function showLoading(show) {
  $('loading-overlay').classList.toggle('hidden', !show);
}

function showError(msg) {
  showLoading(false);
  $('app').innerHTML = `<div class="error-panel"><h2>Error al cargar datos</h2><p>${msg}</p><p style="margin-top:1rem;font-size:0.85rem">Asegúrese de ejecutar el dashboard con un servidor local.</p></div>`;
}

function initNavigation() {
  const links = document.querySelectorAll('.sidebar__link');
  const sections = document.querySelectorAll('.section');
  const toggle = $('menu-toggle');
  const sidebar = $('sidebar');

  links.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.dataset.section;
      links.forEach((l) => l.classList.remove('active'));
      link.classList.add('active');
      sections.forEach((s) => s.classList.toggle('active', s.id === `section-${target}`));
      sidebar.classList.remove('open');
      renderSection(target);
    });
  });

  toggle?.addEventListener('click', () => sidebar.classList.toggle('open'));
}

function initYearSelector() {
  const select = $('year-select');
  if (!select || !appData) return;

  select.innerHTML = appData.years.map((y) =>
    `<option value="${y}" ${y === selectedYear ? 'selected' : ''}>${y}</option>`
  ).join('');

  select.addEventListener('change', (e) => {
    selectedYear = parseInt(e.target.value, 10);
    renderedSections.clear();
    const active = document.querySelector('.section.active');
    if (active) renderSection(active.id.replace('section-', ''));
  });
}

function initIndicatorTabs() {
  const container = $('indicator-tabs');
  if (!container) return;

  const cats = getCategories();
  container.innerHTML = Object.entries(cats).map(([key, cat]) =>
    `<button class="btn ${key === indicatorCategory ? 'active' : ''}" data-cat="${key}">${cat.label}</button>`
  ).join('');

  container.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      indicatorCategory = btn.dataset.cat;
      container.querySelectorAll('.btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderIndicators();
    });
  });
}

function initBenchmarkControls() {
  const yearSelect = $('benchmark-year');
  const levelSelect = $('benchmark-level');

  if (yearSelect) {
    yearSelect.innerHTML = appData.benchmarkYears.map((y) =>
      `<option value="${y}" ${y === benchmarkYear ? 'selected' : ''}>${y}</option>`
    ).join('');
    yearSelect.addEventListener('change', (e) => {
      benchmarkYear = parseInt(e.target.value, 10);
      if (document.getElementById('section-benchmark')?.classList.contains('active')) {
        renderBenchmark();
      }
    });
  }

  if (levelSelect) {
    levelSelect.addEventListener('change', (e) => {
      benchmarkLevel = e.target.value;
      if (document.getElementById('section-benchmark')?.classList.contains('active')) {
        renderBenchmark();
      }
    });
  }
}

function initTRMControls() {
  const { presets, max, min } = getDatePresets(appData);
  const fromInput = $('trm-from');
  const toInput = $('trm-to');

  if (fromInput && toInput) {
    trmFrom = presets['5A'];
    trmTo = max;
    fromInput.value = formatDateInput(trmFrom);
    toInput.value = formatDateInput(trmTo);
    fromInput.min = formatDateInput(min);
    fromInput.max = formatDateInput(max);
    toInput.min = formatDateInput(min);
    toInput.max = formatDateInput(max);

    fromInput.addEventListener('change', () => {
      trmFrom = new Date(fromInput.value + 'T00:00:00');
      renderTRM();
    });
    toInput.addEventListener('change', () => {
      trmTo = new Date(toInput.value + 'T00:00:00');
      renderTRM();
    });
  }

  document.querySelectorAll('[data-trm-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.trmPreset;
      document.querySelectorAll('[data-trm-preset]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      trmFrom = presets[preset];
      trmTo = max;
      if (fromInput) fromInput.value = formatDateInput(trmFrom);
      if (toInput) toInput.value = formatDateInput(trmTo);
      renderTRM();
    });
  });

  $('trm-ma-toggle')?.addEventListener('change', (e) => {
    trmMovingAvg = e.target.checked;
    renderTRM();
  });
}

function formatDateInput(date) {
  if (!date) return '';
  return date.toISOString().split('T')[0];
}

function renderSection(name) {
  switch (name) {
    case 'overview': renderOverview(); break;
    case 'financials': renderFinancials(); break;
    case 'indicators': renderIndicators(); break;
    case 'cashflow': renderCashflow(); break;
    case 'benchmark': renderBenchmark(); break;
    case 'trm': renderTRM(); break;
    case 'valuation': renderValuationSection(); break;
  }
}

function renderOverview() {
  if (renderedSections.has('overview')) return;
  renderKPIs($('kpi-grid'), appData, selectedYear);
  renderAlerts($('alerts-container'), appData, selectedYear);
  renderSparkline('chart-sparkline', appData);
  renderedSections.add('overview');
}

function renderFinancials() {
  renderIncomeChart('chart-income', appData);
  renderProfitChart('chart-profit', appData);
  renderBalanceChart('chart-balance', appData);
  renderStructureDonut('chart-structure', appData, selectedYear);
  renderIncomeTable($('income-table'), appData);
  renderBalanceTable($('balance-table'), appData);
}

function renderIndicators() {
  renderIndicatorChart('chart-indicators', appData, indicatorCategory);
  renderIndicatorTable($('indicator-table'), appData, indicatorCategory, selectedYear);
}

function renderCashflow() {
  if (!renderedSections.has('cashflow')) {
    renderCashflowBars('chart-cashflow', appData);
    renderCashflowTable($('cashflow-table'), appData);
    renderedSections.add('cashflow');
  }
  renderWaterfall('chart-waterfall', appData, selectedYear);
  renderCashflowInsight($('cashflow-insight'), appData, selectedYear);
}

function resizeCharts(...ids) {
  requestAnimationFrame(() => {
    ids.forEach((id) => getChart(id)?.resize());
  });
}

function renderBenchmark() {
  renderBenchmarkTable($('benchmark-table'), appData, benchmarkYear, benchmarkLevel);
  renderPeersTable($('peers-table'), appData);
  requestAnimationFrame(() => {
    renderBenchmarkBars('chart-benchmark', appData, benchmarkYear, benchmarkLevel);
    renderRadar('chart-radar', appData, benchmarkYear, benchmarkLevel);
    renderedSections.add('benchmark');
    resizeCharts('chart-benchmark', 'chart-radar');
  });
}

function renderTRM() {
  renderTRMChart('chart-trm', appData, { from: trmFrom, to: trmTo, movingAvg: trmMovingAvg });
  renderTRMKPIs($('trm-kpis'), appData, { from: trmFrom, to: trmTo });
  renderTRMCorrelation('chart-trm-correlation', appData);
  renderedSections.add('trm');
  resizeCharts('chart-trm', 'chart-trm-correlation');
}

function renderValuationSection() {
  renderValuation(appData, selectedYear);
  renderedSections.add('valuation');
  resizeCharts('chart-valuation');
}

function populateHeader() {
  const c = appData.company;
  $('company-name').textContent = c.razon_social;
  $('company-meta').textContent =
    `NIT ${c.nit} · CIIU ${c.ciiu.codigo} — ${c.ciiu.descripcion} · ${c.ubicacion.ciudad}`;
  $('data-source').textContent =
    `Fuente: ${appData.source} · Generado: ${appData.generatedAt}`;
}

async function init() {
  showLoading(true);
  try {
    appData = await loadData();
    showLoading(false);
    populateHeader();
    initNavigation();
    initYearSelector();
    initIndicatorTabs();
    initBenchmarkControls();
    initTRMControls();
    renderSection('overview');
  } catch (err) {
    showError(err.message);
    console.error(err);
  }
}

document.addEventListener('DOMContentLoaded', init);
