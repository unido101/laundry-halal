const crypto = require("crypto");
const env = (re) => { const k = Object.keys(process.env).find((k) => re.test(k)); return k ? process.env[k] : undefined; };
const URL_ = env(/(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/);
const TOKEN = env(/(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const DEF = { reg: 6000, khu: 8000, jem: 0, bayar: "Pembayaran tunai di kios, atau transfer (isi rekening di Pengaturan)." };

async function cmd(...args) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOKEN }, body: JSON.stringify(args) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

function admin(req) {
  const pw = process.env.ADMIN_PASSWORD || "";
  const a = Buffer.from((req.headers.authorization || "").replace(/^Bearer /, ""));
  const b = Buffer.from(pw);
  return pw.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function settings() {
  const s = await cmd("GET", "lh:settings");
  return { ...DEF, ...(s ? JSON.parse(s) : {}) };
}

const normWa = (p) => {
  p = String(p || "").replace(/\D/g, "");
  return p.startsWith("0") ? "62" + p.slice(1) : p.startsWith("8") ? "62" + p : p;
};

// Catat pelanggan saat pesanan dibuat. Mengembalikan "ini laundry ke berapa".
async function touchCustomer(o) {
  const k = normWa(o.wa), raw = await cmd("HGET", "lh:customers", k);
  const c = raw ? JSON.parse(raw) : { count: 0, first: o.ts };
  c.nama = o.nama; c.wa = o.wa;
  if (o.alamat) c.alamat = o.alamat;
  c.count = (c.count || 0) + 1; c.last = o.ts;
  await cmd("HSET", "lh:customers", k, JSON.stringify(c));
  return c.count;
}

// Kurangi hitungan saat pesanan dihapus (pelanggan tetap tersimpan).
async function untouchCustomer(o) {
  const k = normWa(o.wa), raw = await cmd("HGET", "lh:customers", k);
  if (!raw) return;
  const c = JSON.parse(raw);
  c.count = Math.max(0, (c.count || 1) - 1);
  await cmd("HSET", "lh:customers", k, JSON.stringify(c));
}

module.exports = { cmd, admin, settings, normWa, touchCustomer, untouchCustomer };
