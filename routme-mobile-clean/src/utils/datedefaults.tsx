// 📁 utils/dateDefaults.ts

// 🔹 Bugünün tarihi (saat 00:00)
const today = new Date();
today.setHours(0, 0, 0, 0);

// ISO format → input[type="date"] için
//export const todayStr = today.toISOString().split('T')[0]; // "2025-04-20"

// Türkçe format → kullanıcıya gösterilecek
export const todayStrTr = today.toLocaleDateString('tr-TR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
}); // "20.04.2025"

// 🔹 2 gün sonrası (saat 00:00)
const twoDaysLater = new Date(today);
twoDaysLater.setDate(today.getDate() + 2);

//export const twoDaysLaterStr = twoDaysLater.toISOString().split('T')[0]; // "2025-04-22"

export const twoDaysLaterStrTr = twoDaysLater.toLocaleDateString('tr-TR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
}); // "22.04.2025"

// 🔹 Şu anki saate 1 saat ekle, en yakın :00 veya :30'a yuvarla
const now = new Date();
now.setHours(now.getHours() + 1);

const minutes = now.getMinutes();
let roundedHour = now.getHours();
let roundedMinutes = minutes < 30 ? 30 : 0;

if (roundedMinutes === 0) roundedHour += 1;

const roundedFutureTime = new Date();
roundedFutureTime.setHours(roundedHour);
roundedFutureTime.setMinutes(roundedMinutes, 0, 0);

// Saat string (örn: "14:30")
//export const defaultTime = `${roundedHour.toString().padStart(2, '0')}:${roundedMinutes === 0 ? '00' : '30'}`;

// Türkçe saat formatı (örn: "14:30")
export const defaultTimeTr = roundedFutureTime.toLocaleTimeString('tr-TR', {
  hour: '2-digit',
  minute: '2-digit',
});
