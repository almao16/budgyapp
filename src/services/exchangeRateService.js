const RATES_URL = {
  bcv: 'https://ve.dolarapi.com/v1/dolares/oficial',
  binance: 'https://ve.dolarapi.com/v1/dolares/paralelo',
}

const CACHE_TTL_MS = 5 * 60 * 1000

let cache = null

async function fetchRate(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`No se pudo obtener la tasa de cambio (${res.status})`)
  const data = await res.json()
  return data.promedio
}

export async function getRates() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache
  }

  const [bcv, binance] = await Promise.all([fetchRate(RATES_URL.bcv), fetchRate(RATES_URL.binance)])

  cache = { bcv, binance, fetchedAt: Date.now() }
  return cache
}
