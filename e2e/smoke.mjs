// Uji asap: harga di sini data uji buatan, bukan harga pasar.
import { mkdirSync } from 'node:fs'
const { chromium } = await import(process.env.PW || 'playwright')
const bars = Array.from({ length: 200 }, (_, i) => ({ time: 1750000000 + i * 86400, open: 100 + i % 9, high: 112 + i % 9, low: 95 + i % 9, close: 105 + i % 7, volume: 1000 + i }))
const csv = 'Date,Open,High,Low,Close,Adj Close,Volume\n2026-01-02,10,12,9,11,11,500\n2026-01-05,11,13,10,12,12,600\n'
const sizes = [[320, 640], [360, 800], [599, 900], [600, 960], [768, 1024], [1024, 768], [800, 360], [1366, 768]]
mkdirSync('e2e/out', { recursive: true })
const browser = await chromium.launch()
let failed = 0
for (const [width, height] of sizes) {
  const p = await browser.newPage({ viewport: { width, height } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.route('**/api/**', r => r.fulfill({ json: { bars } }))
  await p.goto(process.env.BASE_URL || 'http://localhost:4173/')
  await p.waitForTimeout(600)
  const layout = async label => {
    await p.waitForTimeout(250)
    const bad = await p.evaluate(() => {
      const box = e => e.getBoundingClientRect(), chart = box(document.querySelector('.canvas')), inner = box(document.querySelector('.canvas').firstElementChild), head = document.querySelector('header')
      return [head.scrollWidth > head.clientWidth && 'header meluap', document.documentElement.scrollWidth > innerWidth && 'halaman meluap', (Math.abs(chart.width - inner.width) > 2 || Math.abs(chart.height - inner.height) > 2) && 'ukuran chart salah', chart.height < 150 && 'chart terlalu pendek'].filter(Boolean)
    })
    errors.push(...bad.map(b => `${label}: ${b}`))
  }
  await p.addStyleTag({ content: 'body::after{content:"TEST DATA";position:fixed;top:45%;left:40%;color:#ff0;z-index:99;pointer-events:none}' })
  const rendered = await p.evaluate(() => !!document.querySelector('.canvas .tv-lightweight-charts') && [...document.querySelectorAll('.canvas canvas')].some(c => {
    const d = c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    for (let i = 0; d && i < d.length; i += 4) if (d[i] === 38 && d[i + 1] === 166 && d[i + 2] === 154 && d[i + 3] === 255) return true
    return false
  }))
  if (!rendered) errors.push('candle tidak dirender library asli')
  for (const t of ['5m', '15m', '30m', '1H', '1W', '1M', '1D']) { await p.selectOption('[aria-label=Timeframe]', t); await layout(t) }
  await p.click('[aria-label="Layar penuh"]')
  await p.waitForTimeout(250)
  if (!await p.evaluate(() => !!document.fullscreenElement)) errors.push('fullscreen gagal')
  await p.evaluate(() => document.exitFullscreen())
  await p.goto((process.env.BASE_URL || 'http://localhost:4173/') + '?symbol=BBRI&tf=1W')
  if (await p.inputValue('[aria-label="Kode saham"]') !== 'BBRI' || await p.inputValue('[aria-label=Timeframe]') !== '1W') errors.push('deep link gagal')
  await layout('awal')
  await p.click('[aria-label=Watchlist]'); await layout('sidebar')
  await p.click('[aria-label=Watchlist]')
  for (const t of ['Candle', 'Hollow', 'Bar', 'Line', 'Area', 'Baseline', 'Heikin Ashi']) { await p.selectOption('[aria-label="Tipe chart"]', t); await layout(t) }
  await p.setViewportSize({ width: height, height: width }); await layout('rotasi')
  await p.setViewportSize({ width, height }); await layout('rotasi balik')
  await p.setInputFiles('input[type=file]', { name: 'uji.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await p.waitForTimeout(250)
  const text = await p.evaluate(() => document.querySelector('footer').textContent + '|' + document.querySelector('.legend')?.textContent)
  if (!/CSV: uji\.csv.*C 12V 600/.test(text)) errors.push('CSV: ' + text)
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('[aria-label=Screenshot]')])
  if (file?.suggestedFilename() !== 'uji.png') errors.push('screenshot gagal')
  await p.screenshot({ path: `e2e/out/${width}x${height}.png` })
  console.log(`${width}x${height}`, errors.length ? 'GAGAL ' + errors.join('; ') : 'lolos')
  failed += errors.length
  await p.close()
}
for (const [name, reply, expect] of [
  ['kosong', { json: { bars: [] } }, /Data kosong/],
  ['429', { status: 429, json: { error: 'Sumber data membatasi permintaan' } }, /membatasi/],
  ['satu candle', { json: { bars: bars.slice(0, 1) } }, /Yahoo Finance/],
]) {
  const p = await browser.newPage(), errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.route('**/api/**', r => r.fulfill(reply))
  await p.goto(process.env.BASE_URL || 'http://localhost:4173/')
  await p.waitForTimeout(600)
  const ok = expect.test(await p.textContent('footer')) && !errors.length
  console.log(name, ok ? 'lolos' : 'GAGAL ' + errors.join('; '))
  if (!ok) failed++
  await p.close()
}
await browser.close()
process.exit(failed ? 1 : 0)
