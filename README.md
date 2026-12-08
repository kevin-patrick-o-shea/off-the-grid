# Off the Grid

Bet on who spends the least time on their devices.

Concept and design by Kevin Patrick O'Shea, built by Ziggy, his Muse assistant.

## Play
Open `index.html` in any browser (PC, iOS, Android). No accounts, no passwords.

## Features
- League betting on least screen time: good performers paid from bad, average refunded
- Peer-created bets on anything, capped at balance / $10,000
- Casino games with odds that drop as you play daily
- Vegetarian fee ladder, rescue/adopt/report fee discounts
- Screen-time fees and temporary bans
- Real-time-only dating room

## Real money
This release uses simulated money. Anyone deploying it with real money is
responsible for gambling licensing, age/identity verification, geolocation,
tax, and payment-processor rules in their jurisdiction.

## License
MIT — see LICENSE. Copyright (c) 2026 Kevin Patrick O'Shea.

## Server

`server.js` is a real-money-ready Node server using Stripe in test mode. Copy `.env.example` to `.env` and add your own test keys; never commit secrets.
