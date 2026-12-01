// SC mobiGlas — weather via Open-Meteo (no API key)
// GPS position + current weather → AppMessage:
//   0 KEY_TEMP (Int8, rounded Celsius), 1 KEY_WEATHER (CString label),
//  10 KEY_WIND_SPEED (Int16 km/h),     11 KEY_WIND_DIR (Int16 degrees),
//  12 KEY_HUMIDITY (Int8 %),           13 KEY_UV (Int8 index),
//  14 KEY_SUNRISE (CString "HH:MM"),   15 KEY_SUNSET (CString "HH:MM")

// Cache: fresh (<10 min) results are kept in phone-side localStorage; reopening
// the watchface re-sends the cache instantly (no GPS / Open-Meteo round-trip).

// WMO weathercode → display label
function wmo_label(code) {
  if (code === 0) return 'CLEAR';
  if (code >= 1 && code <= 3) return 'CLOUDY';
  if (code === 45 || code === 48) return 'FOG';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'RAIN';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'SNOW';
  if (code >= 95 && code <= 99) return 'STORM';
  return 'N/A';
}

// Phone-side weather cache: a fresh (< TTL) payload is re-sent as-is when the
// watchface is reopened, skipping geolocation and the Open-Meteo request.
// localStorage only stores strings — the payload is JSON-serialized with its date.
var CACHE_KEY = 'sc-weather-cache';
var CACHE_TTL_MS = 10 * 60 * 1000; // 10 min, matches geolocation maximumAge

// The cache is keyed by location ("lat,lon" or "gps"): changing the fixed
// location immediately invalidates the stored payload (no stale city data).
function load_cache(loc_key) {
  try {
    var raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    var c = JSON.parse(raw);
    if (!c || !c.p || c.ll !== loc_key) return null; // stale / other location
    var age = Date.now() - c.t;
    if (!isFinite(age) || age < 0 || age > CACHE_TTL_MS) return null; // stale
    return { payload: c.p, age_s: Math.round(age / 1000) };
  } catch (e) {
    try { localStorage.removeItem(CACHE_KEY); } catch (e2) {} // corrupt: clean up
    return null;
  }
}

function save_cache(payload, loc_key) {
  try {
    localStorage.setItem(CACHE_KEY,
      JSON.stringify({ t: Date.now(), p: payload, ll: loc_key }));
  } catch (e) {
    console.log('Weather cache save failed: ' + e.message);
  }
}

// Fixed location from the Clay settings (persisted in phone-side
// localStorage by Clay). The settings page is opened as a data: URI
// (opaque origin) and cannot make network requests, so the city name is
// geocoded HERE (PKJS side) and the resolved coordinates are cached per
// name in localStorage. An unknown city or a network error falls back to
// the phone GPS.
var GEOCACHE_PREFIX = 'sc-geocode:';

// Returns the cached coordinates for a city name, or null.
function load_geocode(name) {
  try {
    var raw = localStorage.getItem(GEOCACHE_PREFIX + name.toLowerCase());
    if (!raw) return null;
    var c = JSON.parse(raw);
    if (c && typeof c.lat === 'number' && typeof c.lon === 'number') {
      return { lat: c.lat, lon: c.lon };
    }
  } catch (e) {}
  return null;
}

// Fixed city from the Clay settings: { name } or null (GPS).
function get_fixed_city() {
  try {
    var s = JSON.parse(localStorage.getItem('clay-settings')) || {};
    var name = String(s.KEY_LOCATION_NAME || '').trim();
    return name ? { name: name } : null;
  } catch (e) {
    return null;
  }
}

// Resolves a city then resumes the weather flow; falls back to GPS on
// failure. Input format: "City" or "City, CC" (2-letter country code hint
// — wins over distant namesakes). Extra spaces are tolerated.
function geocode_city(input, no_retry) {
  var raw = String(input).trim().replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ');
  var coords = load_geocode(raw);
  if (coords) {
    do_fetch({ lat: coords.lat, lon: coords.lon });
    return;
  }
  var m = raw.match(/^(.+?)\s*,\s*([A-Za-z]{2})$/);
  var base = m ? m[1].trim() : raw;
  var hint = m ? m[2].toUpperCase() : null;
  search_city(raw, base, hint, no_retry);
}

// Country-code hint preferred (count=5); without hint the top result is
// taken. No match with a hint → GPS (never a silent wrong country); no
// match at all → one retry with the raw string (names containing commas).
function search_city(raw, base, hint, no_retry) {
  var url = 'https://geocoding-api.open-meteo.com/v1/search' +
    '?name=' + encodeURIComponent(base) +
    '&count=5&language=en&format=json';
  var req = new XMLHttpRequest();
  req.onload = function () {
    var results = null;
    try {
      results = JSON.parse(req.responseText).results || [];
    } catch (e) {}
    var pick = null;
    if (results && results.length > 0) {
      if (hint) {
        for (var i = 0; i < results.length; i++) {
          if (String(results[i].country_code || '').toUpperCase() === hint) {
            pick = results[i];
            break;
          }
        }
        if (!pick) {
          console.log('No match for "' + base + '" in ' + hint +
            ' — using GPS');
          mark_location('Phone GPS');
          do_fetch(null);
          return;
        }
      } else {
        pick = results[0];
      }
    }
    if (!pick) {
      if (hint && !no_retry) {
        search_city(raw, raw, null, true);
        return;
      }
      console.log('No match for "' + base + '" — using GPS');
      mark_location('Phone GPS');
      do_fetch(null);
      return;
    }
    var lat = pick.latitude;
    var lon = pick.longitude;
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      console.log('Geocode returned no coordinates — using GPS');
      mark_location('Phone GPS');
      do_fetch(null);
      return;
    }
    var city = pick.name + (pick.country_code ? ', ' + pick.country_code : '');
    try {
      localStorage.setItem(GEOCACHE_PREFIX + raw.toLowerCase(),
        JSON.stringify({ lat: lat, lon: lon, city: city }));
    } catch (e) {}
    mark_location(city);
    console.log('Geocoded "' + base + '"' +
      (hint ? ' (' + hint + ')' : '') + ' → "' + city + '" ' + lat + ',' + lon);
    do_fetch({ lat: lat, lon: lon });
  };
  req.onerror = function () {
    console.log('Geocode network error (status ' + req.status + ') — using GPS');
    mark_location('Phone GPS');
    do_fetch(null);
  };
  req.open('GET', url);
  req.send();
}

