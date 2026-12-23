const WEATHER_CODE_LABELS = {
  0: '晴',
  1: '多云',
  2: '多云',
  3: '阴',
  45: '雾',
  48: '雾凇',
  51: '毛毛雨',
  53: '毛毛雨',
  55: '毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  80: '阵雨',
  81: '中阵雨',
  82: '强阵雨',
  95: '雷雨',
  96: '雷雨',
  99: '强雷雨',
}

function finiteNumber(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

export function weatherLabel(code) {
  const key = typeof code === 'number' || typeof code === 'string' ? String(code).trim() : ''
  return key && Object.prototype.hasOwnProperty.call(WEATHER_CODE_LABELS, key)
    ? WEATHER_CODE_LABELS[key]
    : '天气观测'
}

export function createFallbackWeather(institution) {
  return {
    loading: false,
    temperature: 24,
    high: 28,
    low: 19,
    feels: 25,
    humidity: 62,
    wind: 12,
    rain: 10,
    label: institution ? `晴朗 · ${institution}` : '晴朗 · 园区',
    daily: [
      { dayName: '今天', dateText: '今日', low: 19, high: 28, label: '晴朗', rain: 10 },
      { dayName: '明天', dateText: '明日', low: 18, high: 27, label: '多云', rain: 20 },
      { dayName: '后天', dateText: '后天', low: 17, high: 25, label: '阴天', rain: 35 },
      { dayName: '大后天', dateText: '大后天', low: 18, high: 26, label: '晴朗', rain: 5 },
    ],
    hourly: [
      { time: '现在', temp: 24, label: '晴朗', rain: 10 },
      { time: '21:00', temp: 23, label: '晴朗', rain: 10 },
      { time: '22:00', temp: 22, label: '晴朗', rain: 10 },
      { time: '23:00', temp: 21, label: '多云', rain: 15 },
      { time: '00:00', temp: 20, label: '多云', rain: 15 },
      { time: '01:00', temp: 19, label: '晴朗', rain: 10 },
    ],
  }
}

export async function fetchHomeWeather({ institution = '', todayStr = '', signal } = {}) {
  const weatherCtrl = new AbortController()
  const onExternalAbort = () => weatherCtrl.abort()
  if (signal) {
    if (signal.aborted) return null
    signal.addEventListener('abort', onExternalAbort, { once: true })
  }
  const weatherTimeout = setTimeout(() => weatherCtrl.abort(), 2500)
  try {
    const response = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=32.12&longitude=118.96&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&hourly=temperature_2m,weather_code,precipitation_probability&forecast_days=4&timezone=Asia%2FShanghai',
      { signal: weatherCtrl.signal },
    )
    if (!response.ok) throw new Error('weather_fetch_failed')
    const payload = await response.json()
    const current = payload?.current
    const daily = payload?.daily
    const hourly = payload?.hourly
    if (!current || typeof current !== 'object') throw new Error('weather_payload_invalid')

    const processedDaily = (Array.isArray(daily?.time) ? daily.time : []).slice(0, 4).map((d, i) => {
      const ds = String(d || '')
      const m = Number(ds.slice(5, 7)) || 0
      const dayNum = ds.slice(8, 10)
      return {
        date: ds,
        dateText: m && dayNum ? `${m}.${dayNum}` : ds,
        dayName: i === 0 ? '今天' : i === 1 ? '明天' : i === 2 ? '后天' : '大后天',
        high: Math.round(finiteNumber(daily?.temperature_2m_max?.[i], 26)),
        low: Math.round(finiteNumber(daily?.temperature_2m_min?.[i], 18)),
        rain: finiteNumber(daily?.precipitation_probability_max?.[i], 0),
        label: weatherLabel(daily?.weather_code?.[i] ?? 0),
      }
    })

    let processedHourly = []
    if (Array.isArray(hourly?.time) && hourly.time.length) {
      const shanghaiNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }))
      const nowHour = shanghaiNow.getHours()
      const startIdx = hourly.time.findIndex((t) => typeof t === 'string' && t.startsWith(todayStr) && Number(t.slice(11, 13)) >= nowHour)
      const validIdx = startIdx >= 0 ? startIdx : 0
      processedHourly = hourly.time.slice(validIdx, validIdx + 8).map((t, idx) => {
        const realIdx = validIdx + idx
        return {
          time: String(t || '').slice(11, 16),
          temp: Math.round(finiteNumber(hourly.temperature_2m?.[realIdx], 22)),
          rain: finiteNumber(hourly.precipitation_probability?.[realIdx], 0),
          label: weatherLabel(hourly.weather_code?.[realIdx] ?? 0),
        }
      })
    }

    return {
      loading: false,
      temperature: Math.round(finiteNumber(current.temperature_2m, 24)),
      high: Math.round(finiteNumber(daily?.temperature_2m_max?.[0], 28)),
      low: Math.round(finiteNumber(daily?.temperature_2m_min?.[0], 19)),
      feels: Math.round(finiteNumber(current.apparent_temperature, 25)),
      humidity: finiteNumber(current.relative_humidity_2m, 62),
      wind: finiteNumber(current.wind_speed_10m, 12),
      rain: finiteNumber(daily?.precipitation_probability_max?.[0], 0),
      label: weatherLabel(current.weather_code),
      daily: processedDaily,
      hourly: processedHourly,
    }
  } catch {
    if (signal?.aborted) return null
    return createFallbackWeather(institution)
  } finally {
    clearTimeout(weatherTimeout)
    if (signal) signal.removeEventListener('abort', onExternalAbort)
  }
}
