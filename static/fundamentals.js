/* BorsaAkademi - Bilanço Okuma ve Gerçek Kazanç sekmeleri */

(function () {
'use strict';
function el(etiket,ozellik={},...cocuk){
  const e=document.createElement(etiket);
  for(const [k,v] of Object.entries(ozellik)){
    if(k==='onclick'||k==='onchange'||k==='onsubmit'||k==='oninput')e[k]=v;
    else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);
  }
  e.append(...cocuk.flat().filter(c=>c!=null)); return e;
}
function sv(etiket,oz={},metin){const e=document.createElementNS('http://www.w3.org/2000/svg',etiket);for(const k in oz)e.setAttribute(k,oz[k]);if(metin!=null)e.textContent=metin;return e}
const sayi=(x,b=2)=>x==null||!isFinite(x)?'–':x.toLocaleString('tr-TR',{minimumFractionDigits:b,maximumFractionDigits:b});
const basamak=x=>Math.abs(x)>=10000?0:2;
const yuzde=(x,b=2)=>(x<0?'−':'')+'%'+sayi(Math.abs(x),b);
function degisim(x){
  if(x==null)return el('span',{class:'deg'},'–');
  const y=Math.abs(x)<0.005?0:x;
  return el('span',{class:'deg'},el('span',{class:y>0?'ok-yukari':y<0?'ok-asagi':'','aria-hidden':'true'},y>0?'▲ ':y<0?'▼ ':'● '),(y>0?'+':'')+yuzde(y));
}

/* ---------- veri ---------- */
const bellek=new Map();
async function veri(s){
  const k=bellek.get(s); if(k&&Date.now()-k.an<60000)return k.v;
  let y,j;
  try{y=await fetch('/api/history?symbol='+encodeURIComponent(s));j=await y.json()}
  catch{throw new Error('Veri alınamadı. İnternet bağlantını kontrol et.')}
  if(!y.ok)throw new Error(j.error||'Veri alınamadı.');
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:j.dilim});
  const gun=new Map(); // aynı güne ait iki kayıt varsa sonuncusu kalır
  for(const [t,a,yk,d,k2,h] of j.mumlar)gun.set(f.format(t*1000),{a,y:yk,d,k:k2,h});
  j.gunler=[...gun].map(([tarih,m])=>({tarih,...m}));
  const son=j.gunler.at(-1);
  j.seansAcik=!!j.seansSonu&&Date.now()/1000<j.seansSonu&&f.format(new Date())===son.tarih;
  bellek.set(s,{an:Date.now(),v:j}); return j;
}
const tarihYaz=(t,yil=true)=>new Date(t+'T12:00:00Z').toLocaleDateString('tr-TR',{day:'numeric',month:'short',...(yil?{year:'numeric'}:{}),timeZone:'UTC'});

function grafik({gunler,seriler=[],mum=false,h=300,alt,ust,esikler=[],cubuk,b=2,ad}){
  const kap=el('div',{class:'grafik',tabindex:'0',role:'img','aria-label':ad+'. Sağ ve sol ok tuşlarıyla günler arasında gezebilirsin.'});
  const n=gunler.length; let W=0,x,yF;
  const balon=el('div',{class:'balon',hidden:true});
  let imlec,secili=null;
  function ciz(){
    W=kap.clientWidth; if(!W)return;
    const sag=62,sol=4,us=10,al=22,gen=W-sag-sol,adim=gen/n;
    x=i=>sol+adim*(i+.5);
    const t=[];
    if(mum)gunler.forEach(g=>t.push(g.y,g.d));
    if(cubuk)t.push(0,...cubuk);
    seriler.forEach(s=>s.d.forEach(v=>v!=null&&t.push(v)));
    let mn=alt??Math.min(...t),mx=ust??Math.max(...t);
    if(mx===mn){mx+=1;mn-=1}
    if(alt==null&&!cubuk)mn-=(mx-mn)*.04; if(ust==null)mx+=(mx-mn)*.04;
    yF=v=>us+(h-us-al)*(1-(v-mn)/(mx-mn));
    const s=sv('svg',{height:h,viewBox:`0 0 ${W} ${h}`,'aria-hidden':'true'});
    const ham=(mx-mn)/(h<150?2:4),us10=10**Math.floor(Math.log10(ham)),ad2=[1,2,2.5,5,10].map(c=>c*us10).find(c=>c>=ham);
    const cizgiler=esikler.length?esikler:Array.from({length:12},(_,i)=>(Math.ceil(mn/ad2)+i)*ad2).filter(v=>v<=mx);
    for(const v of cizgiler){
      s.append(sv('line',{x1:sol,x2:W-sag,y1:yF(v),y2:yF(v),stroke:'var(--izgara)'}),
        sv('text',{x:W-sag+8,y:yF(v)+4},cubuk?kisa(v):sayi(v,esikler.length?0:(ad2<1?2:0))));
    }
    const et=Math.max(2,Math.min(6,Math.floor(W/130)));
    for(let j=0;j<et;j++){const i=Math.round((j+.5)*n/et);if(i<n)s.append(sv('text',{x:x(i),y:h-5,'text-anchor':'middle'},tarihYaz(gunler[i].tarih,n>200)))}
    if(cubuk)cubuk.forEach((v,i)=>{const gw=Math.max(1,adim-(adim>4?2:.5));s.append(sv('rect',{x:x(i)-gw/2,width:gw,y:yF(v),height:Math.max(0,yF(0)-yF(v)),fill:'var(--s1)',opacity:.75}))});
    if(mum)gunler.forEach((g,i)=>{
      const yuk=g.k>=g.a,r=yuk?'var(--iyi)':'var(--kotu)',gw=Math.max(1.5,Math.min(12,adim-2)),y1=yF(Math.max(g.a,g.k)),y2=yF(Math.min(g.a,g.k));
      s.append(sv('line',{x1:x(i),x2:x(i),y1:yF(g.y),y2:yF(g.d),stroke:r}),
        sv('rect',{x:x(i)-gw/2,width:gw,y:y1,height:Math.max(1,y2-y1),fill:yuk&&gw>4?'var(--kart)':r,stroke:r}));
    });
    for(const se of seriler){
      let d='',bas=true;se.d.forEach((v,i)=>{if(v==null){bas=true;return}d+=(bas?'M':'L')+x(i).toFixed(1)+' '+yF(v).toFixed(1);bas=false});
      s.append(sv('path',{d,fill:'none',stroke:se.r,'stroke-width':2,'stroke-linejoin':'round'}));
    }
    imlec=sv('line',{y1:us,y2:h-al,stroke:'var(--yazi2)',visibility:'hidden'}); s.append(imlec);
    kap.replaceChildren(s,balon);
  }
  function goster(i){
    if(!W)return; secili=i=Math.max(0,Math.min(n-1,i));const g=gunler[i];
    imlec.setAttribute('x1',x(i));imlec.setAttribute('x2',x(i));imlec.setAttribute('visibility','visible');
    const sat=[];
    if(mum)sat.push(...[['Açılış',g.a],['En yüksek',g.y],['En düşük',g.d],['Kapanış',g.k]].map(([a,v])=>el('div',{},el('b',{},sayi(v,b)),' '+a)));
    seriler.forEach(s=>s.d[i]!=null&&sat.push(el('div',{},el('i',{style:'background:'+s.r}),el('b',{},sayi(s.d[i],b)),' '+s.ad)));
    if(cubuk)sat.push(el('div',{},el('b',{},kisa(cubuk[i])),' işlem hacmi'));
    balon.replaceChildren(el('div',{class:'muted small'},tarihYaz(g.tarih)),...sat);balon.hidden=false;
    const bw=balon.offsetWidth;balon.style.left=(x(i)+14+bw>W?Math.max(0,x(i)-bw-14):x(i)+14)+'px';
  }
  const gizle=()=>{balon.hidden=true;secili=null;imlec?.setAttribute('visibility','hidden')};
  kap.addEventListener('pointermove',e=>{const r=kap.getBoundingClientRect();goster(Math.floor((e.clientX-r.left-4)/(W-66)*n))});
  kap.addEventListener('pointerleave',gizle);kap.addEventListener('blur',gizle);
  kap.addEventListener('keydown',e=>{const y={ArrowLeft:-1,ArrowRight:1}[e.key];if(y){e.preventDefault();goster((secili??n-1)+(secili==null?0:y))}});
  new ResizeObserver(()=>{if(kap.clientWidth!==W)ciz()}).observe(kap);
  return kap;
}


