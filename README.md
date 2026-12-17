# Hari K — Portfolio OS

Use Node.js 22.19 or later within 22.x. Open a terminal in the extracted
`hari-portfolio` folder and run these commands in order.

```sh
npm ci
npm run dev -- --port 3001
```

Open [the studio](http://localhost:3001/) and press Enter to explore the
portfolio. [Open the desktop directly](http://localhost:3001/os) to skip
the camera transition. Press Ctrl+C in the terminal to stop the server.

For a production preview, stop the development server and run
`npm run build`, followed by `npm run start -- --port 3001`.

## Editing

- Portfolio content lives in `src/content/`.
- The editable Blender scene is `assets/studio/hari-studio-v6.blend`.
- The website loads the exported models from `public/models/`.
- See [Studio sources](docs/STUDIO-SOURCES.md) and [licenses](docs/licenses/)
  for credits. This archive contains the current scene and selected source
  assets. Historical Blender revisions and previous QA captures referenced
  in the documentation are kept separately.
