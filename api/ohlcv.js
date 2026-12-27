const RANGE = { '5m':'60d', '15m':'60d', '30m':'60d', '60m':'730d', '1d':'10y', '1wk':'max', '1mo':'max' }
export default async function handler(req, res) {
  const { symbol = '', interval = '1d' } = req.query
  if (!/^[A-Z0-9]{4,6}$/.test(symbol) || !Object.hasOwn(RANGE, interval)) return res.status(400).json({ error: 'Parameter tidak valid' })
  try {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}.JK?interval=${interval}&range=${req.query.short ? '5d' : RANGE[interval]}`, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(9000) })
    if (r.status === 429) return res.status(429).json({ error: 'Sumber data membatasi permintaan, coba lagi nanti' })
    const x = (await r.json()).chart?.result?.[0]
    if (!x?.timestamp) return res.status(404).json({ error: 'Data tidak tersedia' })
    const q = x.indicators.quote[0]
    res.setHeader('Cache-Control', 's-maxage=300')
    res.json({ bars: x.timestamp.map((t, i) => ({ time: t, open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume[i] })) })
  } catch { res.status(502).json({ error: 'Sumber data gagal dihubungi' }) }
}