const kisa=v=>v>=1e9?sayi(v/1e9,1)+' mr':v>=1e6?sayi(v/1e6,1)+' mn':v>=1e3?sayi(v/1e3,0)+' b':sayi(v,0);

const lejant=l=>el('div',{class:'lejant'},l.map(([r,a])=>el('span',{},el('i',{style:'background:'+r}),a)));

const hataKarti=(m,tekrar)=>el('div',{class:'card hata',role:'alert'},el('p',{},m),tekrar?el('button',{onclick:tekrar},'Yeniden dene'):null);

function ders(baslik,gor,anlam,dikkat){return el('div',{class:'card ders'},el('h3',{},baslik),el('p',{class:'etiket'},'Ne görüyoruz?'),el('p',{},gor),el('p',{class:'etiket'},'Ne anlama gelir?'),el('p',{},anlam),el('p',{class:'etiket'},'Nerede yanıltır?'),el('p',{},dikkat))}

const HAZIR=[['XU100.IS','BIST 100'],['XBANK.IS','BIST Banka'],['TRY=X','Dolar/TL'],['GC=F','Ons altın'],['BZ=F','Brent petrol'],['^GSPC','S&P 500'],['BTC-USD','Bitcoin'],['THYAO.IS','THYAO · Türk Hava Yolları'],['GARAN.IS','GARAN · Garanti BBVA'],['ASELS.IS','ASELS · Aselsan'],['BIMAS.IS','BIMAS · BİM'],['TUPRS.IS','TUPRS · Tüpraş'],['EREGL.IS','EREGL · Erdemir'],['KCHOL.IS','KCHOL · Koç Holding']];

async function gramAltin(){
  const [g,k]=await Promise.all([veri('GC=F'),veri('TRY=X')]);
  const kur=new Map(k.gunler.map(x=>[x.tarih,x.k]));let son=null;
  const gunler=[];for(const x of g.gunler){son=kur.get(x.tarih)??son;if(son)gunler.push({tarih:x.tarih,k:x.k*son/31.1035})}
  return {ad:'Gram altın',gunler,fiyat:g.fiyat*k.fiyat/31.1035,yuzde:g.yuzde==null||k.yuzde==null?null:((1+g.yuzde/100)*(1+k.yuzde/100)-1)*100,zaman:Math.min(g.zaman,k.zaman),eski:g.eski||k.eski};
}

