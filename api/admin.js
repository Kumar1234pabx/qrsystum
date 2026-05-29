// api/admin.js — all admin operations
const { getDb } = require("./_db");

const ADMIN_PASS = "523698741";

function authCheck(req) {
  const pass = req.headers["x-admin-pass"] || (req.body && req.body.pass);
  return pass === ADMIN_PASS;
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-admin-pass");
  if (req.method === "OPTIONS") return res.status(200).end();

  if (!authCheck(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const sql = getDb();
  const action = req.query.action;

  try {
    // ── GET all delegates ──────────────────────────────────────
    if (req.method === "GET" && action === "delegates") {
      const rows = await sql`
        SELECT * FROM delegates ORDER BY id ASC
      `;
      return res.status(200).json({ ok: true, delegates: rows });
    }

    // ── GET attendance log ─────────────────────────────────────
    if (req.method === "GET" && action === "log") {
      const rows = await sql`
        SELECT * FROM attendance_log ORDER BY timestamp DESC LIMIT 500
      `;
      return res.status(200).json({ ok: true, log: rows });
    }

    // ── GET stats ─────────────────────────────────────────────
    if (req.method === "GET" && action === "stats") {
      const [total] = await sql`SELECT COUNT(*) as c FROM delegates`;
      const [checkedIn] = await sql`SELECT COUNT(*) as c FROM delegates WHERE checkin_time IS NOT NULL AND checkin_time != ''`;
      const [checkedOut] = await sql`SELECT COUNT(*) as c FROM delegates WHERE checkout_time IS NOT NULL AND checkout_time != ''`;
      return res.status(200).json({
        ok: true,
        total: parseInt(total.c),
        checkedIn: parseInt(checkedIn.c),
        checkedOut: parseInt(checkedOut.c)
      });
    }

    // ── PATCH update delegate details ─────────────────────────
    if (req.method === "PATCH" && action === "update") {
      const { id, name, class_name, portfolio, committee, phone, email } = req.body;
      if (!id) return res.status(400).json({ error: "Missing id" });

      await sql`
        UPDATE delegates SET
          name = COALESCE(${name || null}, name),
          class_name = COALESCE(${class_name || null}, class_name),
          portfolio = COALESCE(${portfolio || null}, portfolio),
          committee = COALESCE(${committee || null}, committee),
          phone = COALESCE(${phone !== undefined ? phone : null}, phone),
          email = COALESCE(${email !== undefined ? email : null}, email),
          updated_at = NOW()
        WHERE id = ${id}
      `;
      const [updated] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      return res.status(200).json({ ok: true, delegate: updated });
    }

    // ── POST check-in ─────────────────────────────────────────
    if (req.method === "POST" && action === "checkin") {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "Missing id" });

      const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      await sql`
        UPDATE delegates SET checkin_time = ${now}, updated_at = NOW()
        WHERE id = ${id}
      `;
      const [d] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      await sql`
        INSERT INTO attendance_log (delegate_id, delegate_name, committee, class_name, action)
        VALUES (${d.id}, ${d.name}, ${d.committee}, ${d.class_name}, 'CHECK-IN')
      `;
      return res.status(200).json({ ok: true, delegate: d });
    }

    // ── POST check-out ────────────────────────────────────────
    if (req.method === "POST" && action === "checkout") {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "Missing id" });

      const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      await sql`
        UPDATE delegates SET checkout_time = ${now}, updated_at = NOW()
        WHERE id = ${id}
      `;
      const [d] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      await sql`
        INSERT INTO attendance_log (delegate_id, delegate_name, committee, class_name, action)
        VALUES (${d.id}, ${d.name}, ${d.committee}, ${d.class_name}, 'CHECK-OUT')
      `;
      return res.status(200).json({ ok: true, delegate: d });
    }

    // ── POST undo check-in ────────────────────────────────────
    if (req.method === "POST" && action === "undo-checkin") {
      const { id } = req.body;
      await sql`UPDATE delegates SET checkin_time = NULL, updated_at = NOW() WHERE id = ${id}`;
      const [d] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      return res.status(200).json({ ok: true, delegate: d });
    }

    // ── POST undo check-out ───────────────────────────────────
    if (req.method === "POST" && action === "undo-checkout") {
      const { id } = req.body;
      await sql`UPDATE delegates SET checkout_time = NULL, updated_at = NOW() WHERE id = ${id}`;
      const [d] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      return res.status(200).json({ ok: true, delegate: d });
    }

    // ── POST add new delegate ─────────────────────────────────
    if (req.method === "POST" && action === "add") {
      const { id, name, class_name, portfolio, committee, phone, email } = req.body;
      if (!id || !name) return res.status(400).json({ error: "id and name required" });
      await sql`
        INSERT INTO delegates (id, name, class_name, portfolio, committee, phone, email)
        VALUES (${id}, ${name}, ${class_name||''}, ${portfolio||''}, ${committee||''}, ${phone||''}, ${email||''})
        ON CONFLICT (id) DO NOTHING
      `;
      const [d] = await sql`SELECT * FROM delegates WHERE id = ${id}`;
      return res.status(200).json({ ok: true, delegate: d });
    }

    return res.status(400).json({ error: "Unknown action" });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};
