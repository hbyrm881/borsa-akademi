# BorsaAkademi

Grafik, mum ve bilanço okumayı Türkçe öğreten eğitim sitesi. Kurulum gerektirmez, tarayıcıda çalışır.

- **Piyasalar & Analiz:** mum grafiği, RSI, MACD, destek/direnç ve açıklamalı yorum
- **Bilanço:** ders, BIST şirketleri ve alıştırmalar
- **Gerçek Kazanç:** getirilerin enflasyondan arındırılmış hali
- **Mum Okulu:** canlı mum, kısa dersler ve gerçek grafiklerde formasyon avı
- **Rehber, Quiz, Sözlük**

## Nasıl çalışır?

`build.py` verileri çeker ve `site/` klasörünü üretir. GitHub Actions bunu 08:17-00:17 arasında (TSİ) saatlik çalıştırıp yayınlar. Alınamayan semboller için son gerçek veri tarihiyle gösterilir.

Bilgisayarda denemek için:

```bash
python3 build.py && python3 -m http.server 8090 --bind 127.0.0.1 --directory site
```

## Uyarı

Eğitim amaçlıdır, yatırım tavsiyesi değildir. Veriler Yahoo Finance'in resmî olmayan uçlarından gelir; gecikmeli, eksik veya hatalı olabilir. Resmî şirket raporları için kap.org.tr adresine bakın.
