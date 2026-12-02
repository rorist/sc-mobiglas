// Clay customFn — SC mobiGlas
// Runs inside the Clay config page (self-contained — no require available).
// 1. "Reset colors to defaults" button: sets the 5 color pickers back to
//    their defaults in the page; the user then hits Save.
// 2. City search: queries the Open-Meteo geocoding API and lets the user
//    pick a city — fills KEY_LATITUDE ("lat, lon" pair) and records
//    KEY_LOCATION_RESOLVED so the weather uses a fixed location instead
//    of the phone GPS.
module.exports = function(minified) {
  var clayConfig = this;

  // Query parser: "Oron, CH" -> base "Oron" + country hint "CH" (optional
  // 2-letter code after the last comma). Plain names pass through.
  function parse_query(q) {
    var m = q.match(/^(.+),\s*([A-Za-z]{2})$/);
    return {
      base: (m ? m[1] : q).trim().replace(/\s+/g, ' '),
      cc: m ? m[2].toUpperCase() : null
    };
  }

  // Escape API strings before they reach innerHTML (Clay .set() writes
  // innerHTML — see manipulators.js).
  function escape_html(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Mode indicator — the always-visible "Weather uses:" line at the top
  // of the Location section. manual = fixed-location toggle; coords =
  // "lat, lon" pair string; city = resolved name from the search.
  function mode_item(modeItem, manual, coords, city) {
    if (!manual) {
      modeItem.set('<b>Weather uses: phone GPS</b>');
    } else if (coords) {
      modeItem.set('<b>Weather uses: ' +
        (escape_html(city || '') ||
          escape_html(coords) + ' <em>(manual coords)</em>') + '</b>');
    } else {
      modeItem.set('<b>Weather uses:</b> search a city above');
    }
  }

  // Visibility via Clay's native manipulators (adds/removes the "hide"
  // class) — keeps Clay's sibling margin logic intact, unlike inline
  // display styles.
  function set_visible(item, show) {
    if (!item) return;
    if (show) { item.show(); } else { item.hide(); }
  }

  // Manual mode shows the search block (field, button, results) + coords;
  // the resolved-city store input is always hidden (the mode line at the
  // top of the section carries it).
  function apply_mode(items, manual) {
    set_visible(items.searchField, manual);
    set_visible(items.searchBtn, manual);
    set_visible(items.results, manual);
    set_visible(items.coords, manual);
    set_visible(items.resolved, false);
  }

  function geocode(query, resultsItem, modeItem, skip_hint) {
    var q = skip_hint ? { base: query, cc: null } : parse_query(query);
    var url = 'https://geocoding-api.open-meteo.com/v1/search' +
      '?name=' + encodeURIComponent(q.base) +
      '&count=5&language=en&format=json';
    resultsItem.set('<em>Searching...</em>');
    var req = new XMLHttpRequest();
    req.onload = function() {
      var results;
      try {
        results = JSON.parse(req.responseText).results || [];
      } catch (e) {
        results = [];
      }
      if (req.status !== 200 || results.length === 0) {
        // A "name, CC" query can return nothing for its base word — retry
        // once with the raw string (full-text path) before giving up.
        if (!skip_hint && query.indexOf(',') >= 0) {
          geocode(query, resultsItem, modeItem, true);
          return;
        }
        resultsItem.set('<em>No city found.</em>');
        return;
      }
      if (q.cc) {
        // Country hint: surface that country's match first in the list.
        for (var k = 0; k < results.length; k++) {
          if (String(results[k].country_code || '').toUpperCase() === q.cc) {
            var hit = results.splice(k, 1)[0];
            results.unshift(hit);
            break;
          }
        }
      }
      var html = '<ul class="clay-result-list" style="margin:0.4em 0;' +
        'padding:0;list-style:none">';
      for (var i = 0; i < results.length; i++) {
        var r = results[i];
        var name = r.name + (r.admin1 ? ', ' + r.admin1 : '') +
          (r.country_code ? ' (' + r.country_code + ')' : '');
        html += '<li style="margin:0.15em 0"><a class="city-result"' +
          ' data-lat="' + r.latitude + '" data-lon="' + r.longitude +
          '" data-name="' + escape_html(name) +
          '" href="#" style="text-decoration:none">' + escape_html(name) +
          '</a></li>';
      }
      html += '</ul>';
      resultsItem.set(html);
      var links = document.querySelectorAll('.city-result');
      for (var j = 0; j < links.length; j++) {
        links[j].onclick = function(ev) {
          ev.preventDefault();
          var lat = this.getAttribute('data-lat');
          var lon = this.getAttribute('data-lon');
          var cityName = this.getAttribute('data-name');
          clayConfig.getItemByMessageKey('KEY_LATITUDE')
            .set(lat + ', ' + lon);
          var resolved = clayConfig.getItemByMessageKey(
            'KEY_LOCATION_RESOLVED');
          if (resolved) resolved.set(cityName);
          if (modeItem) {
            mode_item(modeItem, true, lat + ', ' + lon, cityName);
          }
          resultsItem.set(''); // the mode line carries the confirmation
        };
      }
    };
    req.onerror = function() {
      resultsItem.set('<em>Search failed - check network.</em>');
    };
    req.open('GET', url);
    req.send();
  }

  clayConfig.on(clayConfig.EVENTS.AFTER_BUILD, function() {
    var btn = clayConfig.getItemById('reset-colors-btn');
    if (btn) {
      btn.on('click', function() {
        clayConfig.getItemByMessageKey('KEY_COLOR_TIME').set('aaffff');
        clayConfig.getItemByMessageKey('KEY_COLOR_VALUE').set('ffffff');
        clayConfig.getItemByMessageKey('KEY_COLOR_LABEL').set('55aaff');
        clayConfig.getItemByMessageKey('KEY_COLOR_HEADER').set('00aaff');
        clayConfig.getItemByMessageKey('KEY_COLOR_WARN').set('ff8800');
      });
    }

    // Restore the manual/GPS mode from the saved toggle, apply the item
    // visibility and refresh the mode line; the resolved-city store stays
    // hidden (read-only anyway, best effort).
    var manualItem = clayConfig.getItemByMessageKey('KEY_LOCATION_MANUAL');
    var latItem = clayConfig.getItemByMessageKey('KEY_LATITUDE');
    var resolvedItem = clayConfig.getItemByMessageKey(
      'KEY_LOCATION_RESOLVED');
    var results = clayConfig.getItemById('location-results');
    var items = {
      searchField: clayConfig.getItemById('location-search'),
      searchBtn: clayConfig.getItemById('location-search-btn'),
      coords: latItem,
      resolved: resolvedItem,
      results: results
    };
    var ro = document.querySelector('[name="resolved-field"]');
    if (ro) ro.setAttribute('readonly', 'readonly');

    // Self-contained search block: kill Clay's per-component separator line
    // inside it (a :after pseudo-element — inline styles cannot touch it).
    // The coords field keeps its line: the single separator between the
    // search block and the lat/lon block.
    if (!document.getElementById('clay-search-css')) {
      var st = document.createElement('style');
      st.id = 'clay-search-css';
      st.textContent = '.component.clay-no-sep:after { display: none; }';
      document.head.appendChild(st);
    }
    var mark = function(name) {
      var el = document.querySelector('[name="' + name + '"]');
      var comp = el && el.closest('.component');
      if (comp) comp.classList.add('clay-no-sep');
    };
    mark('search-field');
    mark('search-btn-el');
    var btnEl = document.querySelector('[name="search-btn-el"]');
    var btnComp = btnEl && btnEl.closest('.component');
    var resComp = btnComp && btnComp.nextElementSibling;
    if (resComp && resComp.classList.contains('component')) {
      resComp.classList.add('clay-no-sep');
    }

    var modeLine = clayConfig.getItemById('location-mode');
    var searchInput = items.searchField;
    if (results && modeLine && latItem && searchInput && items.searchBtn) {
      var coords = String(latItem.get() || '').trim();
      var city = resolvedItem ? String(resolvedItem.get() || '').trim() : '';
      var manual = manualItem ? !!manualItem.get() : false;
      apply_mode(items, manual);
      mode_item(modeLine, manual, coords, city);
      var tEl = document.querySelector('[name="manual-toggle"]');
      if (tEl) tEl.addEventListener('change', function() {
        var on = tEl.checked;
        apply_mode(items, on);
        mode_item(modeLine, on, coords, city);
      });
      items.searchBtn.on('click', function() {
        var q = String(searchInput.get() || '').trim();
        if (q.length < 2) {
          results.set('<em>Type at least 2 characters.</em>');
          return;
        }
        geocode(q, results, modeLine);
      });
    }
  });
};
