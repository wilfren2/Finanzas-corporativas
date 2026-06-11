export const COLORS = {
  primary: '#00f0ff',
  accent: '#a855f7',
  secondary: '#8ba4c4',
  positive: '#00ff9d',
  negative: '#ff4d6d',
  warning: '#ffb020',
  purple: '#c084fc',
  teal: '#2dd4bf',
  orange: '#fb923c',
  pink: '#f472b6',
};

export const PALETTE = [
  COLORS.primary,
  COLORS.accent,
  COLORS.positive,
  COLORS.warning,
  COLORS.pink,
  COLORS.teal,
  COLORS.orange,
  COLORS.negative,
];

const chartInstances = new Map();

export const CHART_THEME = {
  text: '#8ba4c4',
  textBright: '#e8f4ff',
  grid: 'rgba(0, 240, 255, 0.08)',
  gridBright: 'rgba(0, 240, 255, 0.15)',
  tooltipBg: 'rgba(8, 12, 32, 0.92)',
  tooltipBorder: 'rgba(0, 240, 255, 0.3)',
};

export function destroyChart(id) {
  const chart = chartInstances.get(id);
  if (chart) {
    chart.destroy();
    chartInstances.delete(id);
  }
}

export function registerChart(id, chart) {
  destroyChart(id);
  chartInstances.set(id, chart);
}

export const defaultOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        padding: 16,
        usePointStyle: true,
        font: { size: 11, family: "'Exo 2', sans-serif" },
        color: CHART_THEME.text,
      },
    },
    tooltip: {
      backgroundColor: CHART_THEME.tooltipBg,
      borderColor: CHART_THEME.tooltipBorder,
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      titleColor: CHART_THEME.textBright,
      bodyColor: CHART_THEME.text,
      titleFont: { family: "'Orbitron', sans-serif", size: 11 },
      bodyFont: { family: "'Exo 2', sans-serif", size: 12 },
    },
  },
};

export const defaultScales = {
  x: {
    ticks: { color: CHART_THEME.text, font: { size: 10 } },
    grid: { color: CHART_THEME.grid },
    border: { color: CHART_THEME.gridBright },
  },
  y: {
    ticks: { color: CHART_THEME.text, font: { size: 10 } },
    grid: { color: CHART_THEME.grid },
    border: { color: CHART_THEME.gridBright },
  },
};

export function getChart(id) {
  return chartInstances.get(id);
}

export function mergeOptions(overrides = {}) {
  const overrideScales = overrides.scales ?? {};
  const isRadial = 'r' in overrideScales;

  let scales;
  if (isRadial) {
    scales = {
      r: {
        ticks: { color: CHART_THEME.text, backdropColor: 'transparent' },
        grid: { color: CHART_THEME.grid },
        angleLines: { color: CHART_THEME.grid },
        pointLabels: { color: CHART_THEME.textBright, font: { size: 10 } },
        ...overrideScales.r,
      },
    };
  } else if (Object.keys(overrideScales).length > 0) {
    scales = {
      x: { ...defaultScales.x, ...(overrideScales.x ?? {}) },
      y: { ...defaultScales.y, ...(overrideScales.y ?? {}) },
    };
  } else {
    scales = { ...defaultScales };
  }

  const plugins = {
    ...defaultOptions.plugins,
    ...(overrides.plugins ?? {}),
  };

  if (plugins.title) {
    plugins.title = {
      color: CHART_THEME.textBright,
      font: { family: "'Orbitron', sans-serif", size: 12 },
      ...plugins.title,
    };
  }

  if (plugins.legend?.labels) {
    plugins.legend.labels = {
      ...defaultOptions.plugins.legend.labels,
      ...plugins.legend.labels,
    };
  }

  return {
    ...defaultOptions,
    ...overrides,
    plugins,
    scales,
  };
}
