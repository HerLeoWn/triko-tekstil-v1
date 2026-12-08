// Çuvallar: listele, ekle, düzenle, durum değiştir, toplu düzelt, sil
import express from 'express';
import { db } from '../db.js';
import { FULL, parseEksik, buildSeriler, stats } from '../stok.js';
import { renktenDus, geriEkle } from '../services/stokkesim.js';
import {
  wrap, like, now, logH, depoGecerli, depoAd, urunKaydet, parcalarGelen,
  toCuval, insertCuval, anaRenk, guvenliParse,
} from '../lib/yardimcilar.js';

const router = express.Router();

// Listele (arama, durum ve depo filtresi)
router.get('/api/cuvallar', wrap((req, res) => {
  const q = String(req.query.q || '').trim();
  const durum = String(req.query.durum || '');
  const depo = Number(req.query.depo) || 0;
  const rows = db.prepare(`SELECT c.* FROM cuvallar c
                           LEFT JOIN urunler u ON u.kod = c.kod COLLATE NOCASE
                           WHERE (c.kod LIKE ? OR c.renk LIKE ? OR c.parcalar LIKE ? OR u.ad LIKE ?)
                             AND (? = '' OR c.durum = ?)
                             AND (? = 0 OR c.depo_id = ?)
                           ORDER BY c.kod, c.renk, c.guncelleme DESC`)
    .all(like(q), like(q), like(q), like(q), durum, durum, depo, depo);
  res.json(rows.map((r) => toCuval(r)));
}));

// Yeni çuval(lar) ekle
router.post('/api/cuvallar', wrap((req, res) => {
  const kod = String(req.body.kod ?? '').trim();
  const depoId = depoGecerli(req.body.depoId ?? 1);
  const cuvalIci = parseInt(req.body.cuvalIci, 10);
  const cuvalAdet = parseInt(req.body.cuvalAdet, 10) || 0;
  const extra = Array.isArray(req.body.extra) ? req.body.extra : [];
  const parcalar = parcalarGelen(req.body.parcalar);

  if (!kod) throw new Error('Kod zorunlu.');
  if (!(cuvalIci > 0)) throw new Error('Çuval içi seri 1 veya daha büyük olmalı.');
  if (cuvalAdet < 0) throw new Error('Çuval adedi geçersiz.');
  if (!parcalar.length) throw new Error('En az bir renk ve seri sayısı girin.');

  const dolu = parcalar.reduce((s, p) => s + p.seri, 0);
  if (dolu > cuvalIci) throw new Error(`Bir çuvalda en fazla ${cuvalIci} seri olabilir, ${dolu} girdiniz.`);

  const extraSeriler = extra
    .map((s) => (Array.isArray(s) ? s : []).map((x) => String(x).toUpperCase()).filter((x) => FULL.includes(x)))
    .filter((s) => s.length);

  if (cuvalAdet === 0 && !extraSeriler.length) {
    throw new Error('Çuval adedi veya asortiye girmeyen seri girin.');
  }

  const ana = anaRenk(parcalar);
  const t = now();
  db.transaction(() => {
    urunKaydet(kod, req.body.ad);
    for (let i = 0; i < cuvalAdet; i++) {
      insertCuval(kod, ana, cuvalIci, [...Array(dolu)].map(() => [...FULL]), t, parcalar, depoId);
    }
    for (let i = 0; i < extraSeriler.length; i += cuvalIci) {
      insertCuval(kod, ana, cuvalIci, extraSeriler.slice(i, i + cuvalIci), t, null, depoId);
    }
    const icerik = parcalar.map((p) => `${p.renk} ${p.seri}`).join(' + ');
    const ekNot = extraSeriler.length ? `, asortiye girmeyen ${extraSeriler.length} seri` : '';
    logH('eklendi', kod, ana, `${depoAd(depoId)}: ${cuvalAdet} çuval (${icerik}${ekNot})`);
  })();
  res.status(201).json({ ok: true });
}));

