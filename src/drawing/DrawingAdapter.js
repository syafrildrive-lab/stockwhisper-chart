// Belum dipasang di aplikasi. Mengikuti README v0.2+; belum diuji dengan library asli.
// DrawingManager disuntikkan agar aplikasi tidak bergantung pada paket sebelum lolos uji.
// Penting: panggil destroy() lalu buat ulang saat series diganti (ganti tipe chart).
export function createDrawingAdapter(DrawingManager, chart, series, { onChange } = {}) {
  const manager = new DrawingManager(chart, series, { touchHitTolerance: 22 })
  const dump = () => JSON.stringify(manager.drawings())
  const off = onChange && manager.on('change', () => onChange(dump()))
  return {
    setTool: kind => manager.setTool(kind),
    load: json => manager.importJSON(json || '[]'),
    dump,
    manager,
    destroy: () => { off?.(); manager.destroy() },
  }
}
