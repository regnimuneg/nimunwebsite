# NIMUN Website

The website of NIMUN: [nimuneg.org](https://www.nimuneg.org). Built with Next.js (pages router),
TypeScript and Sass, hosted on Vercel. Pushing to `main` updates the live site.

## Run it locally

Images are stored in Git LFS, so [install it](https://git-lfs.com) before cloning.

```bash
git lfs pull                 # if images don't show up
npm install
cp .env.example .env.local   # then fill in what you need
npm run dev                  # http://localhost:3000
```

Before pushing, run `npm run build` and `npm run lint`.

## Pages

| Page | What it is |
| --- | --- |
| `/` | Home |
| `/IC27` | International Conference 2027 |
| `/payment` | IC'27 payment confirmation form |
| `/apply` | IC'27 application form. Open or closed: `APPLICATIONS_CLOSED` in `src/lib/ic27Waves.ts` |
| `/JNIMUN`, `/JNIMUN/...` | JNIMUN and its councils |
| `/merch` | Merch store. The page currently shows "closed"; its API needs `MERCH_STORE_OPEN=true` |
| `/IC26`, `/Archives`, `/MissionHistory`, `/Numbers`, `/hierarchy` | Past conference, archives and about pages |

## Where things are

| Folder | What's inside |
| --- | --- |
| `src/pages` | Pages, and the server routes in `src/pages/api` |
| `src/components` | Parts of pages |
| `src/data` | Texts and lists, such as `ic27.ts` |
| `src/lib` | Shared logic. `src/lib/server` only runs on the server |
| `src/styles` | Sass styles |
| `public` | Images and fonts |

## Changing IC'27 payments

Prices, seats, deadlines, refunds, policy images and the current wave are **not in this code**. Edit
the **Waves** and **Payment Settings** tabs of the payments spreadsheet and the site follows within
about a minute. See [GOOGLE_SHEETS_PAYMENTS_SETUP.md](GOOGLE_SHEETS_PAYMENTS_SETUP.md).

## Guides

The forms save to Google Sheets and Drive through Google Apps Script. Each guide has the script and
how to set it up.

| Guide | For | Setting |
| --- | --- | --- |
| [Payments](GOOGLE_SHEETS_PAYMENTS_SETUP.md) | `/payment` | `PAYMENT_WEBHOOK_URL` |
| [Applications](GOOGLE_SHEETS_WAVES_SETUP.md) | `/apply` | `APPLY_WEBHOOK_URL` |
| [Merch orders](GOOGLE_SHEETS_MERCH_SETUP.md) | `/merch` | `MERCH_WEBHOOK_URL` |
| [Merch receipts](GOOGLE_DRIVE_SETUP.md) | `/merch` uploads | `DRIVE_WEBHOOK_URL` |

All settings are listed in `.env.example`. The live values are in Vercel. Treat the webhook links like
passwords: never commit them.
