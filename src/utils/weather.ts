/**
 * Live Weather Service for BeeYou
 * Integrates directly with real-time weather feeds (Open-Meteo & Geolocation)
 * Generates tailored neurodivergent sensory comfort recommendations.
 * Non-editable, automatically synced.
 */

export type TemperatureUnit = 'F' | 'C';

export function fahrenheitToCelsius(tempF: number): number {
  return Math.round(((tempF - 32) * 5) / 9);
}

export function celsiusToFahrenheit(tempC: number): number {
  return Math.round((tempC * 9) / 5 + 32);
}

export function getTemperatureDescription(tempF: number): string {
  if (tempF >= 82) return 'Warm';
  if (tempF >= 68) return 'Mild';
  if (tempF >= 55) return 'Cool';
  if (tempF < 45) return 'Cold';
  return 'Comfortable';
}

export function formatTemperatureDisplay(tempF: number, unit: TemperatureUnit = 'F'): string {
  const desc = getTemperatureDescription(tempF);
  if (unit === 'C') {
    const tempC = fahrenheitToCelsius(tempF);
    return `${tempC}°C • ${desc}`;
  }
  return `${tempF}°F • ${desc}`;
}

export interface LiveWeatherData {
  condition: string;
  tempF: number;
  tempC: number;
  tempDisplay: string;
  emoji: string;
  stickerSrc: string;
  bgGradient: string;
  sensoryTip: string;
  locationName: string;
  isLive: boolean;
  lastUpdated: string;
  windMph: number;
  weatherCode?: number;
}

// Approximate coordinates based on common timezones as instant offline fallbacks
const TIMEZONE_COORDINATES: Record<string, { lat: number; lon: number; city: string }> = {
  'America/New_York': { lat: 40.71, lon: -74.01, city: 'New York' },
  'America/Chicago': { lat: 41.88, lon: -87.63, city: 'Chicago' },
  'America/Denver': { lat: 39.74, lon: -104.99, city: 'Denver' },
  'America/Los_Angeles': { lat: 34.05, lon: -118.24, city: 'Los Angeles' },
  'America/Phoenix': { lat: 33.45, lon: -112.07, city: 'Phoenix' },
  'America/Toronto': { lat: 43.65, lon: -79.38, city: 'Toronto' },
  'Europe/London': { lat: 51.51, lon: -0.13, city: 'London' },
  'Europe/Paris': { lat: 48.86, lon: 2.35, city: 'Paris' },
  'Europe/Berlin': { lat: 52.52, lon: 13.40, city: 'Berlin' },
  'Asia/Tokyo': { lat: 35.68, lon: 139.69, city: 'Tokyo' },
  'Australia/Sydney': { lat: -33.87, lon: 151.21, city: 'Sydney' },
};

function getFallbackCoordinates(): { lat: number; lon: number; city: string } {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (TIMEZONE_COORDINATES[tz]) {
      return TIMEZONE_COORDINATES[tz];
    }
    const cleanCity = tz.split('/')[1]?.replace(/_/g, ' ') || 'Local';
    return { lat: 40.71, lon: -74.01, city: cleanCity };
  } catch (e) {
    return { lat: 40.71, lon: -74.01, city: 'Local Area' };
  }
}

function parseWmoCode(code: number, windMph: number = 0): { condition: string; emoji: string; bgGradient: string; stickerSrc: string } {
  // If severe thunderstorm
  if (code >= 95) {
    return { condition: 'Thunderstorm (Stay Safe)', emoji: 'thunder', bgGradient: 'from-purple-100/80 via-slate-100 to-indigo-100', stickerSrc: '/assets/stickers/thunderstorm_weather.webp' };
  }
  // Snow & flurries
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { condition: 'Snow & Quiet Flurries', emoji: 'snow', bgGradient: 'from-cyan-100/80 via-white to-sky-100', stickerSrc: '/assets/stickers/snow_weather.webp' };
  }
  // Rain & Drizzle
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'Rain Showers', emoji: 'rain', bgGradient: 'from-indigo-100/80 via-sky-50 to-slate-50', stickerSrc: '/assets/stickers/rain_cloud.webp' };
  }
  if (code >= 51 && code <= 57) {
    return { condition: 'Cozy Light Drizzle', emoji: 'drizzle', bgGradient: 'from-teal-100/80 via-sky-50 to-cyan-50', stickerSrc: '/assets/stickers/rain_cloud.webp' };
  }
  // Fog
  if (code === 45 || code === 48) {
    return { condition: 'Foggy & Gentle Quiet', emoji: 'fog', bgGradient: 'from-slate-100 via-teal-50 to-sky-50', stickerSrc: '/assets/stickers/fog_mist_weather.webp' };
  }
  // High winds with clear/overcast sky
  if (windMph >= 18 && code <= 3) {
    return { condition: 'Breezy & Windy', emoji: 'wind', bgGradient: 'from-sky-100/80 via-slate-50 to-teal-50', stickerSrc: '/assets/stickers/windy_weather.webp' };
  }
  // Overcast
  if (code === 3) {
    return { condition: 'Overcast & Soft Daylight', emoji: 'cloudy', bgGradient: 'from-slate-100 via-sky-50 to-indigo-50', stickerSrc: '/assets/stickers/cloudy_weather.webp' };
  }
  // Partly cloudy
  if (code === 1 || code === 2) {
    return { condition: 'Partly Cloudy', emoji: 'partly_cloudy', bgGradient: 'from-sky-100/80 via-slate-50 to-indigo-50', stickerSrc: '/assets/stickers/partly_cloudy.webp' };
  }
  // Sunny & Clear
  if (code === 0) {
    return { condition: 'Sunny & Clear', emoji: 'sun', bgGradient: 'from-amber-100/80 via-yellow-50 to-orange-50', stickerSrc: '/assets/stickers/outdoor_sun.webp' };
  }
  return { condition: 'Mild & Calm', emoji: 'mild', bgGradient: 'from-amber-50 via-sky-50 to-indigo-50', stickerSrc: '/assets/stickers/partly_cloudy.webp' };
}

