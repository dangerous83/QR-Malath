# Helmet Zone by Malath

A bilingual campaign site with nine stable redirect paths, an English and Arabic visitor experience, two registration forms, a private staff area, scan reports and QR downloads. This repository contains source, brand assets and tests. Lead data and admin credentials live outside Git.

## Open on Windows

[Download the repository ZIP](https://github.com/dangerous83/QR-Malath/archive/refs/heads/main.zip), extract the folder, and open **Start-Helmet-Zone.cmd**. Install Node.js 24 first if it is missing. The first launch needs internet access to install dependencies. The launcher opens the app in your browser and shows the location of your private local staff key. Keep the command window open while using the app.

To try the dashboard, choose Staff access in the footer and paste the key saved in `%USERPROFILE%\.malath-helmet-zone\local-staff-key.txt`. The launcher stores registrations and settings in a private directory on this computer, separate from any hosted service. It selects a free local port at each launch. The local test codes point to this computer and cannot be used as campaign codes.

## Run on a computer or server

Use Node 24 and npm. Run `npm ci` and `npm test`. Create a private `.env` with `ADMIN_KEY` set to at least 24 random characters. Generate a key with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"`. Never put it in a client build variable.

Run `npm run build` and `npm start`. Open http://127.0.0.1:3000/ and follow Staff access in the footer or visit /#admin. For development use `npm run dev` on a trusted computer. The standalone server defaults to local access and a private .data directory. For hosting, use HTTPS, set HOST and PORT as needed, and mount DATA_DIR on persistent backed-up storage outside the web root. Use one standalone instance with this filesystem arrangement.

## Deploy and connect the domain

Use Vercel with Vite and the included Node function, or run the standalone server. Static GitHub Pages alone cannot process registrations, administer links or store scan data.

1. Connect a **private** Vercel Blob store through the Storage tab, scoped to the intended environment. Use its BLOB_READ_WRITE_TOKEN or connected BLOB_STORE_ID and OIDC. Never expose these as VITE variables. The application separates preview and production records. Use separate stores for separate trust boundaries.
2. Configure ADMIN_KEY separately in each environment. A change requires redeployment and invalidates previous sessions. Keep staff keys in Malath’s password manager. A signed HttpOnly session expires after eight hours. When ADMIN_PASSWORD_HASH is configured, staff enter the assigned password. It stores scrypt:salt:derived-key-hex (16-byte random salt and 64-byte scrypt output), while ADMIN_KEY stays private for session signing. Updating the password invalidates previous staff sessions. Never place a staff password in repository files.
3. Assign a durable Malath-controlled hostname, for example qr.malathinvestment.com, to the production service. Add the DNS record provided by the host. Confirm HTTPS and all nine paths on that hostname. Integrate the campaign into the existing website by linking its Helmet Zone menu to that hostname.
4. Set PUBLIC_ORIGIN to the verified HTTPS origin without a path and redeploy production. Test downloads are labelled TEST until this is done. Existing printed links depend on retaining the hostname, TLS, hosting, stored destinations and /q paths across migrations.
5. Transfer the repository, deployment, private storage and domain administration to Malath or grant its named owners full control, verify their access, and rotate all credentials.

## Staff guide

Sign in at /#admin. Choose **Edit** in the QR library. Updating a link changes what visitors see the next time they open the same printed address. Media supports direct HTTPS video and audio files, YouTube and Vimeo. Use a stable copy of the approved video on Malath-controlled hosting before physical distribution. The current film uses the existing website's versioned public file. The website, Instagram and WhatsApp destinations are taken from Malath’s site. Check all three with the campaign owner.

| Stable path | Default experience |
| --- | --- |
| /q/master | All eight options on /menu. Home and /discover show the slideshow only. |
| /q/video | Existing Malath kiosk film |
| /q/story | Written bilingual story until Aoun's approved narration is linked |
| /q/investors | Investor form |
| /q/riders | Individual or club form |
| /q/website | Malath website |
| /q/instagram | Malath Instagram |
| /q/anthem | Release notice until the approved track is linked |
| /q/whatsapp | WhatsApp contact |

The master and registration routes can also use external HTTPS destinations. Restore default to return to built-in pages. Offsite forms collect their own submissions. Save direct media links without sign-in requirements. Review the Arabic and English copy, media permissions, contact details, form fields and consent text with the campaign owner.

**Export** opens the sharing and print dialog. Download all produces a ZIP with 27 files. Each QR has four clear modules around the symbol, Q error correction, a PNG at least 2400 pixels wide, a scalable SVG and a vector PDF. Leave the white margin intact. Test a physical proof on iOS and Android before a print run.

**Analytics** uses UAE dates. Counts represent opens of /q links, menu selections and successful built-in form submissions, not unique people or physical camera scans. Known automated previews are filtered on the redirect. Test activity is isolated from production on Vercel. Deleting a lead keeps the anonymous aggregate event.

**Registrations** supports name, phone, email and reference search, type filters, CSV download and individual deletion. Protect exported files. Review and remove records according to Malath’s retention policy. The server does not send emails or WhatsApp messages. Handle inquiries from the staff area.

## Operations

Monitor storage operations and errors. This setup uses one small private object per event and registration. The dashboard aggregates event names and reads lead batches on demand. For larger campaigns, schedule archival, add distributed rate limits at the hosting edge and consider indexed database storage. Built-in rate limits are per running instance. Retain backups of settings and leads. If a media host changes filenames, update the corresponding destination in the QR library.

Source imagery uses Malath-provided logos and original generated campaign visualizations of black and red helmet-shaped coffee kiosks. Visualizations illustrate the concept. The project film remains the existing Malath film.

The Share QR control has a looping red illuminated border. Cards reveal with a short stagger and the hero has a gentle camera drift. Reduced-motion preferences disable decorative motion.
