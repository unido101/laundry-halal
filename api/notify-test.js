const { admin } = require("../lib/redis");
const { notify } = require("../lib/notify");

module.exports = async (req, res) => {
  if (!admin(req)) return res.status(401).json({ error: "unauthorized" });
  const hasil = await notify({ id: "LH-TES", nama: "Tes Notifikasi", wa: "-", svc: "reguler", est: 3, jemput: false, ke: 1 }, req.headers.host);
  res.json({ hasil });
};
