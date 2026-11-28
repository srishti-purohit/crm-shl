const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Database: a single file called leads.db, created automatically on first run.
const db = new Database(process.env.DB_PATH || path.join(__dirname, "leads.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    business TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Contacted','Converted')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

const STATUSES = ["New", "Contacted", "Converted"];

// Optional demo data. Set SEED_DEMO=true to fill an empty database with sample leads,
// useful on free hosts where the database file is reset on restart.
if (process.env.SEED_DEMO === "true" && db.prepare("SELECT COUNT(*) c FROM leads").get().c === 0) {
  const add = db.prepare("INSERT INTO leads (name, email, phone, business, status) VALUES (?, ?, ?, ?, ?)");
  add.run("Aarav Mehta", "aarav@spiceroute.in", "+91 98100 11223", "Spice Route Cafe", "New");
  add.run("Neha Kapoor", "neha@bloomstudio.in", "+91 98765 43210", "Bloom Studio", "Contacted");
  add.run("Rohan Verma", "rohan@urbanfit.in", "+91 99887 66554", "UrbanFit Gym", "Converted");
}

function check(b) {
  const lead = {
    name: String(b.name || "").trim(),
    email: String(b.email || "").trim().toLowerCase(),
    phone: String(b.phone || "").trim(),
    business: String(b.business || "").trim(),
    status: b.status || "New",
  };
  if (lead.name.length < 2) return { error: "Please enter a name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) return { error: "Please enter a valid email." };
  if (!/^\+?[0-9\s-]{7,15}$/.test(lead.phone)) return { error: "Please enter a valid phone number (7 to 15 digits)." };
  if (lead.business.length < 2) return { error: "Please enter a business name." };
  if (!STATUSES.includes(lead.status)) return { error: "Invalid status." };
  return { lead };
}

// List leads, with optional ?q= (name or email) and ?status=
app.get("/api/leads", (req, res) => {
  const q = `%${(req.query.q || "").trim()}%`;
  const status = req.query.status || "";
  const rows = status
    ? db.prepare("SELECT * FROM leads WHERE (name LIKE ? OR email LIKE ?) AND status = ? ORDER BY id DESC").all(q, q, status)
    : db.prepare("SELECT * FROM leads WHERE name LIKE ? OR email LIKE ? ORDER BY id DESC").all(q, q);
  res.json(rows);
});

// Counts for the dashboard cards
app.get("/api/stats", (req, res) => {
  const count = (s) => db.prepare(s ? "SELECT COUNT(*) c FROM leads WHERE status = ?" : "SELECT COUNT(*) c FROM leads").get(...(s ? [s] : [])).c;
  res.json({ total: count(), new: count("New"), converted: count("Converted") });
});

app.post("/api/leads", (req, res) => {
  const { lead, error } = check(req.body);
  if (error) return res.status(400).json({ error });
  const r = db.prepare("INSERT INTO leads (name, email, phone, business, status) VALUES (?, ?, ?, ?, ?)")
    .run(lead.name, lead.email, lead.phone, lead.business, lead.status);
  res.status(201).json({ id: r.lastInsertRowid });
});

app.put("/api/leads/:id", (req, res) => {
  let r;
  if (Object.keys(req.body).length === 1 && req.body.status) {
    if (!STATUSES.includes(req.body.status)) return res.status(400).json({ error: "Invalid status." });
    r = db.prepare("UPDATE leads SET status = ? WHERE id = ?").run(req.body.status, req.params.id);
  } else {
    const { lead, error } = check(req.body);
    if (error) return res.status(400).json({ error });
    r = db.prepare("UPDATE leads SET name=?, email=?, phone=?, business=?, status=? WHERE id=?")
      .run(lead.name, lead.email, lead.phone, lead.business, lead.status, req.params.id);
  }
  if (!r.changes) return res.status(404).json({ error: "Lead not found." });
  res.json({ ok: true });
});

app.delete("/api/leads/:id", (req, res) => {
  const r = db.prepare("DELETE FROM leads WHERE id = ?").run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Lead not found." });
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));
