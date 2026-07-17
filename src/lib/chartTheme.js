// Categorical palette + chart chrome tokens from the project's dataviz skill
// reference palette (light mode). Assign categorical colors in this fixed
// order — never cycle/regenerate hues.
export const categorical = [
  '#2a78d6', // blue
  '#008300', // green
  '#e87ba4', // magenta
  '#eda100', // yellow
  '#1baf7a', // aqua
  '#eb6834', // orange
  '#4a3aa7', // violet
  '#e34948', // red
]

export const chrome = {
  surface: '#fcfcfb',
  textPrimary: '#0b0b0b',
  textSecondary: '#52514e',
  muted: '#898781',
  gridline: '#e1e0d9',
  baseline: '#c3c2b7',
}

export const statusGood = '#0ca30c'
export const statusCritical = '#d03b3b'

export const baseChartOptions = {
  textStyle: { fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  color: categorical,
  tooltip: {
    trigger: 'axis',
    backgroundColor: chrome.surface,
    borderColor: chrome.gridline,
    textStyle: { color: chrome.textPrimary },
  },
  grid: { left: 8, right: 16, top: 32, bottom: 8, containLabel: true },
}
