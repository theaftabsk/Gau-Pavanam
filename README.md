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
- [qr-generator.html](file:///c:/Users/aftab/Downloads/Gau%20pavanam/qr-generator.html) — Standalone Packaging QR Code Generator for creating print-ready **SVG** and **1200×1200 PNG** QR codes.
- [js/config.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/config.js) — Single configuration file for phone number, WhatsApp number, email, address, domain URL, products, and gallery photos.
- [css/styles.css](file:///c:/Users/aftab/Downloads/Gau%20pavanam/css/styles.css) — Responsive warm sandalwood & temple-gold stylesheet.
- [js/main.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/main.js) — Hydrates contact links, category filters, mobile drawer, lightbox, and WhatsApp enquiry form.
- [js/qr-engine.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/qr-engine.js) — Offline-capable ISO-18004 QR Code encoder.

## Quick Customization Before Going Live
1. Open [js/config.js](file:///c:/Users/aftab/Downloads/Gau%20pavanam/js/config.js) and update:
   - `domainUrl` (your permanent domain, e.g. `https://gaupavanam.com`)
   - `whatsappNumber`, `phoneDisplay`, `email`, `address`, and `businessHours`
   - Product descriptions, pack sizes/weights, or swap image paths in `assets/images/` with real photos of Nikil's printed labels and packets.
2. Deploy the entire folder as a static site (Netlify, Vercel, Cloudflare Pages, GitHub Pages, or shared cPanel hosting) on your **permanent domain**.
3. Open `qr-generator.html` in a browser, verify your permanent live URL, download the **SVG** or **PNG**, and test scanning with a phone camera before printing stickers in bulk.