/* ---------- 6. Bilanço ---------- */
const BIL_AD={ders:'1. Ders',sirket:'2. Gerçek şirket',soru:'3. Alıştırma'};
let bilBolum='ders',bilSembol='BIMAS.IS';
const mlr=v=>{const a=Math.abs(v),i=v<0?'−':'';return a>=1e9?i+sayi(a/1e9,1)+' milyar':i+sayi(a/1e6,0)+' milyon'};
function cubukCift(satirlar,bic){ // [[başlık,[[ad,değer,renk]]]]
  const mx=Math.max(...satirlar.map(([,p])=>p.reduce((t,x)=>t+Math.max(0,x[1]),0)))||1;
  return el('div',{class:'cift'},satirlar.map(([b,p])=>el('div',{},el('div',{class:'altbaslik'},b),
    el('div',{class:'serit','aria-hidden':'true'},p.filter(x=>x[1]>0).map(x=>el('span',{style:`width:${x[1]/mx*100}%;background:${x[2]}`}))),
    el('div',{class:'lejant',style:'margin-top:6px'},p.map(x=>el('span',{},el('i',{style:'height:10px;width:10px;background:'+(x[1]>0?x[2]:'transparent')}),x[0]+': ',el('b',{style:'color:var(--yazi)'},bic(x[1]))))))));
}
const tablo2=(sat,...bas)=>el('div',{class:'kaydir'},el('table',{},bas.length?el('thead',{},el('tr',{},bas.map(x=>el('th',{},x)))):null,el('tbody',{},sat.map(r=>el('tr',{},r.map((x,i)=>el(r.kalin?'th':'td',r.kalin?{style:'color:var(--yazi);font-weight:600'}:{},x)))))));
const kalin=(...r)=>Object.assign(r,{kalin:true});

function bilancoSayfasi(ana){
  const govde=el('div'),dg=Object.entries(BIL_AD).map(([k,a])=>el('button',{class:'filter-btn',onclick:()=>{bilBolum=k;ciz()}},a));
  ana.replaceChildren(baslik('Bilanço Okuma','Grafik fiyatı anlatır, bilanço şirketin kendisini. Önce dersi oku, sonra gerçek bir şirkete bak, en sonda kendini dene.'),el('div',{class:'filter-bar'},dg),govde);
  function ciz(){dg.forEach((d,i)=>{const s=Object.keys(BIL_AD)[i]===bilBolum;d.setAttribute('aria-pressed',s);d.classList.toggle('active',s)});
    govde.replaceChildren();({ders:bilDers,sirket:bilSirket,soru:bilSoru})[bilBolum](govde)}
  ciz();
}

function bilDers(govde){
  const d={nakit:50,fabrika:150,borc:120},cikti=el('div'),yorum=el('p',{'aria-live':'polite'});
  const kay=[['nakit','Nakit'],['fabrika','Fabrika'],['borc','Borç']].map(([k,a])=>{const o=el('output',{},d[k]+' mn TL');
    return el('label',{class:'kayar'},el('span',{},a+' ',o),el('input',{type:'range',min:0,max:300,step:10,value:d[k],oninput:e=>{d[k]=+e.target.value;o.textContent=d[k]+' mn TL';guncelle()}}))});
  function guncelle(){
    const v=d.nakit+d.fabrika,oz=v-d.borc;
    cikti.replaceChildren(cubukCift([['Şirketin sahip oldukları (varlıklar)',[['Nakit',d.nakit,'var(--s1)'],['Fabrika',d.fabrika,'var(--s1a)']]],['Bunların kaynağı',[['Borç',d.borc,'var(--s2)'],['Özkaynak',oz,'var(--s3)']]]],x=>sayi(x,0)+' mn TL'));
    yorum.textContent=`${v} varlık − ${d.borc} borç = ${sayi(oz,0)} özkaynak. `+(oz<0?'Özkaynak eksiye düştü: her şeyi satsa bile borcunu ödeyemiyor. Bu ciddi bir tehlike işaretidir.':oz===0?'Ortaklara hiçbir şey kalmıyor.':d.borc>v*.7?'Varlıkların çoğu borçla alınmış. Varlık değerindeki küçük bir düşüş bile özkaynağı hızla eritir.':d.borc===0?'Hiç borcu yok. Güvenli, ama bazı şirketler makul borçla daha hızlı büyür.':'Borçlar ödendikten sonra ortaklara pay kalıyor.')+(oz>=0&&d.borc>d.nakit?' Nakdi borcunun tamamına yetmiyor; borcun ne zaman ödeneceği önemli.':'');
  }
  guncelle();
  govde.replaceChildren(
    el('div',{class:'card'},el('h3',{},'Bilançonun temel kuralı: Varlıklar = Borçlar + Özkaynak'),el('p',{},'Bilanço, şirketin tek bir gündeki fotoğrafıdır. Çubukları kaydır, özkaynağın nasıl değiştiğini izle.'),el('div',{class:'kayarlar'},kay),cikti,yorum),
    el('h2',{},'Üç tablo, üç ayrı soru'),el('p',{},'Örnek Gıda A.Ş. hayalî bir şirkettir. Tutarlar milyon TL.'),
    el('div',{class:'dersler'},
      el('div',{class:'card ders'},el('h3',{},'Bilanço: Nesi var, kime borçlu?'),tablo2([['Nakit','80'],['Müşterilerden alacak','90'],['Stok','130'],kalin('Dönen varlıklar','300'),['Duran varlıklar (fabrika, makine)','500'],kalin('Toplam varlık','800'),['Kısa vadeli borçlar (1 yıl içinde)','200'],['Uzun vadeli borçlar','250'],kalin('Özkaynak','350')]),el('p',{class:'etiket'},'Nasıl okunur?'),el('p',{},'Bir yıl içinde 200 ödeyecek, dönen varlığı 300. Cari oran 300 ÷ 200 = 1,5. Kısa vadede rahat görünüyor.')),
      el('div',{class:'card ders'},el('h3',{},'Gelir tablosu: Kâr etti mi?'),tablo2([['Satışlar','1.000'],['Satılan malın maliyeti','−750'],kalin('Brüt kâr','250'),['Personel, kira, pazarlama','−150'],kalin('Faaliyet kârı','100'),['Finansman gideri (faiz)','−40'],['Vergi','−15'],kalin('Net kâr','45')]),el('p',{class:'etiket'},'Nasıl okunur?'),el('p',{},'Her 100 TL satıştan 4,5 TL kâr kalıyor (net kâr marjı). Faaliyet kârının %40\'ı faize gidiyor; faiz artarsa kâr hızla erir.')),
      el('div',{class:'card ders'},el('h3',{},'Nakit akışı: Para gerçekten girdi mi?'),tablo2([['İşletme faaliyetinden','+70'],['Yatırımlara (yeni makine)','−90'],['Yeni kredi (net)','+30'],kalin('Nakitteki değişim','+10')]),el('p',{class:'etiket'},'Nasıl okunur?'),el('p',{},'Ana işinden 70 nakit gelmiş; bu, 45\'lik kârdan fazla, olumlu. Ama yatırıma 90 harcamış, 20\'lik açığı krediyle kapatmış. Kasadaki artışın kaynağı borç.'))),
    el('h2',{},'Her bilançoda soracağın 5 soru'),
    el('ol',{class:'yorum'},['Varlıkların ne kadarı borçla alınmış?','Bir yıl içinde ödeyeceklerini karşılayabiliyor mu? (Cari oran)','Net borcu, yani finansal borç eksi nakit, kazancına göre büyük mü?','Kâr ana işten mi geliyor, yoksa bir seferlik gelirlerden mi?','Kâr nakde dönüşüyor mu?'].map(x=>el('li',{},x))),
    el('p',{class:'muted small'},'Tek bir oran karar verdirmez. Şirketi kendi geçmişiyle ve aynı sektördeki rakipleriyle karşılaştır.'));
}

