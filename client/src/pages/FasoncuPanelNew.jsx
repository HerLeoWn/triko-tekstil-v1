import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import { api } from '../api.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge';
import { swatch } from '../renk.js';
import SlideOver from '../components/ui/SlideOver.jsx';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// İki koordinat arası kuş uçuşu mesafe (km)
function mesafeKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Harita üzerinde tek tıkla konum seçme bileşeni
function KonumHaritaSecici({ lat, lng, onChange }) {
  const mapRef = useRef(null);
  const mapInst = useRef(null);
  const markerRef = useRef(null);
  const [adresQuery, setAdresQuery] = useState("");
  const [araniyor, setAraniyor] = useState(false);
  const [aramaSonuclari, setAramaSonuclari] = useState([]);
  const [aramaHata, setAramaHata] = useState("");

  const adresAra = async () => {
    const q = adresQuery.trim();
    if (!q) return;
    setAraniyor(true);
    setAramaHata("");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=tr&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { "Accept-Language": "tr" } });
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        setAramaHata("Adres bulunamadı. Mahalle, sokak ve ilçe adını kontrol edin.");
        setAramaSonuclari([]);
      } else {
        setAramaSonuclari(data);
        const ilk = data[0];
        onChange(Number(parseFloat(ilk.lat).toFixed(6)), Number(parseFloat(ilk.lon).toFixed(6)));
      }
    } catch {
      setAramaHata("Adres servisine ulaşılamadı, haritadan dokunarak seçebilirsiniz.");
    } finally {
      setAraniyor(false);
    }
  };

  useEffect(() => {
    if (!mapRef.current || mapInst.current) return;
    const basLat = Number.isFinite(lat) ? lat : 41.0335;
    const basLng = Number.isFinite(lng) ? lng : 28.9094;
    const map = L.map(mapRef.current).setView([basLat, basLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const icon = L.divIcon({
      className: '',
      html: '<div style="width:22px;height:22px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
    }

    map.on('click', (e) => {
      const { lat: cLat, lng: cLng } = e.latlng;
      if (markerRef.current) markerRef.current.setLatLng([cLat, cLng]);
      else markerRef.current = L.marker([cLat, cLng], { icon }).addTo(map);
      onChange(Number(cLat.toFixed(6)), Number(cLng.toFixed(6)));
    });

    mapInst.current = map;
    setTimeout(() => map.invalidateSize(), 200);
    return () => {
      map.remove();
      mapInst.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapInst.current && Number.isFinite(lat) && Number.isFinite(lng)) {
      mapInst.current.setView([lat, lng], 15);
      if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng]);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={adresQuery}
          onChange={(e) => setAdresQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              adresAra();
            }
          }}
          placeholder="Örn: Kartaltepe Mahallesi 61. Sokak Bayrampaşa İstanbul"
          className="inp inp-sm flex-1"
        />
        <button
          type="button"
          onClick={adresAra}
          disabled={araniyor}
          className="btn btn-sm shrink-0"
        >
          {araniyor ? "Aranıyor..." : "Haritada Bul"}
        </button>
      </div>

      {aramaHata && <p className="text-xs text-danger">{aramaHata}</p>}

      {aramaSonuclari.length > 1 && (
        <div className="rounded-lg border border-border bg-surface-alt p-1.5 space-y-1 max-h-28 overflow-y-auto">
          {aramaSonuclari.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => {
                onChange(Number(parseFloat(item.lat).toFixed(6)), Number(parseFloat(item.lon).toFixed(6)));
                setAramaSonuclari([]);
              }}
              className="block w-full text-left text-xs px-2 py-1 rounded hover:bg-primary-soft hover:text-primary truncate"
            >
              📍 {item.display_name}
            </button>
          ))}
        </div>
      )}

      <div ref={mapRef} className="h-56 w-full rounded-xl border border-border overflow-hidden z-0" />
      <p className="text-xs text-ink-muted">
        Adres yazıp <b>Haritada Bul</b> deyin veya haritada dükkanın üzerine dokunarak ince ayar yapın.
      </p>
    </div>
  );
}

