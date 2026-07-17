function round2(value) {
  return Math.round(value * 100) / 100
}

export function toUsdFields({ currency, amount, rates }) {
  if (currency === 'USD') {
    return {
      currency: 'USD',
      amount,
      rate_bcv: null,
      rate_binance: null,
      amount_usd: amount,
    }
  }

  if (currency === 'VES') {
    if (!rates || !rates.bcv || !rates.binance) {
      throw new Error('Faltan las tasas de cambio para convertir el monto en bolívares')
    }
    return {
      currency: 'VES',
      amount,
      rate_bcv: rates.bcv,
      rate_binance: rates.binance,
      amount_usd: round2(amount / rates.binance),
    }
  }

  throw new Error(`Moneda no soportada: ${currency}`)
}

// Display helper for any row shaped like { currency, amount, amount_usd }
// (expenses, templates, debts, debt payments, savings movements).
export function formatAmount(row) {
  if (row.currency === 'VES') {
    const bs = Number(row.amount).toLocaleString('es-VE', { maximumFractionDigits: 2 })
    return `Bs ${bs} (≈ $${Number(row.amount_usd).toFixed(2)})`
  }
  return `$${Number(row.amount_usd).toFixed(2)}`
}
