# Triko Tekstil v1 — Frontend UX/UI Yeniden Tasarım Planı

**Hedef:** Mevcut veritabanı/back-end **dokunmadan**, sadece frontend (React + Tailwind) tarafında:
- Renk paletini minimalize et (maks 3 ana renk + gri tonları)
- "Uyarılar" sekmesini kaldır
- Giden mallar: **çoklu depo / aynı gün** tek formda toplu giriş
- Sol yan **navbar** (masaüstü) + alt tab bar (mobil) → tek navigasyon sistemi
- Depo sorumlusu / Fasoncu / Muhasebe panelleri için tutarlı, minimalist, hızlı UX

---

## 1. Renk Sistemi (Minimalist Palet)

| Kullanım | Değer | Tailwind Class |
|---|---|---|
| **Primary (Marka)** | `#1e3a5f` (koyu lacivert) | `bg-primary`, `text-primary` |
| **Accent (Eylem)** | `#007b83` (teal) | `bg-accent`, `hover:bg-accent/90` |
| **Danger** | `#c0392b` | `bg-danger` |
| **Surface** | `#ffffff` | `bg-white` |
| **Surface Alt** | `#f8fafc` | `bg-surface` |
| **Border** | `#e2e8f0` | `border-border` |
| **Text Primary** | `#0f172a` | `text-ink` |
| **Text Muted** | `#64748b` | `text-muted` |
| **Success** | `#166534` | `bg-success` |

**Kural:** `renk.js` → `swatch()` sadece **grafiklerde** (Donut/Columns) kullanılır. UI bileşenlerinde **hiçbir yerde** dinamik renk yok; yukarıdaki sabit token'lar kullanılır.

---

## 2. Navigasyon Mimarisi

### Masaüstü (≥1024px): Sol Yan Navbar (Collapsible)
```
┌─────────────────────────────────────────────────────────────┐
│ ☰  TRIKO TAKİP                    [Kullanıcı] [Çıkış]       │ ← Sticky Header (56px)
├──────────┬──────────────────────────────────────────────────┤
│          │                                                  │
│  📦 Stok │                                                  │
│  📦 Çuval│                                                  │
│  🚚 Giden│   İÇERİK ALANI (Grid / Tablo / Form)             │
│  ✅ Biten│                                                  │
│  📥 Gelen│                                                  │
│  🔄 Fason│                                                  │
│  👥 Kull.│                                                  │
│          │                                                  │
│  ⚙️ Ayar │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```
- **Dar mod (64px):** Sadece ikonlar, hover/focus'ta genişler (240px)
- **Aktif sekme:** `bg-primary/10 text-primary border-r-2 border-primary`
- **Badge:** Sadece "Giden" ve "Fason" da bekleyen sayısı varsa küçük kırmızı nokta

### Mobil (<1024px): Alt Sekme Çubuğu (Mevcut `MobilAlt` geliştirilir)
- 5 ana sekme: **Stok, Çuval, Giden, Gelen, Daha Fazla** (sonuncusu drawer açar)
- "Daha Fazla" → Biten, Fason, Kullanıcılar, Ayarlar

### URL Senkronizasyonu
- `?view=stok` / `?view=cuval` / `?view=giden` / `?view=biten` / `?view=gelen` / `?view=fason` / `?view=kullanicilar`
- Tarayıcı ileri/geri, yenileme, paylaşım linki çalışır

---

## 3. Sekme İçerik Tasarımları (Depo Sorumlusu)

### 3.1 Stok Özeti (`?view=stok`)
**Kartlar (4 adet, eşit genişlikte):**
| Başlık | Değer | Alt Bilgi |
|---|---|---|
| Toplam Seri | 12,450 | +2.3% bu ay |
| Tam Çuval | 312 | 12 boş |
| Kısmi Çuval | 48 | -5 bu hafta |
| Depo Sayısı | 4 | 2 dolu, 1 orta, 1 boş |

**Altında:** Tek bir **Donut** (Renk Dağılımı) + **Depo Kartları Grid** (4 kolon, her depo: ad, doluluk %, seri, aksiyon butonu "Detay")