async function bilSirket(govde){
  const L=HAZIR.filter(h=>h[0].endsWith('.IS')&&!/^X/.test(h[0])),liste=L.some(h=>h[0]===bilSembol)?L:[[bilSembol,bilSembol.replace('.IS','')],...L];
  const secim=el('select',{'aria-label':'Şirket seç',onchange:e=>{bilSembol=e.target.value;bilSirket(govde)}},liste.map(([s,a])=>el('option',{value:s,selected:s===bilSembol},a)));
  const kod=el('input',{placeholder:'BIST kodu, ör. SISE','aria-label':'BIST hisse kodu',size:17,maxlength:8});
  const ic=el('div',{class:'bekle'},el('p',{},'Bilanço geliyor…'));
  govde.replaceChildren(el('p',{class:'muted small'},'Şirketler yalnızca örnektir, öneri değildir.'),el('form',{class:'araclar',onsubmit:e=>{e.preventDefault();const k=kod.value.trim().toLocaleUpperCase('en-US').replace(/\.IS$/,'');if(k){bilSembol=k+'.IS';bilSirket(govde)}}},secim,kod,el('button',{},'Getir')),ic);
  const istenen=bilSembol;let d;
  try{const y=await fetch('/api/fundamentals?symbol='+encodeURIComponent(istenen));d=await y.json();if(!y.ok)throw new Error(d.error)}
  catch(h){ic.classList.remove('bekle');ic.replaceChildren(hataKarti(h instanceof TypeError?'Veri alınamadı. İnternet bağlantını kontrol et.':h.message,()=>bilSirket(govde)));return}
  if(!ic.isConnected)return;ic.classList.remove('bekle');
  const b=d.bilanco.alan,a=d.akis?.alan??{},ad=liste.find(h=>h[0]===istenen)[1],P=v=>mlr(v)+' '+(d.para==='TRY'?'TL':d.para),son=tarihYaz(d.bilanco.tarih),don=d.akis?(d.akis.tur==='trailing'?`${tarihYaz(d.akis.tarih)} itibarıyla son 12 ay`:`${d.akis.tarih.slice(0,4)} yılı`):'';
  const oz=b.ozkaynakTum??b.ozkaynak,var_=(x)=>x!=null,banka=b.donen==null&&b.kvBorc==null;
  const kartlar=[];
  const bo=b.borclar/b.varlik*100;
  kartlar.push(ders('1. Kaynağı ne?',`Varlıkların %${sayi(bo,0)} kadarı borç ve diğer yükümlülüklerle, %${sayi(100-bo,0)} kadarı özkaynakla karşılanmış.`,banka?'Bankalarda bu oranın çok yüksek olması normaldir: müşterilerin yatırdığı mevduat, bankanın borcudur.':bo>75?'Borç payı yüksek. Kötü bir dönemde hareket alanı dar olabilir.':bo>50?'Borç, özkaynaktan fazla. Birçok sektörde sık görülür; asıl soru ödeyip ödeyemeyeceği.':'Özkaynak ağırlıklı, daha temkinli bir yapı.',/^(KCHOL|SAHOL)/.test(istenen)?'Bu holdingin tablolarına sahip olduğu banka da dahildir. Bu yüzden borç oranı ve aşağıdaki oranlar bir sanayi şirketi gibi okunamaz.':banka?'Bankanın ne kadar sağlam olduğunu bu oran tek başına göstermez.':'Buradaki borç yalnızca kredi değildir; satıcılara ödenecek para ve vergiler de dahildir.'));
  if(banka)kartlar.push(ders('2. Bankalar farklı okunur','Bu şirketin verisinde dönen varlık ve kısa vadeli borç ayrımı yok.','Banka gibi finans şirketlerinde cari oran, net borç ve stok gibi ölçüler anlamsızdır. Sermaye yeterliliği, takipteki krediler ve net faiz marjına bakılır.','Bir bankayı sanayi şirketiyle bilanço oranları üzerinden karşılaştırma.'));
  else{
    if(var_(b.donen)&&b.kvBorc){const c=b.donen/b.kvBorc;kartlar.push(ders('2. Kısa vadede rahat mı? Cari oran '+sayi(c,2),`Dönen varlıkları ${P(b.donen)}, bir yıl içinde ödeyeceği ${P(b.kvBorc)}.`,c>=1.5?'Kısa vadeli yükümlülüklerini karşılayacak belirgin bir payı var.':c>=1?'Yetiyor ama pay geniş değil.':'Bir yıl içinde ödeyecekleri dönen varlıklarından fazla. Yeni nakit girişine veya borç yenilemeye ihtiyaç duyar.','Market ve havayolu gibi peşin satıp satıcıya sonra ödeyen işlerde 1\'in altı sık görülür ve tek başına alarm değildir. Çok yüksek oran da satılamayan stoktan gelebilir.'))}
    if(var_(b.finBorc)&&var_(b.nakit)){const nb=b.finBorc-b.nakit,fk=a.faaliyetKari,y=nb/fk;kartlar.push(ders('3. Net borç: '+P(nb),`Finansal borcu ${P(b.finBorc)}, nakdi ve kısa vadeli yatırımları ${P(b.nakit)}.`,nb<=0?'Nakdi, finansal borcundan fazla. Derste konuştuğumuz B şirketine benziyor: yüksek faizden daha az zarar görür.':fk==null?'Finansal borcu nakdinden fazla. Kazancıyla karşılaştırmak için faaliyet kârı verisi bulunamadı.':fk<=0?`Finansal borcu nakdinden fazla ve ana işi son dönemde kâr üretmemiş (${P(fk)}). Faiz yükü bu durumda daha ağır hissedilir.`:`Net borcu, bir yıllık faaliyet kârının ${sayi(y,1)} katı. `+(y>4?'Bu yüksek sayılır; faiz artışına duyarlı olabilir.':y>2?'Orta düzeyde.':'Bu, görece taşınabilir bir düzey.'),'Borcun para birimi, faizi ve vadesi burada görünmez. Raporun dipnotlarında yazar. Kiralama borçları da dahil olabilir. Veri kaynağının faaliyet kârı tanımı şirketin raporundakinden farklı olabilir.'))}
  }
  const nk=a.netKar,ct=a.satis;
  if(var_(nk)){const sat=[],ana2=a.faaliyetKari;
    if(ct&&!banka)sat.push(`Satışları ${P(ct)}, net kârı ${P(nk)}. Her 100 ${d.para==='TRY'?'TL':d.para} satıştan ${sayi(Math.abs(nk/ct*100),1)} ${d.para==='TRY'?'TL':d.para} ${nk<0?'zarar çıkmış':'kâr kalmış'}.`);else sat.push(`Net kârı ${P(nk)}.`);
    if(b.ozkaynak>0)sat.push(`Özkaynak kârlılığı %${sayi(nk/b.ozkaynak*100,1)}.`);
    kartlar.push(ders((banka?'3':'4')+'. Kârlı mı? ('+don+')',sat.join(' '),nk<0?'Şirket bu dönemde zarar etmiş. Nedeni geçici mi kalıcı mı, asıl soru bu.':!banka&&var_(ana2)&&ana2<=0?`Net kâr var ama ana işin kârı ${ana2<0?'eksi':'sıfır'} (${P(ana2)}). Kâr başka yerden gelmiş: iştirakler, kur farkı, tek seferlik gelir veya enflasyon muhasebesi olabilir.`:!banka&&var_(ana2)&&nk>ana2?`Net kâr, faaliyet kârından (${P(ana2)}) yüksek. Bir kısmı ana iş dışından gelmiş; kalıcı olup olmadığına bak.`:banka?'Şirket kâr etmiş. Bankada kalıcılığı anlamak için net faiz gelirine ve batık kredi karşılıklarına bakılır.':!var_(ana2)?'Şirket kâr etmiş. Faaliyet kârı verisi olmadığı için kârın kaynağı buradan görülemiyor.':'Net kâr, faaliyet kârını aşmıyor; ana işin kazancıyla uyumlu görünüyor.',d.para==='TRY'?'Özkaynak kârlılığını enflasyonla karşılaştır. Rapora enflasyon düzeltmesi uygulanıp uygulanmadığı da sonucu çok değiştirir.':'Marjlar sektöre göre çok değişir. Marketin marjı düşük, yazılım şirketininki yüksek olur.'))}
  if(!banka&&var_(a.isletmeNakit)&&var_(nk)){const s=var_(a.yatirim)?a.isletmeNakit+a.yatirim:null;
    kartlar.push(ders('5. Kâr nakde dönüşüyor mu?',`Ana işinden ${P(a.isletmeNakit)} nakit ${a.isletmeNakit<0?'çıkmış':'girmiş'}; net kâr ${P(nk)}.`+(s!=null?` Yatırımlardan sonra ${P(s)} kalmış (serbest nakit akışı).`:''),(a.isletmeNakit<0?'Ana iş nakit tüketmiş. Uzun sürerse borç veya yeni sermaye gerekir.':a.isletmeNakit>=nk?'Nakit girişi kârdan düşük değil; kârın kasaya yansıması olumlu.':'Nakit girişi kârın altında. Para alacakta veya stokta bekliyor olabilir.')+(s!=null&&s<0?' Serbest nakit eksi: yatırımlar içeriden karşılanamamış.':''),'Büyük yatırım yıllarında serbest nakdin eksiye düşmesi normal olabilir. Birkaç yıla birlikte bakmak gerekir.'))}
  const G=d.gecmis,o=(x,y,k=1)=>var_(x)&&y?x/y*k:null,f=(x,n,y='')=>x==null?'–':y?yuzde(x,n):sayi(x,n);
  ic.replaceChildren(
    el('div',{class:'card'},el('h2',{style:'margin-top:0'},ad),el('p',{class:'muted small'},`Bilanço tarihi: ${son}${d.para!=='TRY'?' · Tutarlar '+d.para+' cinsinden':''}`),
      cubukCift([['Şirketin sahip oldukları: '+P(b.varlik),banka||b.donen==null?[['Varlıklar',b.varlik,'var(--s1)']]:[['Dönen varlıklar',b.donen,'var(--s1)'],['Duran varlıklar',b.varlik-b.donen,'var(--s1a)']]],['Bunların kaynağı',[['Borçlar',b.borclar,'var(--s2)'],['Özkaynak',oz,'var(--s3)']]]],P),
      d.paraTutarsiz?el('p',{class:'muted small',style:'margin-top:10px'},`Kaynakta bu şirketin para birimi bazı yıllarda farklı yazılmış. Tutarlar birbirini izlediği için ${d.para} kabul edildi; KAP'tan doğrula.`):null),
    el('h2',{},'5 soruyla yorum'),el('div',{class:'dersler'},kartlar),
    ...(G.length>1?[el('h2',{},'Yıllar içinde oranlar'),el('div',{class:'card'},tablo2(G.map(({tarih,alan:q})=>[tarih.slice(0,4),f(o(q.borclar,q.varlik,100),0,'%'),...(banka?[]:[f(o(q.donen,q.kvBorc),2),f(o(q.faaliyetKari,q.satis,100),1,'%'),f(o(q.netKar,q.satis,100),1,'%')]),f(o(q.netKar,q.ozkaynak,100),1,'%')]),'Yıl','Borç / varlık',...(banka?[]:['Cari oran','Faaliyet marjı','Net marj']),'Özkaynak kârlılığı'),
      el('p',{class:'muted small',style:'margin-top:10px'},'Yalnızca oranlar gösteriliyor. Yüksek enflasyonda farklı yılların TL tutarlarını doğrudan karşılaştırmak yanıltır: büyüme gibi görünen artışın bir kısmı fiyat artışıdır.'))]:[]),
    el('p',{class:'muted small',style:'margin-top:14px'},'Veriler Yahoo Finance\'ten gelir; şirketin resmî raporu değildir, eksik veya hatalı olabilir. Karar vermeden önce kap.org.tr adresindeki finansal rapora bak.'));
}

