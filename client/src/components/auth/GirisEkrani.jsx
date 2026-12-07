import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../../api.js';
import { Kart } from './Kart.jsx';
import { Alan } from './Alan.jsx';
import { SifreUnuttum } from './SifreUnuttum.jsx';

export function GirisEkrani({ onTamam }) {
  const [f, setF] = useState({ kullanici: '', sifre: '' });
  const [sifreGoster, setSifreGoster] = useState(false);
  const [unuttumAcik, setUnuttumAcik] = useState(false);
  const [hata, setHata] = useState('');
  const [yuk, setYuk] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  if (unuttumAcik) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <SifreUnuttum onGeri={() => setUnuttumAcik(false)} />
      </div>
    );
  }

  const gonder = async (e) => {
    e.preventDefault();
    setHata('');
    setYuk(true);
    try {
      const r = await api.post('/api/giris', f);
      onTamam(r.kullanici);
    } catch (err) {
      setHata(err.message);
    } finally {
      setYuk(false);
    }
  };

  return (
    <Kart baslik="Giriş" aciklama="Triko Çuval Takibi">
      <form onSubmit={gonder} className="space-y-3">
        <Alan label="Kullanıcı adı" value={f.kullanici} onChange={set('kullanici')} autoFocus required />

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-ink-muted">Şifre</label>
            <button
              type="button"
              onClick={() => setUnuttumAcik(true)}
              className="text-xs font-medium text-accent hover:underline"
            >
              Şifremi unuttum
            </button>
          </div>
          <div className="relative">
            <input
              type={sifreGoster ? 'text' : 'password'}
              value={f.sifre}
              onChange={set('sifre')}
              required
              autoComplete="current-password"
              className="inp pr-10 min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => setSifreGoster((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink"
              aria-label={sifreGoster ? 'Şifreyi gizle' : 'Şifreyi göster'}
            >
              {sifreGoster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {hata && <p className="text-sm text-warn">⚠ {hata}</p>}
        <button className="btn w-full min-h-[44px]" disabled={yuk}>
          {yuk ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
      </form>
    </Kart>
  );
}
