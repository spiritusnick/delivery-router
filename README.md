# Delivery router

Turns a day's unfulfilled Shopify orders into an ordered delivery route, with a link the driver can open on a phone.

I built this for local deliveries at my small coffee company. This is a cleaned public copy: every order and customer in it is made up.

![The planning screen](docs/admin.png)

## What it does

- Pulls open, unfulfilled orders and drops cancelled, refunded and pickup ones.
- Splits them into orders inside the delivery radius and orders to ship.
- Puts the stops in a sensible order, with arrival times that allow for time at each door.
- Gives the driver one link with stops, notes and tap to call. No login.
- Splits long routes into Google Maps links that pick up where the last one ended.

<img src="docs/driver.png" width="260" alt="The driver's phone view">

## Try it

Needs Node 20 or later. No accounts needed: without keys it runs on sample orders and a built in route finder.

```bash
npm install
npm run build
npm start        # http://localhost:3001
npm test
```

To use a real store, copy `.env.example` to `.env` and `client/.env.example` to `client/.env`, fill them in, and build again.

## Keeping customer data private

- With a real store connected, it will not start without an admin password.
- A driver link shows one route only, uses a long random id, and deletes itself after 7 days.
- Order notes are always shown as plain text, never as HTML.
- It listens on your own computer unless you set `HOST`, and that needs the password too. Put it behind https if you host it.

## How it orders the stops

With a Google key, the Directions API orders up to 23 stops at a time. Longer routes go out in chunks, nearest first. Without a key, `server/src/optimize.js` uses nearest neighbour, then 2-opt.

React, Vite, Tailwind, Express and SQLite. Built with Claude Code.
