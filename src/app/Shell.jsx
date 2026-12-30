import { useEffect, useState } from 'react'
import { Star, CandlestickChart, Compass, Radar, Menu } from 'lucide-react'
import App from './App.jsx'

const TABS = [['watchlist', 'Watchlist', Star], ['grafik', 'Grafik', CandlestickChart], ['kompas', 'Kompas', Compass], ['radar', 'Radar', Radar], ['menu', 'Menu', Menu]]
const THEMES = [['dark', 'Gelap'], ['light', 'Terang'], ['system', 'Ikuti sistem']]
const PAGES = {
  kompas: ['IHSG, IDX30, LQ45, IDX80', 'Top gainers dan losers', 'Saham teraktif', 'Sektor dan market breadth', 'Berita', 'Kalender korporasi', 'Broker'],
  radar: ['Lonjakan volume', 'Breakout', 'Akumulasi', 'Golden cross', 'Reversal', 'ARA watch', 'Saham tidur bangun', 'Aktivitas tidak biasa'],
  menu: ['Pengaturan chart', 'Notifikasi', 'Pengaturan watchlist', 'Sumber data', 'Tentang StockWhisper'],
}

const readTheme = () => { try { return JSON.parse(localStorage.getItem('sw-theme')) || 'dark' } catch { return 'dark' } }
const system = matchMedia('(prefers-color-scheme: light)')

export default function Shell() {
  const [tab, setTab] = useState('grafik')
  const [pref, setPref] = useState(readTheme)
  const [light, setLight] = useState(system.matches)
  const theme = pref === 'system' ? (light ? 'light' : 'dark') : pref

  useEffect(() => {
    const change = e => setLight(e.matches)
    system.addEventListener('change', change)
    return () => system.removeEventListener('change', change)
  }, [])
  // dipasang saat render supaya sudah aktif sebelum effect di App membaca warnanya
  document.documentElement.dataset.theme = theme
  useEffect(() => { try { localStorage.setItem('sw-theme', JSON.stringify(pref)) } catch {} }, [pref])

  const page = PAGES[tab]
  return (
    <div className="shell">
      <div className="stage">
        <div className={'view' + (page ? ' covered' : '')}>
          <App theme={theme} tab={tab} onChart={() => setTab('grafik')} />
        </div>
        {page && <section className="page" key={tab}>
          <h1>{TABS.find(t => t[0] === tab)[1]}</h1>
          {tab === 'menu' && <fieldset>
            <legend>Tema</legend>
            {THEMES.map(([id, name]) => <label key={id}>
              <input type="radio" name="theme" checked={pref === id} onChange={() => setPref(id)} />{name}
            </label>)}
          </fieldset>}
          <ul>{page.map(name => <li key={name}>{name}<small>Menunggu data</small></li>)}</ul>
        </section>}
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([id, name, Icon]) =>
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={21} />{name}</button>)}
      </div>
    </div>
  )
}
