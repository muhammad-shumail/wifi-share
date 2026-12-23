# Wi-Fi Share

Share text and files between devices on the same Wi-Fi network. No accounts, no cloud.

## Features

- Share text or a file (up to 100 MB) and get a link and QR code
- Open it from any phone or laptop on the same network
- Shares expire after 30 minutes, or 24 hours with auto-expire off
- Expired and cleared files are deleted from disk

## Stack

React · TypeScript · Vite · Tailwind CSS · Express · Multer

## Run locally

You need Node.js 20.11+.

```bash
npm install
npm run dev
```

Open `http://<your-computer's-IP>:5000` so the links and QR codes work from other devices.

Production build:

```bash
npm run build
npm start
npm test      # builds, then runs the API tests
```

## Notes

- Shares are kept in memory, so they are lost when the server restarts. No database is needed.
- There is no authentication: anyone on the network can see and delete shares. Use it only on a network you trust.
