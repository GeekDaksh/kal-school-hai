# Web app (React + TypeScript + Vite)

The page that AWS Lambda serves. It builds to ONE self-contained `index.html`
(JS, CSS and fonts inlined), which is copied next to `lambda_function.py`.

```bash
cd web
npm install
npm run build          # -> dist/index.html
cp dist/index.html ../index.html
```

- `src/App.tsx`: the tool (photo or text, district/class/date, answer, proof line, feedback)
- `src/i18n.ts`: every label in English and Hindi
- `src/Fog.tsx`: the live fog background (paused off-screen, still under reduced motion)
- Fonts are self-hosted: Open Sans variable (wdth axis) and Noto Sans Devanagari, from the
  @fontsource packages (SIL Open Font License). Icons are from Lucide (ISC).
- Photos are read in the browser with Tesseract.js (`eng+hin`), loaded from jsDelivr.
