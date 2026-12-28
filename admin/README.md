# TNHOA Admin

Independent Next.js application for TNHOA Super Admin, Admin, and Area Admin users.

## Local development

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

The app runs at `http://localhost:3001` and uses the shared backend API configured by `NEXT_PUBLIC_API_URL`.

## Configuration

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Shared Express/MongoDB API origin |
| `NEXT_PUBLIC_PUBLIC_SITE_URL` | Public TNHOA website origin |
| `NEXT_PUBLIC_ADMIN_URL` | This admin application's public origin |

Production builds use static export output in `out/`. The build also creates the
flat React Server Component payload aliases required for client-side navigation
on static hosts. Deploy the complete contents of `out/` to `admin.tnhoa.in`,
preserving the route directories and `_next/` assets, and configure the backend
`ADMIN_ORIGIN` with the exact HTTPS origin.
