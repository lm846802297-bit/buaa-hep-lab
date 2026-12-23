import { afterEach, describe, expect, it, vi } from 'vitest'
import { weatherLabel, createFallbackWeather, fetchHomeWeather } from './homeWeather.js'

describe('homeWeather', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('maps weather codes using own properties only and rejects prototype keys', () => {
    expect(weatherLabel(0)).toBe('晴')
    expect(weatherLabel('95')).toBe('雷雨')
    expect(weatherLabel('constructor')).toBe('天气观测')
    expect(weatherLabel('toString')).toBe('天气观测')
    expect(weatherLabel(null)).toBe('天气观测')
  })

  it('builds fallback weather and normalizes valid or non-finite API payloads safely', async () => {
    const fb = createFallbackWeather('BUAA')
    expect(fb.label).toBe('晴朗 · BUAA')
    expect(fb.daily).toHaveLength(4)

    const aborted = new AbortController()
    aborted.abort()
    expect(await fetchHomeWeather({ signal: aborted.signal })).toBeNull()

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 23.6,
          relative_humidity_2m: 'NaN',
          apparent_temperature: 25.1,
          wind_speed_10m: 8,
          weather_code: 1,
        },
        daily: {
          time: ['2026-05-01', '2026-05-02'],
          temperature_2m_max: [27.4, null],
          temperature_2m_min: [17.6, 'bad'],
          precipitation_probability_max: [15, undefined],
          weather_code: [0, 61],
        },
        hourly: {
          time: ['2026-05-01T10:00', '2026-05-01T11:00'],
          temperature_2m: [22.2, 23.8],
          precipitation_probability: [10, 20],
          weather_code: [0, 2],
        },
      }),
    })))

    const data = await fetchHomeWeather({ institution: 'BUAA', todayStr: '2026-05-01' })
    expect(data.temperature).toBe(24)
    expect(data.humidity).toBe(62)
    expect(data.label).toBe('多云')
    expect(data.daily[0].dateText).toBe('5.01')
    expect(data.daily[1].low).toBe(18)
    expect(data.hourly.length).toBeGreaterThan(0)

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })))
    const fallback = await fetchHomeWeather({ institution: 'HEP' })
    expect(fallback.label).toBe('晴朗 · HEP')
  })
})
