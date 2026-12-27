// Satu record per drawing: workspace + symbol + timeframe + id. Koordinat = waktu dan harga.
const STORE = 'drawings'
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('stockwhisper', 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: ['workspace', 'symbol', 'tf', 'id'] })
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})
async function run(mode, fn) {
  const db = await open()
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode)
      const out = fn(t.objectStore(STORE))
      t.oncomplete = () => res(out?.result)
      t.onerror = t.onabort = () => rej(t.error)
    })
  } finally { db.close() }
}
const range = (w, s, tf) => IDBKeyRange.bound([w, s, tf], [w, s, tf, []])
export async function saveDrawings(workspace, symbol, tf, json) {
  const list = JSON.parse(json)
  if (!Array.isArray(list)) throw new Error('Format exportJSON tidak dikenali')
  await run('readwrite', store => {
    store.delete(range(workspace, symbol, tf))
    list.forEach((drawing, order) => store.put({ workspace, symbol, tf, id: drawing.id, order, drawing }))
  })
}
export async function loadDrawings(workspace, symbol, tf) {
  const rows = await run('readonly', s => s.getAll(range(workspace, symbol, tf)))
  return JSON.stringify(rows.sort((a, b) => a.order - b.order).map(r => r.drawing))
}
export const deleteDrawing = (workspace, symbol, tf, id) => run('readwrite', s => s.delete([workspace, symbol, tf, id]))
