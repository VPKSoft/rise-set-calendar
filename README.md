# PWA template: React, Ant Design, Biome, i18next, styled-components, Font Awesome

A GitHub template for a [progressive web app](https://en.wikipedia.org/wiki/Progressive_web_app) (PWA):

- [React](https://react.dev) 19 with [TypeScript](https://www.typescriptlang.org) and [Vite](https://vite.dev)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app): offline support, an install prompt and an update toast
- [Ant Design](https://ant.design) with a light / dark theme switch and the antd texts in the UI language
- [i18next](https://www.i18next.com) / [react-i18next](https://react.i18next.com) with type-checked keys (English and Finnish)
- [styled-components](https://styled-components.com) and [classnames](https://github.com/JedWatson/classnames)
- [Font Awesome](https://fontawesome.com) icons
- [Biome](https://biomejs.dev) for linting and formatting, [Vitest](https://vitest.dev) and Testing Library for tests
- GitHub Actions: CI, deployment to GitHub Pages and automatic releases from the `package.json` version

## Getting started
1. Click **Use this template** on GitHub (or `gh repo create <name> --template VPKSoft/pwa-template-react-antd-biome-i18next-styled-fa --clone`).
2. Clone the new repository and install the dependencies:
   ```bash
   npm install
   ```
3. Run the initialization script and answer the questions (Enter accepts the default):
   ```bash
   npm run initialize
   ```
   It sets the application name, short name, description, npm package name, copyright holder and years
   (`LICENSE` and the About dialog), the URLs, the theme colors and the app icon, regenerates the PWA icons,
   rewrites this README for the new app and finally deletes itself. Every value can also be given as an option;
   see `npm run initialize -- --help`. For example:
   ```bash
   npm run initialize -- --yes --name "My App" --holder "Jane Doe" --icon ../my-icon.svg
   ```
4. To apply the repository settings as well (rebase merging only, `develop` as the default branch, the branch
   ruleset in `.github/rulesets/develop.json`: changes only through pull requests, and GitHub Pages deployed from
   GitHub Actions), push the `develop` branch and add `--setup-github` (needs the [GitHub CLI](https://cli.github.com)).
   Without it, turn on GitHub Pages in *Settings > Pages* with the *GitHub Actions* source; until then the deploy
   workflow is skipped.

## Development
```bash
npm run dev
```

- `npm run build`: type-check and build into `dist`
- `npm test`: run the unit and component tests (Vitest); `npm run test:watch` to watch
- `npm run lint`: run Biome lint, format and check; `npm run lint-fix` to fix
- `npm run generate-pwa-assets`: regenerate the PWA icons from the icon in `app.config.json`

## Project layout
| Path | Contents |
| --- | --- |
| `app.config.json` | Application name, description, colors, copyright, URLs and icon (used by the app, `index.html`, the PWA manifest and the icon generator) |
| `src/App.tsx` | The application shell: toolbar with dark mode, settings and about |
| `src/Views/HomeView.tsx` | The start view; replace it with your own |
| `src/Context/AntdThemeContext.tsx` | The antd theme (light / dark) and locale |
| `src/Localization/` | i18next setup and the translations (`Locales/En.ts` is the reference) |
| `src/Popups/` | The About and Settings dialogs |
| `src/PwaBadge.tsx` | The "new content available" toast of the service worker |
| `scripts/Initialize.ts` | The initialization script |

### Adding a language
Add `src/Localization/Locales/<Code>.ts` typed as `Translation`, then add it to `languages` and `resources` in
`src/Localization/I18n.ts` and the antd locale in `src/Context/AntdThemeContext.tsx`. The tests check that every
language has the same keys and placeholders.

## License
[MIT](LICENSE)
