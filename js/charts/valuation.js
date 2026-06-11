import { toMillions, formatCOP } from '../formatters.js';
import { COLORS, destroyChart, registerChart, mergeOptions } from './chartConfig.js';

let currentIncomeStatement = null;
let currentBalanceSheet = null;
let currentCashFlow = null;
let listenersInitialized = false;

function setupValuationListeners() {
  if (listenersInitialized) return;

  const sliders = [
    'val-beta', 'val-rf', 'val-prm', 'val-crp',
    'val-kd', 'val-tax', 'val-growth', 'val-gterminal'
  ];

  sliders.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateValuation);
    }
  });

  const resetBtn = document.getElementById('val-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      setValueIfElExists('val-beta', 2.0);
      setValueIfElExists('val-rf', 4.5);
      setValueIfElExists('val-prm', 5.5);
      setValueIfElExists('val-crp', 6.0);
      setValueIfElExists('val-kd', 9.5);
      setValueIfElExists('val-tax', 35.0);
      setValueIfElExists('val-growth', 5.0);
      setValueIfElExists('val-gterminal', 4.0);
      updateValuation();
    });
  }

  listenersInitialized = true;
}

function setValueIfElExists(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function updateValuation() {
  // 1. Leer valores de los sliders
  const beta = parseFloat(document.getElementById('val-beta')?.value ?? 2.0);
  const rf = parseFloat(document.getElementById('val-rf')?.value ?? 4.5);
  const prm = parseFloat(document.getElementById('val-prm')?.value ?? 5.5);
  const crp = parseFloat(document.getElementById('val-crp')?.value ?? 6.0);
  const kd = parseFloat(document.getElementById('val-kd')?.value ?? 9.5);
  const tax = parseFloat(document.getElementById('val-tax')?.value ?? 35.0);
  const growth = parseFloat(document.getElementById('val-growth')?.value ?? 5.0);
  const gterm = parseFloat(document.getElementById('val-gterminal')?.value ?? 4.0);

  // Actualizar etiquetas visuales de los sliders
  updateLabel('val-beta-val', beta.toFixed(1));
  updateLabel('val-rf-val', rf.toFixed(1) + '%');
  updateLabel('val-prm-val', prm.toFixed(1) + '%');
  updateLabel('val-crp-val', crp.toFixed(1) + '%');
  updateLabel('val-kd-val', kd.toFixed(1) + '%');
  updateLabel('val-tax-val', tax.toFixed(1) + '%');
  updateLabel('val-growth-val', growth.toFixed(1) + '%');
  updateLabel('val-gterminal-val', gterm.toFixed(1) + '%');

  // 2. Calcular Ke (CAPM)
  // Ke = Rf + Beta * PRM + CRP
  const ke = rf + beta * prm + crp;

  // 3. Estructura de Capital del Balance
  const E = currentBalanceSheet ? currentBalanceSheet.patrimonio_total : 0;
  const D = currentBalanceSheet ? currentBalanceSheet.total_pasivos : 0;
  const V = E + D;
  const wE = V > 0 ? E / V : 0;
  const wD = V > 0 ? D / V : 0;

  // 4. Calcular WACC
  const taxDec = tax / 100;
  const kdDec = kd / 100;
  const keDec = ke / 100;
  const waccDec = keDec * wE + kdDec * (1 - taxDec) * wD;
  const wacc = waccDec * 100;

  // 5. Calcular Flujo de Caja Libre Base (Año 0)
  const ebit = currentIncomeStatement ? currentIncomeStatement.ganancia_operacional : 0;
  const dep = currentCashFlow ? currentCashFlow.ajustes_depreciacion_amortizacion : 0;
  const capex = currentCashFlow ? currentCashFlow.compras_propiedad_planta_equipo : 0;
  
  // FCL Normalizado = EBIT * (1 - T) + Depreciacion - CAPEX
  const fcl0 = ebit * (1 - taxDec) + dep - capex;

  // 6. Proyección a 5 Años
  const fcl = [fcl0];
  const df = [1];
  const pvFcl = [fcl0];
  let sumPvFcl = 0;

  for (let t = 1; t <= 5; t++) {
    fcl[t] = fcl[t - 1] * (1 + growth / 100);
    df[t] = 1 / Math.pow(1 + waccDec, t);
    pvFcl[t] = fcl[t] * df[t];
    sumPvFcl += pvFcl[t];
  }

  // 7. Valor Terminal (Gordon Growth Model)
  const gtermDec = gterm / 100;
  let tv = 0;
  if (waccDec > gtermDec) {
    tv = (fcl[5] * (1 + gtermDec)) / (waccDec - gtermDec);
  }
  const pvTv = tv * df[5];

  // 8. Valor de Operaciones (Enterprise Value) y del Patrimonio (Equity Value)
  const ev = sumPvFcl + pvTv;
  const cash = currentBalanceSheet ? currentBalanceSheet.efectivo_equivalentes : 0;
  const equityValue = ev + cash - D;

  // 9. Renderizar los KPIs de valoración
  renderKPIs(ke, wacc, ev, equityValue);

  // 10. Actualizar detalles de la estructura de capital y costo del WACC
  updateWaccDetails(E, D, wE, wD, kd, tax);

  // 11. Renderizar tabla de proyecciones
  renderTable(fcl, df, pvFcl, tv, pvTv, ev, wacc);

  // 12. Mostrar fórmulas detalladas paso a paso
  renderFormulas(rf, beta, prm, crp, ke, fcl[5], gterm, wacc, tv);

  // 13. Dibujar/Actualizar gráfico comparativo
  renderChartValuation(fcl, pvFcl);
}

function updateLabel(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function renderKPIs(ke, wacc, ev, equityValue) {
  const container = document.getElementById('valuation-kpis');
  if (!container) return;
  
  const kpis = [
    {
      title: 'Costo del Patrimonio (Ke - CAPM)',
      value: `${ke.toFixed(2)}%`,
      desc: 'Tasa de retorno exigida por los accionistas'
    },
    {
      title: 'WACC',
      value: `${wacc.toFixed(2)}%`,
      desc: 'Costo promedio ponderado de capital neto'
    },
    {
      title: 'Valor de Operaciones (EV)',
      value: `${formatCOP(ev)} MM`,
      desc: 'Suma de flujos descontados + Valor terminal'
    },
    {
      title: 'Valor del Patrimonio (Equity)',
      value: `${formatCOP(equityValue)} MM`,
      desc: 'Valor intrínseco neto (EV + Caja - Deuda)'
    }
  ];

  container.innerHTML = kpis.map((k) => `
    <div class="card">
      <div class="card__title">${k.title}</div>
      <div class="card__value">${k.value}</div>
      <div style="font-size:0.75rem; color:var(--color-text-muted); margin-top:0.35rem; line-height:1.25">${k.desc}</div>
    </div>
  `).join('');
}

function updateWaccDetails(E, D, wE, wD, kd, tax) {
  updateLabel('val-struct-e', `${formatCOP(E)} MM COP`);
  updateLabel('val-struct-d', `${formatCOP(D)} MM COP`);
  updateLabel('val-struct-weight-e', `${(wE * 100).toFixed(1)}%`);
  updateLabel('val-struct-weight-d', `${(wD * 100).toFixed(1)}%`);
  updateLabel('val-struct-kd-after', `${(kd * (1 - tax / 100)).toFixed(2)}%`);
}

function renderTable(fcl, df, pvFcl, tv, pvTv, ev, wacc) {
  const container = document.getElementById('valuation-table');
  if (!container) return;

  let tbodyHTML = '';
  // Año 0 (Base Histórica)
  tbodyHTML += `
    <tr>
      <td style="text-align:left; font-weight:600">Año 0 (Base Histórica)</td>
      <td>—</td>
      <td style="font-weight:600; color:var(--color-primary-light)">${formatCOP(fcl[0])} MM COP</td>
      <td>1.0000</td>
      <td style="font-weight:600">${formatCOP(pvFcl[0])} MM COP</td>
    </tr>
  `;

  // Años 1 a 5
  for (let t = 1; t <= 5; t++) {
    tbodyHTML += `
      <tr>
        <td style="text-align:left">Año ${t} (Proyectado)</td>
        <td>+${((fcl[t] / fcl[t - 1] - 1) * 100).toFixed(1)}%</td>
        <td style="color:var(--color-primary-light)">${formatCOP(fcl[t])} MM COP</td>
        <td>${df[t].toFixed(4)}</td>
        <td>${formatCOP(pvFcl[t])} MM COP</td>
      </tr>
    `;
  }

  // Fila del Valor Terminal (TV)
  tbodyHTML += `
    <tr style="border-top: 2px solid var(--color-border)">
      <td style="text-align:left; font-weight:600; color:var(--color-accent)">Valor Terminal (TV)</td>
      <td>—</td>
      <td style="font-weight:600; color:var(--color-accent)">${formatCOP(tv)} MM COP</td>
      <td>${df[5].toFixed(4)}</td>
      <td style="font-weight:600; color:var(--color-accent)">${formatCOP(pvTv)} MM COP</td>
    </tr>
  `;

  // Fila Resumen Valor de Operaciones (Enterprise Value)
  tbodyHTML += `
    <tr class="highlight-row">
      <td style="text-align:left; font-weight:700">Valor de las Operaciones (EV)</td>
      <td colspan="3" style="text-align:left; font-size:0.75rem; color:var(--color-text-muted)">
        Suma PV(Flujos 1-5) + PV(Valor Terminal) descontados al WACC de ${(wacc).toFixed(2)}%
      </td>
      <td style="font-weight:700; color:var(--color-positive)">${formatCOP(ev)} MM COP</td>
    </tr>
  `;

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th style="text-align:left">Período</th>
          <th>Crecimiento</th>
          <th>Flujo Nominal (FCL)</th>
          <th>Factor de Descuento</th>
          <th>Valor Presente (PV)</th>
        </tr>
      </thead>
      <tbody>
        ${tbodyHTML}
      </tbody>
    </table>
  `;
}

function renderFormulas(rf, beta, prm, crp, ke, fcl5, gterm, wacc, tv) {
  const capmStep = document.getElementById('formula-capm-step');
  const tvStep = document.getElementById('formula-tv-step');

  if (capmStep) {
    capmStep.innerHTML = `Ke = ${rf.toFixed(2)}% + (${beta.toFixed(1)} &times; ${prm.toFixed(2)}%) + ${crp.toFixed(2)}% = ${ke.toFixed(2)}%`;
  }

  if (tvStep) {
    const fcl5M = toMillions(fcl5).toFixed(1);
    const tvM = toMillions(tv).toFixed(1);
    tvStep.innerHTML = `TV_5 = (${fcl5M} MM &times; (1 + ${gterm.toFixed(1)}%)) / (${wacc.toFixed(2)}% - ${gterm.toFixed(1)}%) = ${tvM} MM`;
  }
}

function renderChartValuation(fcl, pvFcl) {
  const canvasId = 'chart-valuation';
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const labels = ['Año 1', 'Año 2', 'Año 3', 'Año 4', 'Año 5'];
  const nominals = fcl.slice(1).map(toMillions);
  const discounted = pvFcl.slice(1).map(toMillions);

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Flujo Nominal (FCL)',
          data: nominals,
          backgroundColor: COLORS.accent,
          borderColor: COLORS.accent,
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Flujo Descontado (PV)',
          data: discounted,
          backgroundColor: COLORS.primary,
          borderColor: COLORS.primary,
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: mergeOptions({
      plugins: {
        legend: { display: true, position: 'bottom' }
      },
      scales: {
        y: {
          title: { display: true, text: 'Millones COP' }
        }
      }
    })
  });

  registerChart(canvasId, chart);
}

export function renderValuation(data, year) {
  currentIncomeStatement = data.getIncomeStatement(year);
  currentBalanceSheet = data.getBalanceSheet(year);
  currentCashFlow = data.getCashFlow(year);

  // Inicializar manejadores de eventos si no se han configurado aún
  setupValuationListeners();

  // Calcular y actualizar toda la interfaz
  updateValuation();
}
