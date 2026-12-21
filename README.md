# Komin DIY Electronic Web Store

React and TypeScript storefront built with Vite and React Router. See [Agent.md](Agent.md) for the feature plan.

## Local development

```sh
npm ci
npm run dev
```

Run the project checks and preview a production build locally.

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

## Customer API

Set `VITE_API_BASE_URL` in `.env` or `.env.local` using [.env.example](.env.example). The base URL includes `/api/v1`. Home and Collections read the published catalog from `GET /stocks` and the newest store banner from `GET /banners?limit=1`.

## Customer sessions

Vite dev and preview mount the same-origin `/api/customer-auth/` handler. It forwards direct customer sign up and login requests to the configured Komin API and stores the login session in a `Secure`, `HttpOnly`, `SameSite=Strict` cookie. Open `http://localhost:3000` for account testing on the development machine. Account access from another device uses HTTPS.

## Hosting

Serve the Vite `dist` directory. Configure the static host to serve `index.html` for client-side routes such as `/product/pb1` or `/profile`, while serving existing static assets normally.

On Vercel, `vercel.json` rewrites `/api/customer-auth/*` to the Node.js function in `api/customer-auth.ts`. The function and Vite use the same customer API handler and cookie format.

Set `VITE_API_BASE_URL` in the Vercel deployment environment for both the storefront build and the function. Leave `KOMIN_KBZPAY_ORDER_ENABLED=false` until the live order contract is confirmed, then set it to `true` for the deployment that should create live orders. Redeploy after changing either value.

A signed-out request to `/api/customer-auth/session` on the deployed domain should return HTTP 200 with `{"session":null}`.
