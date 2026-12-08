// Off the Grid — real-money-ready skeleton (Stripe TEST mode by default)
// Copyright (c) 2026 Kevin Patrick O'Shea. MIT License.
const express = require('express');
const Stripe = require('stripe');

const key = process.env.STRIPE_SECRET_KEY || '';
const licensed = process.env.GAMBLING_LICENSE_CONFIRMED === 'true';
const jurisdictions = (process.env.LICENSED_JURISDICTIONS || '').split(',').filter(Boolean);

if (key.startsWith('sk_live_') && !licensed) {
  console.error('Refusing live keys: set GAMBLING_LICENSE_CONFIRMED=true only with a real gambling license.');
  process.exit(1);
}
const stripe = key ? new Stripe(key) : null;
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

// In-memory prototype ledger. Replace with Postgres + double-entry accounting.
const wallets = new Map(); // userId -> { balanceCents, kycVerified, jurisdiction }
const wallet = id => wallets.get(id) || wallets.set(id, { balanceCents: 0, kycVerified: false, jurisdiction: null }).get(id);

function requireEligible(req, res, next) {
  const w = wallet(req.body.userId);
  if (!w.kycVerified) return res.status(403).json({ error: 'KYC/age verification required' });
  if (licensed && !jurisdictions.includes(w.jurisdiction))
    return res.status(403).json({ error: 'Not in a licensed jurisdiction' });
  next();
}

// Deposit via Stripe Checkout (test card 4242...)
app.post('/api/deposit', requireEligible, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Stripe test key not configured' });
  const amount = Math.min(Math.max(req.body.amountCents | 0, 100), 1000000); // $1-$10,000
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price_data: { currency: 'usd', product_data: { name: 'Off the Grid deposit' }, unit_amount: amount }, quantity: 1 }],
    success_url: 'http://localhost:3000/?deposit=ok',
    cancel_url: 'http://localhost:3000/?deposit=cancel',
    metadata: { userId: req.body.userId },
  });
  res.json({ url: session.url });
});

// Place a bet: cap = min(balance, $10,000)
app.post('/api/bet', requireEligible, (req, res) => {
  const w = wallet(req.body.userId);
  const stake = req.body.stakeCents | 0;
  if (stake <= 0 || stake > Math.min(w.balanceCents, 1000000))
    return res.status(400).json({ error: 'Stake exceeds balance/$10,000 cap' });
  w.balanceCents -= stake;
  res.json({ balanceCents: w.balanceCents, bet: { stakeCents: stake, market: req.body.market } });
});

// League settlement: least screen time wins; good paid from bad, average refunded.
app.post('/api/settle-league', (req, res) => {
  const players = req.body.players; // [{userId, screenMinutes, stakeCents}]
  const avg = players.reduce((s, p) => s + p.screenMinutes, 0) / players.length;
  const bad = players.filter(p => p.screenMinutes > avg);
  const good = players.filter(p => p.screenMinutes < avg);
  const pool = bad.reduce((s, p) => s + p.stakeCents, 0);
  const results = players.map(p => {
    let delta = 0;
    if (p.screenMinutes === avg) delta = 0; // refunded (stake returned separately)
    else if (good.includes(p)) delta = good.length ? Math.floor(pool / good.length) : 0;
    else delta = -p.stakeCents;
    wallet(p.userId).balanceCents += delta + (p.screenMinutes >= avg ? 0 : p.stakeCents);
    return { userId: p.userId, deltaCents: delta };
  });
  res.json({ averageMinutes: avg, results });
});

app.get('/api/health', (_, res) => res.json({ ok: true, mode: key.startsWith('sk_live_') ? 'live' : 'test', licensed }));
app.listen(process.env.PORT || 3000, () => console.log('Off the Grid real-money-ready (test mode) on :3000'));