### 3.2 Çuvallar (`?view=cuval`)
**Üst bar:** Arama (kod/etiket/renk) + Filtre (Depo, Durum: Tam/Kısmi) + "Yeni Çuval" butonu
**Liste:** Depo bazlı **accordion** (mevcut `CuvalListe` koruyoruz ama):
- Depo başlığı: `📍 Ana Depo · 124 çuval · 4,520 seri`
- İçinde: **Tablo** (kod, etiket, renk, çuval içi seri, adet, durum, aksiyon)
- **Satır tıklanır** → Slide-over detay/düzenle (yeni sayfa yok)

### 3.3 Giden Mallar — **YENİ TASARIM** (`?view=giden`)
**Kavram:** "Sevkiyat Günü" bazlı. Bir gün içinde birden fazla depodan çıkış olabilir.

```
┌─ GİDEN MALLAR ──────────────────────────────────────────────┐
│ [Bugün] [Dün] [Bu Hafta] [Özel Tarih]    [+ Yeni Sevkiyat]  │
├─────────────────────────────────────────────────────────────┤
│ 📅 07 Aralık 2024 (Cuma)                    Toplam: 312 seri │
│ ├─ 📍 Ana Depo — 18 seri Lacivert (1900)                     │
│ │   └─ 52 seri Vanilya (1900) — 📍 Bağlar Cd. Depo           │
│ ├─ 📍 Merkez Depo — 45 seri Bordo (2100)                     │
│ └─ 📍 Şube 3 — 12 seri Yeşil (1800)                          │
├─────────────────────────────────────────────────────────────┤
│ 📅 06 Aralık 2024 (Perşembe)                 Toplam: 180 seri │
│ └─ ...
└─────────────────────────────────────────────────────────────┘
```

**"+ Yeni Sevkiyat" Modalı (Slide-over, 720px):**
```
┌─ Yeni Sevkiyat ────────────────────────────────────────────┐
│ Tarih: [07.12.2024 ▼]    Saat: [19:00 ▼]    Araç: [____]   │
├────────────────────────────────────────────────────────────┤
│ DEPO SEÇ → KALEM EKLE (her satır bir depo+üren kombinasyonu)│
│ ┌────────────────────────────────────────────────────────┐ │
│ │ 📍 Depo: [Ana Depo ▼]  Ürün: [1900 Lacivert ▼]  Seri:  │ │
│ │     Çuval: [3]  Kısmi: [0]  Not: [____]      [🗑]      │ │
│ ├────────────────────────────────────────────────────────┤ │
│ │ 📍 Depo: [Bağlar Cd. ▼]  Ürün: [1900 Vanilya ▼] Seri:  │ │
│ │     Çuval: [4]  Kısmi: [2]  Not: [____]      [🗑]      │ │
│ ├────────────────────────────────────────────────────────┤ │
│ │                    [+ Kalem Ekle]                       │ │
│ └────────────────────────────────────────────────────────┘ │
│                                    [İptal] [Kaydet]        │
└────────────────────────────────────────────────────────────┘
```
- **Akıllı öneri:** Depo seçince o depodaki stoklu ürünler dropdown'da üstte
- **Toplu kopyala:** Excel'den yapıştır (Tab-separated) → parse edip satırlara doldur
- **Kaydet:** Tek API çağrısı (`POST /api/giden/toplu`) — backend'e yeni endpoint **gerekebilir**; yoksa frontend'de `Promise.all` ile tek tek göndeririz (mevcut `api.js` uyumlu)

### 3.4 Bitenler (`?view=biten`)
- Basit tablo: Tarih, Depo, Ürün, Seri, Not
- "Geri Al" butonu → stok'a iade (mevcut `geriAl` API)

### 3.5 Gelen Mallar (`?view=gelen`)
- Mevcut `GelenMallarPaneli` kalsın, sadece **stil** minimalize edilir
- Fasoncu onayı bekleyenler üstte, renkli badge ile

