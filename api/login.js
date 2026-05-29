// api/login.js — delegate login by phone or email
const { getDb } = require("./_db");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { credential } = req.body || {};
  if (!credential || !credential.trim()) {
    return res.status(400).json({ error: "Please enter your phone number or email." });
  }

  const c = credential.trim().toLowerCase();

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT * FROM delegates
      WHERE LOWER(TRIM(phone)) = ${c}
         OR LOWER(TRIM(email)) = ${c}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return res.status(404).json({ error: "No delegate found. Please check your phone or email." });
    }

    return res.status(200).json({ ok: true, delegate: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
};
