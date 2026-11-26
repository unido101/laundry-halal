const { cmd, admin, touchCustomer } = require("../lib/redis");

const parse = (r) => { const out = []; for (let i = 1; i < (r || []).length; i += 2) out.push(JSON.parse(r[i])); return out; };

module.exports = async (req, res) => {
  try {
    if (!admin(req)) return res.status(401).json({ error: "unauthorized" });
    if (req.method !== "GET") return res.status(405).end();
    let customers = parse(await cmd("HGETALL", "lh:customers"));
    if (!customers.length) { // pertama kali: bangun dari pesanan yang sudah ada
      const orders = parse(await cmd("HGETALL", "lh:orders")).sort((a, b) => a.ts - b.ts);
      for (const o of orders) await touchCustomer(o);
      customers = parse(await cmd("HGETALL", "lh:customers"));
    }
    customers.sort((a, b) => (b.last || 0) - (a.last || 0));
    res.setHeader("Cache-Control", "no-store");
    res.json({ customers });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
};