// Tek çuvalı düzenle (depo değiştirilirse çuval o depoya taşınır)
router.put('/api/cuvallar/:id', wrap((req, res) => {
  const old = db.prepare('SELECT * FROM cuvallar WHERE id = ?').get(req.params.id);
  if (!old) throw new Error('Çuval bulunamadı.');

  const kod = String(req.body.kod ?? '').trim();
  const depoId = depoGecerli(req.body.depoId ?? old.depo_id ?? 1);
  const cuvalIci = parseInt(req.body.cuvalIci, 10);
  const parcalar = parcalarGelen(req.body.parcalar);
  const eksik = parseEksik(req.body.eksik ?? '');

  if (!kod) throw new Error('Kod zorunlu.');
  if (!(cuvalIci > 0)) throw new Error('Çuval içi seri 1 veya daha büyük olmalı.');
  if (!parcalar.length) throw new Error('En az bir renk ve seri sayısı girin.');

  const toplam = parcalar.reduce((s, p) => s + p.seri, 0);
  if (toplam > cuvalIci) throw new Error(`Bir çuvalda en fazla ${cuvalIci} seri olabilir, ${toplam} girdiniz.`);
  if (eksik.length > toplam) throw new Error('Eksik seri sayısı toplam seriden fazla olamaz.');

  const before = stats(guvenliParse(old.seriler, []));
  const seriler = buildSeriler(toplam, eksik);
  const renk = anaRenk(parcalar);

  db.transaction(() => {
    urunKaydet(kod, req.body.ad);
    db.prepare(`UPDATE cuvallar SET kod = ?, renk = ?, cuval_ici = ?, seriler = ?, parcalar = ?, depo_id = ?, guncelleme = ?
                WHERE id = ?`)
      .run(kod, renk, cuvalIci, JSON.stringify(seriler), JSON.stringify(parcalar), depoId, now(), req.params.id);
    const after = stats(seriler);
    logH('düzenlendi', kod, renk,
      `${depoAd(depoId)} · ${parcalar.map((p) => `${p.renk} ${p.seri}`).join(' + ')} · seri ${before.seri}→${after.seri}, eksik ${before.eksik}→${after.eksik}`);
  })();
  res.json({ ok: true });
}));

// Açık / kapalı durumunu değiştir
router.post('/api/cuvallar/:id/durum', wrap((req, res) => {
  const c = db.prepare('SELECT * FROM cuvallar WHERE id = ?').get(req.params.id);
  if (!c) throw new Error('Çuval bulunamadı.');
  const yeni = c.durum === 'acik' ? 'kapali' : 'acik';
  db.prepare('UPDATE cuvallar SET durum = ?, guncelleme = ? WHERE id = ?').run(yeni, now(), c.id);
  logH(yeni === 'kapali' ? 'kapatıldı' : 'açıldı', c.kod, c.renk,
    `${guvenliParse(c.seriler, []).length} seri, ${c.cuval_ici}'li`);
  res.json({ ok: true });
}));

// Seçilen birden çok çuvalı aynı anda düzenle
router.post('/api/cuvallar/toplu-duzelt', wrap((req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  if (!ids.length) throw new Error('Düzeltilecek çuval seçilmedi.');

  const parcalar = parcalarGelen(req.body.parcalar);
  if (!parcalar.length) throw new Error('En az bir renk ve seri sayısı girin.');
  const cuvalIci = parseInt(req.body.cuvalIci, 10);
  if (!(cuvalIci > 0)) throw new Error('Çuval içi seri 1 veya daha büyük olmalı.');
  const toplam = parcalar.reduce((s, p) => s + p.seri, 0);
  if (toplam > cuvalIci) throw new Error(`Bir çuvalda en fazla ${cuvalIci} seri olabilir, ${toplam} girdiniz.`);
  const eksik = parseEksik(req.body.eksik ?? '');
  const depoId = req.body.depoId !== undefined && req.body.depoId !== ''
    ? depoGecerli(req.body.depoId) : null;

  const seriler = buildSeriler(toplam, eksik);
  const renk = anaRenk(parcalar);
  const t = now();

  db.transaction(() => {
    const upd = db.prepare(`UPDATE cuvallar SET renk = ?, cuval_ici = ?, seriler = ?, parcalar = ?,
                            depo_id = COALESCE(?, depo_id), guncelleme = ? WHERE id = ?`);
    let n = 0;
    for (const id of ids) {
      if (!db.prepare('SELECT id FROM cuvallar WHERE id = ?').get(id)) continue;
      upd.run(renk, cuvalIci, JSON.stringify(seriler), JSON.stringify(parcalar), depoId, t, id);
      n++;
    }
    logH('toplu düzeltme', '', renk, `${n} çuval: ${parcalar.map((p) => `${p.renk} ${p.seri}`).join(' + ')}`);
  })();
  res.json({ ok: true });
}));

// Tek çuvalı siler. Giden (sevk) geçmişine dokunmaz.
router.delete('/api/cuvallar/:id', wrap((req, res) => {
  const c = db.prepare('SELECT * FROM cuvallar WHERE id = ?').get(req.params.id);
  if (!c) throw new Error('Çuval bulunamadı.');
  db.prepare('DELETE FROM cuvallar WHERE id = ?').run(c.id);
  logH('çuval silindi', c.kod, c.renk, 'tek çuval silindi');
  res.json({ ok: true });
}));



