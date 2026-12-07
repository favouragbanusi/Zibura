-- Gift cards. Paste all of this into the D1 console once. It is safe to run twice.
-- A card's balance is the sum of its ledger rows (gift_card_tx): the issue row adds the amount, every spend is a negative row.
-- Amounts are in the smallest unit of the card's currency (cents).

CREATE TABLE IF NOT EXISTS gift_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,          -- ZIB plus 12 characters, no dashes
  currency TEXT NOT NULL,
  amount INTEGER NOT NULL,            -- the value it was bought for
  status TEXT NOT NULL,               -- pending (not paid yet), active, cancelled
  for_self INTEGER NOT NULL DEFAULT 0,
  buyer_name TEXT,
  buyer_email TEXT,
  recipient_name TEXT,
  recipient_email TEXT,
  message TEXT,
  stripe_session TEXT,
  payment_intent TEXT,
  emailed_at TEXT,
  created_at TEXT NOT NULL,
  activated_at TEXT
);
CREATE INDEX IF NOT EXISTS gift_cards_session ON gift_cards (stripe_session);
CREATE INDEX IF NOT EXISTS gift_cards_pi ON gift_cards (payment_intent);

CREATE TABLE IF NOT EXISTS gift_card_tx (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id INTEGER NOT NULL,
  kind TEXT NOT NULL,                 -- issue, hold, restore, adjust, cancel
  amount INTEGER NOT NULL,            -- plus adds to the balance, minus takes from it
  state TEXT NOT NULL,                -- final, held (waiting for payment), released
  session TEXT,                       -- the Stripe checkout the row belongs to
  payment_intent TEXT,
  expires_at INTEGER,                 -- held rows stop counting at this time (milliseconds)
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS gift_card_tx_card ON gift_card_tx (card_id);
CREATE INDEX IF NOT EXISTS gift_card_tx_session ON gift_card_tx (session);
