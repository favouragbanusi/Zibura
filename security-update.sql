-- Paste all of this into the D1 Console once. It adds the table that powers rate limiting (login, sign up, reviews, forms and the admin key).

CREATE TABLE IF NOT EXISTS rate_limits (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