// Depolar arası transfer (çoklu model, karma çuval kompozisyonu ve seri bazlı aktarım destekli)
router.post('/api/cuvallar/transfer', wrap((req, res) => {
  const kaynakDepoId = depoGecerli(req.body.kaynakDepoId);
  const hedefDepoId = depoGecerli(req.body.hedefDepoId);
  if (kaynakDepoId === hedefDepoId) throw new Error('Kaynak ve hedef depo aynı olamaz.');

  // Hem yeni çoklu kalem dizisini (kalemler) hem geriye dönük tekil gövdeyi destekle
  const hamKalemler = Array.isArray(req.body.kalemler) && req.body.kalemler.length
    ? req.body.kalemler
    : [{
        kod: req.body.kod,
        renk: req.body.renk,
        kompozisyon: req.body.kompozisyon,
        mod: req.body.mod,
        miktar: req.body.miktar,
      }];

  const t = now();
  const ozetler = [];

  const parcaImzasi = (r) => {
    const parcalar = guvenliParse(r.parcalar, null);
    if (Array.isArray(parcalar) && parcalar.length) {
      return parcalar
        .filter((p) => Number(p.seri || 0) > 0)
        .map((p) => `${String(p.renk || '').trim()} ${Number(p.seri)}`)
        .join(' + ');
    }
    const s = guvenliParse(r.seriler, []).length;
    return `${String(r.renk || '').trim()} ${s}`;
  };

  db.transaction(() => {
    for (let idx = 0; idx < hamKalemler.length; idx++) {
      const k = hamKalemler[idx];
      const kod = String(k.kod ?? '').trim();
      const renk = String(k.renk ?? '').trim();
      const kompozisyon = String(k.kompozisyon ?? '').trim();
      const mod = k.mod === 'seri' ? 'seri' : 'cuval';
      const miktar = parseInt(k.miktar, 10);

      if (!kod) throw new Error(`${idx + 1}. satırda ürün kodu seçilmedi.`);
      if (!(miktar > 0)) throw new Error(`${kod}: Aktarılacak miktar 1 veya daha büyük olmalı.`);

      if (mod === 'cuval') {
        const adaylar = db.prepare(`SELECT * FROM cuvallar WHERE kod = ? COLLATE NOCASE AND depo_id = ? ORDER BY olusturma`)
          .all(kod, kaynakDepoId)
          .filter((r) => {
            if (kompozisyon) {
              return parcaImzasi(r).toLowerCase() === kompozisyon.toLowerCase();
            }
            if (!renk) return true;
            const parcalar = guvenliParse(r.parcalar, null);
            if (Array.isArray(parcalar) && parcalar.length) {
              return parcalar.some((p) => String(p.renk || '').toLowerCase() === renk.toLowerCase() && p.seri > 0);
            }
            return String(r.renk || '').toLowerCase() === renk.toLowerCase();
          });

        if (adaylar.length < miktar) {
          const etiket = kompozisyon || renk || 'tüm renkler';
          throw new Error(`${kod} (${etiket}): Kaynak depoda yeterli çuval yok (mevcut: ${adaylar.length} çuval).`);
        }

        const secilen = adaylar.slice(0, miktar);
        const upd = db.prepare(`UPDATE cuvallar SET depo_id = ?, guncelleme = ? WHERE id = ?`);
        let toplamSeri = 0;
        for (const c of secilen) {
          upd.run(hedefDepoId, t, c.id);
          toplamSeri += guvenliParse(c.seriler, []).length;
        }
        const detay = kompozisyon || renk || 'karışık';
        ozetler.push(`${kod} (${detay}) · ${miktar} çuval / ${toplamSeri} seri`);
        logH('depo transferi', kod, detay, `${depoAd(kaynakDepoId)} → ${depoAd(hedefDepoId)}: ${miktar} çuval (${toplamSeri} seri)`);
      } else {
        if (!renk) throw new Error(`${kod}: Seri bazlı transfer için renk seçin.`);
        const adaylar = db.prepare(`SELECT * FROM cuvallar WHERE kod = ? COLLATE NOCASE AND depo_id = ?`).all(kod, kaynakDepoId);
        let mevcutSeri = 0;
        let cuvalIci = 6;
        for (const r of adaylar) {
          cuvalIci = r.cuval_ici || cuvalIci;
          const parcalar = guvenliParse(r.parcalar, null);
          if (Array.isArray(parcalar) && parcalar.length) {
            for (const p of parcalar) {
              if (String(p.renk || '').toLowerCase() === renk.toLowerCase()) mevcutSeri += Number(p.seri || 0);
            }
          } else if (String(r.renk || '').toLowerCase() === renk.toLowerCase()) {
            mevcutSeri += guvenliParse(r.seriler, []).length;
          }
        }
        if (mevcutSeri < miktar) {
          throw new Error(`${kod} (${renk}): Kaynak depoda yeterli seri yok (mevcut: ${mevcutSeri} seri).`);
        }
        const dus = renktenDus(kod, renk, miktar, kaynakDepoId);
        geriEkle(kod, renk, miktar, dus.cuvalIci || cuvalIci, hedefDepoId);
        ozetler.push(`${kod} (${renk}) · ${miktar} seri`);
        logH('depo transferi', kod, renk, `${depoAd(kaynakDepoId)} → ${depoAd(hedefDepoId)}: ${miktar} seri`);
      }
    }
  })();

  res.json({ ok: true, mesaj: `${depoAd(kaynakDepoId)} → ${depoAd(hedefDepoId)}: ${ozetler.join(', ')}` });
}));

export default router;
