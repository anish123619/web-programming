import { useState, useEffect } from 'react';

// weather_code -> [icon, description]
const WEATHER_CODES = {
  0: ['☀️', 'Clear sky'],
  1: ['🌤️', 'Mainly clear'],
  2: ['⛅', 'Partly cloudy'],
  3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Fog'],
  48: ['🌫️', 'Freezing fog'],
  51: ['🌦️', 'Light drizzle'],
  53: ['🌦️', 'Drizzle'],
  55: ['🌦️', 'Heavy drizzle'],
  61: ['🌧️', 'Light rain'],
  63: ['🌧️', 'Rain'],
  65: ['🌧️', 'Heavy rain'],
  66: ['🌧️', 'Freezing rain'],
  67: ['🌧️', 'Heavy freezing rain'],
  71: ['🌨️', 'Light snow'],
  73: ['🌨️', 'Snow'],
  75: ['❄️', 'Heavy snow'],
  77: ['❄️', 'Snow grains'],
  80: ['🌦️', 'Light showers'],
  81: ['🌧️', 'Showers'],
  82: ['⛈️', 'Violent showers'],
  85: ['🌨️', 'Snow showers'],
  86: ['🌨️', 'Heavy snow showers'],
  95: ['⛈️', 'Thunderstorm'],
  96: ['⛈️', 'Thunderstorm with hail'],
  99: ['⛈️', 'Thunderstorm with heavy hail'],
};

function describe(code) {
  return WEATHER_CODES[code] || ['🌡️', 'Unknown'];
}

function WeatherDashboard() {
  const [cityInput, setCityInput] = useState('');
  const [latInput, setLatInput] = useState('37.46');
  const [lonInput, setLonInput] = useState('127.01');
  const [formError, setFormError] = useState('');

  // What to look up: { city } or { lat, lon, label }
  const [search, setSearch] = useState({ city: 'Seoul' });

  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Runs again whenever `search` changes
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      setWeather(null);

      try {
        let lat, lon, placeName;

        if (search.city) {
          // Step 1: city name -> coordinates
          const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(search.city)}&count=1`,
            { signal: controller.signal }
          );
          if (!geoRes.ok) throw new Error('Could not look up the city');
          const geo = await geoRes.json();
          if (!geo.results || geo.results.length === 0) {
            throw new Error(`City "${search.city}" not found`);
          }
          const place = geo.results[0];
          lat = place.latitude;
          lon = place.longitude;
          placeName = place.country ? `${place.name}, ${place.country}` : place.name;
        } else {
          // Coordinates typed in, or from "Use my location"
          lat = search.lat;
          lon = search.lon;
          placeName = search.label || 'Chosen coordinates';
        }

        // Step 2: coordinates -> weather
        const url =
          'https://api.open-meteo.com/v1/forecast' +
          `?latitude=${lat}&longitude=${lon}` +
          '&current=temperature_2m,wind_speed_10m,weather_code';
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('Could not load the weather (check the coordinates)');
        const data = await res.json();

        setWeather({
          placeName,
          lat,
          lon,
          temperature: data.current.temperature_2m,
          wind: data.current.wind_speed_10m,
          code: data.current.weather_code,
        });
        setLoading(false);
      } catch (err) {
        if (err.name === 'AbortError') return; // an old request was cancelled
        setError(err.message);
        setLoading(false);
      }
    }

    load();
    return () => controller.abort(); // cancel the old request
  }, [search]);

  function handleCity(e) {
    e.preventDefault();
    const city = cityInput.trim();
    if (!city) return;
    setFormError('');
    setSearch({ city });
  }

  function handleCoords(e) {
    e.preventDefault();
    const lat = parseFloat(latInput);
    const lon = parseFloat(lonInput);

    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      setFormError('Latitude and longitude must be numbers');
      return;
    }
    if (lat < -90 || lat > 90) {
      setFormError('Latitude must be between -90 and 90');
      return;
    }
    if (lon < -180 || lon > 180) {
      setFormError('Longitude must be between -180 and 180');
      return;
    }

    setFormError('');
    setSearch({ lat, lon, label: `Coordinates ${lat}, ${lon}` });
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setFormError('Your browser does not support location');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setLatInput(String(lat));
        setLonInput(String(lon));
        setFormError('');
        setSearch({ lat, lon, label: 'Your location' });
      },
      () => setFormError('Could not get your location. Did you allow access?')
    );
  }

  return (
    <div className="weather">
      <form onSubmit={handleCity}>
        <input
          value={cityInput}
          onChange={e => setCityInput(e.target.value)}
          placeholder="City name, e.g. Busan"
          aria-label="City name"
        />
        <button type="submit">Search city</button>
      </form>

      <form onSubmit={handleCoords}>
        <label className="weather-label">
          Latitude
          <input
            type="number" step="any" min="-90" max="90"
            value={latInput}
            onChange={e => setLatInput(e.target.value)}
          />
        </label>
        <label className="weather-label">
          Longitude
          <input
            type="number" step="any" min="-180" max="180"
            value={lonInput}
            onChange={e => setLonInput(e.target.value)}
          />
        </label>
        <button type="submit">Get weather</button>
        <button type="button" onClick={handleLocate}>Use my location</button>
      </form>

      {formError && <p className="gh-error">{formError}</p>}
      {loading && <p className="gh-status">Loading...</p>}
      {error && <p className="gh-error">{error}</p>}

      {weather && !loading && (
        <div className="weather-card">
          <h3>{weather.placeName}</h3>
          <div className="weather-icon">{describe(weather.code)[0]}</div>
          <p className="weather-desc">{describe(weather.code)[1]}</p>
          <p className="weather-temp">{weather.temperature} °C</p>
          <p>Wind: {weather.wind} km/h</p>
          <p className="weather-coords">
            Latitude {Number(weather.lat).toFixed(2)} · Longitude {Number(weather.lon).toFixed(2)}
          </p>
        </div>
      )}
    </div>
  );
}

export default WeatherDashboard;