const rs=(a,b,k=10)=>k*(Math.ceil(a/k)+Math.floor(Math.random()*(Math.floor(b/k)-Math.ceil(a/k)+1)));
const BIL_SORU=[
 ()=>{const n=rs(20,150),f=rs(80,300),b=rs(50,n+f+40);return {m:`Bir şirketin ${n} milyon TL nakdi, ${f} milyon TL'lik fabrikası ve ${b} milyon TL borcu var. Özkaynağı kaç milyon TL?`,c:n+f-b,i:'Varlıkları topla, borcu çıkar.',a:`${n} + ${f} − ${b} = ${sayi(n+f-b,0)}. `+(n+f-b<0?'Eksi özkaynak: borcu varlıklarından fazla, tehlike işareti.':'Borçlar ödenince ortaklara bu kalır.')}},
 ()=>{const k=rs(100,300),c=[.8,.9,1.2,1.5,1.8,2][Math.floor(Math.random()*6)],d=k*c;return {m:`Dönen varlıklar ${sayi(d,0)}, kısa vadeli borçlar ${k} milyon TL. Cari oran kaç?`,c,i:'Dönen varlık ÷ kısa vadeli borç.',a:`${sayi(d,0)} ÷ ${k} = ${sayi(c,1)}. `+(c<1?'1\'in altında: bir yıl içindeki ödemeler dönen varlıklardan fazla. Sektörüne bakmak gerekir.':'1\'in üstünde: kısa vadeli borçlarını karşılayacak dönen varlığı var.')}},
 ()=>{const b=rs(100,400),n=rs(50,350);return {m:`Finansal borç ${b}, nakit ${n} milyon TL. Net borç kaç milyon TL? (Eksi çıkabilir.)`,c:b-n,i:'Finansal borçtan nakdi çıkar.',a:`${b} − ${n} = ${sayi(b-n,0)}. `+(b<n?'Eksi net borç, şirketin net nakdi olduğu anlamına gelir.':b===n?'Nakdi borcunu tam karşılıyor.':'Nakdini kullansa bile bu kadar finansal borcu kalır.')}},
 ()=>{const s=rs(200,1000,100),m=[2,4,5,8,10,15][Math.floor(Math.random()*6)],k=s*m/100;return {m:`Satışlar ${sayi(s,0)}, net kâr ${sayi(k,0)} milyon TL. Net kâr marjı yüzde kaç?`,c:m,i:'Net kâr ÷ satışlar × 100.',a:`${sayi(k,0)} ÷ ${sayi(s,0)} = %${m}. Her 100 TL satıştan ${m} TL kâr kalmış. İyi mi kötü mü, sektöre göre değişir.`}},
 ()=>{const o=rs(100,500,100),y=[10,20,25,40,50][Math.floor(Math.random()*5)],k=o*y/100;return {m:`Özkaynak ${o}, net kâr ${sayi(k,0)} milyon TL. Özkaynak kârlılığı yüzde kaç?`,c:y,i:'Net kâr ÷ özkaynak × 100.',a:`${sayi(k,0)} ÷ ${o} = %${y}. Enflasyon %30 ise bu kârlılık enflasyonun ${y>30?'üstünde':'altında'}. (Raporda enflasyon düzeltmesi varsa karşılaştırma değişir.)`}},
 ()=>{const i=rs(50,200),y=rs(30,250);return {m:`İşletme faaliyetinden ${i} milyon TL nakit girmiş, yatırıma ${y} milyon TL harcanmış. Serbest nakit akışı kaç milyon TL?`,c:i-y,i:'İşletme nakdinden yatırımı çıkar.',a:`${i} − ${y} = ${sayi(i-y,0)}. `+(i<y?'Eksi: yatırımın bir kısmı borçla veya eldeki nakitle karşılanmış.':'Yatırımdan sonra borç ödemeye veya temettüye bu kadar kalmış.')}},
 ()=>{const ters=Math.random()<.5,p=ters?['B','A']:['A','B'],k=rs(80,150),b1=k*5,b2=k;return {m:`${ters?'B':'A'} şirketinin faaliyet kârı ${k}, net borcu ${b1}. ${ters?'A':'B'} şirketinin faaliyet kârı ${k}, net borcu ${b2} milyon TL. Borçları değişken faizli. Faiz sert yükselirse hangisi daha çok zorlanır?`,s:['A','B'],c:p[0],i:'Net borcu, faaliyet kârına böl.',a:`${p[0]} şirketinin net borcu faaliyet kârının 5 katı, ${p[1]} şirketininki 1 katı. Faiz 10 puan artarsa ${p[0]} yılda ${sayi(b1*.1,0)}, ${p[1]} ise ${sayi(b2*.1,0)} milyon TL fazla faiz öder.`}},
 ()=>{const k=rs(50,150),n=rs(20,80);return {m:`Şirket ${k} milyon TL net kâr açıklamış, ama işletme faaliyetinden nakit akışı −${n} milyon TL. En makul ilk yorum hangisi?`,s:['Kâr var, sorun yok','Para alacakta veya stokta olabilir, araştır','Şirket kesin batıyor'],c:'Para alacakta veya stokta olabilir, araştır',i:'Kâr, satış yapılınca yazılır. Para ne zaman gelir?',a:'Satış faturası kesilince kâr yazılır, ama müşteri henüz ödememiş olabilir. Bir dönem için normal olabilir; sürekli tekrarlarsa ciddi bir uyarıdır.'}},
 ()=>{const f=rs(10,40),n=rs(100,200);return {m:`Faaliyet kârı ${f}, net kâr ${n} milyon TL. Şirket o yıl bir arsa satmış. Gelecek yıl için ne söylenebilir?`,s:['Kâr aynı düzeyde sürer','Kârın çoğu tekrarlanmayabilir','Hiçbir şey öğrenilemez'],c:'Kârın çoğu tekrarlanmayabilir',i:'Arsa her yıl satılır mı?',a:`Ana iş yalnızca ${f} kazandırmış. Aradaki farkın önemli bölümü tek seferlik arsa satışından gelmiş olabilir. Bu yüzden önce faaliyet kârına bakılır.`}},
];
const BIL_ILK=[
 {m:'Dersten bekleyen sorun: Bir şirketin 80 milyon TL nakdi, 120 milyon TL\'lik fabrikası ve 150 milyon TL borcu var. Özkaynağı kaç milyon TL?',c:50,i:'Varlıkları topla, borcu çıkar.',a:'80 + 120 − 150 = 50. Her şey satılıp borç ödense ortaklara 50 milyon TL kalır.'},
 {m:'Aynı şirketin fabrikasının değeri 60 milyon TL\'ye düştü. Nakit 80, borç hâlâ 150. Yeni özkaynak kaç milyon TL?',c:-10,i:'Sonuç eksi çıkabilir.',a:'80 + 60 − 150 = −10. Varlık değeri düştü ama borç aynı kaldı. Kaybı önce ortaklar üstlenir; artık varlıklar borcu karşılamıyor.'}];