// Tüm dükkanları, ana depoyu ve canlı konumu tek haritada gösteren saha haritası (popup kapanma korumalı)
function SahaHaritasi({ benimKonum, depoKonum, rotalar, seciliHedefId }) {
  const mapRef = useRef(null);
  const mapInst = useRef(null);
  const benMarkerRef = useRef(null);
  const rotaMarkersRef = useRef(new Map());
  const ilkOdakYapildi = useRef(false);

  useEffect(() => {
    if (!mapRef.current || mapInst.current) return;
    const basLat = benimKonum?.lat || depoKonum?.lat || 41.0335;
    const basLng = benimKonum?.lng || depoKonum?.lng || 28.9094;
    const map = L.map(mapRef.current).setView([basLat, basLng], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
    }).addTo(map);
    mapInst.current = map;
    setTimeout(() => map.invalidateSize(), 200);
    return () => {
      map.remove();
      mapInst.current = null;
      benMarkerRef.current = null;
      rotaMarkersRef.current.clear();
      ilkOdakYapildi.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapInst.current;
    if (!map) return;
    const bounds = [];

    const makeIcon = (color, label = "") =>
      L.divIcon({
        className: "",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};color:#fff;font-size:11px;font-weight:700;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.45)">${label}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

    // 1. "Ben" pini: silmeden yerinde güncelle (tıklanınca açık kalır)
    if (benimKonum && Number.isFinite(benimKonum.lat) && Number.isFinite(benimKonum.lng)) {
      const popupHtml = `<div style="min-width:150px"><b>Mevcut Konumunuz</b><br/><span style="font-size:12px;color:#16a34a">● Canlı GPS aktif</span><br/><span style="font-size:11px;color:#64748b">${benimKonum.lat.toFixed(5)}, ${benimKonum.lng.toFixed(5)}</span></div>`;
      if (!benMarkerRef.current) {
        benMarkerRef.current = L.marker([benimKonum.lat, benimKonum.lng], { icon: makeIcon("#2563eb", "Ben") })
          .bindPopup(popupHtml, { autoClose: false, closeOnClick: false })
          .addTo(map);
      } else {
        benMarkerRef.current.setLatLng([benimKonum.lat, benimKonum.lng]);
        benMarkerRef.current.setPopupContent(popupHtml);
      }
      bounds.push([benimKonum.lat, benimKonum.lng]);
    }

    // 2. Rota pinleri: mevcut markerları koru, sadece yeni/değişenleri güncelle
    const guncelIdler = new Set();
    rotalar.forEach((r, idx) => {
      if (!r.durak || !Number.isFinite(r.durak.lat) || !Number.isFinite(r.durak.lng)) return;
      const key = String(r.id);
      guncelIdler.add(key);

      const seciliMi = seciliHedefId && String(r.id) === String(seciliHedefId);
      const renk = seciliMi ? "#e11d48" : r.durum === "pasif" ? "#64748b" : r.hazirMi ? "#16a34a" : "#d97706";
      const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${r.durak.lat},${r.durak.lng}`;
      const popupHtml = `<div style="min-width:170px"><b>#${idx + 1} ${r.ad}</b><br/><span style="font-size:12px">${r.alincakMal || "Mal belirtilmedi"}</span>${
        r.km !== null ? `<br/><span style="font-size:11px;color:#475569">Mesafe: ${r.km.toFixed(1)} km</span>` : ""
      }<br/><a href="${navUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;color:#2563eb;font-weight:600;font-size:12px">Yol Tarifi Başlat ↗</a></div>`;

      const mevcut = rotaMarkersRef.current.get(key);
      if (!mevcut) {
        const m = L.marker([r.durak.lat, r.durak.lng], { icon: makeIcon(renk, String(idx + 1)) })
          .bindPopup(popupHtml, { autoClose: false, closeOnClick: false })
          .addTo(map);
        rotaMarkersRef.current.set(key, { marker: m, renk, label: String(idx + 1) });
      } else {
        mevcut.marker.setLatLng([r.durak.lat, r.durak.lng]);
        mevcut.marker.setPopupContent(popupHtml);
        if (mevcut.renk !== renk || mevcut.label !== String(idx + 1)) {
          mevcut.marker.setIcon(makeIcon(renk, String(idx + 1)));
          mevcut.renk = renk;
          mevcut.label = String(idx + 1);
        }
      }
      bounds.push([r.durak.lat, r.durak.lng]);
    });

    // Silinen rotaların markerlarını temizle
    for (const [key, item] of rotaMarkersRef.current.entries()) {
      if (!guncelIdler.has(key)) {
        item.marker.remove();
        rotaMarkersRef.current.delete(key);
      }
    }

    // Kamerayı sadece ilk yüklemede odakla (kullanıcı gezinirken sıfırlama)
    if (!ilkOdakYapildi.current && bounds.length > 0) {
      ilkOdakYapildi.current = true;
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      else map.setView(bounds[0], 14);
    }
  }, [benimKonum, depoKonum, rotalar, seciliHedefId]);

  return <div ref={mapRef} className="h-[400px] sm:h-[460px] w-full rounded-2xl border border-border overflow-hidden z-0" />;
}

function FasoncuPanelSayfa({ activeTab: propTab, onTabChange }) {
  const { data, refresh: trikoRefresh, run } = useTriko({ fasoncu: true });
  const [bildirimFormOpen, setBildirimFormOpen] = useState(false);
  const [rotaFormOpen, setRotaFormOpen] = useState(false);
  const [editingRota, setEditingRota] = useState(null);
  const [rotaKonum, setRotaKonum] = useState({ lat: 41.0335, lng: 28.9094 });
  const [activeTab, setActiveTab] = useState(propTab || 'rotasyonlar');
  const [durumFiltre, setDurumFiltre] = useState('bekleyen');

  // Canlı GPS konumu ve geri sayım sayacı
  const [benimKonum, setBenimKonum] = useState(null);
  const [gpsDurum, setGpsDurum] = useState('bekliyor');
  const [simdi, setSimdi] = useState(Date.now());
  const [etaModalOpen, setEtaModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null); // { title, description, confirmText, onConfirm }
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [etaDakika, setEtaDakika] = useState(15);
  const [aktifEta, setAktifEta] = useState(null);
  const [depoYolBilgi, setDepoYolBilgi] = useState(null);

  useEffect(() => {
    api.get("/api/fasoncu/eta").then((eta) => {
      if (eta && eta.varisZamani) setAktifEta(eta);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!benimKonum?.lat || !benimKonum?.lng) return;
    api.get(`/api/fasoncu/yol-hesapla?lat=${benimKonum.lat}&lng=${benimKonum.lng}`)
      .then((res) => { if (res && res.dk) setDepoYolBilgi(res); })
      .catch(() => {});
  }, [benimKonum?.lat, benimKonum?.lng]);
  const [seciliHedefId, setSeciliHedefId] = useState(() => localStorage.getItem("triko_fasoncu_hedef_id") || "");

  const hedefSec = (id) => {
    const strId = id ? String(id) : "";
    setSeciliHedefId(strId);
    if (strId) localStorage.setItem("triko_fasoncu_hedef_id", strId);
    else localStorage.removeItem("triko_fasoncu_hedef_id");
  };

  useEffect(() => {
    if (propTab && propTab !== activeTab) setActiveTab(propTab);
  }, [propTab]);

  // Her saniye geri sayım güncellemesi
  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Canlı GPS takibi (arka planda sunucuya gönderir, yönetici görmez)
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGpsDurum('yok');
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setBenimKonum({ lat, lng });
        setGpsDurum('aktif');
        api.post('/api/konum/fasoncu', { lat, lng }).catch(() => {});
      },
      () => setGpsDurum('kapali'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Mevcut ETA durumunu çek
  useEffect(() => {
    api.get('/api/fasoncu/eta').then(setAktifEta).catch(() => {});
  }, [data.gelen]);

  const handleTabSelect = (t) => {
    setActiveTab(t);
    onTabChange?.(t);
  };

  // Süresi dolan rotalar için otomatik alarm tetikle
  useEffect(() => {
    (data.fasoncu_rotalar || []).forEach((r) => {
      if (r.durum === 'aktif' && r.bitisZamani && !r.alarmGonderildi) {
        if (new Date(r.bitisZamani).getTime() <= simdi) {
          api.post(`/api/fasoncu/rotalar/${r.id}/alarm`).then(() => trikoRefresh()).catch(() => {});
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Triko · Süre Doldu!', {
              body: `${r.ad}: Tahmini süre doldu, mal bitmiş olabilir, tekrar ara!`,
            });
          }
        }
      }
    });
  }, [data.fasoncu_rotalar, simdi, trikoRefresh]);

  // Akıllı Önceliklendirilmiş Rotasyon Listesi
  const siraliRotalar = useMemo(() => {
    return (data.fasoncu_rotalar || [])
      .map((r) => {
        const durak = Array.isArray(r.duraklar) && r.duraklar[0] ? r.duraklar[0] : null;
        const km = benimKonum && durak ? mesafeKm(benimKonum.lat, benimKonum.lng, durak.lat, durak.lng) : null;
        const bitisMs = r.bitisZamani ? new Date(r.bitisZamani).getTime() : null;
        const kalanSn = bitisMs ? Math.max(0, Math.floor((bitisMs - simdi) / 1000)) : 0;
        const hazirMi = r.durum === 'aktif' && kalanSn === 0;
        return {
          ...r,
          durak,
          km,
          kalanSn,
          hazirMi,
        };
      })
      .sort((a, b) => {
        // 0. Fasoncunun kabul ettiği (seçtiği) hedef dükkan her zaman en üstte
        if (seciliHedefId) {
          const aSecili = String(a.id) === String(seciliHedefId);
          const bSecili = String(b.id) === String(seciliHedefId);
          if (aSecili !== bSecili) return aSecili ? -1 : 1;
        }
        // 1. Pasifler her zaman en altta
        if (a.durum !== b.durum) return a.durum === 'aktif' ? -1 : 1;
        // 2. İkisi de aktifse: hazır olan (süresi 0) en üstte
        if (a.hazirMi !== b.hazirMi) return a.hazirMi ? -1 : 1;
        // 3. İkisi de hazır ise: en yakın mesafe (km) en üstte
        if (a.hazirMi && b.hazirMi) {
          if (a.km !== null && b.km !== null) return a.km - b.km;
          return 0;
        }
        // 4. İkisinin de süresi devam ediyorsa: kalan süre + mesafe ağırlıklı skor (1 km ≈ 3 dk ağırlık)
        const skorA = (a.kalanSn / 60) + (a.km ?? 5) * 3;
        const skorB = (b.kalanSn / 60) + (b.km ?? 5) * 3;
        return skorA - skorB;
      });
  }, [data.fasoncu_rotalar, benimKonum, simdi, seciliHedefId]);

  // Ana depoya tahmini süreyi hesapla
  const depoyaTahminiDkHesapla = () => {
    if (depoYolBilgi?.dk) return depoYolBilgi.dk;
    const depo = typeof data.depo_konum === 'string' ? JSON.parse(data.depo_konum) : data.depo_konum;
    if (benimKonum && depo?.lat && depo?.lng) {
      const km = mesafeKm(benimKonum.lat, benimKonum.lng, depo.lat, depo.lng);
      return Math.max(3, Math.round((km / 25) * 60 + 3));
    }
    return 15;
  };

  const handleDepoyaGeliyorumIptal = async () => {
    try {
      await api.del("/api/fasoncu/depoya-geliyorum");
      setAktifEta(null);
      if (window.trikoToast) window.trikoToast("Yolculuk bildirimi iptal edildi");
    } catch (err) {
      if (window.trikoToast) window.trikoToast(err.message || "İptal edilemedi", "error");
    }
  };

  const handleDepoyaGeliyorumAc = () => {
    setEtaDakika(depoyaTahminiDkHesapla());
    setEtaModalOpen(true);
  };

  const handleDepoyaGeliyorumGonder = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/fasoncu/depoya-geliyorum', {
        tahminiDk: etaDakika,
        lat: benimKonum?.lat ?? null,
        lng: benimKonum?.lng ?? null,
      });
      setAktifEta({ ...res.eta, rotaUrl: res.rotaUrl });
      setEtaModalOpen(false);
      if (res.rotaUrl) {
        window.open(res.rotaUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      (window.trikoToast ? (m) => window.trikoToast(m, "Uyarı") : alert)(err.message);
    }
  };

  const handleRotaModalAc = (rota = null) => {
    setEditingRota(rota);
    const d = rota?.duraklar?.[0];
    if (d && Number.isFinite(d.lat) && Number.isFinite(d.lng)) {
      setRotaKonum({ lat: d.lat, lng: d.lng });
    } else if (benimKonum) {
      setRotaKonum({ lat: benimKonum.lat, lng: benimKonum.lng });
    } else {
      setRotaKonum({ lat: 41.0335, lng: 28.9094 });
    }
    setRotaFormOpen(true);
  };

  const handleRotaKaydet = async (e) => {
    e.preventDefault();
    const ad = document.getElementById('rota-ad').value.trim();
    const alincakMal = document.getElementById('rota-mal').value.trim();
    const durum = document.getElementById('rota-durum').value;
    const tahminiDk = Number(document.getElementById('rota-dk').value || 0);
    const not = document.getElementById('rota-not').value.trim();
    const payload = {
      ad,
      alincakMal,
      durum,
      tahminiDk: durum === 'aktif' ? tahminiDk : 0,
      not,
      duraklar: [{ ad, lat: rotaKonum.lat, lng: rotaKonum.lng }],
    };
    try {
      if (editingRota) await api.put(`/api/fasoncu/rotalar/${editingRota.id}`, payload);
      else await api.post('/api/fasoncu/rotalar', payload);
      setRotaFormOpen(false);
      setEditingRota(null);
      await trikoRefresh();
    } catch (err) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(err.message);
    }
  };

  const handleRotaDurumToggle = async (r) => {
    const yeniDurum = r.durum === 'aktif' ? 'pasif' : 'aktif';
    try {
      await api.put(`/api/fasoncu/rotalar/${r.id}`, {
        durum: yeniDurum,
        tahminiDk: yeniDurum === 'aktif' ? 0 : 0,
      });
      await trikoRefresh();
    } catch (err) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(err.message);
    }
  };

  const handleRotaSureGuncelle = async (r, dk) => {
    try {
      await api.put(`/api/fasoncu/rotalar/${r.id}`, {
        durum: 'aktif',
        tahminiDk: dk,
      });
      await trikoRefresh();
    } catch (err) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(err.message);
    }
  };

  const handleRotaSil = (id, ad = "") => {
    setConfirmModal({
      title: "Rotayı Sil",
      description: ad
        ? `"${ad}" durağını rotasyon listesinden kalıcı olarak silmek istediğinize emin misiniz?`
        : "Bu dükkan/rotasyon kaydını kalıcı olarak silmek istediğinize emin misiniz?",
      confirmText: "Evet, Sil",
      onConfirm: async () => {
        await api.del(`/api/fasoncu/rotalar/${id}`);
        if (String(id) === String(seciliHedefId)) hedefSec("");
        await trikoRefresh();
        if (window.trikoToast) window.trikoToast("Rota silindi");
      },
    });
  };

  const handleBildirimSil = (id) => {
    setConfirmModal({
      title: "Mal Bildirimini Sil",
      description: "Bu mal bildirimi kaydını kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.",
      confirmText: "Evet, Sil",
      onConfirm: async () => {
        try {
          await api.del(`/api/fasoncu/gelen-mallar/${id}`);
          await trikoRefresh();
          if (window.trikoToast) window.trikoToast("Bildirim silindi");
        } catch (err) {
          if (window.trikoToast) window.trikoToast(err.message || "Silinemedi", "error");
        }
      },
    });
  };

  // Gelen mal bildirimleri
  const bildirimler = useMemo(() => {
    return (data.gelen || []).map((g) => {
      const iso = g.tarih || '';
      const tarih = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const saat = iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '';
      const kalemler = Array.isArray(g.kalemler) ? g.kalemler : [];
      const ilk = kalemler[0] || {};
      return {
        id: g.id,
        tarih: tarih || '-',
        saat,
        rawTarih: iso,
        durum: g.durum || 'bekliyor',
        urunKod: ilk.urunKod || ilk.urun_kod || '-',
        modelAd: ilk.urunAd || ilk.urun_ad || '-',
        renk: ilk.renk || '-',
        not: g.not ?? g.not_metni ?? '',
      };
    }).sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.gelen]);

  const bekleyenBildirimler = useMemo(() => bildirimler.filter((b) => b.durum === 'bekliyor'), [bildirimler]);
  const onaylananBildirimler = useMemo(() => bildirimler.filter((b) => b.durum !== 'bekliyor'), [bildirimler]);
  const gosterilenBildirimler = durumFiltre === 'bekleyen' ? bekleyenBildirimler : onaylananBildirimler;

  const formatSure = (sn) => {
    const dk = Math.floor(sn / 60);
    const s = sn % 60;
    return `${String(dk).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-bg pb-24 lg:pb-10">
      <PageHeader
        title={
          activeTab === 'bildirimler'
            ? 'Mal Bildirimleri'
            : activeTab === 'konum'
            ? 'Canlı Konum & Saha Haritası'
            : 'Rotasyonlar'
        }
        subtitle={
          activeTab === 'bildirimler'
            ? 'Gönderdiğiniz mal bildirimlerinin onay durumu ve geçmişi'
            : activeTab === 'konum'
            ? 'Aktif dükkanlar, ana depo mesafesi ve tek tıkla çoklu durak navigasyon'
            : 'Akıllı rota sırası, dükkan mesafeleri ve ana depo varış bildirimi'
        }
        searchPlaceholder=""
        actions={[
          { label: 'Ana Depoya Geliyorum', onClick: handleDepoyaGeliyorumAc, variant: 'primary', icon: 'truck' },
          { label: 'Dükkan Ekle', onClick: () => handleRotaModalAc(null), variant: 'ghost', icon: 'plus' },
          { label: 'Mal Bildir', onClick: () => setBildirimFormOpen(true), variant: 'ghost', icon: 'plus' },
        ]}
      />

      <main className="mx-auto w-full max-w-7xl px-3.5 py-5 sm:px-6 lg:px-8">
        {/* GPS ve Depoya Geliş Durum Şeridi */}
        <div className="grid gap-4 sm:grid-cols-2 mb-6">
          <div className="card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Canlı Konum & Mesafe Hesabı</p>
              <p className="text-sm font-medium text-ink mt-1">
                {gpsDurum === 'aktif'
                  ? 'GPS Açık · Dükkan mesafeleri canlı hesaplanıyor (Depo tam konumunuzu görmez)'
                  : 'GPS izni bekleniyor · Mesafe hesabı için konum izni verin'}
              </p>
            </div>
            <Badge variant={gpsDurum === 'aktif' ? 'success' : 'warning'} size="sm" className="shrink-0">
              {gpsDurum === 'aktif' ? 'GPS Aktif' : 'GPS Kapalı'}
            </Badge>
          </div>

          <div
            key={aktifEta ? "eta-aktif" : "eta-bekliyor"}
            style={{ animation: "fadeInCard 0.35s ease-out" }}
            className={`card p-4 flex items-center justify-between gap-3 transition-all duration-300 ${
              aktifEta ? "border-emerald-300 bg-emerald-50/70" : ""
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                  {aktifEta ? "Yoldasınız · Ana Depo Varış" : "Ana Depo Varış Durumu"}
                </p>
                {aktifEta && (
                  <Badge variant="success" size="sm">Aktif Yolculuk</Badge>
                )}
              </div>
              <p className="text-sm font-medium text-ink mt-1">
                {aktifEta
                  ? `Tahmini varış dakikanız: ${aktifEta.tahminiDk} dk${aktifEta.mesafeKm != null ? ` (${aktifEta.mesafeKm} km)` : ""}`
                  : "Henüz ana depoya çıkış bildirimi yapılmadı"}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {aktifEta ? (
                <>
                  {aktifEta.rotaUrl && (
                    <a
                      href={aktifEta.rotaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost btn-sm"
                    >
                      Rotayı Aç ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleDepoyaGeliyorumIptal}
                    className="btn-sm rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
                  >
                    İptal Et
                  </button>
                </>
              ) : (
                <button onClick={handleDepoyaGeliyorumAc} className="btn btn-sm shrink-0 whitespace-nowrap">
                  Yola Çıktım Bildir
                </button>
              )}
            </div>
          </div>
        </div>

                {/* SEKME 3: CANLI KONUM & SAHA HARİTASI */}
        {activeTab === 'konum' && (() => {
          const depoObj = typeof data.depo_konum === 'string' ? JSON.parse(data.depo_konum) : data.depo_konum;
          const depoKm = benimKonum && depoObj?.lat && depoObj?.lng
            ? mesafeKm(benimKonum.lat, benimKonum.lng, depoObj.lat, depoObj.lng)
            : null;
          const tumDuraklar = siraliRotalar.filter((r) => r.durak);
          const aktifDuraklar = tumDuraklar.filter((r) => r.durum === 'aktif');
          const seciliDurak = aktifDuraklar.find((r) => String(r.id) === String(seciliHedefId)) || null;
          const hedefDurak = seciliDurak || aktifDuraklar[0] || null;

          // Seçilen hedef dükkana doğrudan rota linki (bulunduğu konumdan hedef dükkana)
          const seciliRotaUrl = hedefDurak
            ? `https://www.google.com/maps/dir/?api=1${benimKonum ? `&origin=${benimKonum.lat},${benimKonum.lng}` : ""}&destination=${hedefDurak.durak.lat},${hedefDurak.durak.lng}`
            : null;

          return (
            <div className="space-y-4">
              {/* Fasoncu Hedef Seçim & Rota Listesi (Alt Alta Şema Düzeni) */}
              <div className="card p-4 border-primary/40 bg-primary-soft/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      {seciliDurak ? "Seçili Hedef Dükkan (Rotasyon Oluşturuldu)" : "Hangisine Gideceksin?"}
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {seciliDurak
                        ? `Bulunduğunuz konumdan ${seciliDurak.ad} noktasına rota hazır.`
                        : "Dükkanların aktif/pasif durumunu buradan değiştirebilir, gideceğiniz durağı seçebilirsiniz."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {seciliDurak && (
                      <button type="button" onClick={() => hedefSec("")} className="btn-ghost btn-sm text-xs">
                        Hedefi Değiştir
                      </button>
                    )}
                    <button type="button" onClick={() => handleRotaModalAc(null)} className="btn btn-sm text-xs">
                      + Rota Ekle
                    </button>
                  </div>
                </div>

                {tumDuraklar.length === 0 ? (
                  <p className="text-xs text-ink-muted py-4 text-center">Henüz kayıtlı rota yok. Sağ üstten "+ Rota Ekle" ile ekleyebilirsiniz.</p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {tumDuraklar.map((d) => {
                      const pasifMi = d.durum !== "aktif";
                      const buSecili = !pasifMi && String(d.id) === String(seciliHedefId);
                      const dUrl = `https://www.google.com/maps/dir/?api=1${benimKonum ? `&origin=${benimKonum.lat},${benimKonum.lng}` : ""}&destination=${d.durak.lat},${d.durak.lng}`;
                      return (
                        <div
                          key={d.id}
                          className={`rounded-xl border px-4 py-3 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                            pasifMi
                              ? "border-border/60 bg-surface/40 opacity-65"
                              : buSecili
                              ? "border-primary bg-surface shadow-soft ring-1 ring-primary"
                              : "border-border bg-surface hover:border-primary/50"
                          }`}
                        >
                          {/* Sol: Dükkan Adı + Altında Girintili Alınacak Mal */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-base text-ink">{d.ad}</span>
                              {d.km !== null && (
                                <Badge variant={d.km <= 2 ? "success" : "outline-primary"} size="sm">
                                  {d.km.toFixed(1)} km
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-ink-muted pl-4 mt-0.5 break-words">
                              ↳ {d.alincakMal || "Alınacak mal belirtilmedi"}
                            </p>
                          </div>

                          {/* Orta: Ürün Dakikası & Aktif / Pasif Toggle Butonu */}
                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {!pasifMi ? (
                              <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums ${
                                d.kalanSn > 0
                                  ? "bg-warning-soft text-warning"
                                  : "bg-success-soft text-success"
                              }`}>
                                {d.kalanSn > 0 ? `⏱ Çıkışa: ${formatSure(d.kalanSn)}` : "● Ürün Hazır (0 dk)"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-lg bg-border/60 px-2.5 py-1 text-xs font-medium text-ink-muted">
                                Beklemede
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                if (!pasifMi && buSecili) hedefSec("");
                                handleRotaDurumToggle(d);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all border ${
                                !pasifMi
                                  ? "border-success/40 bg-success-soft text-success hover:bg-success hover:text-white"
                                  : "border-amber-400/60 bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-slate-950"
                              }`}
                              title="Durumu Aktif / Pasif olarak değiştir"
                            >
                              <span className={`h-2 w-2 rounded-full ${!pasifMi ? "bg-success" : "bg-amber-400"}`} />
                              {!pasifMi ? "Aktif" : "Pasif"}
                            </button>
                          </div>

                          {/* Sağ: Hedef Seçimi, Rota, Düzenle ve Sil */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0 border-t lg:border-t-0 border-border/50 pt-2 lg:pt-0">
                            {!pasifMi && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => hedefSec(d.id)}
                                  className={`btn-sm text-xs font-semibold rounded-lg px-3 py-1.5 transition-all ${
                                    buSecili
                                      ? "btn shadow-soft"
                                      : "border border-border bg-surface-alt text-ink hover:border-primary hover:bg-primary-soft/50 hover:text-primary"
                                  }`}
                                >
                                  {buSecili ? "✓ Seçili Hedef" : "Buna Gidiyorum"}
                                </button>
                                <a
                                  href={dUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => hedefSec(d.id)}
                                  className="btn-ghost btn-sm text-xs px-2.5"
                                >
                                  Rota ↗
                                </a>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRotaModalAc(d)}
                              className="btn-ghost btn-sm text-xs px-2"
                            >
                              Düzenle
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (buSecili) hedefSec("");
                                handleRotaSil(d.id, d.ad);
                              }}
                              className="btn-ghost btn-sm text-xs text-danger hover:bg-danger-soft px-2"
                            >
                              Sil
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Saha Özet Kartları */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                    {seciliDurak ? "Kabul Edilen Hedef" : "Önerilen En Yakın Dükkan"}
                  </p>
                  <p className="mt-1 text-base font-semibold text-ink truncate">
                    {hedefDurak ? `${hedefDurak.ad}${hedefDurak.km !== null ? ` (${hedefDurak.km.toFixed(1)} km)` : ""}` : "Aktif durak yok"}
                  </p>
                  {hedefDurak?.alincakMal && (
                    <p className="text-xs text-ink-muted truncate mt-0.5">{hedefDurak.alincakMal}</p>
                  )}
                </div>

                <div className="card p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Ana Depoya Mesafe</p>
                  <p className="mt-1 text-base font-semibold text-primary tabular-nums">
                    {depoKm !== null ? `${depoKm.toFixed(1)} km (~ ${depoyaTahminiDkHesapla()} dk)` : "Konum bekleniyor"}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">Şehir içi ortalama trafik hesabı</p>
                </div>

                <div className="card p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Hedef Navigasyon</p>
                    <p className="mt-1 text-sm font-medium text-ink truncate">
                      {hedefDurak ? hedefDurak.ad : "Durak seçilmedi"}
                    </p>
                  </div>
                  {seciliRotaUrl && (
                    <a
                      href={seciliRotaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm shrink-0"
                    >
                      Rotayı Başlat ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Canlı Harita Kartı */}
              <div className="card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Mevcut Konum</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-600" /> Alıma Hazır Dükkan</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Süresi Devam Eden</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-900" /> Ana Depo</span>
                  </div>
                  <button type="button" onClick={() => handleRotaModalAc(null)} className="btn-ghost btn-sm">
                    + Haritadan Dükkan Ekle
                  </button>
                </div>

                <SahaHaritasi benimKonum={benimKonum} depoKonum={depoObj} rotalar={siraliRotalar} seciliHedefId={seciliHedefId} />
              </div>
            </div>
          );
        })()}

        {/* SEKME 1: AKILLI ROTASYONLAR */}
        {activeTab === 'rotasyonlar' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Öncelik Sırasına Göre Dükkanlar (Hazır & En Yakın En Üstte)
              </h2>
              <button onClick={() => handleRotaModalAc(null)} className="btn btn-sm">
                + Yeni Dükkan Ekle
              </button>
            </div>

            {siraliRotalar.length === 0 ? (
              <div className="card p-10 text-center space-y-3">
                <p className="text-ink-muted">Henüz kayıtlı dükkan/atölye yok.</p>
                <button onClick={() => handleRotaModalAc(null)} className="btn btn-sm">
                  İlk Dükkanı Haritadan Ekle
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {siraliRotalar.map((r, index) => {
                  const sureDolduAlarm = r.durum === 'aktif' && r.bitisZamani && r.kalanSn === 0;
                  return (
                    <article
                      key={r.id}
                      className={`card p-5 transition-all ${
                        r.durum === 'pasif'
                          ? 'opacity-65'
                          : sureDolduAlarm
                          ? 'ring-2 ring-warning'
                          : index === 0
                          ? 'ring-2 ring-primary'
                          : ''
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Sol: Sıra + Dükkan Adı + Alınacak Mal */}
                        <div className="flex items-start gap-4">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-base ${
                            r.durum === 'pasif'
                              ? 'bg-border text-ink-muted'
                              : index === 0
                              ? 'bg-primary text-white'
                              : 'bg-primary-soft text-primary'
                          }`}>
                            #{index + 1}
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-base text-ink">{r.ad}</h3>
                              <Badge variant={r.durum === 'aktif' ? 'success' : 'neutral'} size="sm">
                                {r.durum === 'aktif' ? 'Aktif' : 'Pasif'}
                              </Badge>
                              {r.km !== null && (
                                <Badge variant="outline-primary" size="sm">
                                  {r.km.toFixed(1)} km
                                </Badge>
                              )}
                              {r.durum === 'aktif' && (
                                r.kalanSn > 0 ? (
                                  <Badge variant="warning" size="sm">
                                    Çıkışa: {formatSure(r.kalanSn)}
                                  </Badge>
                                ) : (
                                  <Badge variant="success" size="sm">
                                    {r.bitisZamani ? 'Süre Doldu · Ara!' : 'Alıma Hazır'}
                                  </Badge>
                                )
                              )}
                            </div>

                            <p className="text-sm text-ink">
                              <span className="text-ink-muted">Alınacak:</span>{' '}
                              <strong>{r.alincakMal || 'Belirtilmedi'}</strong>
                            </p>
                            {r.not && <p className="text-xs text-ink-muted">Not: {r.not}</p>}
                          </div>
                        </div>

                        {/* Sağ: Hızlı Süre Atama, Aktif/Pasif, Harita, Düzenle */}
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border">
                            {[10, 30, 60, 120].map((dk) => (
                              <button
                                key={dk}
                                type="button"
                                onClick={() => handleRotaSureGuncelle(r, dk)}
                                className="px-2 py-1 text-xs rounded hover:bg-primary-soft hover:text-primary transition-colors"
                                title={`${dk} dakika geri sayım başlat`}
                              >
                                {dk >= 60 ? `${dk / 60}s` : `${dk}dk`}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleRotaSureGuncelle(r, 0)}
                              className="px-2 py-1 text-xs font-medium text-success rounded hover:bg-success-soft transition-colors"
                            >
                              Hazır
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRotaDurumToggle(r)}
                            className="btn-ghost btn-sm"
                          >
                            {r.durum === 'aktif' ? 'Pasif Yap' : 'Aktif Yap'}
                          </button>

                          {r.durak && (
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${r.durak.lat},${r.durak.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-ghost btn-sm"
                            >
                              Yol Tarifi ↗
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRotaModalAc(r)}
                            className="btn-ghost btn-sm"
                          >
                            Düzenle
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRotaSil(r.id, r.ad)}
                            className="btn-ghost btn-sm text-danger"
                          >
                            Sil
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SEKME 2: MAL BİLDİRİMLERİ */}
        {activeTab === 'bildirimler' && (
          <div className="card overflow-hidden">
            <div className="border-b border-border flex overflow-x-auto overflow-y-hidden">
              {[
                { id: 'bekleyen', label: 'Onay Bekleyen', count: bekleyenBildirimler.length, variant: 'warning' },
                { id: 'onaylanan', label: 'Onaylanan / Geçmiş', count: onaylananBildirimler.length, variant: 'success' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setDurumFiltre(tab.id)}
                  className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    durumFiltre === tab.id ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                  <Badge variant={tab.variant} size="sm">{tab.count}</Badge>
                </button>
              ))}
            </div>

            <DataTable
              data={gosterilenBildirimler}
              columns={[
                { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
                { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
                { key: 'durum', header: 'Durum', className: 'min-w-[110px]', render: (v) => <DurumBadge durum={v} size="sm" /> },
                { key: 'urunKod', header: 'Ürün Kodu', className: 'min-w-[120px] font-semibold' },
                { key: 'modelAd', header: 'Model Adı', className: 'min-w-[170px]' },
                {
                  key: 'renk',
                  header: 'Renk',
                  className: 'min-w-[100px]',
                  render: (v) => v && v !== '-' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                          style={{ background: swatch(v).grad, color: swatch(v).fg }}>
                      {v}
                    </span>
                  ) : '-',
                },
                { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[260px] text-ink-muted' },
                {
                  key: 'actions',
                  header: 'İşlem',
                  className: 'w-[80px] text-right',
                  render: (_, row) => (
                    <button
                      type="button"
                      onClick={() => handleBildirimSil(row.id)}
                      className="btn-ghost btn-sm text-xs text-danger hover:bg-danger-soft"
                      title="Bildirimi sil"
                    >
                      Sil
                    </button>
                  ),
                },
              ]}
              pageSize={10}
              sortable
              filterable
              emptyMessage={durumFiltre === 'bekleyen' ? 'Bekleyen bildiriminiz yok' : 'Onaylanan bildiriminiz yok'}
            />
          </div>
        )}

        {/* MODAL 1: DÜKKAN / ROTA EKLE & DÜZENLE (HARİTALI) */}
        <SlideOver
          isOpen={rotaFormOpen}
          onClose={() => { setRotaFormOpen(false); setEditingRota(null); }}
          title={editingRota ? 'Dükkan / Rota Düzenle' : 'Yeni Dükkan Ekle'}
          width="540px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => { setRotaFormOpen(false); setEditingRota(null); }} className="btn-ghost">İptal</button>
              <button type="submit" form="rota-form" className="btn">Kaydet</button>
            </div>
          }
        >
          <form id="rota-form" key={editingRota?.id || 'yeni-rota'} className="space-y-4" onSubmit={handleRotaKaydet}>
            <div className="input-group">
              <label htmlFor="rota-ad" className="label">Dükkan / Atölye Adı *</label>
              <input id="rota-ad" type="text" className="inp" required placeholder="Örn: Vatan Mah. Dokumacı" defaultValue={editingRota?.ad || ''} />
            </div>

            <div className="input-group">
              <label htmlFor="rota-mal" className="label">Ne Alınacak? (Sadece siz görürsünüz) *</label>
              <input id="rota-mal" type="text" className="inp" required placeholder="Örn: 1900 Siyah ön-arka parçalar" defaultValue={editingRota?.alincakMal || ''} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="input-group">
                <label htmlFor="rota-durum" className="label">Durum</label>
                <select id="rota-durum" className="inp" defaultValue={editingRota?.durum || 'aktif'}>
                  <option value="aktif">Aktif (Mal çıkacak / hazır)</option>
                  <option value="pasif">Pasif (Henüz hazır değil)</option>
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="rota-dk" className="label">Tahmini Çıkış (Dakika)</label>
                <input id="rota-dk" type="number" min="0" className="inp" placeholder="0 = Hemen Hazır" defaultValue={editingRota?.tahminiDk ?? 0} />
              </div>
            </div>

            <div className="input-group">
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">Dükkan Konumu (Haritadan Seçin)</label>
                {benimKonum && (
                  <button
                    type="button"
                    onClick={() => setRotaKonum({ lat: benimKonum.lat, lng: benimKonum.lng })}
                    className="text-xs text-primary hover:underline"
                  >
                    Şu Anki Konumumu Kullan
                  </button>
                )}
              </div>
              <KonumHaritaSecici
                lat={rotaKonum.lat}
                lng={rotaKonum.lng}
                onChange={(lat, lng) => setRotaKonum({ lat, lng })}
              />
            </div>

            <div className="input-group">
              <label htmlFor="rota-not" className="label">Not (isteğe bağlı)</label>
              <input id="rota-not" type="text" className="inp" placeholder="Örn: Kapı girişi arka sokaktan" defaultValue={editingRota?.not || ''} />
            </div>
          </form>
        </SlideOver>

        {/* MODAL 2: ANA DEPOYA GELİYORUM BİLDİRİMİ */}
        <SlideOver
          isOpen={etaModalOpen}
          onClose={() => setEtaModalOpen(false)}
          title="Ana Depoya Geliş Bildirimi"
          width="440px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => setEtaModalOpen(false)} className="btn-ghost">İptal</button>
              <button type="submit" form="eta-form" className="btn">Depoya Bildir</button>
            </div>
          }
        >
          <form id="eta-form" className="space-y-4" onSubmit={handleDepoyaGeliyorumGonder}>
            <p className="text-sm text-ink-muted">
              Depo sorumlusuna yalnızca <strong>tahmini kaç dakika sonra depoda olacağınız</strong> bildirim olarak gönderilir. Konumunuz paylaşılmaz.
            </p>
            <div className="input-group">
              <label htmlFor="eta-dk" className="label">Tahmini Varış Süresi (Dakika) *</label>
              <input
                id="eta-dk"
                type="number"
                min="1"
                max="240"
                className="inp text-lg font-semibold"
                value={etaDakika}
                onChange={(e) => setEtaDakika(Number(e.target.value))}
                required
              />
            </div>
          </form>
        </SlideOver>

        {/* MODAL 3: YENİ GELEN MAL BİLDİRİMİ */}
        <SlideOver
          isOpen={bildirimFormOpen}
          onClose={() => setBildirimFormOpen(false)}
          title="Yeni Gelen Mal Bildirimi"
          width="480px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => setBildirimFormOpen(false)} className="btn-ghost">İptal</button>
              <button type="submit" form="bildirim-form" className="btn">Gönder</button>
            </div>
          }
        >
          <form
            id="bildirim-form"
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await run('bildirGelenMal', {
                  not: document.getElementById('bildirim-not').value.trim(),
                  kalemler: [{
                    urunKod: document.getElementById('bildirim-urun-kod').value.trim(),
                    urunAd: document.getElementById('bildirim-urun-ad').value.trim(),
                    renk: document.getElementById('bildirim-renk').value.trim(),
                    cuval: 0,
                    toplam: 0,
                  }],
                });
                setBildirimFormOpen(false);
              } catch (err) {
                (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(err.message);
              }
            }}
          >
            <div className="input-group">
              <label htmlFor="bildirim-urun-kod" className="label">Ürün Kodu *</label>
              <input id="bildirim-urun-kod" type="text" className="inp" required placeholder="Örn: 1900" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-urun-ad" className="label">Model Adı *</label>
              <input id="bildirim-urun-ad" type="text" className="inp" required placeholder="Örn: Selanik Kazak" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-renk" className="label">Renk *</label>
              <input id="bildirim-renk" type="text" className="inp" required placeholder="Örn: Siyah" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-not" className="label">Not (isteğe bağlı)</label>
              <textarea id="bildirim-not" className="inp min-h-[80px]" rows={3} placeholder="Varsa ek açıklama..." />
            </div>
          </form>
        </SlideOver>
        {/* PROFESYONEL ONAY MODALI (window.confirm yerine) */}
        {confirmModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn"
            onClick={() => !confirmLoading && setConfirmModal(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            <div
              className="w-full max-w-md rounded-2xl border border-border bg-surface-alt p-6 shadow-2xl space-y-4 animate-fadeUp"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 id="confirm-modal-title" className="text-base font-bold text-ink">
                    {confirmModal.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {confirmModal.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={confirmLoading}
                  onClick={() => setConfirmModal(null)}
                  className="btn-ghost btn-sm px-4 py-2 text-sm"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={confirmLoading}
                  onClick={async () => {
                    setConfirmLoading(true);
                    try {
                      await confirmModal.onConfirm();
                      setConfirmModal(null);
                    } catch (err) {
                      if (window.trikoToast) window.trikoToast(err.message, "Uyarı");
                    } finally {
                      setConfirmLoading(false);
                    }
                  }}
                  className="btn-danger btn-sm px-4 py-2 text-sm font-semibold rounded-xl"
                >
                  {confirmLoading ? "Siliniyor..." : (confirmModal.confirmText || "Sil")}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default FasoncuPanelSayfa;
