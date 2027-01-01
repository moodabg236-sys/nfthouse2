-- Applied lazily by the Worker so existing databases keep working.
-- Setup still runs migrations/0001.sql. The Worker creates listing_orders,
-- adds artwork columns on items, and stores a fallback ETH/USD rate.
CREATE TABLE IF NOT EXISTS listing_orders(
 id TEXT PRIMARY KEY,
 contract_id TEXT NOT NULL UNIQUE,
 owner TEXT REFERENCES users(id),
 fee INTEGER,
 eth_usd INTEGER,
 artwork_count INTEGER,
 stamp TEXT DEFAULT CURRENT_TIMESTAMP
);
