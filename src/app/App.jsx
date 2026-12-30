import { useEffect, useRef, useState } from 'react'
import { Camera, Maximize, List, Upload } from 'lucide-react'
import ChartContainer, { TYPES } from '../chart/ChartContainer.jsx'
import Watchlist from '../panels/Watchlist.jsx'
import { TF, load, parseCSV } from '../data/provider.js'
import { fmtClock } from '../chart/time.js'

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const url = new URLSearchParams(location.search)

export default function App({ theme, tab, onChart }) {
  const [symbol, setSymbol] = useState((url.get('symbol') || read('symbol', 'BBCA')).toUpperCase())
  const [tf, setTf] = useState(TF[url.get('tf')] ? url.get('tf') : read('tf', '1D'))
  const [type, setType] = useState(read('type', 'Candle'))
  const [list, setList] = useState(read('watch', ['BBCA', 'BBRI', 'TLKM']))
  const [open, setOpen] = useState(innerWidth >= 1200)
  const [data, setData] = useState({ bars: [], status: 'Memuat…' })
  const [input, setInput] = useState(symbol)
  const api = useRef(), seq = useRef(0)
  const [reload, setReload] = useState(0)

  useEffect(() => { write('symbol', symbol); write('tf', tf); write('type', type); write('watch', list) }, [symbol, tf, type, list])
  useEffect(() => {
    const id = ++seq.current
    setInput(symbol)
    history.replaceState(null, '', `?symbol=${symbol}&tf=${tf}`)
    setData({ bars: [], status: 'Memuat…' })
    load(symbol, tf).then(({ bars, at }) => id === seq.current && setData({ bars, status: `Yahoo Finance · tidak realtime · diambil ${fmtClock(at / 1000)} WIB` }))
      .catch(e => id === seq.current && setData({ bars: [], status: e.message }))
  }, [symbol, tf, reload])

  // warna chart mengikuti tema; data dan logika chart tidak disentuh
  useEffect(() => {
    const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
    const line = { borderColor: v('--line') }
    api.current?.applyOptions({
      layout: { background: { color: v('--bg') }, textColor: v('--text') },
      grid: { vertLines: { color: v('--grid') }, horzLines: { color: v('--grid') } },
      timeScale: line, rightPriceScale: line,
    })
  }, [theme])

  const shot = () => {
    const src = api.current.takeScreenshot()
    const c = document.createElement('canvas')
    c.width = src.width; c.height = src.height
    const g = c.getContext('2d'), k = Math.max(1, devicePixelRatio)
    g.drawImage(src, 0, 0)
    g.fillStyle = getComputedStyle(document.body).color; g.font = `${13 * k}px system-ui`
    g.fillText(`${data.csv || `${symbol} · ${tf}`} · ${type}`, 8 * k, 18 * k)
    c.toBlob(b => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b); a.download = `${data.csv?.replace(/\.csv$/i, '') || `${symbol}-${tf}`}.png`
      document.body.append(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    })
  }
  const root = document.documentElement
  const enter = root.requestFullscreen || root.webkitRequestFullscreen
  const full = () => {
    const out = document.exitFullscreen || document.webkitExitFullscreen
    const p = (document.fullscreenElement || document.webkitFullscreenElement) ? out.call(document) : enter.call(root)
    p?.catch(() => setData(d => ({ ...d, status: 'Layar penuh ditolak browser' })))
  }
  const csv = async e => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    const text = await f.text()
    const bars = parseCSV(text)
    const skipped = text.trim().split(/\r?\n/).length - 1 - bars.length
    if (!bars.length) return setData(d => ({ ...d, status: 'CSV tidak valid: perlu kolom date, open, high, low, close' }))
    seq.current++
    setData({ bars, csv: f.name, status: `CSV: ${f.name}${skipped > 0 ? ` (${skipped} baris tidak dipakai)` : ''}` })
  }

  return (
    <div className={'app' + (open ? ' open' : '') + (tab === 'watchlist' ? ' watch' : '')}>
      <header>
        <strong className="logo">SW</strong>
        <form onSubmit={e => { e.preventDefault(); const s = input.trim().toUpperCase(); if (s) { setSymbol(s); setReload(r => r + 1) }; document.activeElement.blur() }}>
          <input aria-label="Kode saham" value={input} list="recent" onChange={e => setInput(e.target.value)} />
          <datalist id="recent">{list.map(s => <option key={s} value={s} />)}</datalist>
        </form>
        <select aria-label="Timeframe" value={tf} onChange={e => setTf(e.target.value)}>{Object.keys(TF).map(t => <option key={t}>{t}</option>)}</select>
        <select aria-label="Tipe chart" value={type} onChange={e => setType(e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
        <nav>
          <button aria-label="Watchlist" onClick={() => setOpen(!open)}><List size={20} /></button>
          <label className="btn" aria-label="Impor CSV"><Upload size={20} /><input type="file" accept=".csv" hidden onChange={csv} /></label>
          <button aria-label="Screenshot" disabled={!data.bars.length} onClick={shot}><Camera size={20} /></button>
          {enter && <button aria-label="Layar penuh" onClick={full}><Maximize size={20} /></button>}
        </nav>
      </header>
      <main>
        <ChartContainer bars={data.bars} type={type} apiRef={api} />
        <footer>{data.csv ? 'Data file' : `${symbol} · ${tf}`} · {data.status}</footer>
      </main>
      {(open || tab === 'watchlist') && <Watchlist list={list} setList={setList} symbol={symbol} onPick={s => { setSymbol(s); if (innerWidth < 900) setOpen(false); onChart() }} />}
    </div>
  )
}
