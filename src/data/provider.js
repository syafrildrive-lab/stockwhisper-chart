import { dayKey } from '../chart/time.js'
export const TF = { '5m':'5m', '15m':'15m', '30m':'30m', '1H':'60m', '1D':'1d', '1W':'1wk', '1M':'1mo' }
export function normalize(rows, daily) {
  const map = new Map()
  for (const b of rows) {
    const ok = [b.time, b.open, b.high, b.low, b.close].every(v => Number.isFinite(v) && v > 0)
    if (ok && b.high >= Math.max(b.open, b.close) && b.low <= Math.min(b.open, b.close))
      map.set(daily ? dayKey(b.time) : b.time, { ...b, volume: Number(b.volume) || 0 })
  }
  return [...map.values()].sort((a, b) => a.time - b.time)
}
const cache = new Map()
export function load(symbol, tf, short = false) {
  const full = `${symbol}|${tf}`, key = short ? full + '|short' : full
  const ttl = ['1D', '1W', '1M'].includes(tf) ? 300000 : 60000
  const hit = [cache.get(full), cache.get(key)].find(h => h && Date.now() - h.at < ttl)
  if (hit) return hit.promise
  const promise = fetch(`/api/ohlcv?symbol=${symbol}&interval=${TF[tf]}${short ? '&short=1' : ''}`, { signal: AbortSignal.timeout(12000) }).catch(() => { throw new Error('Jaringan bermasalah atau terlalu lama') }).then(async r => {
    const j = await r.json().catch(() => ({}))
    if (!r.ok || !j.bars) throw new Error(j.error || 'Gagal memuat data')
    const bars = normalize(j.bars, ['1D', '1W', '1M'].includes(tf))
    if (!bars.length) throw new Error('Data kosong untuk kode ini')
    return { bars, at: Date.now() }
  })
  cache.set(key, { at: Date.now(), promise })
  promise.catch(() => cache.delete(key))
  return promise
}
// CSV: kolom dikenali dari nama header (date/time, open, high, low, close, volume)
export function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const sep = lines[0].includes(';') ? ';' : ','
  const split = l => l.split(sep).map(v => v.replace(/"/g, '').trim())
  const head = split(lines[0].toLowerCase())
  const col = n => head.indexOf(n)
  const d = Math.max(col('date'), col('time'), col('datetime'))
  const keys = ['open', 'high', 'low', 'close']
  if (d < 0 || keys.some(k => col(k) < 0)) return []
  return normalize(lines.slice(1).map(l => {
    const c = split(l)
    let t = c[d] || ''
    if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d)?$/.test(t)) t = t.replace(' ', 'T') + '+07:00'
    const bar = { time: Date.parse(t) / 1000, volume: +c[col('volume')] || 0 }
    keys.forEach(k => bar[k] = +c[col(k)])
    return bar
  }))
}
