// Clay customFn — SC mobiGlas
// Runs inside the Clay config page (self-contained — no require available).
// 1. "Reset colors to defaults" button: sets the 5 color pickers back to
//    their defaults in the page; the user then hits Save.
// 2. City search: queries the Open-Meteo geocoding API and lets the user
//    pick a city — fills KEY_LATITUDE / KEY_LONGITUDE so the weather uses
//    a fixed location instead of the phone GPS.
module.exports = function(minified) {
  var clayConfig = this;
  var $ = minified.$;

  function geocode(query, resultsItem) {
    var url = 'https://geocoding-api.open-meteo.com/v1/search' +
      '?name=' + encodeURIComponent(query) +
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
        resultsItem.set('<em>No city found.</em>');
        return;
      }
      var html = '<ul class="clay-result-list" style="margin:0.4em 0;' +
        'padding:0;list-style:none">';
      for (var i = 0; i < results.length; i++) {
        var r = results[i];
        var name = r.name + (r.admin1 ? ', ' + r.admin1 : '') +
          (r.country_code ? ' (' + r.country_code + ')' : '');
        html += '<li style="margin:0.15em 0"><a class="city-result"' +
          ' data-lat="' + r.latitude + '" data-lon="' + r.longitude +
          '" data-name="' + name.replace(/"/g, '&quot;') +
          '" href="#" style="text-decoration:none">' + name + '</a></li>';
      }
      html += '</ul>';
      resultsItem.set(html);
      var links = $$('.city-result');
      for (var j = 0; j < links.length; j++) {
        links[j].onclick = function(ev) {
          ev.preventDefault();
          var lat = this.getAttribute('data-lat');
          var lon = this.getAttribute('data-lon');
          var cityName = this.getAttribute('data-name');
          clayConfig.getItemByMessageKey('KEY_LATITUDE').set(lat);
          clayConfig.getItemByMessageKey('KEY_LONGITUDE').set(lon);
          resultsItem.set('<b>Fixed location:</b> ' + cityName +
            ' (' + lat + ', ' + lon + ')');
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

    // Show the current fixed location (restored inputs), if any
    var latItem = clayConfig.getItemByMessageKey('KEY_LATITUDE');
    var lonItem = clayConfig.getItemByMessageKey('KEY_LONGITUDE');
    var results = clayConfig.getItemById('location-results');
    var searchBtn = clayConfig.getItemById('location-search-btn');
    var searchInput = clayConfig.getItemById('location-search');
    if (results && latItem && lonItem && searchBtn && searchInput) {
      var curLat = String(latItem.get() || '').trim();
      var curLon = String(lonItem.get() || '').trim();
      if (curLat !== '' && curLon !== '') {
        results.set('<b>Fixed location:</b> ' + curLat + ', ' + curLon);
      }
      searchBtn.on('click', function() {
        var q = String(searchInput.get() || '').trim();
        if (q.length < 2) {
          results.set('<em>Type at least 2 characters.</em>');
          return;
        }
        geocode(q, results);
      });
    }
  });
};
