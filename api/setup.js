// api/setup.js — run once to create tables and seed delegates
const { getDb, SEED_DELEGATES } = require("./_db");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  // Only allow POST with correct admin key
  const { key } = req.body || {};
  if (req.method !== "POST" || key !== process.env.ADMIN_KEY) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const sql = getDb();

    // Create delegates table
    await sql`
      CREATE TABLE IF NOT EXISTS delegates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        class_name TEXT,
        portfolio TEXT,
        committee TEXT,
        phone TEXT,
        email TEXT,
        checkin_time TEXT,
        checkout_time TEXT,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    // Create attendance_log table
    await sql`
      CREATE TABLE IF NOT EXISTS attendance_log (
        log_id SERIAL PRIMARY KEY,
        delegate_id TEXT,
        delegate_name TEXT,
        committee TEXT,
        class_name TEXT,
        action TEXT,
        timestamp TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    // Seed delegates (skip if already exist)
    for (const d of SEED_DELEGATES) {
      await sql`
        INSERT INTO delegates (id, name, class_name, portfolio, committee, phone, email)
        VALUES (${d.id}, ${d.name}, ${d.class_name}, ${d.portfolio}, ${d.committee}, ${d.phone}, ${d.email})
        ON CONFLICT (id) DO NOTHING
      `;
    }

    return res.status(200).json({ ok: true, seeded: SEED_DELEGATES.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};
