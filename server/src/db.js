import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const veriKlasoru = process.pkg
  ? path.join(path.dirname(process.execPath), 'veri')
  : path.join(here, '..');
const dbYolu = process.env.DB_PATH || path.join(veriKlasoru, 'triko.db');
fs.mkdirSync(path.dirname(dbYolu), { recursive: true });

const bekleyen = dbYolu + '.yeni';
if (fs.existsSync(bekleyen)) {
  for (const ek of ['', '-wal', '-shm']) fs.rmSync(dbYolu + ek, { force: true });
  fs.renameSync(bekleyen, dbYolu);
}

export const ilkKez = !fs.existsSync(dbYolu);
const raw = new DatabaseSync(dbYolu);
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// PostgreSQL Havuzu (Railway DATABASE_URL varsa aktif)
export const pgPool = process.env.DATABASE_URL
  ? new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('railway') || process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : false,
    })
  : null;

const PG_TABLOLAR = [
  'depolar', 'urunler', 'cuvallar', 'giden', 'giden_kalemler',
  'hareketler', 'users', 'oturumlar', 'ayarlar',
  'fasoncu_rota', 'fasoncu_bildirim', 'gelen_mal', 'gelen_mal_kalem',
  'fason_islem', 'fason_grup', 'fason_grup_parca',
  'mesajlar', 'mesaj_okundu', 'gorevler', 'gorev_kalemler',
  'sifre_talepleri', 'push_abonelik', 'toast', 'snapshots',
];

