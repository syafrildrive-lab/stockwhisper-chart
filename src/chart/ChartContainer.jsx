import { useEffect, useRef, useState } from 'react'
import { createChart, CandlestickSeries, BarSeries, LineSeries, AreaSeries, BaselineSeries, HistogramSeries } from 'lightweight-charts'
import { fmtFull, fmtTick } from './time.js'

export const TYPES = ['Candle', 'Hollow', 'Bar', 'Line', 'Area', 'Baseline', 'Heikin Ashi']
const UP = '#26A69A', DOWN = '#EF5350'

function shape(bars, type) {
  if (type === 'Heikin Ashi') {
    let prev
    return bars.map(b => {
      const close = (b.open + b.high + b.low + b.close) / 4
      const open = prev ? (prev.open + prev.close) / 2 : (b.open + b.close) / 2
      return (prev = { time: b.time, open, close, high: Math.max(b.high, open, close), low: Math.min(b.low, open, close) })
    })
  }
  if (type === 'Hollow') return bars.map((b, i) => {
    const c = b.close >= (bars[i - 1]?.close ?? b.open) ? UP : DOWN
    return { ...b, color: b.close > b.open ? 'transparent' : c, borderColor: c, wickColor: c }
  })
  if (['Line', 'Area', 'Baseline'].includes(type)) return bars.map(b => ({ time: b.time, value: b.close }))
  return bars
}

export default function ChartContainer({ bars, type, apiRef }) {
  const el = useRef(), chart = useRef(), shown = useRef(), main = useRef(), vol = useRef(), byTime = useRef(new Map())
  const [hover, setHover] = useState(null)

  useEffect(() => {
    const c = createChart(el.current, {
      autoSize: true,
      layout: { background: { color: '#131722' }, textColor: '#D1D4DC' },
      grid: { vertLines: { color: '#1E222D' }, horzLines: { color: '#1E222D' } },
      crosshair: { mode: 0 },
      timeScale: { timeVisible: true, borderColor: '#2A2E39' },
      rightPriceScale: { borderColor: '#2A2E39' },
    })
    c.timeScale().applyOptions({ tickMarkFormatter: fmtTick })
    vol.current = c.addSeries(HistogramSeries, { priceScaleId: '', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false })
    vol.current.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } })
    const move = p => setHover(byTime.current.get(p.time) || null)
    c.subscribeCrosshairMove(move)
    chart.current = apiRef.current = c
    return () => {
      c.unsubscribeCrosshairMove(move); c.remove()
      chart.current = apiRef.current = main.current = vol.current = null
    }
  }, [])

  useEffect(() => {
    const c = chart.current
    const Def = { Bar: BarSeries, Line: LineSeries, Area: AreaSeries, Baseline: BaselineSeries }[type] || CandlestickSeries
    const s = c.addSeries(Def, {
      upColor: UP, downColor: DOWN, borderVisible: type === 'Hollow', wickUpColor: UP, wickDownColor: DOWN,
      ...(type === 'Line' && { color: '#2962FF' }),
    })
    main.current = s
    return () => { if (chart.current === c) c.removeSeries(s) }
  }, [type])

  useEffect(() => {
    const c = chart.current
    if (type === 'Baseline' && bars[0]) main.current.applyOptions({ baseValue: { type: 'price', price: bars[0].close } })
    main.current.setData(shape(bars, type))
    vol.current.setData(bars.map(b => ({ time: b.time, value: b.volume, color: b.close >= b.open ? '#26A69A66' : '#EF535066' })))
    const intraday = bars.length > 1 && bars[1].time - bars[0].time < 72000
    c.applyOptions({ localization: { timeFormatter: t => fmtFull(t, intraday) } })
    byTime.current = new Map(bars.map(b => [b.time, b]))
    setHover(null)
    if (shown.current !== bars && bars.length) {
      c.timeScale().setVisibleLogicalRange({ from: bars.length - 120, to: bars.length + 4 })
      shown.current = bars
    }
  }, [bars, type])

  const b = hover || bars.at(-1)
  return (
    <div className="chart">
      <div ref={el} className="canvas" />
      {b && <div className="legend">
        {[['O', b.open], ['H', b.high], ['L', b.low], ['C', b.close], ['V', b.volume]].map(([k, v]) =>
          <span key={k}>{k} <b className={b.close >= b.open ? 'up' : 'down'}>{v.toLocaleString('id-ID')}</b></span>)}
      </div>}
    </div>
  )
}
