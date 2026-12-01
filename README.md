# Gau Pavanam — Brand Website & Packaging QR Kit

A lightweight, mobile-first, traditional Indian brand website for **Gau Pavanam**, designed for customers scanning QR codes printed on Agarbatti, Cup Dhoop, Dhoop Sticks, and Incense Sticks packaging labels.

## Structure
- [index.html](file:///c:/Users/aftab/Downloads/Gau%20pavanam/index.html) — Main customer-facing website:
  - **Home** — Brand introduction and highlights
  - **About Us** — Brand story and Panchagavya/cow dung craftsmanship
  - **Our Products** — Category filter + cards for Agarbatti, Cup Dhoop, Dhoop Sticks, and Incense Sticks with direct WhatsApp enquiry buttons
  - **Product Gallery** — Click-to-enlarge lightbox showcase
  - **Contact Us** — Phone, WhatsApp, Email, Business Details, and instant WhatsApp enquiry form
  - **Footer** — Business summary and navigation
- [qr-generator.html](file:///c:/Users/aftab/Downloads/Gau%20pavanam/qr-generator.html) — Standalone Packaging QR Code Generator (accessible at `/qr-generator` on Vercel) for creating print-ready **SVG** and **1200×1200 PNG** QR codes.
- [vercel.json](file:///c:/Users/aftab/Downloads/Gau%20pavanam/vercel.json) — Vercel static deployment config with clean URLs (`/qr-generator`), asset caching, and security headers.
- [js/config.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/config.js) — Single configuration file for phone number, WhatsApp number, email, address, domain URL, products, and gallery photos.
- [css/styles.css](file:///c:/Users/aftab/Downloads/Gau%20pavanam/css/styles.css) — Responsive warm sandalwood & temple-gold stylesheet.
- [js/main.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/main.js) — Hydrates contact links, category filters, mobile drawer, lightbox, footer QR, and WhatsApp enquiry form.
- [js/qr-engine.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/qr-engine.js) — Offline-capable ISO-18004 QR Code encoder.

## Deploy to Vercel (Recommended)

### Option 1: One-Click via GitHub (No CLI needed)
1. Go to [https://vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Select the **`Gau-Pavanam`** repository (`theaftabsk/Gau-Pavanam`).
3. Leave Framework Preset as **Other** (already configured in `vercel.json`) and click **Deploy**.
4. Once live, open `https://your-project.vercel.app/qr-generator` to generate and download your packaging QR code.
5. *(Recommended before bulk sticker printing)* Attach your permanent custom domain in **Vercel Project → Settings → Domains**.

### Option 2: Vercel CLI
```bash
npx vercel --prod
```

## Quick Customization Before Going Live
1. Open [js/config.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/config.js) and update:
   - `domainUrl` (your permanent domain, e.g. `https://gaupavanam.in`)
   - `whatsappNumber`, `phoneDisplay`, `email`, `address`, and `businessHours`
   - Product descriptions, pack sizes/weights, or swap image paths in `assets/images/` with real photos of Nikil's printed labels and packets.
2. Push changes to GitHub `main` — Vercel will automatically redeploy in seconds.
3. Open `/qr-generator` on your live domain, verify the permanent URL, download the **SVG** or **PNG**, and test scanning with a phone camera before printing stickers in bulk.