export function getSensoryTip(tempF: number, code: number = 0, windMph: number = 5): string {
  if (code >= 95) {
    return 'Loud sounds outside. Ear defenders or cozy noise-cancelling headphones will help you feel calm inside.';
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return 'Wet ground and tapping rain sounds. Waterproof boots and a comfortable rain hood will keep you dry.';
  }
  if (code >= 71 && code <= 77) {
    return 'Very cold outside! Soft knit gloves, a warm insulated jacket, and your softest fleece layers.';
  }
  if (tempF >= 84) {
    return 'Hot & bright today! Wear loose breathable cotton, drink extra cool water, and seek shade during play.';
  }
  if (tempF <= 45) {
    return 'Brisk & cold! A warm zip coat and soft layers will protect your skin from chilly air.';
  }
  if (windMph >= 14) {
    return 'Windy breeze outside. A snug-fitting jacket or beanie will prevent annoying flapping sensations.';
  }
  if (code === 0) {
    return 'Bright natural sunlight! A brimmed cap or sunglasses can help reduce visual glare and eye strain.';
  }
  return 'Comfortable daylight and mild temperature. Your favorite cozy hoodie or comfortable tee will feel great.';
}

export const DEFAULT_WEATHER_DATA: LiveWeatherData = {
  condition: 'Sunny & Pleasant',
  tempF: 72,
  tempC: 22,
  tempDisplay: '72°F • Mild',
  emoji: 'sun',
  stickerSrc: '/assets/stickers/outdoor_sun.webp',
  bgGradient: 'from-amber-100/80 via-yellow-50 to-orange-50',
  sensoryTip: 'Bright natural daylight! A cap or sunglasses can help your eyes feel calm.',
  locationName: 'Local Weather',
  isLive: false,
  lastUpdated: 'Synchronizing...',
  windMph: 5,
  weatherCode: 0,
};

const WEATHER_CACHE_KEY = 'beeyou_live_weather_cache';

export async function fetchLiveWeather(unit: TemperatureUnit = 'F'): Promise<LiveWeatherData> {
  // First, check if cached weather is less than 30 minutes old
  try {
    const cached = localStorage.getItem(WEATHER_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.timestamp < 30 * 60 * 1000) {
        const data = parsed.data as LiveWeatherData;
        return {
          ...data,
          tempDisplay: formatTemperatureDisplay(data.tempF, unit),
        };
      }
    }
  } catch (e) {}

  let lat = 40.71;
  let lon = -74.01;
  let city = 'Local Weather';

  // 1. Try to get geolocation from browser
  const coordsPromise = new Promise<{ lat: number; lon: number; city?: string }>((resolve) => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        },
        () => {
          const fallback = getFallbackCoordinates();
          resolve(fallback);
        },
        { timeout: 4000 }
      );
    } else {
      resolve(getFallbackCoordinates());
    }
  });

  const coords = await coordsPromise;
  lat = coords.lat;
  lon = coords.lon;
  if (coords.city) city = coords.city;

  // 2. Fetch live data from Open-Meteo
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather API request failed');
    const json = await res.json();

    const tempF = Math.round(json.current?.temperature_2m ?? 70);
    const code = json.current?.weather_code ?? 0;
    const windMph = Math.round(json.current?.wind_speed_10m ?? 5);

    const { condition, emoji, bgGradient, stickerSrc } = parseWmoCode(code, windMph);
    const sensoryTip = getSensoryTip(tempF, code, windMph);
    const tempC = fahrenheitToCelsius(tempF);
    const tempDisplay = formatTemperatureDisplay(tempF, unit);

    const liveData: LiveWeatherData = {
      condition,
      tempF,
      tempC,
      tempDisplay,
      emoji,
      stickerSrc,
      bgGradient,
      sensoryTip,
      locationName: city,
      isLive: true,
      lastUpdated: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      windMph,
      weatherCode: code,
    };

    // Cache locally
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data: liveData }));
    } catch (e) {}

    return liveData;
  } catch (err) {
    // If offline or fetch failed, return cached or fallback
    try {
      const cached = localStorage.getItem(WEATHER_CACHE_KEY);
      if (cached) {
        const data = JSON.parse(cached).data as LiveWeatherData;
        return {
          ...data,
          tempDisplay: formatTemperatureDisplay(data.tempF, unit),
        };
      }
    } catch (e) {}

    return {
      ...DEFAULT_WEATHER_DATA,
      tempDisplay: formatTemperatureDisplay(DEFAULT_WEATHER_DATA.tempF, unit),
      locationName: city,
      lastUpdated: 'Offline mode',
    };
  }
}
