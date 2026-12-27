const f = o => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...o })
const day = f({ day: '2-digit', month: 'short', year: 'numeric' })
const clock = f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const ticks = [f({ year: 'numeric' }), f({ month: 'short' }), f({ day: 'numeric', month: 'short' }), clock, clock]
export const dayKey = t => day.format(t * 1000)
export const fmtClock = t => clock.format(t * 1000)
export const fmtFull = (t, intraday) => intraday ? `${dayKey(t)} ${fmtClock(t)} WIB` : dayKey(t)
export const fmtTick = (t, type) => ticks[type].format(t * 1000)
