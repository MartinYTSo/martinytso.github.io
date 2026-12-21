# martinytso.github.io

Personal site of Martin So, live at https://martinytso.github.io.

Vite, React, TypeScript and three.js. The hero is a 3D intelligence pipeline that the camera moves through as you scroll.

## Edit the content

All text, projects, roles and links are in `src/content.ts`. Project images are in `src/assets/` (WebP, 960 px wide).

## Run it

```bash
npm install
npm run dev     # local preview at http://localhost:5173
npm test        # unit tests
npm run build   # production build into dist/
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages.
One-time setup: repository Settings > Pages > Source = **GitHub Actions**.
