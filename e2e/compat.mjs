import { mkdirSync } from 'node:fs'
const { chromium } = await import('playwright')
mkdirSync('e2e/out', { recursive: true })
const b = await chromium.launch(), p = await b.newPage(), errors = []
p.on('pageerror', e => errors.push(e.message))
let failed = 0
const check = (name, ok) => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name) }
const js = code => p.evaluate(code)
const click = async (x, y) => { await p.mouse.move(x, y, { steps: 5 }); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(350) }
await p.goto('http://localhost:4174/e2e/compat.html')
await p.waitForFunction(() => window.a, null, { timeout: 20000 })
await p.waitForTimeout(600)
check('import + constructor', true)
await js(() => a.setTool('trend-line')); await click(150, 200); await click(350, 150)
check('setTool + create trend-line', await js(() => a.manager.drawings().length === 1))
check('event change', await js(() => changes > 0))
await js(() => { a.setTool(null); a.manager.select([]) }); await click(250, 175)
check('select', await js(() => a.manager.selection().length === 1))
const before = await js(() => JSON.stringify(a.manager.drawings()[0]?.points))
await p.mouse.move(350, 150); await p.mouse.down(); await p.mouse.move(430, 90, { steps: 10 }); await p.mouse.up()
check('edit anchor', before !== await js(() => JSON.stringify(a.manager.drawings()[0]?.points)))
check('exportJSON/importJSON', await js(() => { const x = a.dump(), j = a.manager.exportJSON(); a.manager.clear(); a.manager.importJSON(j); return a.dump() === x }))
check('load(dump)', await js(() => { const x = a.dump(); a.manager.clear(); a.load(x); return a.dump() === x }))
for (const [kind, clicks] of [['horizontal-line', [[200, 100]]], ['rectangle', [[100, 250], [200, 320]]], ['fib-retracement', [[300, 320], [450, 220]]]]) {
  const n = await js(() => a.manager.drawings().length)
  await p.evaluate(k => a.setTool(k), kind)
  for (const [x, y] of clicks) await click(x, y)
  check('create ' + kind, await js(() => a.manager.drawings().length) === n + 1)
}
await p.screenshot({ path: 'e2e/out/compat.png' })
await js(() => a.destroy()); await click(250, 175)
check('destroy tanpa error', !errors.length)
if (errors.length) console.log(errors)
await b.close()
process.exit(failed ? 1 : 0)
