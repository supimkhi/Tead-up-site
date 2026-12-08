-- Pickup orders placed from the cart drawer. Additive only.
CREATE TABLE IF NOT EXISTS pickup_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  location TEXT NOT NULL,
  pickup_slot TEXT NOT NULL,
  pickup_label TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  total_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS pickup_orders_created ON pickup_orders (created_at);
