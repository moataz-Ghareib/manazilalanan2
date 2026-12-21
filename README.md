# Landing page — project 117

The pages are served by the main site from `public/project-117/`:

- `/project-117` → full version (`index.html`)
- `/project-117/short` → short version (`short.html`)

They use the site's own images and videos (`/images`, `/videos`).

This folder holds only the Tailwind source. After changing classes in the HTML or the
styles in `src/input.css`, rebuild the CSS and commit it:

```bash
cd landing-manazill
npm install
npm run build   # writes public/project-117/assets/css/styles.css
```

The unit data (prices, areas) is in the HTML cards and in `UNITS` at the top of
`public/project-117/assets/js/main.js`: change both.
