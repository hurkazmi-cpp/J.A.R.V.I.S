import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, Wind, Droplets, Compass, Eye, Sunrise, Sunset, Moon } from 'lucide-react';
import './WeatherPanel.css';

const WeatherPanel = () => {
  const [weather, setWeather] = useState(null);
  const [locationLabel, setLocationLabel] = useState('DETECTING...');
  const [loading, setLoading] = useState(true);
  const [isDay, setIsDay] = useState(true);

  useEffect(() => {
    const hour = new Date().getHours();
    setIsDay(hour >= 6 && hour < 19); // 6am to 7pm is day
  }, []);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);

        // 1. Try IPWHO.IS first to get a clean city name
        let lat, lon, cityStr = '';
        try {
          const locRes = await fetch('https://ipwho.is/');
          const locData = await locRes.json();
          if (locData.success) {
            lat = locData.latitude;
            lon = locData.longitude;
            cityStr = locData.city;
          }
        } catch (e) {
          console.warn('IPWHO.IS failed');
        }

        // 2. Try browser Geolocation (keeps cityStr from IP if available)
        if (navigator.geolocation) {
          try {
            const pos = await new Promise((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000, enableHighAccuracy: true });
            });
            lat = pos.coords.latitude;
            lon = pos.coords.longitude;
          } catch (e) {
            console.warn('Geolocation failed');
          }
        }

        // 3. Final Fallback
        if (!lat || !lon) {
          lat = 51.5074; lon = -0.1278; cityStr = 'London';
        }

        // 4. Get weather via OpenWeatherMap if key exists, else Open-Meteo
        const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
        if (apiKey && apiKey.trim() !== "") {
          try {
            let url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
            if (cityStr && cityStr !== 'London') {
              url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityStr)}&appid=${apiKey}&units=metric`;
            }
            const owmRes = await fetch(url);
            const owmData = await owmRes.json();
            if (owmRes.ok) {
              setLocationLabel(owmData.name.toUpperCase()); // Set actual city from OWM
              setWeather({
                temperature: owmData.main.temp,
                weathercode: mapOWMtoMeteo(owmData.weather[0].id),
                windspeed: owmData.wind.speed * 3.6, // m/s to km/h
                humidity: owmData.main.humidity,
                pressure: owmData.main.pressure,
                visibility: owmData.visibility / 1000,
                sunrise: new Date(owmData.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                sunset: new Date(owmData.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              });
              setLoading(false);
              return;
            } else {
              console.error('OWM API Error:', owmData.message);
            }
          } catch (e) {
            console.error('OWM failed, using Open-Meteo fallback');
          }
        }

        // Fallback to Open-Meteo
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,surface_pressure,visibility,uv_index&daily=sunrise,sunset&timezone=auto`);
        const weatherData = await weatherRes.json();
        
        if (weatherData.current_weather) {
          setWeather({
            ...weatherData.current_weather,
            humidity: weatherData.hourly.relativehumidity_2m[0],
            pressure: weatherData.hourly.surface_pressure[0],
            visibility: (weatherData.hourly.visibility[0] / 1000).toFixed(1),
            uvIndex: weatherData.hourly.uv_index[0],
            sunrise: weatherData.daily.sunrise[0].split('T')[1],
            sunset: weatherData.daily.sunset[0].split('T')[1]
          });
        }
        setLoading(false);
      } catch (err) {
        console.error('Weather error:', err);
        setLocationLabel('OFFLINE');
        setLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 600000); 
    return () => clearInterval(interval);
  }, []);

  const mapOWMtoMeteo = (owmId) => {
    if (owmId >= 200 && owmId < 600) return 61; // Rain
    if (owmId >= 600 && owmId < 700) return 71; // Snow
    if (owmId >= 801 && owmId < 900) return 3;  // Clouds
    return 0; // Clear
  };

  const getWeatherIcon = (code) => {
    if (code === 0) {
      return isDay ? <Sun size={28} className="weather-icon-sun" /> : <Moon size={28} className="weather-icon-moon" />;
    }
    if (code <= 3) return <Cloud size={28} className="weather-icon-cloud" />;
    if (code >= 51) return <CloudRain size={28} className="weather-icon-rain" />;
    return <Wind size={28} className="weather-icon-wind" />;
  };

  if (loading) return null;

  return (
    <div className="weather-panel">
      <div className="weather-header">
        <span className="weather-label">ATMOSPHERIC DATA // {locationLabel}</span>
        <div className="weather-scan-line"></div>
      </div>
      
      <div className="weather-content">
        <div className="weather-main">
          {getWeatherIcon(weather?.weathercode)}
          <div className="weather-temp">
            <span className="temp-value">{Math.round(weather?.temperature) || '--'}</span>
            <span className="temp-unit">°C</span>
          </div>
        </div>
        
        <div className="weather-grid">
          <div className="detail-item">
            <Wind size={14} />
            <div className="detail-info">
              <span className="detail-label">WIND</span>
              <span className="detail-value">{Math.round(weather?.windspeed) || '0'} km/h</span>
            </div>
          </div>
          <div className="detail-item">
            <Droplets size={14} />
            <div className="detail-info">
              <span className="detail-label">HUMIDITY</span>
              <span className="detail-value">{weather?.humidity || '0'}%</span>
            </div>
          </div>
          <div className="detail-item">
            <Compass size={14} />
            <div className="detail-info">
              <span className="detail-label">PRESSURE</span>
              <span className="detail-value">{Math.round(weather?.pressure) || '0'} hPa</span>
            </div>
          </div>
          <div className="detail-item">
            <Eye size={14} />
            <div className="detail-info">
              <span className="detail-label">VISIBILITY</span>
              <span className="detail-value">{weather?.visibility || '0'} km</span>
            </div>
          </div>
        </div>

        <div className="weather-sun-times">
          <div className="sun-item">
            <Sunrise size={12} />
            <span>{weather?.sunrise || '--:--'}</span>
          </div>
          <div className="sun-item">
            <Sunset size={12} />
            <span>{weather?.sunset || '--:--'}</span>
          </div>
        </div>
      </div>
      
      <div className="weather-footer">
        <div className="footer-dot"></div>
        <span className="footer-status">NEURAL_CORE_UPLINK: ACTIVE</span>
      </div>
    </div>
  );
};

export default WeatherPanel;
