// Clay customFn — SC mobiGlas
// Runs inside the Clay config page (self-contained — no require available).
// The page is opened as a data: URI on phones (opaque origin), so outbound
// network requests are blocked there — keep this page network-free.
// City geocoding for the fixed location lives in the PKJS side (weather.js),
// which CAN make requests. This customFn only wires UI helpers:
// "Reset colors to defaults" sets the 5 color pickers back to their
// defaults in the page; the user then hits Save.
module.exports = function (minified) {
  var clayConfig = this;

  clayConfig.on(clayConfig.EVENTS.AFTER_BUILD, function () {
    var btn = clayConfig.getItemById('reset-colors-btn');
    if (!btn) return;
    btn.on('click', function () {
      clayConfig.getItemByMessageKey('KEY_COLOR_TIME').set('aaffff');
      clayConfig.getItemByMessageKey('KEY_COLOR_VALUE').set('ffffff');
      clayConfig.getItemByMessageKey('KEY_COLOR_LABEL').set('55aaff');
      clayConfig.getItemByMessageKey('KEY_COLOR_HEADER').set('00aaff');
      clayConfig.getItemByMessageKey('KEY_COLOR_WARN').set('ff8800');
    });
  });
};
