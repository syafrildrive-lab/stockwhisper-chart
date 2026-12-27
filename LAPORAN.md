# Laporan audit lanjutan (27 Des 2026)
| Tahap | Status |
|---|---|
| Install | GAGAL di lingkungan pembuat (ENOTFOUND registry.npmjs.org) |
| package-lock.json | BELUM ADA |
| Build | GAGAL (vite: not found) |
| Browser smoke test (library asli) | BELUM DIJALANKAN |
| Drawing compatibility 0.12.2 | BELUM DIJALANKAN |
| Drawing storage (Chromium asli, reload) | LOLOS 7/7 |
| Screenshot | BELUM ADA (dihasilkan CI) |

## Urutan
1. Buat lockfile: di Termux `pkg install nodejs-lts` lalu `npm install --package-lock-only`; atau Actions > buat-lockfile > Run, unduh artifact. Commit package-lock.json sendiri.
2. Workflow `ci` (contents: read) memakai npm ci: install, build, smoke (+storage), compat. Gagal satu = workflow merah. Tanpa lockfile, install gagal.

## File berubah
.github/workflows/{build,lockfile}.yml, package.json, src/drawing/{DrawingAdapter,DrawingStorage}.js, e2e/{smoke.mjs,compat.mjs,compat.html,storage.mjs,storage.html}, LAPORAN.md
## Dipertahankan (kode aplikasi tidak diubah)
Candlestick, 7 tipe chart, 7 timeframe, watchlist, CSV, screenshot, fullscreen, deep link, layout responsif, API OHLCV.
## Catatan drawing engine
API diambil dari README; source package dan CHANGELOG setelah 0.6.3 belum berhasil dibaca. Adapter kini menyimpan manager.drawings(), tidak bergantung pada bentuk exportJSON. Koordinat klik dan nama kind horizontal-line/rectangle di compat.mjs belum terverifikasi.
Empat tools (Trendline, Horizontal Line, Rectangle, Fib Retracement) belum dibuat sampai compat lolos.
