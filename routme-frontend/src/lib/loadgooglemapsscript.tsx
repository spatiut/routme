// lib/loadGoogleMapsScript.ts

let scriptLoaded = false;

export function loadGoogleMapsScript(options?: { libraries?: string[] }): Promise<void> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;
  return new Promise((resolve, reject) => {
    if ((window as any).google?.maps) {
      resolve();
      return;
    }

    if (scriptLoaded) {
      resolve();
      return;
    }

    // ✅ Daha önce eklenmiş mi kontrol et
    const existing = document.querySelector('#google-maps-script');
    if (existing) {
      scriptLoaded = true;
      resolve();
      return;
    }

    const libs = options?.libraries?.join(',') ?? 'places';
    const script = document.createElement('script');
    script.id = 'google-maps-script'; // 🔥 tekil ID
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=${libs}`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      scriptLoaded = true;
      resolve();
    };

    script.onerror = () => reject(new Error('Google Maps script yüklenemedi'));

    document.head.appendChild(script);
  });
}
  