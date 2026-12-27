import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { load } from '../data/provider.js'

function Row({ s, onPick, onRemove }) {
  const [q, setQ] = useState('…')
  useEffect(() => {
    load(s, '1D', true).then(({ bars: d }) => {
      const [p, l] = d.slice(-2)
      setQ(l ? { last: l.close, pct: (l.close / p.close - 1) * 100 } : 'n/a')
    }).catch(() => setQ('n/a'))
  }, [s])
  return (
    <li>
      <button className="row" onClick={() => onPick(s)}>
        <b>{s}</b>
        {q.last ? <span className={q.pct >= 0 ? 'up' : 'down'}>{q.last.toLocaleString('id-ID')} ({q.pct.toFixed(2)}%)</span> : <span>{q}</span>}
      </button>
      <button aria-label={'Hapus ' + s} onClick={() => onRemove(s)}><X size={16} /></button>
    </li>
  )
}

export default function Watchlist({ list, setList, symbol, onPick }) {
  return (
    <aside className="side">
      <h2>Watchlist</h2>
      <button disabled={list.includes(symbol)} onClick={() => setList([...list, symbol])}>+ Tambah {symbol}</button>
      <ul>{list.map(s => <Row key={s} s={s} onPick={onPick} onRemove={x => setList(list.filter(y => y !== x))} />)}</ul>
    </aside>
  )
}
