# Rise Set Calendar

Sun and moon rise and set times, day lengths, twilights and moon phases as a calendar.

**Use it online:** https://vpksoft.github.io/rise-set-calendar/ — open it in a browser, or install it as an app from the browser's address bar or menu (*Install app* / *Add to Home Screen*). It works offline after the first visit.

A React and TypeScript re-implementation of the archived Windows Forms application
[SunMoonCalendar](https://github.com/VPKSoft/SunMoonCalendar).

## Features
- **Sun calendar**: sunrise, sunset, solar noon, the sun's altitude at noon and the day length of every day of the
  month, with ISO week numbers; midnight sun and polar night are shown as such.
- **Moon calendar**: moonrise, moonset, the phase drawn tilted as it is seen in the sky at the location when the
  moon is highest (or upright, mirrored in the southern hemisphere), the illuminated fraction and the exact moments
  of the principal phases. The tilt is the bright limb's position angle minus the parallactic angle (Meeus,
  *Astronomical Algorithms*, 48.5 and 14.1), computed from astronomy-engine's coordinates.
  Supermoons are marked with a star: full moons at least 90 % of the way from the apogee to the perigee of the
  moon's current orbit.
- **Day in detail**: the altitude of the sun and the moon over the day on the colors of the night, the twilights and
  the daylight, with the altitude and compass direction under the pointer, and the list of the twilight periods.
- **Selected day** summary and the **upcoming moon phases**.
- **Location**: search places by name, use the device's location, pick a point on an OpenStreetMap map or type the
  coordinates. The time zone follows the coordinates (offline lookup) and the times respect daylight saving time.
- English and Finnish, light and dark theme, Monday / Sunday / Saturday as the first day of the week, 24 / 12-hour
  clock. The calculations run offline in the browser.

## Libraries and services
| What | Used for | License |
| --- | --- | --- |
| [astronomy-engine](https://github.com/cosinekitty/astronomy) | All sun and moon calculations: rise / set, twilights, solar noon, positions, phases, supermoons, the moon's tilt | MIT |
| [@photostructure/tz-lookup](https://github.com/photostructure/tz-lookup) | The time zone of a coordinate, offline | CC0-1.0 |
| [Leaflet](https://leafletjs.com) | The map of the location dialog | BSD-2-Clause |
| [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api) | Place search by name (data from [GeoNames](https://www.geonames.org), CC BY 4.0) and the elevation of a point | CC BY 4.0, free for non-commercial use, no API key |
| [OpenStreetMap Nominatim](https://nominatim.org) | The name of a point picked on the map ([usage policy](https://operations.osmfoundation.org/policies/nominatim/): called only on a user action) | ODbL |
| [OpenStreetMap tiles](https://www.openstreetmap.org) | The map images ([tile usage policy](https://operations.osmfoundation.org/policies/tiles/)) | ODbL |

The place services receive only the search text or the picked coordinates, and only when the user searches or picks
a place. Google Maps was considered, but it needs an API key with billing, which a public client-side app would have
to ship to every browser.

Built with React, Vite, Ant Design, i18next, styled-components, Font Awesome and `vite-plugin-pwa`.

## Development
```bash
npm install
npm run dev
```

- `npm run build`: type-check and build into `dist`
- `npm test`: run the unit and component tests (Vitest); `npm run test:watch` to watch
- `npm run lint`: run Biome lint, format and check; `npm run lint-fix` to fix
- `npm run generate-pwa-assets`: regenerate the PWA icons from `public/app-icon.svg`

The application name, description, colors, copyright and URLs are in `app.config.json`.

Every push to `develop` is built and published to GitHub Pages by `.github/workflows/deploy-pages.yml` once GitHub Pages is on (*GitHub Actions* source in the [repository settings](https://github.com/VPKSoft/rise-set-calendar/settings/pages)); until then the workflow is skipped.
A merge that changes the version in `package.json` creates a `vX.Y.Z` tag and a GitHub release (`.github/workflows/release.yml`).

## Project layout
| Path | Contents |
| --- | --- |
| `src/Astronomy/SunMoon.ts` | The sun and moon calculations on top of astronomy-engine |
| `src/Astronomy/Zoned.ts` | Calendar dates and IANA time zones with the `Intl` API |
| `src/Geo/Geocoding.ts` | Place search, reverse geocoding, elevation and time zone lookup |
| `src/Views/CalendarView.tsx` | The main view: month calendars, day details, moon phases |
| `src/Components/` | The month grid, the day chart, the moon phase icon, the map and the lists |
| `src/Popups/LocationPopup.tsx` | The location dialog |

## License
[MIT](LICENSE) © 2016-2026 VPKSoft
