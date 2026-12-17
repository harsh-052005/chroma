# Chroma

[Open the live scanner](https://harsh-052005.github.io/chroma/) · [Build and deployment status](https://github.com/harsh-052005/chroma/actions/workflows/pages.yml)

Measure the colors of objects with a webcam. Chroma shows RGB, HEX, HSL and the closest CSS color name in real time. Camera frames stay on your device.

![Chroma camera workspace before camera access](docs/preview.png)

## Scan a color

1. Open Chroma in a current browser with a camera. Click **Start Camera** and allow video access.
2. Place an object in diffuse light. Click or tap the preview to move the crosshair. Choose a 1, 5, 11 or 25 pixel square to sample.
3. Freeze the frame, copy a reading or save a color. Export the palette as JSON, CSV or PNG.

| Key | Action |
| --- | --- |
| Space | Freeze or resume |
| C | Copy HEX |
| S | Save color |

For more consistent readings, place a white sheet under the same lighting as the object, aim at it and select **Settings → Calibrate white**. Calibration resets when the camera stops. Camera exposure, white balance and lighting affect the results. Treat readings as estimates. Manual controls depend on browser and camera support.

Chroma stores the last 20 distinct saved colors and theme preference in browser local storage. Clearing site data removes them. The app requests video only and uses no analytics, account or application server.

## Run locally

Use Node.js 26 (see [.nvmrc](.nvmrc)), npm and a modern browser. Dependencies are pinned in [package-lock.json](package-lock.json). No API keys or environment files are required.

```sh
git clone https://github.com/harsh-052005/chroma.git
cd chroma
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Camera access requires localhost or HTTPS. If permission is denied, check both browser site permissions and system camera settings.

## Build and test

```sh
npm run build
npm test
npm run preview
```

The build type-checks TypeScript and bundles the React app into `dist/`. Tests use installed Google Chrome through Playwright, start their own preview server and supply a synthetic video stream. They cover sampling, mirroring, freeze, saved history, downloads, mobile layout and permission recovery.

## Deployment

[GitHub Actions](.github/workflows/pages.yml) checks pull requests and publishes successful builds from main to GitHub Pages. To deploy a fork, choose **GitHub Actions** under **Settings → Pages** and run the workflow. Relative asset paths also allow serving `dist/` from another HTTPS static host.

## License

[ISC](LICENSE)
