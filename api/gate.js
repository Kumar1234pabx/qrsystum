// api/gate.js — delegate scans the gate QR poster, logs in then triggers check-in or checkout
const { getDb } = require("./_db");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { delegate_id, type } = req.body || {};
  if (!delegate_id || !type) return res.status(400).json({ error: "Missing delegate_id or type" });
  if (!["checkin","checkout"].includes(type)) return res.status(400).json({ error: "Invalid type" });

  try {
    const sql = getDb();
    const rows = await sql`SELECT * FROM delegates WHERE id = ${delegate_id} LIMIT 1`;
    if (rows.length === 0) return res.status(404).json({ error: "Delegate not found" });

    const d = rows[0];
    const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    if (type === "checkin") {
      await sql`UPDATE delegates SET checkin_time = ${now}, updated_at = NOW() WHERE id = ${delegate_id}`;
      await sql`INSERT INTO attendance_log (delegate_id, delegate_name, committee, class_name, action) VALUES (${d.id},${d.name},${d.committee},${d.class_name},'CHECK-IN')`;
    } else {
      await sql`UPDATE delegates SET checkout_time = ${now}, updated_at = NOW() WHERE id = ${delegate_id}`;
      await sql`INSERT INTO attendance_log (delegate_id, delegate_name, committee, class_name, action) VALUES (${d.id},${d.name},${d.committee},${d.class_name},'CHECK-OUT')`;
    }

    const [updated] = await sql`SELECT * FROM delegates WHERE id = ${delegate_id}`;
    return res.status(200).json({ ok: true, delegate: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