// PostgreSQL sema olusturma
async function pgSemaOlustur(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS depolar (id SERIAL PRIMARY KEY, ad TEXT NOT NULL, sira INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS urunler (kod TEXT PRIMARY KEY, ad TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS cuvallar (
      id TEXT PRIMARY KEY, kod TEXT NOT NULL, renk TEXT NOT NULL, cuval_ici INTEGER NOT NULL,
      seriler TEXT NOT NULL, parcalar TEXT, durum TEXT NOT NULL DEFAULT 'acik',
      depo_id INTEGER DEFAULT 1, olusturma TEXT NOT NULL, guncelleme TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS giden (
      id TEXT PRIMARY KEY, kod TEXT NOT NULL, renk TEXT NOT NULL, cuval_adedi INTEGER NOT NULL,
      seri INTEGER NOT NULL, tarih TEXT NOT NULL, cuval_ici INTEGER, stok INTEGER DEFAULT 1, depo_id INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS giden_kalemler (
      giden_id TEXT NOT NULL, boyut INTEGER NOT NULL, cuval_ici INTEGER NOT NULL, adet INTEGER NOT NULL, stok INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS hareketler (
      id SERIAL PRIMARY KEY, tur TEXT, kod TEXT, renk TEXT, aciklama TEXT, tarih TEXT, kullanici TEXT
    );
    CREATE TABLE IF NOT EXISTS snapshots (
      id SERIAL PRIMARY KEY, aciklama TEXT, tarih TEXT, data TEXT
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, ad TEXT NOT NULL, kullanici TEXT NOT NULL UNIQUE, sifre TEXT NOT NULL,
      rol TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 1, olusturma TEXT NOT NULL, sifre_degistir INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS oturumlar (
      token TEXT PRIMARY KEY, kullanici_id TEXT NOT NULL, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ayarlar (anahtar TEXT PRIMARY KEY, deger TEXT);
    CREATE TABLE IF NOT EXISTS push_abonelik (
      endpoint TEXT PRIMARY KEY, kullanici_id TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS toast (
      id TEXT PRIMARY KEY, hedef_rol TEXT NOT NULL, baslik TEXT NOT NULL, metin TEXT, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gelen_mal (
      id TEXT PRIMARY KEY, gonderen_id TEXT, gonderen_ad TEXT, durum TEXT NOT NULL DEFAULT 'bekliyor',
      not_metni TEXT, tarih TEXT NOT NULL, onay_tarih TEXT
    );
    CREATE TABLE IF NOT EXISTS gelen_mal_kalem (
      id TEXT PRIMARY KEY, gelen_id TEXT NOT NULL, sira INTEGER NOT NULL, urun_ad TEXT NOT NULL,
      urun_kod TEXT, renk TEXT NOT NULL, cuval INTEGER NOT NULL, toplam_seri INTEGER
    );
    CREATE TABLE IF NOT EXISTS fasoncu_bildirim (
      id TEXT PRIMARY KEY, alici_id TEXT NOT NULL, metin TEXT NOT NULL, tur TEXT, ref_id TEXT,
      okundu INTEGER NOT NULL DEFAULT 0, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fasoncu_rota (
      id TEXT PRIMARY KEY, fasoncu_id TEXT NOT NULL, ad TEXT NOT NULL, duraklar TEXT NOT NULL,
      durum TEXT NOT NULL DEFAULT 'aktif', alincak_mal TEXT, tahmini_dk INTEGER DEFAULT 0,
      bitis_zamani TEXT, not_metni TEXT, alarm_gonderildi INTEGER DEFAULT 0,
      son_ziyaret_gun TEXT, soru_gun TEXT, alindi_gun TEXT, cikis_gun TEXT, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fason_islem (
      id TEXT PRIMARY KEY, tip TEXT NOT NULL, durum TEXT NOT NULL DEFAULT 'bekliyor',
      fasoncu_id TEXT NOT NULL, fasoncu_ad TEXT, depo_id INTEGER NOT NULL, hedef_depo_id INTEGER,
      hedef_dis TEXT, not_metni TEXT, tarih TEXT NOT NULL, onay_tarih TEXT
    );
    CREATE TABLE IF NOT EXISTS fason_grup (
      id TEXT PRIMARY KEY, islem_id TEXT NOT NULL, sira INTEGER NOT NULL, kod TEXT NOT NULL, cuval INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fason_grup_parca (
      id TEXT PRIMARY KEY, grup_id TEXT NOT NULL, sira INTEGER NOT NULL, renk TEXT NOT NULL, seri INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gorevler (
      id TEXT PRIMARY KEY, tarih TEXT NOT NULL, hedef_depo_id INTEGER, hedef_ad TEXT NOT NULL,
      durum TEXT NOT NULL DEFAULT 'bekliyor', not_metni TEXT, red_nedeni TEXT,
      olusturan_ad TEXT, olusturma TEXT NOT NULL, guncelleme TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gorev_kalemler (
      id TEXT PRIMARY KEY, gorev_id TEXT NOT NULL, tur TEXT NOT NULL, kod TEXT NOT NULL,
      renk TEXT NOT NULL, kaynak_depo_id INTEGER NOT NULL, istenen INTEGER NOT NULL, gonderilen INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS mesajlar (
      id TEXT PRIMARY KEY, tur TEXT NOT NULL DEFAULT 'mesaj', gonderen_id TEXT, gonderen_ad TEXT,
      alici_id TEXT, alici_rol TEXT, ref_gun TEXT, icerik TEXT NOT NULL, tarih TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS mesaj_okundu (
      mesaj_id TEXT NOT NULL, kullanici_id TEXT NOT NULL, PRIMARY KEY (mesaj_id, kullanici_id)
    );
    CREATE TABLE IF NOT EXISTS sifre_talepleri (
      id TEXT PRIMARY KEY, kullanici_id TEXT NOT NULL UNIQUE, sifre TEXT NOT NULL, tarih TEXT NOT NULL
    );
  `);
}

// Tum SQLite tablolarini PostgreSQL ile birebir esitle (Sifir veri kaybi)
let syncTimer = null;
let syncRunning = false;
export async function syncAllToPostgres() {
  if (!pgPool || syncRunning) return;
  syncRunning = true;
  const client = await pgPool.connect();
  try {
    await pgSemaOlustur(client);
    await client.query('BEGIN');
    for (const t of [...PG_TABLOLAR].reverse()) {
      await client.query(`TRUNCATE TABLE ${t} RESTART IDENTITY CASCADE`);
    }
    for (const t of PG_TABLOLAR) {
      let rows = [];
      try { rows = raw.prepare(`SELECT * FROM ${t}`).all(); } catch { continue; }
      if (!rows.length) continue;
      const pgColsRes = await client.query(
        `SELECT column_name FROM information_schema.columns WHERE table_name = $1`, [t]
      );
      const validCols = new Set(pgColsRes.rows.map((r) => r.column_name));
      for (const row of rows) {
        const cols = Object.keys(row).filter((k) => validCols.has(k));
        if (!cols.length) continue;
        const vals = cols.map((c) => row[c]);
        const ph = cols.map((_, i) => `$${i + 1}`).join(',');
        await client.query(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${ph})`, vals);
      }
      if (['depolar', 'hareketler', 'snapshots'].includes(t)) {
        await client.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 1), true)`);
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('PostgreSQL senkronizasyon hatasi:', err.message);
  } finally {
    client.release();
    syncRunning = false;
  }
}

// PostgreSQL dolu ama yerel SQLite bos ise (orn. yeni deploy) Postgres verisini geri yukle
export async function bootstrapFromPostgresIfNeeded() {
  if (!pgPool) return;
  const client = await pgPool.connect();
  try {
    await pgSemaOlustur(client);
    const pgCuval = Number((await client.query('SELECT COUNT(*) AS n FROM cuvallar')).rows[0]?.n || 0);
    const pgUser = Number((await client.query('SELECT COUNT(*) AS n FROM users')).rows[0]?.n || 0);
    const sqCuval = Number(raw.prepare('SELECT COUNT(*) AS n FROM cuvallar').get()?.n || 0);
    const sqUser = Number(raw.prepare('SELECT COUNT(*) AS n FROM users').get()?.n || 0);

    if ((pgCuval > 0 || pgUser > 0) && sqCuval === 0 && sqUser <= 1) {
      console.log(`PostgreSQL uzerinden mevcut veriler yukleniyor (${pgCuval} cuval)...`);
      raw.exec('PRAGMA foreign_keys = OFF;');
      try {
        for (const t of [...PG_TABLOLAR].reverse()) {
          try { raw.exec(`DELETE FROM ${t}`); } catch {}
        }
        for (const t of PG_TABLOLAR) {
          const res = await client.query(`SELECT * FROM ${t}`);
          if (!res.rows.length) continue;
          let sqCols = [];
          try { sqCols = raw.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name); } catch { continue; }
          for (const row of res.rows) {
            const cols = Object.keys(row).filter((k) => sqCols.includes(k));
            if (!cols.length) continue;
            const ph = cols.map(() => '?').join(',');
            raw.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(',')}) VALUES (${ph})`).run(...cols.map((c) => row[c]));
          }
        }
      } finally {
        raw.exec('PRAGMA foreign_keys = ON;');
      }
      console.log(`PostgreSQL -> Yerel veritabani esitlemesi tamamlandi (${pgCuval} cuval).`);
    } else if (sqCuval > 0 || sqUser > 0) {
      console.log(`Mevcut SQLite verileri (${sqCuval} cuval) Railway PostgreSQL veritabanina aktariliyor...`);
      await syncAllToPostgres();
      console.log(`Railway PostgreSQL aktarimi basariyla tamamlandi (${sqCuval} cuval)!`);
    }
  } catch (err) {
    console.error('PostgreSQL baslangic kontrol hatasi:', err.message);
  } finally {
    client.release();
  }
}

function schedulePgSync() {
  if (!pgPool) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncAllToPostgres(); }, 350);
}

export const db = {
  exec: (sql) => {
    const res = raw.exec(sql);
    if (/\b(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\b/i.test(sql)) schedulePgSync();
    return res;
  },
  prepare: (sql) => {
    const stmt = raw.prepare(sql);
    const yazmaMi = /^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(sql);
    if (!yazmaMi) return stmt;
    return {
      run: (...args) => { const r = stmt.run(...args); schedulePgSync(); return r; },
      get: (...args) => { const r = stmt.get(...args); schedulePgSync(); return r; },
      all: (...args) => { const r = stmt.all(...args); schedulePgSync(); return r; },
    };
  },
  transaction(fn) {
    return (...args) => {
      raw.exec('BEGIN');
      try {
        const result = fn(...args);
        raw.exec('COMMIT');
        schedulePgSync();
        return result;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    };
  },
};

db.exec(`
  CREATE TABLE IF NOT EXISTS cuvallar (
    id TEXT PRIMARY KEY, kod TEXT NOT NULL, renk TEXT NOT NULL, cuval_ici INTEGER NOT NULL,
    seriler TEXT NOT NULL, durum TEXT NOT NULL DEFAULT 'acik', olusturma TEXT NOT NULL, guncelleme TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS giden (
    id TEXT PRIMARY KEY, kod TEXT NOT NULL, renk TEXT NOT NULL, cuval_adedi INTEGER NOT NULL,
    seri INTEGER NOT NULL, tarih TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS giden_kalemler (
    giden_id TEXT NOT NULL REFERENCES giden(id) ON DELETE CASCADE,
    boyut INTEGER NOT NULL, cuval_ici INTEGER NOT NULL, adet INTEGER NOT NULL, stok INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS hareketler (
    id INTEGER PRIMARY KEY AUTOINCREMENT, tur TEXT, kod TEXT, renk TEXT, aciklama TEXT, tarih TEXT
  );
  CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT, aciklama TEXT, tarih TEXT, data TEXT
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, ad TEXT NOT NULL, kullanici TEXT NOT NULL UNIQUE, sifre TEXT NOT NULL,
    rol TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 1, olusturma TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS oturumlar (
    token TEXT PRIMARY KEY, kullanici_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, tarih TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS depolar (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ad TEXT NOT NULL, sira INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS urunler (
    kod TEXT PRIMARY KEY, ad TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS idx_cuval_kod ON cuvallar(kod COLLATE NOCASE, renk COLLATE NOCASE);
  CREATE INDEX IF NOT EXISTS idx_giden_kod ON giden(kod COLLATE NOCASE, renk COLLATE NOCASE);
`);

for (const sql of [
  'ALTER TABLE cuvallar ADD COLUMN parcalar TEXT',
  'ALTER TABLE giden ADD COLUMN cuval_ici INTEGER',
  'ALTER TABLE giden ADD COLUMN stok INTEGER DEFAULT 1',
  'ALTER TABLE hareketler ADD COLUMN kullanici TEXT',
  'ALTER TABLE cuvallar ADD COLUMN depo_id INTEGER DEFAULT 1',
  'ALTER TABLE giden ADD COLUMN depo_id INTEGER',
  'ALTER TABLE users ADD COLUMN sifre_degistir INTEGER DEFAULT 0',
]) {
  try { raw.exec(sql); } catch {}
}

if (db.prepare('SELECT COUNT(*) AS n FROM depolar').get().n === 0) {
  ['Ana depo', 'Otopark 1', 'Otopark 2', 'Alt depo'].forEach((ad, i) =>
    db.prepare('INSERT INTO depolar (ad, sira) VALUES (?,?)').run(ad, i + 1));
}

raw.exec('UPDATE cuvallar SET depo_id = 1 WHERE depo_id IS NULL');
raw.exec('UPDATE giden SET depo_id = 1 WHERE depo_id IS NULL');
raw.exec("INSERT OR IGNORE INTO urunler (kod, ad) SELECT DISTINCT kod, '' FROM cuvallar");
