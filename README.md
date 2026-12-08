# Tea'd Up Matcha

The website for Tea'd Up, a ceremonial grade matcha pop up bar.

Live (Higgsfield): https://teadup-order-bar.higgsfield.app

## What's on the site

- **Menu**: six layered drinks (Plain Jane, I'm Toasted, Berry Thirsty, Blue'd Up, GA Peach Cobbler, Pumpkin Spice) with milk, size and extra scoop options.
- **Layer by layer**: a 3D cup (three.js) that pours each drink one layer at a time, with a note for every layer.
- **Ingredients**: all 15 ingredients on the menu. Tap one to see which drinks use it.
- **Pickup cart**: a slide out cart with pickup location, time, name and mobile number. Orders get a pickup code and are saved to the site's database. Payment happens at the counter.
- **Visit**: pop up locations and contact details.

All images were generated with Higgsfield (FLUX.2) and contain no text, logos or people.
Addresses, phone numbers (555 range) and email (.example) are fictional sample details.
Prices are placeholders: $5 for 16 oz, 20 oz adds $1, an extra scoop adds $1.50.

## Layout

| Path | What it is |
|---|---|
| `standalone/index.html` | The whole page as one file. Open it in a browser with the `assets` folder beside it. Orders fall back to a local pickup code here because there is no server. |
| `app/src/teadup.html` | The same page, served at `/` by the Higgsfield site |
| `app/src/server.ts` | Serves the page and routes `POST /api/orders` |
| `app/src/lib/orders.server.ts` | Checks and prices each order on the server, then saves it |
| `app/migrations/0002_pickup_orders.sql` | The `pickup_orders` table |
| `app/public/assets/` | Generated images (WebP) |

## Editing the menu or prices

Menu data lives near the top of the script in `teadup.html` (`ING`, `DRINKS`, `OPTS`, `BASE`).
If you change prices or drinks, change the matching lists in `app/src/lib/orders.server.ts` too, since the server re-prices every order.

## Deploying

The `app/` folder is a Higgsfield website project (React 19 + TanStack Start on Cloudflare Workers).
Push changes to the Higgsfield copy of the project, then run:

```
higgsfield website deploy <website_id>
```

## Viewing orders

```
higgsfield website db rows <website_id> pickup_orders
```
