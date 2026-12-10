// Web Push: kayıtlı cihazlara sistem bildirimi gönderir
import webpush from "web-push";
import { db } from "../db.js";

db.exec(`
  CREATE TABLE IF NOT EXISTS push_abonelik (
    endpoint TEXT PRIMARY KEY,
    kullanici_id TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    tarih TEXT NOT NULL
  );
`);

const PUB = process.env.VAPID_PUBLIC_KEY || "BLQcvpNoVnAMrr1w1la2hvU6K8sLC-GnoGjUdTHGIinCfWT6im6M4E-Lbk-qdTMonMPwqNNat_oB5JOaQ0d5-6E";
const PRIV = process.env.VAPID_PRIVATE_KEY || "i_LrUrRd2PYMBo-INcjoOoBQBC11s_pF4WTRAuE9uHE";
const SUBJ = process.env.VAPID_SUBJECT || "mailto:yonetici@batekstil.com";

export const vapidPublic = PUB;
webpush.setVapidDetails(SUBJ, PUB, PRIV);

export function aboneEkle(kullaniciId, sub) {
  db.prepare(`INSERT INTO push_abonelik (endpoint, kullanici_id, p256dh, auth, tarih) VALUES (?,?,?,?,?)
              ON CONFLICT(endpoint) DO UPDATE SET kullanici_id = excluded.kullanici_id,
              p256dh = excluded.p256dh, auth = excluded.auth`)
    .run(sub.endpoint, kullaniciId, sub.keys.p256dh, sub.keys.auth, new Date().toISOString());
}

export function aboneSil(endpoint) {
  db.prepare("DELETE FROM push_abonelik WHERE endpoint = ?").run(endpoint);
}

// Verilen kullanıcıların tüm cihazlarına gönderir. Süresi dolmuş abonelikleri temizler.
export async function bildirimGonder(kullaniciIdleri, { baslik, metin, url = "/" }) {
  if (!kullaniciIdleri.length) return { gonderilen: 0, hata: "Hedef kullanıcı yok" };
  const payload = JSON.stringify({ baslik, metin, url });
  const satirlar = db.prepare(
    `SELECT * FROM push_abonelik WHERE kullanici_id IN (${kullaniciIdleri.map(() => "?").join(",")})`,
  ).all(...kullaniciIdleri);
  if (!satirlar.length) return { gonderilen: 0, hata: "Kayıtlı cihaz bulunamadı" };
  let gonderilen = 0;
  let sonHata = null;
  await Promise.all(satirlar.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 });
      gonderilen++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) aboneSil(s.endpoint);
      sonHata = `${e.statusCode ?? ""} ${e.body || e.message}`.trim();
      console.error("Push gönderilemedi:", sonHata);
    }
  }));
  return { gonderilen, toplamCihaz: satirlar.length, hata: sonHata };
}

// Aktif tüm depo sorumlularının cihazlarına
export function yoneticilereGonder(bilgi) {
  const ids = db.prepare("SELECT id FROM users WHERE rol = 'yonetici' AND aktif = 1").all().map((r) => r.id);
  bildirimGonder(ids, bilgi);
}