### 3.6 Fason Hareketleri (`?view=fason`)
- Mevcut `FasonHareketleriYonetici` kalsın
- **Yeni:** "Toplu Onay" checkbox + "Hepsini Onayla/Reddet" butonu

### 3.7 Kullanıcılar (`?view=kullanicilar`)
- Tablo: Ad, Rol, Son Giriş, Durum (Aktif/Pasif), Aksiyon
- "Yeni Kullanıcı" → modal (ad, rol, şifre belirleme linki gönder)

---

## 4. Fasoncu Paneli (`/fasoncu`) — Minimalist Yeniden Tasarım

**Tek sayfa, 3 bölüm (dikey akış):**

```
┌─ FASONCU ──────────────────────────────────────────────────┐
│ [Konum: Paylaşıyorsunuz 📍]  [Bildirimler 3]  [Çıkış]      │
├────────────────────────────────────────────────────────────┤
│ 1. GELEN MAL BİLDİR          [+ Yeni Bildirim]             │
│    ┌────────────────────────────────────────────────────┐  │
│    │ Ürün: [1900 Lacivert ▼]  Renk: [Lacivert]  Çuval: 3 │  │
│    │ Seri: 180  Not: [____]              [Ekle] [Gönder] │  │
│    └────────────────────────────────────────────────────┘  │
│    Geçmiş: [Onaylandı 2] [Bekliyor 1] [Reddedildi 0]       │
├────────────────────────────────────────────────────────────┤
│ 2. ROTASYONLARIM                                        │
│    🟢 İplik Alımı (Aktif) — 5 durak — Bugün: ✓ Ziyaret     │
│    ⚪ Teslimat Rotası — 3 durak — [Aktife Al] [Düzenle]    │
│    [+ Yeni Rotasyon]                                       │
├────────────────────────────────────────────────────────────┤
│ 3. KONUM & VARIŞ                                          │
│    Depoya: 2.3 km · ~6 dk    [Paylaşımı Durdur]            │
└────────────────────────────────────────────────────────────┘
```
- **Renkler:** Sadece Primary/Accent/Danger + gri tonları
- **Bildirimler:** Header'da çan ikonu + badge, tıklayınca dropdown (okunmamış 3)

---

## 5. Muhasebe Paneli (`/muhasebe`) — Minimalist

```
┌─ MUHASEBE ─────────────────────────────────────────────────┐
│ [Bildirimler 1]  [Çıkış]                                   │
├────────────────────────────────────────────────────────────┤
│ ÖZET KARTLAR                                                │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│ │ Gelen    │ │ Giden    │ │ Fason    │ │ Stok     │        │
│ │ 1,240 S  │ │ 980 S    │ │ 450 S    │ │ 12,450 S │        │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘        │
├────────────────────────────────────────────────────────────┤
│ HAREKETLER (Filtre: Tarih, Tür, Depo)                      │
│ Tablo: Tarih | Tür | Depo | Ürün | Seri | Referans | Durum │
│ [CSV İndir] [PDF Raporu]                                   │
└────────────────────────────────────────────────────────────┘
```
- Mevcut `MuhasebeSayfa` içeriği kalsın, sadece **container/kart/stil** minimalize

---

## 6. Bileşen Kütüphanesi (Yeni / Güncellenen)

| Bileşen | Dosya | Açıklama |
|---|---|---|
| `Navbar` | `components/layout/Navbar.jsx` | Sol yan, collapsible, rol bazlı öğeler |
| `AppShell` | `components/layout/AppShell.jsx` | Navbar + İçerik alanı + Mobil alt bar wrapper |
| `PageHeader` | `components/ui/PageHeader.jsx` | Başlık + Arama + Filtre + Aksiyon butonu (her sekme standart) |
| `DataTable` | `components/ui/DataTable.jsx` | Sıralama, filtre, seçim, sanal scroll (TanStack Table v8) |
| `SlideOver` | `components/ui/SlideOver.jsx` | Sağdan açılan panel (form/detay), ESC ile kapanır |
| `SevkiyatForm` | `components/giden/SevkiyatForm.jsx` | Çoklu depo/kalem girişi (yukarıdaki tasarım) |
| `StatCards` | `components/ui/StatCards.jsx` | 4'lü kart grid (Stok özeti için) |
| `Badge` | `components/ui/Badge.jsx` | `durum`, `rol`, `sayi` variantları |
| `Toast` | `components/ui/Toast.jsx` | Mevcut kalsın, sadece stil güncelle |
| `CommandPalette` | `components/ui/CommandPalette.jsx` | `Ctrl+K` → arama, hızlı işlem, sekme atlama |