let bilSira=0,bilSon=-1;
function bilSoru(govde){
  const skor=el('p',{class:'muted small'}),yazSkor=()=>{skor.textContent=`Bilanço soruları: ${puan.bilD}/${puan.bil} doğru`;try{localStorage.setItem('ba_bilanco',JSON.stringify(puan))}catch{}};
  const kutu=el('div');govde.replaceChildren(skor,kutu);yazSkor();
  function yeni(){
    let q;if(bilSira<BIL_ILK.length&&puan.bil<BIL_ILK.length)q=BIL_ILK[bilSira];else{let n;do n=Math.floor(Math.random()*BIL_SORU.length);while(n===bilSon);bilSon=n;q=BIL_SORU[n]()}
    const sonuc=el('p',{class:'sonuc','aria-live':'polite'}),ip=el('p',{class:'muted small',hidden:true},'İpucu: '+q.i),alan=el('div',{class:'secenek'});let bitti=false;
    const bitir=dogru=>{if(bitti)return;bitti=true;puan.bil++;if(dogru)puan.bilD++;bilSira++;yazSkor();alan.querySelectorAll('button,input').forEach(x=>x.disabled=true);
      sonuc.textContent=(dogru?'✓ Doğru. ':'✗ Tam değil. ')+q.a;const dv=el('button',{class:'btn-primary',onclick:yeni},'Sonraki soru');kutu.append(el('div',{class:'araclar'},dv));dv.focus({preventScroll:true})};
    if(q.s)alan.append(...q.s.map(x=>{const b=el('button',{onclick:()=>{b.setAttribute('aria-pressed','true');bitir(x===q.c)}},x);return b}));
    else{const g=el('input',{inputmode:'text','aria-label':'Cevabın',placeholder:'Cevabın',size:10,autocomplete:'off'});
      alan.append(el('form',{class:'araclar',style:'margin:0',onsubmit:e=>{e.preventDefault();const t=g.value.replace(/[%\s]|tl|milyon/gi,'').replace(/[−–]/g,'-').replace(',','.');
        if(t===''||!isFinite(+t)){sonuc.textContent='Bir sayı yaz, örneğin 50 veya 1,5.';return}bitir(Math.abs(+t-q.c)<=Math.max(.05,Math.abs(q.c)*.01))}},g,el('button',{class:'btn-primary'},'Kontrol et')))}
    kutu.replaceChildren(el('div',{class:'card'},el('h3',{},q.m),alan,el('button',{onclick:e=>{ip.hidden=false;e.target.hidden=true},style:'margin-bottom:8px'},'İpucu'),ip,sonuc));
  }
  yeni();
}


