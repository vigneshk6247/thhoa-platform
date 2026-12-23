This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## MilesWeb static export

The public site is exported to `frontend/out`. The build also creates flat aliases
for nested React Server Component payloads so Next.js client navigation works on
static hosts without rewrite rules.

Build from the repository root in PowerShell:

```powershell
Set-Location frontend
npm ci
$env:NEXT_PUBLIC_API_URL = "https://tnthoa.viduthii.com"
npm run build
```

`NEXT_PUBLIC_API_URL` is the API origin; the frontend adds `/api/v1`. It is
embedded in the generated JavaScript at build time. The production API must allow
requests from `https://tnhoa.in`.

Back up the current `tnhoa.in` document root, then replace its exported files
with the **contents** of `frontend/out` (including `_next` and all route
directories). Do not upload the `out` folder as an extra directory, merge with
old build files, or upload HTML and JavaScript from different builds. The root
`index.html` should be directly in the domain document root. Extracting a ZIP
of the `out` contents there is suitable; alternatively upload the contents with
their directory structure preserved.

The production server currently identifies as OpenResty, so Apache `.htaccess`
rules are not a reliable deployment fix. The generated aliases remove the need
for RSC rewrite rules. After upload, verify that `/about/`,
`/membership/register/`, and
`/about/__next.about.__PAGE__.txt` return HTTP 200, then test client-side
navigation among News, Gallery, Membership, and Contact.
