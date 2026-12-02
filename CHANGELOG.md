# Changelog: sc-mobiglas

## [0.3.6] - 2026-12-02

### Fixed

- **City search**: back in the settings page with a proper results list — the page can now query the geocoding API directly (the Internet permissions declared for the app cover the settings page too). The plain text field is gone.

### Added

- **Country hint in the search**: type "Zurich, CH" and the Swiss city is surfaced first in the results.
- **Resolved city kept**: the picked city is stored in a hidden read-only field and shown in the "Weather uses" mode line — you always know what your fixed location is.

### Changed

- **GPS / fixed-location mode**: the location settings default to phone GPS; a toggle reveals the city search and the coordinates. One fused "Latitude, Longitude" field instead of two, and the settings always show what the weather uses (phone GPS / resolved city / manual coords).

## [0.3.5] - 2026-12-01

### Added

- **Fixed location**: country-code hints — type "Zurich, CH" and the Swiss city wins over distant namesakes. The resolved city is shown in the settings.

## [0.3.4] - 2026-12-01

### Fixed

- **City search for the weather location**: the settings page itself has no network access, so the search never worked there. Geocoding now happens in the app — type a city name in the settings and the weather uses it.

## [0.3.3] - 2026-12-01

### Added

- **Fixed weather location**: search a city in the settings; the weather uses it instead of the phone GPS — saves battery and works without GPS.

## [0.3.2] - 2026-10-07

### Changed

- **MEDICAL rings**: rings grow to use the free space and values scale up to 18px.
- **Time & date**: even vertical spacing — the date floats below the clock instead of hugging it.
- **Spacing**: more air under panel titles and above the bottom edge.

### Fixed

- **Round displays**: the constructor logo was hidden on Pebble Round 2; it now shows at full size beside the time.

## [0.3.1] - 2026-10-04

### Fixed

- **Sunrise time**: paired weather rows now split their width evenly, so sunrise/sunset (and humidity/UV) times are never truncated.

## [0.3.0] - 2026-09-30

Full platform support: the round **Pebble Round 2** and the black & white **Pebble 2 Duo** now each get a layout tailored to their screen. The clock auto-sizes to the space it gets and weather is cached for an instant return to the watchface.

### Added

- **Weather cache**: returning to the watchface shows the last weather instantly, up to 10 minutes old.

### Changed

- **Auto-sizing time**: the clock grows when fewer panels are enabled, always using the largest font that fits.
- **Round displays**: the layout follows the screen shape with a seamless background.
- **ENVIRON flow**: metrics wrap like text on wide panels and pack tightly on narrow ones.
- **B&W displays**: MEDICAL and ENVIRON are reworked for the 144px screen.
- **B&W logo**: the logo now fits beside the time as a clean white silhouette.

### Fixed

- **Round displays**: clipped corners, header and battery row are back inside the bezel.
- **Hero clock**: the time can no longer be truncated.
- **Logos**: pre-baked per-platform assets render crisp and centered on every display.
- **ENVIRON packing**: icons and full rows are kept whenever they fit.
- **B&W displays**: warnings and gauge tracks now render in white instead of invisible black.

## [0.2.0] - 2026-09-28

### Added

- **Configurable metrics**: choose what each panel displays from the settings.
- **MEDICAL**: up to 8 health metrics (BPM, steps, sleep, calories, distance, active minutes, resting calories, deep sleep).
- **ENVIRON**: toggle weather, wind, humidity, UV and sunrise/sunset individually.
- **SYSTEMS**: toggle battery and communication indicators.
- **Date display**: `DOW DD MON` shown under the time.
- **Hero mode**: larger time when the panel is alone on screen.

### Changed

- **SYSTEMS redesign**: battery bar and Bluetooth status on one line.

### Fixed

- **Constructor logos**: no more overlap with the time.
- **Bluetooth icon color**: follows the label color setting.
- **Android settings**: multi-select options now apply correctly on real phones.

## [0.1.0] - 2026-09-23

Initial release.

### Added

- **mobiGlas layout**: time, weather, health and battery panels in a clean sci-fi look.
- **Time formats**: 12h and 24h.
- **Live weather**: temperature, conditions, wind, humidity, UV index, sunrise/sunset.
- **Health**: heart rate and daily steps.
- **Logos**: 9 manufacturer logos to choose from.
- **Colors**: 5 accent colors with a reset button.
- **Panels**: toggle MEDICAL, ENVIRON and SYSTEMS on or off.

### Notes

- **B&W watches**: colors render as white and the logo is hidden, the screen is too narrow for both.
