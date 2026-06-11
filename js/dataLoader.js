const JSON_PATH = './data/ADMINISTRACION_E_INVERSIONES_COMERCIALES_890304297.json';
const TRM_PATH = './data/TRM_Historico_5Y.csv';

let cache = null;
let trmCache = null;

function sortByYear(arr) {
  return [...arr].sort((a, b) => a.anio - b.anio);
}

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(',');
    const row = {};
    headers.forEach((h, i) => { row[h] = values[i]?.trim(); });
    return row;
  });
}

function parseTRM(csvRows) {
  return csvRows
    .map((row) => {
      const fecha = row['Fecha'];
      const trm = parseFloat(row['TRM (COP)']);
      if (!fecha || isNaN(trm)) return null;
      return { date: new Date(fecha + 'T00:00:00'), value: trm };
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date);
}

function movingAverage(data, window = 30) {
  return data.map((_, i) => {
    const start = Math.max(0, i - window + 1);
    const slice = data.slice(start, i + 1);
    const avg = slice.reduce((s, d) => s + d.value, 0) / slice.length;
    return { date: data[i].date, value: avg };
  });
}

function buildAPI(raw, trmData) {
  const income = sortByYear(raw.financials.estado_resultados);
  const balance = sortByYear(raw.financials.estado_situacion_financiera);
  const cashflow = sortByYear(raw.financials.estado_flujo_efectivo);
  const indicators = sortByYear(raw.indicators);

  const years = income
    .map((r) => r.anio)
    .filter((y) => y >= 2020 && y <= 2024);

  const cashflowYears = cashflow.map((r) => r.anio);
  const benchmarkYears = raw.benchmark.years.filter((y) => y >= 2022);

  return {
    company: raw.company,
    generatedAt: raw.generated_at,
    source: raw.source,
    years,
    cashflowYears,
    benchmarkYears,

    getIncomeStatement(year) {
      return income.find((r) => r.anio === year) ?? null;
    },

    getBalanceSheet(year) {
      return balance.find((r) => r.anio === year) ?? null;
    },

    getCashFlow(year) {
      return cashflow.find((r) => r.anio === year) ?? null;
    },

    getIndicators(year) {
      return indicators.find((r) => r.anio === year) ?? null;
    },

    getAllIncome() { return income.filter((r) => years.includes(r.anio)); },
    getAllBalance() { return balance.filter((r) => years.includes(r.anio)); },
    getAllCashFlow() { return cashflow; },
    getAllIndicators() { return indicators.filter((r) => years.includes(r.anio)); },

    getBenchmark(year, level = 'clase') {
      const stats = raw.benchmark.peer_stats[String(year)];
      if (!stats) return null;
      return stats.find((s) => s.nivel === level) ?? null;
    },

    getTopPeers() {
      return raw.benchmark.top_peers_clase ?? [];
    },

    getCompanyMetrics(year) {
      const inc = income.find((r) => r.anio === year);
      const bal = balance.find((r) => r.anio === year);
      const ind = indicators.find((r) => r.anio === year);
      if (!inc || !bal || !ind) return null;
      return {
        ingresos: inc.ingresos_operacionales,
        activos: bal.total_activos,
        margen_operacional: ind.margen_operacional,
        margen_neto: ind.margen_neto,
        roa: ind.roa,
        roe: ind.roe,
        endeudamiento: ind.endeudamiento,
      };
    },

    getTRM({ from, to, movingAvg = false, window = 30 } = {}) {
      let filtered = trmData;
      if (from) filtered = filtered.filter((d) => d.date >= from);
      if (to) filtered = filtered.filter((d) => d.date <= to);

      const result = { series: filtered };
      if (movingAvg && filtered.length > 0) {
        result.movingAvg = movingAverage(filtered, window);
      }
      return result;
    },

    getTRMRange() {
      if (!trmData.length) return { min: null, max: null };
      return {
        min: trmData[0].date,
        max: trmData[trmData.length - 1].date,
      };
    },
  };
}

export async function loadData() {
  if (cache) return cache;

  const [jsonRes, trmRes] = await Promise.all([
    fetch(JSON_PATH),
    fetch(TRM_PATH),
  ]);

  if (!jsonRes.ok) throw new Error(`Error cargando JSON: ${jsonRes.status}`);
  if (!trmRes.ok) throw new Error(`Error cargando TRM CSV: ${trmRes.status}`);

  const raw = await jsonRes.json();
  const trmText = await trmRes.text();
  trmCache = parseTRM(parseCSV(trmText));
  cache = buildAPI(raw, trmCache);
  return cache;
}