---

## 7. Uygulama Sırası (Sprintler)

| Sprint | Çıktı | Süre |
|---|---|---|
| **0** | **Tasarım tokenları (Tailwind config)**, `renk.js` → sadece grafik için, UI bileşenleri token kullanacak | 0.5 gün |
| **1** | `Navbar` + `AppShell` + URL senkron + Mobil alt bar güncelleme | 1 gün |
| **2** | `PageHeader`, `DataTable`, `SlideOver`, `StatCards`, `Badge` — bileşen kütüphanesi | 1.5 gün |
| **3** | **Stok Özeti** + **Çuvallar** sayfaları yeni shell içine | 1 gün |
| **4** | **Giden Mallar** — `SevkiyatForm` (çoklu depo) + yeni liste görünümü | 1.5 gün |
| **5** | **Bitenler, Gelen, Fason, Kullanıcılar** sayfaları yeni shell + bileşenlerle | 1 gün |
| **6** | **Fasoncu Paneli** yeniden tasarım (3 bölüm, minimal) | 1 gün |
| **7** | **Muhasebe Paneli** yeniden tasarım (kartlar + tablo) | 0.5 gün |
| **8** | `CommandPalette` (Ctrl+K), Dark mode toggle, PWA manifest, SSE prototipi | 1 gün |
| **9** | Test, polish, performans (bundle analyze, lazy load) | 0.5 gün |

**Toplam: ~9 gün** (paralel yapılabilir kısımlar varsa 6-7 güne düşebilir)

---

## 8. Backend Değişimi **GEREKMEYEN** Alanlar
- Tüm mevcut API endpoint'leri (`/api/cuvallar`, `/api/giden`, `/api/stok`, `/api/fason-islemler`, vb.) **aşırı kullanılır**
- Sadece **Giden Mallar Toplu Kaydet** için `POST /api/giden/toplu` **opsiyonel** — yoksa frontend `Promise.all` ile tek tek gönderir (mevcut `api.post('/api/giden', item)` zaten var)

## 9. Kullanılmayacak / Kaldırılacak
- `UyariListe` bileşeni ve `uyari` sekmesi tamamen silinir
- `renk.js` → `swatch()` sadece `Charts.jsx` (Donut/Legend) içinde import edilir
- Eski `SekmeMenu`, `YanPanel`, `Baslik` → `Navbar` + `PageHeader` + `AppShell` ile değiştirilir

---

## 10. Onay Bekleyen Kararlar

1. **`SevkiyatForm` backend endpoint'i:** Yeni `POST /api/giden/toplu` eklensin mi, yoksa frontend `Promise.all` ile mi? (Ben frontend-only öneririm, backend'e dokunmaz)
2. **Renk paleti:** Yukarıdaki `#1e3a5f` / `#007b83` onaylı mı? Kendi marka rengin varsa ona göre güncellerim.
3. **İkon seti:** `lucide-react` (tree-shakable, 200+ ikon) ekleyeyim mi? Mevcut inline SVG'ler yerine.
4. **Tablo kütüphanesi:** `@tanstack/react-table` v8 (headless, 12kb) mi, yoksa basit kendi `DataTable` mı? (Performans için TanStack öneririm)

---

**Sonraki adım:** Bu plan onaylanırsa **Sprint 0-1** (Tokenlar + Navbar + AppShell) ile başlarız. Hangi sprint'ten başlayalım?