async function reelSayfasi(ana){
  const govde=el('div',{class:'bekle'},el('p',{},'Veriler geliyor…'));
  ana.replaceChildren(baslik('Gerçek Kazanç: Enflasyondan Sonra Ne Kaldı?','Bir yıl önce her birine 100 TL koysaydın bugün kaç TL olurdu ve alım gücün gerçekten artar mıydı?'),govde);
  let x,kr,gr;
  try{[x,kr,gr]=await Promise.all([veri('XU100.IS'),veri('TRY=X'),gramAltin()])}catch(h){govde.classList.remove('bekle');govde.replaceChildren(hataKarti(h.message,()=>reelSayfasi(ana)));return}
  govde.classList.remove('bekle');
  const g=x.gunler.slice(-252),hiz=d=>{let j=0,s=null;return g.map(q=>{while(j<d.gunler.length&&d.gunler[j].tarih<=q.tarih)s=d.gunler[j++].k;return s})};
  const yap=(ad,a,r)=>{const t=a.find(v=>v!=null);return {ad,r,d:a.map(v=>v==null?null:v/t*100)}};
  const S=[yap('BIST 100',g.map(q=>q.k),'var(--s1)'),yap('Dolar',hiz(kr),'var(--s2)'),yap('Gram altın',hiz(gr),'var(--s3)')];
  const enf=el('input',{type:'number',value:'30.08',step:'0.1',min:'0',max:'500',style:'width:100px',id:'enf',oninput:()=>tablo()}),tb=el('tbody'),cum=el('p');
  function tablo(){
    const e=parseFloat(enf.value);if(!(e>=0)){cum.textContent='Geçerli bir enflasyon oranı yaz.';return}
    const sat=S.map(s=>{const n=s.d.at(-1)-100;return [s.ad,s.d.at(-1),n,((1+n/100)/(1+e/100)-1)*100]});
    tb.replaceChildren(...sat.map(q=>el('tr',{},el('td',{},q[0]),el('td',{},sayi(q[1],1)+' TL'),el('td',{},degisim(q[2])),el('td',{},degisim(q[3])))));
    const [a,,n,re]=sat[0];cum.textContent=`Örnek: ${a} ${yuzde(n,1)} getirdi, fiyatlar %${sayi(e,1)} arttı. Hesap: (1 + ${sayi(n/100,3)}) ÷ (1 + ${sayi(e/100,3)}) − 1 = ${yuzde(re,1)}. `+(re<0?'Yani para artmış olsa bile alım gücü azaldı.':'Yani alım gücü de arttı.');
  }
  govde.replaceChildren(el('div',{class:'card'},lejant(S.map(s=>[s.r,s.ad])),grafik({gunler:g,seriler:S,b:1,ad:'100 TL ile başlayan karşılaştırma'}),
    el('p',{class:'muted small'},`Hepsi ${tarihYaz(g[0].tarih)} günü 100 TL ile başlar.`)),
    el('div',{class:'araclar alan'},el('label',{for:'enf'},'Yıllık enflasyon (%)'),enf,el('span',{class:'muted small'},'Kasım 2026 TÜFE: %30,08. Yeni veri çıkınca güncelle.')),
    el('div',{class:'card kaydir'},el('table',{},el('thead',{},el('tr',{},['','100 TL ne oldu?','Görünen getiri','Gerçek (reel) getiri'].map(q=>el('th',{},q)))),tb)),
    el('div',{style:'margin-top:14px'},cum,el('p',{class:'muted small'},'Temettü, komisyon, vergi, alış-satış farkı ve mevduat faizi hesaba katılmadı. Gram altın, ons fiyatı ile dolar kurundan hesaplanır; kuyumcu fiyatı farklıdır. Geçmiş getiri geleceği göstermez.')));
  tablo();
}


/* ---------- sekme bağlantısı ---------- */
function baslik(ad,aciklama){return el('div',{class:'section-head'},el('div',{},el('h1',{},ad),el('p',{class:'muted'},aciklama)))}
let puan={bil:0,bilD:0};try{Object.assign(puan,JSON.parse(localStorage.getItem('ba_bilanco')))}catch{}
const kok=ad=>document.getElementById('tab-'+ad);
const acik={};
window.BorsaTemel={
  arac:{el,sv,sayi,yuzde,tarihYaz,veri,baslik,hataKarti}, // candles.js de kullanır
  // Sekme ilk açıldığında çizilir; sonraki açılışlarda kaldığı yer korunur
  ac(ad){if(acik[ad]||!['balance','real'].includes(ad))return;acik[ad]=true;(ad==='balance'?bilancoSayfasi:reelSayfasi)(kok(ad))},
  sirket(sembol){bilSembol=sembol;bilBolum='sirket';acik.balance=true;bilancoSayfasi(kok('balance'))},
  yenile(ad){bellek.clear();if(ad==='real')reelSayfasi(kok(ad))},
};
})();