// Records which location the weather actually uses, so the settings page
// can display it on its next open (the page reads the injected
// window.claySettings; it has no network access itself).
function mark_location(display) {
  try {
    var s = JSON.parse(localStorage.getItem('clay-settings')) || {};
    if (s.KEY_LOCATION_RESOLVED === display) return;
    s.KEY_LOCATION_RESOLVED = display;
    localStorage.setItem('clay-settings', JSON.stringify(s));
  } catch (e) {}
}

function send_weather(payload) {
  Pebble.sendAppMessage(payload, function () {
    console.log('Weather sent: ' + JSON.stringify(payload));
  }, function (err) {
    console.log('Weather send failed: ' + err);
  });
}

function int_or_skip(v) {
  return (typeof v === 'number' && isFinite(v)) ? Math.round(v) : null;
}

function hhmm(iso) {
  if (typeof iso !== 'string' || iso.indexOf('T') < 0) return null;
  return iso.slice(-5); // "2026-09-21T06:42" → "06:42"
}

function fetch_weather(lat, lon, loc_key) {
  var url = 'https://api.open-meteo.com/v1/forecast' +
    '?latitude=' + lat.toFixed(4) +
    '&longitude=' + lon.toFixed(4) +
    '&current=temperature_2m,relative_humidity_2m,weather_code,' +
      'wind_speed_10m,wind_direction_10m,uv_index' +
    '&daily=sunrise,sunset' +
    '&timezone=auto';
  var req = new XMLHttpRequest();
  req.onload = function () {
    if (req.status !== 200) {
      console.log('Open-Meteo HTTP ' + req.status);
      return;
    }
    try {
      var data = JSON.parse(req.responseText);
      var cur = data.current;
      if (!cur || typeof cur.temperature_2m !== 'number') {
        console.log('Open-Meteo response missing current block');
        return;
      }
      var daily = data.daily || {};

      var keys = require('message_keys');
      var payload = {};
      payload[keys.KEY_TEMP] = Math.round(cur.temperature_2m);
      payload[keys.KEY_WEATHER] = wmo_label(cur.weather_code);
      if (typeof cur.wind_speed_10m === 'number') {
        payload[keys.KEY_WIND_SPEED] = Math.round(cur.wind_speed_10m);
      }
      if (typeof cur.wind_direction_10m === 'number') {
        payload[keys.KEY_WIND_DIR] = Math.round(cur.wind_direction_10m);
      }
      if (typeof cur.relative_humidity_2m === 'number') {
        payload[keys.KEY_HUMIDITY] = Math.round(cur.relative_humidity_2m);
      }
      if (typeof cur.uv_index === 'number') {
        payload[keys.KEY_UV] = Math.round(cur.uv_index);
      }
      if (daily.sunrise && daily.sunrise[0]) {
        payload[keys.KEY_SUNRISE] = hhmm(daily.sunrise[0]);
      }
      if (daily.sunset && daily.sunset[0]) {
        payload[keys.KEY_SUNSET] = hhmm(daily.sunset[0]);
      }
      send_weather(payload);
      save_cache(payload, loc_key);
    } catch (e) {
      console.log('Open-Meteo parse error: ' + e.message);
    }
  };
  req.onerror = function () {
    console.log('Open-Meteo request error');
  };
  req.open('GET', url);
  req.send();
}

function get_position() {
  navigator.geolocation.getCurrentPosition(
    function (pos) {
      fetch_weather(pos.coords.latitude, pos.coords.longitude, 'gps');
    },
    function (err) {
      console.log('Geolocation failed: ' + err.message);
    },
    { timeout: 10000, maximumAge: 600000 }
  );
}

function do_fetch(loc) {
  var loc_key = loc ? loc.lat.toFixed(4) + ',' + loc.lon.toFixed(4) : 'gps';
  var cached = load_cache(loc_key);
  if (cached) {
    console.log('Weather cache hit (' + cached.age_s + 's old)');
    send_weather(cached.payload);
    return;
  }
  if (loc) {
    console.log('Weather fixed location ' + loc_key);
    fetch_weather(loc.lat, loc.lon, loc_key);
    return;
  }
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    console.log('Geolocation unavailable');
    return;
  }
  get_position();
}

function fetch() {
  var city = get_fixed_city();
  if (city) {
    geocode_city(city.name);
    return;
  }
  mark_location('Phone GPS');
  do_fetch(null);
}

module.exports = {
  fetch: fetch
};