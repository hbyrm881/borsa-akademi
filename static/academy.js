/* BorsaAkademi - Ders içerikleri, terimler sözlüğü ve quiz bankası */

window.BORSA_ACADEMY = {
  lessons: [
    {
      id: "candles",
      num: "DERS 1",
      title: "Mum Grafiklerini (Candlestick) Okuma",
      symbol: "XU100.IS",
      content: `
        <p>Bir mum grafiği, seçtiğiniz zaman diliminde (ör. 1 gün) alıcılar ile satıcılar arasındaki mücadelenin görsel özetidir. Her mum bize dört kritik bilgi verir: <strong>Açılış, Kapanış, En Yüksek ve En Düşük</strong>.</p>
        <h3>Gövde ve Fitil Ne Anlatır?</h3>
        <ul>
          <li><strong>Yeşil (Yükseliş) Mum:</strong> Kapanış fiyatı açılışın üzerindedir. Gün sonunda alıcılar kazanmıştır.</li>
          <li><strong>Kırmızı (Düşüş) Mum:</strong> Kapanış açılışın altındadır. Gün sonunda satıcılar baskın çıkmıştır.</li>
          <li><strong>Uzun Alt Fitil:</strong> Fiyat gün içinde sert düşmüş ama alıcılar aşağıdan güçlü tepki verip fiyatı yukarı taşımıştır.</li>
          <li><strong>Uzun Üst Fitil:</strong> Fiyat yukarı denemiş fakat satıcılar o seviyeden sert satış yapmıştır.</li>
        </ul>
        <h3>İlk Bilmen Gereken 3 Formasyon</h3>
        <ul>
          <li><strong>Doji:</strong> Açılış ve kapanış neredeyse eşittir. Kararsızlık demektir.</li>
          <li><strong>Çekiç (Hammer):</strong> Düşüş sonrası görülen kısa gövdeli, uzun alt fitilli mumdur; dönüş sinyali olabilir.</li>
          <li><strong>Yutan Boğa / Ayı:</strong> Yeni mumun önceki mumu tamamen içine almasıdır; momentum değişimini gösterir.</li>
        </ul>
        <div class="lesson-callout"><strong>Altın Kural:</strong> Tek bir mum şekline bakıp hemen karar verilmez. Mumu mutlaka nerede oluştuğuyla (destekte mi, dirençte mi?) ve ertesi günün teyidiyle birlikte okuyun.</div>
      `,
    },
    {
      id: "trend-sr",
      num: "DERS 2",
      title: "Trend, Destek ve Direnç Çizgileri",
      symbol: "THYAO.IS",
      content: `
        <p>Borsada en temel ilke şudur: <strong>"Trend senin dostundur."</strong> Fiyatlar genellikle rastgele değil, belirli yönlü dalgalar hâlinde hareket eder.</p>
        <h3>Trendin 3 Türü</h3>
        <ul>
          <li><strong>Yükseliş Trendi:</strong> Her yeni tepe bir öncekinden yüksek, her yeni dip bir öncekinden daha yukarıdadır.</li>
          <li><strong>Düşüş Trendi:</strong> Tepeler ve dipler sürekli daha aşağıda oluşur.</li>
          <li><strong>Yatay Trend (Bant):</strong> Fiyat iki yatay sınır arasında gidip gelir; yön henüz belirsizdir.</li>
        </ul>
        <h3>Destek ve Direnç Mantığı</h3>
        <ul>
          <li><strong>Destek:</strong> Alıcıların daha önce güçlü şekilde devreye girip düşüşü durdurduğu fiyat bölgesidir ("zemin").</li>
          <li><strong>Direnç:</strong> Satıcıların daha önce fiyatı geri çevirdiği bölgedir ("tavan").</li>
          <li><strong>Rol Değişimi:</strong> Bir direnç güçlü hacimle yukarı kırılırsa, artık geri çekilmelerde çoğu zaman <em>yeni destek</em> olarak çalışır.</li>
        </ul>
        <div class="lesson-callout"><strong>İpucu:</strong> Destek ve dirençler jilet gibi tek bir kuruşluk çizgi değil, birer <em>fiyat bölgesi</em> olarak düşünülmelidir.</div>
      `,
    },
    {
      id: "ma",
      num: "DERS 3",
      title: "Hareketli Ortalamalar (SMA & EMA)",
      symbol: "^GSPC",
      content: `
        <p>Hareketli ortalamalar, günlük fiyat gürültüsünü yumuşatarak ana yönü net görmemizi sağlayan en popüler araçlardır.</p>
        <h3>SMA ve EMA Farkı</h3>
        <ul>
          <li><strong>SMA (Basit Hareketli Ortalama):</strong> Son N günün kapanış fiyatlarının eşit ağırlıklı ortalamasıdır. Örneğin <em>SMA 50</em>, son 50 işlem gününün ortalamasını gösterir.</li>
          <li><strong>EMA (Üssel Hareketli Ortalama):</strong> Son günlere daha fazla ağırlık verir; bu yüzden fiyat dönüşlerine SMA'ya göre daha hızlı tepki verir.</li>
        </ul>
        <h3>Klasik Okuma Kesişimleri</h3>
        <ul>
          <li><strong>Pozitif Dizilim:</strong> Fiyat &gt; SMA 20 &gt; SMA 50 olduğunda yükseliş trendi sağlıklı kabul edilir.</li>
          <li><strong>Altın Kesişim (Golden Cross):</strong> Kısa vadeli ortalamanın uzun vadeli ortalamayı aşağıdan yukarı kesmesidir (pozitif trend işareti).</li>
          <li><strong>Ölüm Kesişimi (Death Cross):</strong> Kısa ortalamanın uzun ortalamanın altına inmesidir (zayıflama uyarısı).</li>
        </ul>
        <div class="lesson-callout"><strong>Dikkat:</strong> Hareketli ortalamalar geçmiş verilerden hesaplandığı için <em>gecikmeli</em> göstergelerdir. Yatay piyasalarda çok sık kesişip yanıltıcı sinyaller üretebilirler.</div>
      `,
    },
    {
      id: "momentum",
      num: "DERS 4",
      title: "RSI ve MACD ile Momentum Analizi",
      symbol: "NVDA",
      content: `
        <p>Momentum göstergeleri bize fiyatın yalnızca <em>yönünü</em> değil, bu hareketin <em>ne kadar hızlı ve güçlü</em> olduğunu söyler.</p>
        <h3>RSI (Göreceli Güç Endeksi - 14)</h3>
        <ul>
          <li>0 ile 100 arasında dalgalanır.</li>
          <li><strong>70 ve üzeri (Aşırı Alım):</strong> Alımlar çok hızlı gerçekleşmiş; kısa vadeli soluklanma / kâr satışı riski artabilir.</li>
          <li><strong>30 ve altı (Aşırı Satım):</strong> Satışlar aşırı sert olmuş; tepki alımı ihtimali doğar.</li>
          <li><strong>50 Çizgisi:</strong> 50 üzeri genelde alıcıların, 50 altı satıcıların üstünlüğünü yansıtır.</li>
        </ul>
        <h3>MACD (12, 26, 9)</h3>
        <ul>
          <li>İki EMA arasındaki farkı ölçen <strong>MACD çizgisi</strong> ve onun ortalaması olan <strong>Sinyal çizgisi</strong>nden oluşur.</li>
          <li><strong>Histogram:</strong> İki çizgi arasındaki mesafedir. Büyüyen yeşil çubuklar artan yükseliş ivmesini gösterir.</li>
          <li>MACD sinyal çizgisini yukarı kestiğinde momentumun pozitife döndüğü takip edilir.</li>
        </ul>
        <div class="lesson-callout"><strong>Yaygın Hata:</strong> RSI 70 oldu diye "kesin düşecek" sanmak! Çok güçlü rallilerde RSI haftalarca 70 üzerinde kalabilir. Her zaman trendle birlikte okuyun.</div>
      `,
    },
    {
      id: "volume-bb",
      num: "DERS 5",
      title: "Hacim ve Bollinger Bantları",
      symbol: "AAPL",
      content: `
        <p>Fiyat hareketi bir hikayenin başlığıysa, <strong>işlem hacmi</strong> o hikayenin ne kadar gerçek olduğunu gösteren kanıttır.</p>
        <h3>Hacim Nasıl Okunur?</h3>
        <ul>
          <li><strong>Yüksek Hacimli Kırılım:</strong> Bir direnç yüksek hacimle geçiliyorsa kurumsal ve geniş katılım var demektir; kırılım daha güvenilirdir.</li>
          <li><strong>Düşük Hacimli Yükseliş:</strong> Fiyat yukarı gidiyor ama hacim zayıfsa hareketin arkasında yeterli güç olmayabilir (tuzak riski).</li>
          <li><strong>Yüksek Hacimli Düşüş:</strong> Sert kırmızı mum + dev hacim, yoğun satış baskısına işaret eder.</li>
        </ul>
        <h3>Bollinger Bantları (20, 2)</h3>
        <ul>
          <li>Ortada SMA 20 bulunur; alt ve üst bantlar standart sapma (oynaklık) kadar uzaklıktadır.</li>
          <li><strong>Bant Daralması (Squeeze):</strong> Oynaklık çok düşmüştür; genellikle yakında sert bir kırılım geleceğinin habercisidir.</li>
          <li>Fiyatın üst banda değmesi aşırı gerilmeye, alt banda değmesi sert satışa işaret edebilir; ancak güçlü trendde fiyat banda yapışık ilerleyebilir.</li>
        </ul>
      `,
    },
    {
      id: "macro-risk",
      num: "DERS 6",
      title: "Makro Okuma & Risk Yönetimi",
      symbol: "TRY=X",
      content: `
        <p>Grafikler tek başına bir adada yaşamaz. Faiz oranları, enflasyon, döviz kurları ve küresel risk iştahı tüm borsaları aynı anda etkiler.</p>
        <h3>Temel İlişkiler</h3>
        <ul>
          <li><strong>Faiz ↑ → Hisse Baskısı:</strong> Yüksek faiz, risksiz mevduat/tahvil getirisini cazip kılar ve şirketlerin borçlanma maliyetini artırır.</li>
          <li><strong>BIST 100 &amp; USD/TRY:</strong> Enflasyonist dönemlerde TL bazlı zirveler yanıltıcı olabilir. Endeksi dolar bazlı kontrol etmek gerçek performansı görmeni sağlar.</li>
          <li><strong>Altın:</strong> Belirsizlik, enflasyon ve faiz indirim beklentilerinde genellikle talep görür.</li>
          <li><strong>Küresel Risk-On / Risk-Off:</strong> ABD borsaları (S&amp;P 500, Nasdaq) güçlü yükseliyorsa risk iştahı yüksektir; sert düşüyorsa dünya genelinde temkinli hava hakim olur.</li>
        </ul>
        <h3>Olmazsa Olmaz 3 Risk Yönetimi Kuralı</h3>
        <ul>
          <li><strong>Çeşitlendirme:</strong> Tüm birikimi tek bir hisseye veya tek bir sektöre bağlamamak.</li>
          <li><strong>Zarar Durdur (Stop-Loss) Disiplini:</strong> Bir analizin yanıldığında nerede çıkacağını önceden bilmek.</li>
          <li><strong>Duygu Kontrolü:</strong> FOMO (kaçırma korkusu) ile tepeden alıp panikle dipten satmamak.</li>
        </ul>
      `,
    },
  ],

  glossary: [
    { term: "BIST 100", cat: "Temel Kavramlar", def: "Borsa İstanbul'da işlem gören en yüksek piyasa değerli ve işlem hacimli 100 şirketin performansını ölçen ana endekstir.", ex: "BIST 100 günü %1,5 artıda kapattığında piyasa genelinin olumlu olduğu anlaşılır." },
    { term: "Endeks", cat: "Temel Kavramlar", def: "Belirli bir borsa, sektör veya şirket grubunun toplu performansını tek bir sayı olarak takip eden göstergedir.", ex: "S&P 500, Nasdaq, DAX 40 ve BIST 30 birer endekstir." },
    { term: "Boğa Piyasası (Bull)", cat: "Temel Kavramlar", def: "Yatırımcı güveninin yüksek olduğu ve fiyatların genel olarak yukarı yönlü trend izlediği piyasa dönemidir.", ex: "Genellikle uzun süreli %20 ve üzeri yükselişler boğa piyasası olarak anılır." },
    { term: "Ayı Piyasası (Bear)", cat: "Temel Kavramlar", def: "Karamsarlığın hakim olduğu, fiyatların zirveden uzun süreli olarak %20+ gerilediği düşüş dönemidir.", ex: "Ayı piyasasında sert ama kısa ömürlü tepki yükselişleri sık görülür." },
    { term: "Mum Grafiği (Candlestick)", cat: "Teknik Analiz", def: "Bir zaman dilimindeki açılış, kapanış, en yüksek ve en düşük fiyatları gövde ve fitillerle gösteren grafik türüdür.", ex: "Yeşil mum kapanışın açılıştan yüksek olduğunu belirtir." },
    { term: "Doji", cat: "Teknik Analiz", def: "Açılış ve kapanış fiyatlarının birbirine neredeyse eşit olduğu, kararsızlık ifade eden mum formasyonudur.", ex: "Uzun bir yükseliş sonrası gelen Doji, alıcıların yorulduğunu düşündürebilir." },
    { term: "Destek ve Direnç", cat: "Teknik Analiz", def: "Destek, alıcıların devreye girdiği taban bölgesi; direnç ise satıcıların satış yaptığı tavan bölgesidir.", ex: "Fiyat 100 TL'den 3 kez döndüyse 100 TL güçlü bir direnç bölgesidir." },
    { term: "Hareketli Ortalama (SMA/EMA)", cat: "Teknik Analiz", def: "Belirli bir dönemdeki kapanış fiyatlarının ortalamasını çizerek ana trend yönünü yumuşatıp gösteren göstergedir.", ex: "SMA 20 kısa vadeyi, SMA 50 orta vadeyi, SMA 200 uzun vadeyi temsil eder." },
    { term: "Altın Kesişim (Golden Cross)", cat: "Teknik Analiz", def: "Kısa vadeli hareketli ortalamanın (ör. 50 gün) uzun vadeli ortalamayı (ör. 200 gün) yukarı kesmesidir.", ex: "Orta-uzun vadeli pozitif trend sinyali olarak takip edilir." },
    { term: "RSI", cat: "Teknik Analiz", def: "Göreceli Güç Endeksi. 0–100 arasında fiyatın son 14 gündeki yükseliş ve düşüş hızını ölçen momentum osilatörüdür.", ex: "RSI 70 üstü aşırı alım, 30 altı aşırı satım bölgesi kabul edilir." },
    { term: "MACD", cat: "Teknik Analiz", def: "12 ve 26 günlük EMA farkı ile 9 günlük sinyal çizgisi üzerinden trend yönünü ve momentum gücünü ölçer.", ex: "MACD'ın sinyali yukarı kesmesi momentum güçlenmesine işaret eder." },
    { term: "Bollinger Bantları", cat: "Teknik Analiz", def: "Hareketli ortalamanın altına ve üstüne standart sapma eklenerek oluşturulan oynaklık kanalıdır.", ex: "Bantlar çok daraldığında genellikle sert bir kırılım yaklaşmaktadır." },
    { term: "İşlem Hacmi", cat: "Teknik Analiz", def: "Belirli bir zaman diliminde el değiştiren toplam hisse veya kontrat miktarıdır.", ex: "Yüksek hacimle kırılan bir direnç, düşük hacimli kırılımdan çok daha güvenilirdir." },
    { term: "Likidite", cat: "Temel Kavramlar", def: "Bir varlığın fiyatını fazla etkilemeden hızlıca nakde çevrilebilme kolaylığıdır.", ex: "BIST 30 hisseleri küçük ölçekli hisselere göre çok daha likittir." },
    { term: "Volatilite (Oynaklık)", cat: "Risk Yönetimi", def: "Bir varlık fiyatının belirli sürede ne kadar sert ve geniş aralıkta dalgalandığının ölçüsüdür.", ex: "Kripto paraların volatilitesi genellikle büyük endekslerden yüksektir." },
    { term: "F/K Oranı", cat: "Temel Kavramlar", def: "Fiyat / Kazanç oranı. Şirketin hisse fiyatının, hisse başına yıllık kârının kaç katından işlem gördüğünü gösterir.", ex: "Aynı sektördeki benzer şirketleri karşılaştırmak için kullanılır." },
    { term: "Temettü", cat: "Temel Kavramlar", def: "Şirketlerin dönem kârının bir kısmını ortaklarına nakit veya bedelsiz pay olarak dağıtmasıdır.", ex: "Düzenli temettü ödeyen şirketler uzun vadeli yatırımcılar tarafından sıkça izlenir." },
    { term: "Piyasa Değeri (Market Cap)", cat: "Temel Kavramlar", def: "Toplam hisse sayısının güncel hisse fiyatıyla çarpılmasıyla bulunan şirket büyüklüğüdür.", ex: "Büyük ölçekli şirketler genellikle daha düşük oynaklığa sahiptir." },
    { term: "Risk-On / Risk-Off", cat: "Makro & Piyasa", def: "Küresel yatırımcıların riskli varlıklara (hisse, kripto) yönelmesini (Risk-On) veya güvenli limanlara (altın, nakit, tahvil) kaçmasını (Risk-Off) anlatır.", ex: "S&P 500 ve Nasdaq aynı anda düşerken altın yükseliyorsa Risk-Off havası vardır." },
    { term: "Enflasyon & Reel Getiri", cat: "Makro & Piyasa", def: "Reel getiri, elde edilen nominal kârdan enflasyon etkisinin çıkarılmasıyla kalan gerçek kazançtır.", ex: "Enflasyon %40 iken %35 getiri sağlamak gerçekte alım gücü kaybıdır." },
    { term: "Faiz Oranı", cat: "Makro & Piyasa", def: "Merkez bankalarının belirlediği borçlanma maliyetidir. Borsa değerlemelerini ve kredi büyümesini doğrudan etkiler.", ex: "Faiz indirimi beklentileri çoğu zaman büyüme ve teknoloji hisselerini destekler." },
    { term: "Zarar Durdur (Stop-Loss)", cat: "Risk Yönetimi", def: "Beklenmedik düşüşlerde kaybı sınırlamak için önceden belirlenen çıkış seviyesidir.", ex: "Pozisyon açmadan önce 'yanılırsam nerede çıkarım?' sorusunu yanıtlamak disiplin kazandırır." },
    { term: "Çeşitlendirme", cat: "Risk Yönetimi", def: "Riski azaltmak için yatırımı farklı sektörlere, varlık sınıflarına veya piyasalara bölmektir.", ex: "Tek bir şirketin olumsuz haberi tüm portföyü sarsmamalıdır." },
    { term: "FOMO", cat: "Risk Yönetimi", def: "Fear of Missing Out — fırsatı kaçırma korkusuyla fiyatı çok yükselmiş bir varlığa plansız atlama psikolojisidir.", ex: "RSI aşırı alımdayken ve herkes aynı hisseyi konuşurken en sık yapılan hatadır." },
    { term: "Bilanço", cat: "Bilanço", def: "Şirketin belirli bir gündeki varlıklarını, borçlarını ve özkaynağını gösteren tablodur.", ex: "Varlıklar = Borçlar + Özkaynak eşitliği her zaman sağlanır." },
    { term: "Özkaynak", cat: "Bilanço", def: "Varlıklardan borçlar çıkınca ortaklara kalan kısımdır.", ex: "200 varlık, 150 borç varsa özkaynak 50'dir." },
    { term: "Cari Oran", cat: "Bilanço", def: "Dönen varlıkların kısa vadeli borçlara bölümüdür; bir yıl içindeki ödemeleri karşılama gücünü gösterir.", ex: "300 dönen varlık ÷ 200 kısa vadeli borç = 1,5." },
    { term: "Net Borç", cat: "Bilanço", def: "Finansal borçtan nakdin çıkarılmış halidir.", ex: "Eksi çıkarsa şirketin borcundan çok nakdi vardır." },
    { term: "Faaliyet Kârı", cat: "Bilanço", def: "Şirketin ana işinden kazandığı kârdır; faiz ve vergi düşülmeden öncedir.", ex: "Arsa satışından gelen tek seferlik kazanç ana işin gücünü göstermez." },
    { term: "Serbest Nakit Akışı", cat: "Bilanço", def: "İşletmeden gelen nakitten yatırım harcamaları çıkınca kalan paradır.", ex: "70 nakit girişi, 90 yatırım varsa serbest nakit −20'dir." },
    { term: "Özkaynak Kârlılığı", cat: "Bilanço", def: "Net kârın özkaynağa oranıdır; ortakların parasının ne kadar kazandırdığını gösterir.", ex: "Enflasyon %30 iken %15 özkaynak kârlılığı düşük kalabilir." },
  ],

  quiz: [
    {
      q: "Belirgin bir düşüş trendinin ardından aşağıdaki uzun alt fitilli yeşil mum (Çekiç / Hammer) oluştu. Bu mum psikolojik olarak ne anlatır?",
      visual: "hammer",
      options: [
        "Satıcılar fiyatı aşağı itti ancak gün sonunda alıcılar güçlü şekilde geri döndü",
        "Şirket kesin olarak iflas etmek üzeredir",
        "Gün içinde hiç işlem gerçekleşmedi",
        "Alıcılar tüm gün tamamen pasif kaldı",
      ],
      answer: 0,
      explain: "Uzun alt fitil, fiyatın gün içi düşük seviyelerde alıcı bulduğunu ve satıcıların gücü koruyamadığını gösterir. Yine de tek başına kesin sinyal değildir; ertesi günkü mumun teyidi aranır.",
    },
    {
      q: "Grafikte kısa vadeli SMA 20 çizgisi, SMA 50 çizgisini aşağıdan yukarı kesiyor. Bu kesişim nasıl yorumlanır?",
      visual: "golden_cross",
      options: [
        "Hacmin sıfıra düştüğünü gösterir",
        "Momentumun ve trendin pozitife dönmeye başladığını düşündüren yükseliş kesişimidir",
        "Kesin olarak hemen düşüş başlayacağını gösterir",
        "Sadece döviz kurlarında çalışır",
      ],
      answer: 1,
      explain: "Kısa vadeli ortalamanın uzun vadeli ortalamayı yukarı kesmesi (Altın Kesişim / Golden Cross benzeri yapı), son fiyatların geçmiş ortalamanın üzerine güçlenerek çıktığını gösterir.",
    },
    {
      q: "Bir hissenin RSI (14) göstergesi 82 seviyesine ulaştı. En doğru ve disiplinli yorum hangisidir?",
      visual: "rsi_overbought",
      options: [
        "Hisse kesinlikle ertesi gün %50 düşecektir",
        "RSI aşırı alım bölgesinde; yükseliş sürüyor olsa da kısa vadeli düzeltme / kâr satışı riski artmıştır",
        "Bu bir aşırı satım bölgesidir, gözü kapalı alınmalıdır",
        "RSI değeri 80 üstünde anlamsızdır, silinmelidir",
      ],
      answer: 1,
      explain: "RSI 70 üzeri 'aşırı alım' bölgesidir ama 'kesin düşüş' anlamına gelmez. Güçlü trendlerde yüksek kalabilir; bu yüzden yeni girişlerde temkinli olunur ve destek/trend izlenir.",
    },
    {
      q: "Bir hisse aylardır kıramadığı direnci yukarı geçti ve aynı gün işlem hacmi ortalamanın 3 katına çıktı. Bu ne anlama gelir?",
      visual: "volume_breakout",
      options: [
        "Kırılım güçlü piyasa katılımıyla desteklenmiştir; düşük hacimli kırılıma göre daha güvenilirdir",
        "Direnç kırılımının geçersiz olduğunu kanıtlar",
        "Yalnızca küçük yatırımcıların satış yaptığını gösterir",
        "Hacim ile fiyat hareketi arasında hiçbir ilişki yoktur",
      ],
      answer: 0,
      explain: "Hacim, kırılımın 'onayı' gibidir. Yüksek hacimli direnç kırılımlarında eski direnç çoğu zaman yeni desteğe dönüşür.",
    },
    {
      q: "BIST 100 yılı TL bazında +%30 yükselişle kapattı, ancak aynı dönemde USD/TRY +%38 yükseldi. Gerçek (dolar bazlı) tablo nedir?",
      options: [
        "Dolar bazında %68 kazanç vardır",
        "TL bazlı yükseliş kur artışının gerisinde kaldığı için dolar bazlı değer kaybı oluşmuştur",
        "Kur değişiminin borsa getirisiyle alakası yoktur",
        "İkisi de aynı yönde arttığı için reel getiri sıfırdan büyüktür",
      ],
      answer: 1,
      explain: "Yüksek enflasyon veya kur artışı olan ekonomilerde nominal TL getirisi tek başına yeterli değildir; dolar veya enflasyon bazlı bakmak gerçek alım gücünü gösterir.",
    },
    {
      q: "Bollinger bantlarının uzun süre daralması (squeeze) genellikle neyin habercisidir?",
      options: [
        "Borsanın kalıcı olarak kapanacağının",
        "Oynaklığın çok düştüğünün ve yakında sert bir yön kırılımı gelebileceğinin",
        "RSI'ın otomatik olarak 50'ye sabitlendiğinin",
        "Şirketin temettü açıkladığının",
      ],
      answer: 1,
      explain: "Düşük oynaklık dönemleri (sıkışma) genellikle enerji birikimi gibidir ve ardından yukarı veya aşağı yönde güçlü bir hareketle çözülür. Yönü tahmin etmek yerine kırılım yönü izlenir.",
    },
    {
      q: "Bir grafikte 'Doji' mumu görmek bize ilk olarak neyi düşündürmelidir?",
      options: [
        "Alıcılar ile satıcıların yenişemediğini ve piyasada kararsızlık olduğunu",
        "Şirketin kârının iki katına çıktığını",
        "Yarın kesin tavan açılacağını",
        "Hacmin ikiye katlandığını",
      ],
      answer: 0,
      explain: "Doji mumunda açılış ve kapanış neredeyse aynıdır. Bu durum güçlü bir trendin sonunda yorulma veya yön değişimi öncesi bekleme sinyali olabilir.",
    },
    {
      q: "Küresel piyasalarda S&P 500 ve Nasdaq sert düşerken Altın (ONS) güçlü yükseliyor. Bu tablo genellikle hangi piyasa moduna işaret eder?",
      options: [
        "Risk-On (Yüksek risk iştahı)",
        "Risk-Off (Temkinli / güvenli liman arayışı)",
        "Sıfır volatilite modu",
        "Sadece yerel tatil etkisi",
      ],
      answer: 1,
      explain: "Hisse senetlerinden çıkış ve altın gibi güvenli limanlara yöneliş, yatırımcıların riskten kaçtığı (Risk-Off) bir atmosferi anlatır.",
    },
    {
      q: "Bir direnç bölgesi yüksek hacimle kırıldıktan sonra fiyat geri çekildiğinde teknik analizde ne beklenir?",
      options: [
        "Eski direncin yeni bir 'destek' gibi çalışıp çalışmadığı test edilir",
        "Fiyat mutlaka sıfıra kadar düşer",
        "Hareketli ortalamalar tamamen sıfırlanır",
        "Kırılım sonrası artık grafik okunmaz",
      ],
      answer: 0,
      explain: "Buna 'rol değişimi' (retest) denir. Eski dirençten alım gelip fiyatın yukarı dönmesi kırılımın sağlıklı olduğunu teyit eder.",
    },
    {
      q: "Yeni başlayan bir yatırımcının yapabileceği EN kritik risk yönetimi hatası hangisidir?",
      options: [
        "Farklı sektörlere çeşitlendirme yapmak",
        "Trend, hacim ve RSI'ı birlikte incelemek",
        "FOMO'ya kapılıp tüm sermayesini tek bir hisseye plansız şekilde yatırmak",
        "İşlem öncesi çıkış (zarar durdur) seviyesini belirlemek",
      ],
      answer: 2,
      explain: "En iyi teknik analiz bile %100 kesinlik vermez. Tek bir varlığa tüm sermayeyle ve plansız girmek, beklenmedik bir ters harekette büyük kayba yol açar.",
    },
  ],
};
