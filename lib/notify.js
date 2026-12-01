// Notifikasi pesanan baru lewat Telegram dan/atau email (Resend).
// Kanal aktif otomatis jika environment variable-nya diisi.
const teks = (o, host) => [
  "🧺 Pesanan baru " + o.id + (o.ke > 1 ? " (langganan ke-" + o.ke + ")" : " (pelanggan baru)"),
  "Nama: " + o.nama,
  "WA: " + o.wa,
  "Layanan: " + (o.svc === "khusus" ? "Penanganan Khusus" : "Reguler"),
  "Estimasi: " + (o.est ? o.est + " kg" : "-"),
  "Pengambilan: " + (o.jemput ? "Dijemput, " + o.alamat : "Antar sendiri"),
  o.cat ? "Catatan: " + o.cat : null,
  "",
  "Buka dashboard: https://" + host + "/admin",
].filter((x) => x !== null).join("\n");

async function kirim(kanal, url, body, headers = {}) {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
    if (!r.ok) console.error("notifikasi " + kanal + " gagal, status " + r.status);
    return { kanal, ok: r.ok, status: r.status };
  } catch (e) {
    console.error("notifikasi " + kanal + " gagal: " + e.message);
    return { kanal, ok: false, status: e.message };
  }
}

async function notify(o, host) {
  const e = process.env, text = teks(o, host), jobs = [];
  if (e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_CHAT_ID)
    jobs.push(kirim("telegram", "https://api.telegram.org/bot" + e.TELEGRAM_BOT_TOKEN + "/sendMessage", { chat_id: e.TELEGRAM_CHAT_ID, text }));
  if (e.RESEND_API_KEY && e.NOTIFY_EMAIL)
    jobs.push(kirim("email", "https://api.resend.com/emails", {
      from: e.EMAIL_FROM || "Laundry Halal <onboarding@resend.dev>",
      to: e.NOTIFY_EMAIL.split(",").map((s) => s.trim()),
      subject: "Pesanan baru " + o.id + " - " + o.nama,
      text,
    }, { Authorization: "Bearer " + e.RESEND_API_KEY }));
  return Promise.all(jobs);
}

module.exports = { notify };
