const API_KEY = `14951c93f3d11e8ac8bed96dd90e8bc7`;
let currentUnit = 'metric'; // metric for Celsius, imperial for Fahrenheit
let currentWeatherData = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Load default city weather
    searchTemperature('Kolkata');
    
    // Add enter key support for search
    document.getElementById('city-name').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchTemperature();
        }
    });
});

const searchTemperature = (defaultCity = null) => {
    const city = defaultCity || document.getElementById('city-name').value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    showLoading(true);
    hideError();
    
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=${currentUnit}`;
    
    Promise.all([
        fetch(weatherUrl).then(res => res.json()),
        fetch(forecastUrl).then(res => res.json())
    ])
    .then(([weatherData, forecastData]) => {
        if (weatherData.cod === 200 && forecastData.cod === '200') {
            currentWeatherData = weatherData;
            displayTemperature(weatherData);
            displayForecast(forecastData);
            document.getElementById('city-name').value = '';
        } else {
            throw new Error(weatherData.message || 'City not found');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to fetch weather data');
    })
    .finally(() => {
        showLoading(false);
    });
}

const getCurrentLocation = () => {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by this browser');
        return;
    }
    
    showLoading(true);
    hideError();
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            fetchWeatherByCoords(latitude, longitude);
        },
        (error) => {
            showError('Unable to get your location');
            showLoading(false);
        }
    );
}

const fetchWeatherByCoords = (lat, lon) => {
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;
    
    Promise.all([
        fetch(weatherUrl).then(res => res.json()),
        fetch(forecastUrl).then(res => res.json())
    ])
    .then(([weatherData, forecastData]) => {
        currentWeatherData = weatherData;
        displayTemperature(weatherData);
        displayForecast(forecastData);
    })
    .catch(error => {
        showError('Failed to fetch weather data');
    })
    .finally(() => {
        showLoading(false);
    });
}

const displayTemperature = (data) => {
    const unitSymbol = currentUnit === 'metric' ? '°C' : '°F';
    
    // Main weather info
    document.getElementById('city').textContent = `${data.name}, ${data.sys.country}`;
    document.getElementById('temp').textContent = Math.round(data.main.temp);
    document.getElementById('unit').textContent = unitSymbol;
    document.getElementById('weather-desc').textContent = data.weather[0].description
        .split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    document.getElementById('feels-like-temp').textContent = Math.round(data.main.feels_like);
    
    // Weather icon
    const iconUrl = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
    document.getElementById('weather-icon').src = iconUrl;
    
    // Weather details
    document.getElementById('humidity').textContent = `${data.main.humidity}%`;
    document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    
    const windSpeed = currentUnit === 'metric' 
        ? `${(data.wind.speed * 3.6).toFixed(1)} km/h`
        : `${data.wind.speed.toFixed(1)} mph`;
    document.getElementById('wind-speed').textContent = windSpeed;
    
    // Sunrise and sunset
    document.getElementById('sunrise').textContent = formatTime(data.sys.sunrise);
    document.getElementById('sunset').textContent = formatTime(data.sys.sunset);
    
    // Update unit toggle button
    document.querySelector('.unit-toggle').textContent = currentUnit === 'metric' ? '°F' : '°C';
}

const displayForecast = (data) => {
    const forecastContainer = document.getElementById('forecast');
    forecastContainer.innerHTML = '';
    
    // Get one forecast per day (every 8th item = 24 hours)
    const dailyForecasts = data.list.filter((item, index) => index % 8 === 0).slice(0, 5);
    
    dailyForecasts.forEach(forecast => {
        const date = new Date(forecast.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const temp = Math.round(forecast.main.temp);
        const iconUrl = `https://openweathermap.org/img/wn/${forecast.weather[0].icon}.png`;
        const unitSymbol = currentUnit === 'metric' ? '°C' : '°F';
        
        const forecastCard = document.createElement('div');
        forecastCard.className = 'forecast-card glass';
        forecastCard.innerHTML = `
            <div class="forecast-day">${dayName}</div>
            <img class="forecast-icon" src="${iconUrl}" alt="Weather">
            <div class="forecast-temp">${temp}${unitSymbol}</div>
        `;
        
        forecastContainer.appendChild(forecastCard);
    });
}

const toggleUnit = () => {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    if (currentWeatherData) {
        // Re-fetch data with new unit
        const city = currentWeatherData.name;
        searchTemperature(city);
    }
}

const formatTime = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
    });
}

const showLoading = (show) => {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
    document.getElementById('current-weather').style.display = show ? 'none' : 'block';
}

const showError = (message) => {
    document.getElementById('error-message').textContent = message;
    document.getElementById('error').style.display = 'block';
    setTimeout(() => {
        hideError();
    }, 5000);
}

const hideError = () => {
    document.getElementById('error').style.display = 'none';
}