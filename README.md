# StockWhisper Chart (Tahap 1–2)
## Jalankan
    npm install
    npx vercel dev     # chart + /api/ohlcv
`npm run dev` hanya menjalankan frontend (tanpa data Yahoo; pakai impor CSV).
## Deploy dari HP
1. Ekstrak ZIP, unggah isinya ke repo GitHub baru (mis. lewat Termux: git init, add, commit, push).
2. vercel.com > Add New Project > impor repo > preset Vite > Deploy.
3. Settings > Domains > chart.stockwhisper.id, lalu atur DNS sesuai petunjuk Vercel.
## Catatan
- Data: endpoint Yahoo tidak resmi; bisa dibatasi atau berubah. Cek ketentuannya. Bukan realtime.
- Chart: TradingView Lightweight Charts™, Apache-2.0, Copyright TradingView, Inc. https://www.tradingview.com/ — biarkan logo atribusi aktif.
