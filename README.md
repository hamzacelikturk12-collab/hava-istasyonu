# Hava İstasyonu

ESP32 ve sensörlerden gelen gerçek ölçümleri web panelinde görüntülemek için hazırlanmış kişisel hava istasyonu arayüzü.

## Özellikler
- Sıcaklık, rüzgâr hızı ve yönü, yağış miktarı ve nem göstergeleri
- Son ölçümlerin listesi ve sıcaklık/rüzgâr grafiği
- Beş saniyede bir otomatik veri yenileme
- Mobil ve masaüstü uyumlu arayüz
- Demo modu (yalnızca arayüzü denemek içindir; gerçek ölçüm değildir)

## Yayına alma
GitHub deposunda **Settings → Pages** bölümünü aç. **Deploy from a branch** seçeneğinde `main` ve `/ (root)` seçip kaydet. Yayınlanan adres birkaç dakika içinde oluşur.

## ESP32 veri bağlantısı
Panelde sağ üstteki ⚙ düğmesine basıp JSON veri adresini gir. Site, bu adresten beş saniyede bir JSON ister.

Beklenen örnek JSON:
```json
{
  "temperature": 23.4,
  "windSpeed": 12.8,
  "windDirectionDeg": 245,
  "windDirection": "GB",
  "rainfall": 1.6,
  "humidity": 64,
  "updatedAt": "2026-12-16T10:30:00+03:00"
}
```

Alan adları için alternatifler de desteklenir: `temp`, `wind_speed`, `wind_direction_deg`, `rain_mm`, `relativeHumidity`, `timestamp`.

**Önemli:** GitHub Pages HTTPS ile yayınlanır. Tarayıcılar güvenlik nedeniyle HTTPS sayfasından doğrudan HTTP yerel ESP32 adresine erişimi engelleyebilir. Bu nedenle veri adresinin HTTPS üzerinden erişilebilir olması ve ESP32/sunucunun CORS isteğine izin vermesi gerekir. Alternatif olarak web arayüzü ESP32'nin kendi web sunucusundan servis edilebilir.

## Dosyalar
- `index.html`: panel arayüzü
- `css/style.css`: tasarım
- `js/app.js`: veri bağlantısı, grafikler ve göstergeler
