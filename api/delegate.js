// api/delegate.js — get delegate by ID
const { getDb } = require("./_db");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: "Missing id" });

  try {
    const sql = getDb();
    const rows = await sql`SELECT * FROM delegates WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    return res.status(200).json({ ok: true, delegate: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
