export function toMillions(value) {
  if (value == null || isNaN(value)) return 0;
  return value / 1_000_000;
}

export function formatCOP(value, inMillions = true) {
  if (value == null || isNaN(value)) return '—';
  const num = inMillions ? toMillions(value) : value;
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatCOPFull(value) {
  if (value == null || isNaN(value)) return '—';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value, decimals = 1) {
  if (value == null || isNaN(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

export function formatRatio(value, suffix = 'x', decimals = 2) {
  if (value == null || isNaN(value)) return '—';
  return `${value.toFixed(decimals)}${suffix}`;
}

export function formatDays(value) {
  if (value == null || isNaN(value)) return '—';
  return `${Math.round(value)}d`;
}

export function formatDate(date) {
  if (!date) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function getDeltaColor(current, previous) {
  if (previous == null || current == null) return 'neutral';
  if (current > previous) return 'positive';
  if (current < previous) return 'negative';
  return 'neutral';
}

export function calcDelta(current, previous) {
  if (previous == null || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function getPercentilePosition(value, p25, p75) {
  if (value == null) return { label: '—', class: 'mid' };
  if (value > p75) return { label: '>P75', class: 'above' };
  if (value < p25) return { label: '<P25', class: 'below' };
  return { label: 'P25–P75', class: 'mid' };
}

export function getSemaphore(metric, value) {
  const rules = {
    razon_corriente: (v) => v >= 1.5 ? 'green' : v >= 1 ? 'yellow' : 'red',
    prueba_acida: (v) => v >= 1 ? 'green' : v >= 0.7 ? 'yellow' : 'red',
    prueba_defensiva: (v) => v >= 10 ? 'green' : v >= 5 ? 'yellow' : 'red',
    solidez: (v) => v >= 1.5 ? 'green' : v >= 1 ? 'yellow' : 'red',
    endeudamiento: (v) => v <= 50 ? 'green' : v <= 70 ? 'yellow' : 'red',
    cobertura_intereses: (v) => v >= 3 ? 'green' : v >= 1.5 ? 'yellow' : 'red',
    margen_neto: (v) => v >= 10 ? 'green' : v >= 5 ? 'yellow' : 'red',
    roe: (v) => v >= 10 ? 'green' : v >= 5 ? 'yellow' : 'red',
    roa: (v) => v >= 3 ? 'green' : v >= 1 ? 'yellow' : 'red',
  };
  const fn = rules[metric];
  return fn ? fn(value) : 'yellow';
}

export function benchmarkToPercent(value, isRatio = true) {
  if (value == null) return null;
  return isRatio ? value * 100 : value;
}
