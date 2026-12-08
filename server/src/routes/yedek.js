// Yedek al / yedekten yükle, tam dosya indir/yükle ve son işlemi geri al
import express from 'express';
import { db, syncAllToPostgres } from '../db.js';
import { yedekAl, listele, geriYukle, geriAl, geriAlDurum } from '../yedek.js';
import { wrap, now } from '../lib/yardimcilar.js';

const router = express.Router();

const YEDEK_TABLOLAR = [
  'depolar',
  'urunler',
  'cuvallar',
  'giden',
  'giden_kalemler',
  'hareketler',
  'users',
  'ayarlar',
  'fasoncu_rotalar',
  'gelen',
  'gelen_kalemler',
  'mesajlar',
  'fasoncu_bildirim',
  'gorevler',
  'snapshots',
];

router.get('/api/yedek', wrap((req, res) => res.json(listele())));
router.post('/api/yedek', wrap((req, res) => res.status(201).json({ ad: yedekAl() })));
router.post('/api/yedek/geri-yukle', wrap((req, res) => res.json(geriYukle())));

// Tüm veritabanı tablolarını birebir eksiksiz JSON dosyası olarak indirir
router.get('/api/yedek/indir', wrap((req, res) => {
  const tablolar = {};
  for (const t of YEDEK_TABLOLAR) {
    try {
      tablolar[t] = db.prepare(`SELECT * FROM ${t}`).all();
    } catch {
      // Tablo henüz yoksa atla
    }
  }
  const paket = {
    uygulama: 'Triko Takip Tam Yedek',
    versiyon: 2,
    tarih: now(),
    tablolar,
  };
  const dosyaAdi = `triko-tam-yedek-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${dosyaAdi}"`);
  res.send(JSON.stringify(paket, null, 2));
}));

// İndirilen tam yedek dosyasını birebir eksiksiz geri yükler
router.post('/api/yedek/yukle-dosya', wrap(async (req, res) => {
  const paket = req.body;
  if (!paket || typeof paket !== 'object' || !paket.tablolar || typeof paket.tablolar !== 'object') {
    return res.status(400).json({ error: 'Geçersiz yedek dosyası formatı.' });
  }
  // Önce mevcut durumun güvenlik kopyasını al
  try { yedekAl(); } catch {}

  const yukleTx = db.transaction(() => {
    db.exec('PRAGMA foreign_keys = OFF;');
    try {
      // Önce bağımlı tabloları temizle
      for (const t of [...YEDEK_TABLOLAR].reverse()) {
        if (Array.isArray(paket.tablolar[t])) {
          try { db.exec(`DELETE FROM ${t}`); } catch {}
        }
      }
      // Ardından tüm tabloları birebir geri yaz
      for (const t of YEDEK_TABLOLAR) {
        const satirlar = paket.tablolar[t];
        if (!Array.isArray(satirlar) || satirlar.length === 0) continue;
        let mevcutKolonlar = [];
        try {
          mevcutKolonlar = db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
        } catch {
          continue;
        }
        if (mevcutKolonlar.length === 0) continue;

        for (const row of satirlar) {
          const cols = Object.keys(row).filter((k) => mevcutKolonlar.includes(k));
          if (cols.length === 0) continue;
          const placeholders = cols.map(() => '?').join(',');
          const stmt = db.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(',')}) VALUES (${placeholders})`);
          stmt.run(...cols.map((c) => row[c]));
        }
      }
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  });

  yukleTx();
  await syncAllToPostgres();
  res.json({
    ok: true,
    cuvalSayisi: (paket.tablolar.cuvallar || []).length,
    gidenSayisi: (paket.tablolar.giden || []).length,
  });
}));

router.get('/api/geri-al', wrap((req, res) => res.json(geriAlDurum())));
router.post('/api/geri-al', wrap((req, res) => {
  geriAl();
  res.json({ ok: true });
}));

export default router;
