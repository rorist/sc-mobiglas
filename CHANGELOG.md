# Changelog: sc-mobiglas

## [0.3.6] - 2026-12-02

### Added

- **Country hint**: type "Zurich, CH" to surface the Swiss city first in the results.
- **Resolved city**: the picked city is stored and shown in the "Weather uses" line.

### Changed

- **Location mode**: phone GPS by default; the toggle reveals the search and a fused "Latitude, Longitude" field.

## [0.3.5] - 2026-12-01

### Added

- **Fixed location**: country-code hints ("Zurich, CH") win over distant namesakes.

## [0.3.4] - 2026-12-01

### Fixed

- **City search**: geocoding moved into the app after the settings-page search failed.

## [0.3.3] - 2026-12-01

### Added

- **Fixed weather location**: a city set in the settings replaces the phone GPS.

## [0.3.2] - 2026-10-07

### Changed

- **MEDICAL rings**: grow to the free space, values up to 18px.
- **Time & date**: even vertical spacing, floating date.
- **Spacing**: more air under titles and above the bottom edge.

### Fixed

- **Round displays**: the constructor logo shows again on Pebble Round 2.

## [0.3.1] - 2026-10-04

### Fixed

- **Sunrise time**: paired weather rows split their width evenly, no more truncation.

## [0.3.0] - 2026-09-30

Full platform support: Pebble Round 2 and Pebble 2 Duo each get a tailored layout.

### Added

- **Weather cache**: returning to the watchface shows the last weather instantly.

### Changed

- **Auto-sizing time**: the clock grows when fewer panels are enabled.
- **Round displays**: layout follows the screen shape with a seamless background.
- **ENVIRON flow**: metrics wrap like text on wide panels, pack tightly on narrow ones.
- **B&W displays**: MEDICAL and ENVIRON reworked for the 144px screen.
- **B&W logo**: clean white silhouette beside the time.

### Fixed

- **Round displays**: clipped corners, header and battery row back inside the bezel.
- **Hero clock**: the time can no longer be truncated.
- **Logos**: per-platform assets render crisp and centered everywhere.
- **ENVIRON packing**: icons and full rows kept whenever they fit.
- **B&W displays**: warnings and gauge tracks render white, not invisible black.

## [0.2.0] - 2026-09-28

### Added

- **Configurable metrics**: choose what each panel displays from the settings.
- **MEDICAL**: up to 8 health metrics.
- **ENVIRON**: toggle weather, wind, humidity, UV, sunrise/sunset individually.
- **SYSTEMS**: toggle battery and Bluetooth indicators.
- **Date display**: `DOW DD MON` under the time.
- **Hero mode**: larger time when the panel is alone on screen.

### Changed

- **SYSTEMS redesign**: battery bar and Bluetooth status on one line.

### Fixed

- **Constructor logos**: no more overlap with the time.
- **Bluetooth icon color**: follows the label color setting.
- **Android settings**: multi-select options now apply on real phones.

## [0.1.0] - 2026-09-23

Initial release.

### Added

- **mobiGlas layout**: time, weather, health and battery panels in a sci-fi look.
- **Time formats**: 12h and 24h.
- **Live weather**: temperature, conditions, wind, humidity, UV, sunrise/sunset.
- **Health**: heart rate and daily steps.
- **Logos**: 9 manufacturer logos.
- **Colors**: 5 accent colors with a reset button.
- **Panels**: toggle MEDICAL, ENVIRON, SYSTEMS on or off.

### Notes

- **B&W watches**: colors render white and the logo is hidden (screen too narrow).
