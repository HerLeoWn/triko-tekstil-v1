// Tarayıcı bildirim izni ve cihaz aboneliği
import { get, post } from "./istek.js";

export const pushDestekli = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const base64ToBytes = (b64) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const s = (b64 + pad).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};

export async function bildirimleriAc({ zorlaYenile = false } = {}) {
  if (!pushDestekli()) {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    throw new Error(
      ios
        ? "iPhone: Safari alttaki Paylaş (↑) butonundan \"Ana Ekrana Ekle\" yapın ve ana ekrandaki simgeden açıp basın."
        : "Bu tarayıcı bildirimleri desteklemiyor."
    );
  }
  const izin = await Notification.requestPermission();
  if (izin !== "granted") {
    throw new Error("Bildirim izni engelli! Tarayıcı/Telefon ayarlarından bildirimlere izin verin.");
  }

  const { anahtar } = await get("/api/push/anahtar");
  if (!anahtar) throw new Error("Sunucuda bildirim anahtarları tanımlı değil.");

  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) {
    reg = await navigator.serviceWorker.register("/sw.js");
  }
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  const kayitliAnahtar = localStorage.getItem("triko_vapid_pub");

  if (sub && (zorlaYenile || kayitliAnahtar !== anahtar)) {
    try { await sub.unsubscribe(); } catch {}
    sub = null;
  }

  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ToBytes(anahtar),
    });
  }

  await post("/api/push/abone", sub.toJSON());
  localStorage.setItem("triko_vapid_pub", anahtar);
  return true;
}

export async function bildirimTestEt() {
  await bildirimleriAc({ zorlaYenile: true });
  return await post("/api/push/test", {});
}
