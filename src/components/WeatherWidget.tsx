'use client'

/** Location-based weather with honest offline and unset-location states. Codex, 2026-10-26. */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CloudSun, CloudRain, Droplets, MapPin, RefreshCw, Sun, Wind } from 'lucide-react'

interface WeatherData { city: string; temp: number; humidity: number; wind: number; precipitation: number; code: number }

async function fetchWeather(city: string, signal: AbortSignal): Promise<WeatherData> {
  const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json&countryCode=IN`, { signal })
  if (!geoResponse.ok) throw new Error('Location unavailable')
  const geo = await geoResponse.json()
  const place = geo.results?.find((result: { country_code: string }) => result.country_code === 'IN')
  if (!place) throw new Error('Location not found')
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=auto&forecast_days=1`, { signal })
  if (!response.ok) throw new Error('Weather unavailable')
  const { current } = await response.json()
  if (!current || ![current.temperature_2m, current.relative_humidity_2m, current.wind_speed_10m, current.precipitation, current.weather_code].every(Number.isFinite)) throw new Error('Incomplete weather')
  return { city: place.name, temp: Math.round(current.temperature_2m), humidity: current.relative_humidity_2m, wind: Math.round(current.wind_speed_10m), precipitation: current.precipitation, code: current.weather_code }
}

function describeWeather(code: number) {
  if (code === 0) return 'Clear skies'
  if (code <= 3) return 'Partly cloudy'
  if (code <= 48) return 'Foggy conditions'
  if (code <= 67) return 'Rain or drizzle'
  if (code <= 77) return 'Snow showers'
  if (code <= 82) return 'Rain showers'
  if (code <= 86) return 'Snow showers'
  return 'Thunderstorms'
}

export function WeatherWidget({ initialDistrict }: { initialDistrict?: string }) {
  const [data, setData] = useState<WeatherData | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!initialDistrict) return
    const controller = new AbortController()
    let active = true
    const timeout = setTimeout(() => controller.abort(), 12000)
    fetchWeather(initialDistrict, controller.signal).then(result => { if (active) { setData(result); setError(false) } }).catch(() => { if (active) setError(true) }).finally(() => clearTimeout(timeout))
    return () => { active = false; controller.abort(); clearTimeout(timeout) }
  }, [initialDistrict, attempt])
  const loading = Boolean(initialDistrict && !data && !error)
  const Icon = data && data.code >= 51 ? CloudRain : data?.code === 0 ? Sun : CloudSun

  return <section className="weather-card" aria-label="Local weather">
    <div className="weather-header"><div><h2>A look outside</h2><small><MapPin size={11} />{data?.city || initialDistrict || 'Your farm location'}</small></div><button className="icon-button" aria-label="Refresh weather" disabled={loading || !initialDistrict} onClick={() => { setData(null); setError(false); setAttempt(value => value + 1) }}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button></div>
    {!initialDistrict ? <div className="weather-unavailable"><CloudSun size={42} /><p>Add your district to see the weather near your farm.</p><Link href="/dashboard/settings">Set your farm location →</Link></div> : error ? <div className="weather-unavailable" role="status"><CloudSun size={42} /><p>The forecast is taking a rain check. We couldn’t reach the weather service.</p><button className="text-link" onClick={() => { setError(false); setAttempt(value => value + 1) }}>Try again <RefreshCw size={13} /></button></div> : loading ? <div className="weather-unavailable" role="status"><CloudSun size={42} /><p>Checking conditions in {initialDistrict}…</p></div> : data && <>
      <div className="weather-current"><div><strong>{data.temp}°<span>C</span></strong><p>{describeWeather(data.code)}</p></div><Icon size={65} /></div>
      <div className="weather-details"><div><span><Droplets size={12} />Humidity</span><strong>{data.humidity}%</strong></div><div><span><Wind size={12} />Wind</span><strong>{data.wind} km/h</strong></div><div><span><CloudRain size={12} />Rainfall</span><strong>{data.precipitation} mm</strong></div></div>
      <p className="weather-note">Current conditions near {data.city}. Weather can vary across your fields. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Source: Open-Meteo ↗</a></p>
    </>}
  </section>
}
