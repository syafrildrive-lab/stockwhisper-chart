const ORIGIN = 'https://www.idx.co.id'
const STOCK_SUMMARY_URL = `${ORIGIN}/primary/TradingSummary/GetStockSummary`

const browserHeaders = {
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
  Referer: `${ORIGIN}/`,
  'Upgrade-Insecure-Requests': '1',
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36',
  'X-Requested-With': 'XMLHttpRequest'
}

function wait(delayMs) {
  return new Promise((resolve) => setTimeout(resolve, delayMs))
}

function lastTradingDayInt() {
  const targetDate = new Date()
  const dow = targetDate.getDay()
  if (dow === 6) targetDate.setDate(targetDate.getDate() - 1)
  else if (dow === 0) targetDate.setDate(targetDate.getDate() - 2)
  const year = targetDate.getFullYear()
  const month = String(targetDate.getMonth() + 1).padStart(2, '0')
  const day = String(targetDate.getDate()).padStart(2, '0')
  return parseInt(`${year}${month}${day}`, 10)
}

function extractSetCookie(response) {
  const setCookieHeaders = response.headers.getSetCookie?.() ?? []
  if (setCookieHeaders.length > 0) return setCookieHeaders
  const raw = response.headers.get('set-cookie')
  return raw ? [raw] : []
}

async function ensureSession() {
  const indexResponse = await fetch(`${ORIGIN}/id`, {
    headers: browserHeaders
  })
  const sessionCookie = extractSetCookie(indexResponse).join('; ')
  await wait(1000)
  indexResponse.body?.cancel?.()
  const validationResponse = await fetch(`${ORIGIN}/primary/home/GetIndexList`, {
    headers: {
      ...browserHeaders,
      ...(sessionCookie ? { Cookie: sessionCookie } : {})
    }
  })
  validationResponse.body?.cancel?.()
  return sessionCookie
}

export default async function handler(req, res) {
  const result = {
    statusSession: 'gagal',
    statusData: 'gagal',
    jumlah: 0,
    contoh: [],
    error: null
  }
  try {
    const sessionCookie = await ensureSession()
    result.statusSession = sessionCookie ? 'ok' : 'gagal'
    const dateInt = lastTradingDayInt()
    const headers = {
      ...browserHeaders,
      ...(sessionCookie ? { Cookie: sessionCookie } : {})
    }
    const response = await fetch(`${STOCK_SUMMARY_URL}?date=${dateInt}`, { headers })
    if (!response.ok) {
      throw new Error(`Stock summary API ${response.status}`)
    }
    const apiResponse = await response.json()
    const data = apiResponse.data ?? []
    result.statusData = 'ok'
    result.jumlah = data.length
    result.contoh = data.slice(0, 2)
    if (data.length === 0) {
      result.error = `Data kosong untuk tanggal ${dateInt}`
    }
  } catch (err) {
    result.error = err?.message ? String(err.message) : String(err)
  }
  return res.status(200).json(result)
}
