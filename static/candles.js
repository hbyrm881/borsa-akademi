/* BorsaAkademi - Mum Okulu: canlı mum oluşumu, kısa dersler, gerçek grafikte formasyon avı */

(function () {
'use strict';
const {el,sv,sayi,yuzde,tarihYaz,veri,baslik,hataKarti}=window.BorsaTemel.arac;
const YESIL='var(--bull)',KIRMIZI='var(--bear)';
let kayit={ders:[],av:0,avD:0};try{Object.assign(kayit,JSON.parse(localStorage.getItem('ba_mum')))}catch{}
const kaydet=()=>{try{localStorage.setItem('ba_mum',JSON.stringify(kayit))}catch{}};

/* ---------- mum bilgisi: a açılış, y yüksek, d düşük, k kapanış ---------- */
const olc=m=>({boy:m.y-m.d,govde:Math.abs(m.k-m.a),ust:m.y-Math.max(m.a,m.k),alt:Math.min(m.a,m.k)-m.d,yesil:m.k>=m.a});
const kat=(x,g)=>g>0?sayi(x/g,1)+' katı':'gövde yok';

/* Kurallar tek yerde: hem doğru cevabı hem "neden olmadı" açıklamasını üretir. Her madde [uyuyor mu, açıklama]. */
const TREND_GUN=5,TREND_YUZDE=3;
function once(G,i){return i>TREND_GUN?(G[i-1].k/G[i-1-TREND_GUN].k-1)*100:null}
function trendMadde(G,i,yon){
  const f=once(G,i),ok=f!=null&&(yon<0?f<=-TREND_YUZDE:f>=TREND_YUZDE);
  return [ok,`Yeri: öncesinde ${yon<0?'düşüş':'yükseliş'} olmalı (${TREND_GUN} günde en az %${TREND_YUZDE}). Burada değişim ${f==null?'ölçülemiyor':(f>0?'+':'')+yuzde(f,1)}.`];
}
function fitilli(G,i,yon,altta){
  const o=olc(G[i]),p=o.boy>0?o.govde/o.boy*100:0,uzun=altta?o.alt:o.ust,kisa=altta?o.ust:o.alt;
  return [[p>10&&p<=35,`Küçük gövde: mum boyunun %10–35'i olmalı. Burada %${sayi(p,0)}.`],
    [o.govde>0&&uzun>=2*o.govde,`Uzun ${altta?'alt':'üst'} fitil: gövdenin en az 2 katı olmalı. Burada ${kat(uzun,o.govde)}.`],
    [o.boy>0&&kisa<=.15*o.boy,`Kısa ${altta?'üst':'alt'} fitil: mum boyunun en çok %15'i olmalı. Burada %${sayi(o.boy>0?kisa/o.boy*100:0,0)}.`],
    trendMadde(G,i,yon)];
}
function yutan(G,i,boga){
  const m=G[i],n=G[i-1];if(!n)return [[false,'Öncesinde karşılaştıracak mum yok.']];
  const o=olc(m),on=olc(n),renk=y=>y?'yeşil':'kırmızı';
  return [[on.yesil!==boga&&on.govde>0,`Önceki mum ${renk(!boga)} olmalı. Burada ${renk(on.yesil)}.`],
    [o.yesil===boga&&o.govde>0,`Bu mum ${renk(boga)} olmalı. Burada ${renk(o.yesil)}.`],
    [o.govde>on.govde&&Math.max(m.a,m.k)>=Math.max(n.a,n.k)&&Math.min(m.a,m.k)<=Math.min(n.a,n.k),'Gövdesi, önceki mumun gövdesini tamamen içine almalı.'],
    trendMadde(G,i,boga?-1:1)];
}
const FORM={
  cekic:{ad:'Çekiç',ipucu:'Düşüşün ardından gelen, küçük gövdeli ve uzun alt fitilli mumu ara.',yon:1,kural:(G,i)=>fitilli(G,i,-1,true)},
  yildiz:{ad:'Kayan Yıldız',ipucu:'Yükselişin ardından gelen, küçük gövdeli ve uzun üst fitilli mumu ara.',yon:-1,kural:(G,i)=>fitilli(G,i,1,false)},
  doji:{ad:'Doji',ipucu:'Gövdesi neredeyse çizgi kadar ince olan mumu ara.',yon:0,kural:(G,i)=>{const o=olc(G[i]),p=o.boy>0?o.govde/o.boy*100:100,b=o.boy/G[i].k*100;
    return [[o.boy>0&&p<=10,`Çok ince gövde: mum boyunun en çok %10'u olmalı. Burada %${sayi(p,0)}.`],[b>=1,`Gün içinde gerçek bir hareket olmalı (en az %1). Burada %${sayi(b,1)}.`]]}},
  boga:{ad:'Yutan Boğa',ipucu:'Düşüşün ardından, önceki kırmızı gövdeyi içine alan yeşil mumu ara.',yon:1,kural:(G,i)=>yutan(G,i,true)},
  ayi:{ad:'Yutan Ayı',ipucu:'Yükselişin ardından, önceki yeşil gövdeyi içine alan kırmızı mumu ara.',yon:-1,kural:(G,i)=>yutan(G,i,false)},
};
const uyar=(G,i,tip)=>FORM[tip].kural(G,i).every(x=>x[0]);

/* ---------- çizim ---------- */
function mumSekli(m,x,gen,yF){
  const r=m.k>=m.a?YESIL:KIRMIZI,u=yF(Math.max(m.a,m.k)),a=yF(Math.min(m.a,m.k)),g=sv('g');
  g.append(sv('line',{x1:x,x2:x,y1:yF(m.y),y2:yF(m.d),stroke:r,'stroke-width':Math.max(1.5,Math.min(3,gen/8))}),
    sv('rect',{x:x-gen/2,y:u,width:gen,height:Math.max(2,a-u),rx:Math.min(2,gen/6),fill:r}));
  return g;
}
const olcek=(L,ust,alt)=>{const mx=Math.max(...L.map(m=>m.y)),mn=Math.min(...L.map(m=>m.d)),f=mx-mn||1;return v=>ust+(alt-ust)*(mx-v)/f};
/* Ders çizimi: L = [açılış, yüksek, düşük, kapanış]; vurgu = işaretlenecek sıra */
function resim(L,ad,vurgu,w=190,h=130){
  const M=L.map(([a,y,d,k])=>({a,y,d,k})),yF=olcek(M,12,h-12),adim=Math.min(34,w/(M.length+.5)),bas=(w-adim*M.length)/2;
  const s=sv('svg',{viewBox:`0 0 ${w} ${h}`,role:'img','aria-label':ad,class:'mum-resim'});
  M.forEach((m,i)=>{const x=bas+adim*(i+.5);
    if(i===vurgu)s.append(sv('rect',{x:x-adim/2,y:2,width:adim,height:h-4,rx:6,fill:'var(--accent)',opacity:.14}));
    s.append(mumSekli(m,x,adim*.58,yF))});
  return s;
}

/* ---------- 1. Canlı mum ---------- */
const GUN={
  cekic:['Uzun alt fitil',[[0,100],[.35,88],[.5,90],[1,102]]],
  yildiz:['Uzun üst fitil',[[0,100],[.4,112],[.55,109],[1,98]]],
  doji:['Kararsız gün',[[0,100],[.25,107],[.62,93],[1,100.3]]],
  yesil:['Güçlü yeşil',[[0,100],[.1,99],[.55,106],[1,112]]],
  kirmizi:['Güçlü kırmızı',[[0,100],[.1,101],[.5,94],[1,88]]],
  rast:['Rastgele gün',null],
};
const ADIM=160;
function yolUret(P){
  const mn=Math.min(...P.map(p=>p[1])),mx=Math.max(...P.map(p=>p[1])),r=Math.random()*6;
  return Array.from({length:ADIM+1},(_,i)=>{const t=i/ADIM,j=Math.max(1,P.findIndex(p=>p[0]>=t)),[t0,p0]=P[j-1],[t1,p1]=P[j],u=(t-t0)/(t1-t0),s=u*u*(3-2*u);
    const v=p0+(p1-p0)*s+Math.sin(u*Math.PI)*(Math.sin(i*.55+r)+.6*Math.sin(i*1.3+r))*.8;return Math.min(mx,Math.max(mn,v))});
}
function kapanisYorumu(m){
  const o=olc(m),p=o.boy?o.govde/o.boy:0;
  if(p<=.1)return 'Gövde neredeyse yok: bu bir doji. Alıcılar ve satıcılar gün sonunda berabere kaldı.';
  if(o.alt>=2*o.govde&&o.ust<=.15*o.boy)return 'Uzun alt fitil: satıcılar fiyatı düşürdü ama alıcılar günü geri aldı. Düşüşün ardından gelirse adı çekiçtir.';
  if(o.ust>=2*o.govde&&o.alt<=.15*o.boy)return 'Uzun üst fitil: alıcılar fiyatı yükseltti ama tutamadı. Yükselişin ardından gelirse adı kayan yıldızdır.';
  if(p>=.7)return o.yesil?'Büyük yeşil gövde: alıcılar günün büyük bölümünde üstündü.':'Büyük kırmızı gövde: satıcılar günün büyük bölümünde üstündü.';
  return (o.yesil?'Yeşil':'Kırmızı')+' kapandı ama fitiller belirgin: gün içinde çekişme vardı.';
}
let zamanlayici=null;const dur=()=>{clearInterval(zamanlayici);zamanlayici=null};
function canli(govde){
  let tip='cekic',yol,t=0;
  const tuval=el('div',{class:'canli-cizim'}),anlat=el('p',{class:'canli-anlat','aria-live':'polite'}),deger=el('div',{class:'muted small tabular'});
  const kay=el('input',{type:'range',min:0,max:ADIM,value:0,'aria-label':'Günün saati',oninput:e=>{dur();t=+e.target.value;ciz()}});
  const oynat=el('button',{class:'btn-primary',onclick:()=>{if(zamanlayici){dur();ciz();return}if(t>=ADIM)t=0;basla()}},'Başlat');
  const dg=Object.entries(GUN).map(([k,[a]])=>el('button',{class:'filter-btn',onclick:()=>sec(k,true)},a));
  function basla(){dur();zamanlayici=setInterval(()=>{if(!tuval.isConnected||!tuval.offsetParent){dur();return}t++;if(t>=ADIM){t=ADIM;dur()}ciz()},55);ciz()}
  function sec(k,oyna){dur();tip=k;t=0;
    const R=()=>88+Math.random()*24;yol=yolUret(GUN[k][1]??[[0,100],[.3,R()],[.65,R()],[1,R()]]);
    dg.forEach((d,i)=>{const s=Object.keys(GUN)[i]===k;d.classList.toggle('active',s);d.setAttribute('aria-pressed',s)});
    if(oyna&&!matchMedia('(prefers-reduced-motion: reduce)').matches)basla();else ciz()}
  function ciz(){
    kay.value=t;oynat.textContent=zamanlayici?'Duraklat':t>=ADIM?'Yeniden oynat':t?'Devam et':'Başlat';
    const g=yol.slice(0,t+1),m={a:yol[0],y:Math.max(...g),d:Math.min(...g),k:yol[t]},o=olc(m),dk=600+Math.round(480*t/ADIM);
    const saat=`${String(Math.floor(dk/60)).padStart(2,'0')}:${String(dk%60).padStart(2,'0')}`;
    kay.setAttribute('aria-valuetext',saat);
    const W=640,H=260,yF=v=>16+(H-40)*(114-v)/28,x=i=>10+430*i/ADIM,cx=545,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Solda gün içi fiyat, sağda oluşan mum'});
    s.append(sv('line',{x1:10,x2:W-70,y1:yF(m.a),y2:yF(m.a),stroke:'var(--border-strong)','stroke-dasharray':'4 4'}),
      sv('path',{d:g.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+yF(v).toFixed(1)).join(''),fill:'none',stroke:'var(--accent)','stroke-width':2}),
      sv('circle',{cx:x(t),cy:yF(m.k),r:4.5,fill:'var(--accent)'}),
      sv('line',{x1:x(t),x2:cx-26,y1:yF(m.k),y2:yF(m.k),stroke:'var(--accent)','stroke-dasharray':'2 4',opacity:.6}),
      mumSekli(m,cx,40,yF),sv('text',{x:10,y:H-6},'Gün içi fiyat · '+saat),sv('text',{x:cx,y:H-6,'text-anchor':'middle'},'Oluşan mum'));
    // Etiketler üst üste binmesin diye yalnızca yeterince uzak olanlar yazılır
    const yer=[];for(const [v,a] of [[m.k,t>=ADIM?'Kapanış':'Şu an'],[m.a,'Açılış'],[m.y,'En yüksek'],[m.d,'En düşük']]){const y=yF(v)+4;if(yer.every(q=>Math.abs(q-y)>13)){yer.push(y);s.append(sv('text',{x:cx+27,y},a))}}
    tuval.replaceChildren(s);
    deger.textContent=`Açılış ${sayi(m.a,1)} · En yüksek ${sayi(m.y,1)} · En düşük ${sayi(m.d,1)} · ${t>=ADIM?'Kapanış':'Şu an'} ${sayi(m.k,1)}`;
    const y=t===0?'Gün açıldı. Mum şimdilik tek bir çizgi.':t>=ADIM?'Gün kapandı. '+kapanisYorumu(m)
      :m.k-m.d<.6&&o.boy>1.5?'Fiyat günün dibinde. Satıcılar bastırıyor.'
      :m.y-m.k<.6&&o.boy>1.5?'Fiyat günün zirvesinde. Alıcılar bastırıyor.'
      :o.alt>2&&o.alt>=o.ust?'Fiyat dipten uzaklaştı. Geride bıraktığı iz alt fitil oldu.'
      :o.ust>2?'Fiyat zirveden geri çekildi. Geride bıraktığı iz üst fitil oldu.':'Açılış ile şimdiki fiyatın arası gövdeyi oluşturuyor.';
    if(anlat.textContent!==y)anlat.textContent=y;
  }
  govde.replaceChildren(el('div',{class:'card'},el('h2',{style:'margin-top:0'},'Bir mum nasıl oluşur?'),
    el('p',{},'Soldaki çizgi fiyatın gün içindeki yolu, sağdaki ise aynı anda oluşan mum. Bir gün seç ve izle; istediğin saate sürükleyerek de dönebilirsin.'),
    el('div',{class:'araclar'},dg),tuval,anlat,deger,el('div',{class:'araclar'},oynat,kay),
    el('p',{class:'muted small'},'Fiyatlar örnektir. Mum yalnızca dört sayıyı saklar: açılış, en yüksek, en düşük, kapanış. Fiyatın o noktalara hangi sırayla uğradığını göstermez.')));
  sec('cekic',false);
}

/* ---------- 2. Dersler ---------- */
const DUS=[[120,121,114,115],[115,116,109,110],[110,111,104,105]],YUK=[[90,96,89,95],[95,101,94,100],[100,106,99,105]],YAT=[[100,103,99,102],[102,103,98,99],[99,102,98,101]];
const CK=t=>[t,t+2.5,t-9,t+2],YL=t=>[t,t+9,t-2.5,t-2];
const DERS=[
 {ad:'Tek mum',giris:'Bir mum bir günün özetidir. Gövde açılış ile kapanışın arasıdır. Fitiller, fiyatın gün içinde gidip kalamadığı yerlerdir.',
  ornek:[['Büyük yeşil gövde','Alıcılar günün büyük bölümünde üstündü.',[[100,113,99,112]]],['Doji','Açılış ve kapanış neredeyse aynı. Kimse üstün gelemedi.',[[100,107,93,100.4]]],['Uzun alt fitil','Fiyat düştü ama alıcılar geri taşıdı.',[CK(105)]],['Uzun üst fitil','Fiyat yükseldi ama orada tutunamadı.',[YL(97)]]],
  kural:'Önce gövdeye bak: kim kazandı? Sonra fitile bak: kim denedi ama başaramadı?',
  soru:[{m:'Bu mum ne anlatıyor?',r:[[104,106.5,94,106]],s:['Fiyat yükseldi ama tutunamadı','Fiyat düştü ama kapanışa kadar toparlandı','Gün boyu hiç hareket olmadı'],c:1,a:'Alt fitil uzun: fiyat aşağı indi, sonra geri geldi. Kapanış açılışın da biraz üstünde.'},
   {m:'Yeşil mum neyi kesin olarak söyler?',r:[[100,109,97,107]],s:['Kapanış, açılıştan yüksek','Kapanış, dünkü kapanıştan yüksek','Fiyat yarın yükselecek'],c:0,a:'Renk yalnızca aynı günün açılışı ile kapanışını karşılaştırır. Fiyat düşük açılıp biraz toparlandıysa, yeşil mum dünkü kapanışın altında bile olabilir.'}]},
 {ad:'İkili mumlar',giris:'Bazen anlam tek mumda değil, iki mumun ilişkisindedir. Yutan formasyonda ikinci gövde, ilk gövdeyi tamamen içine alır.',
  ornek:[['Yutan Boğa','Düşüşün ardından yeşil gövde, önceki kırmızı gövdeyi yutar.',[...DUS.slice(1),[104,112,103,111.5]],2],['Yutan Ayı','Yükselişin ardından kırmızı gövde, önceki yeşil gövdeyi yutar.',[...YUK.slice(1),[106,107,98,98.5]],2]],
  kural:'Yutan formasyonda fitillere değil gövdelere bak: ikinci gövde ilkini hem üstten hem alttan aşmalı.',
  soru:[{m:'Son mum için hangisi doğru?',r:[...DUS.slice(1),[105,110,104.5,109]],v:2,s:['Yutan Boğa','Yutan Ayı','Yutan formasyon değil'],c:2,a:'Yeşil gövde önceki kırmızı gövdenin içinde kalıyor: 109’da kapandı, önceki mum 110’da açılmıştı. Tamamen aşmadı.'},
   {m:'Son iki mum hangi formasyon?',r:[...YUK.slice(1),[105.5,107,98,99]],v:2,s:['Yutan Ayı','Çekiç','Yutan Boğa'],c:0,a:'Yükselişin ardından gelen kırmızı gövde, önceki yeşil gövdeyi tamamen içine alıyor.'}]},
 {ad:'Mumun yeri',giris:'Aynı şekil farklı yerde farklı anlama gelir. Aşağıdaki üç grafikte son mumun şekli aynı, değişen yalnızca öncesi.',
  ornek:[['Düşüşün ardından: Çekiç','Satıcılar bir kez daha denedi ama günü alıcılar kapattı. Dönüş ihtimali için izlenir.',[...DUS,CK(103)],3],['Yükselişin ardından: Asılı Adam','Gün içinde sert satış geldi. Yükselişin yorulduğuna dair bir uyarı olabilir.',[...YUK,CK(106)],3],['Yatay grafikte: Zayıf işaret','Dönecek bir trend yok. Şekil tek başına pek bir şey söylemez.',[...YAT,CK(100)],3]],
  kural:'Şekli gördüğünde ilk sorun şu olsun: Bu mum neyin ardından geldi?',
  soru:[{m:'İşaretli mumun adı ne?',r:[...YUK,CK(107)],v:3,s:['Çekiç','Asılı Adam','Doji'],c:1,a:'Şekli çekice benziyor ama yükselişin ardından geldi. Bu yerde adı asılı adamdır.'},
   {m:'Kayan yıldızın anlamlı olması için öncesinde ne olmalı?',r:[...YUK,YL(108)],v:3,s:['Düşüş','Yatay seyir','Yükseliş'],c:2,a:'Kayan yıldız, yükselişin zirvede reddedildiğini anlatır. Öncesinde yükseliş yoksa bu hikâye de olmaz.'}]},
 {ad:'Teyit',giris:'Formasyon bir soru sorar, cevabı sonraki günler verir. Teyit için iki şeye bakılır: ertesi günün yönü ve işlem hacmi.',
  ornek:[['Teyit geldi','Çekiçten sonraki mum yeşil ve çekicin üstünde kapandı.',[...DUS,CK(103),[105.5,112,105,111]],3],['Teyit gelmedi','Ertesi gün fiyat çekicin dibinin altında kapandı. Formasyon boşa çıktı.',[...DUS,CK(103),[103,104,91,92]],3]],
  kural:'Teyit beklemek daha geç, dolayısıyla daha farklı bir fiyattan karar vermek demektir. Karşılığında bazı yanlış işaretlerden korur, ama hepsinden değil.',
  soru:[{m:'Çekiçten sonraki gün böyle kapandı. En doğru yorum hangisi?',r:[...DUS,CK(103),[104,105,90,91]],v:3,s:['Çekiç teyit edildi','Teyit gelmedi, dönüş fikri zayıfladı','Fiyat yarın kesin yükselir'],c:1,a:'Fiyat çekicin en düşüğünün de altında kapandı. Alıcıların savunduğu yer tutmadı.'},
   {m:'Hangi durumda çekiç daha dikkat çekici olur?',s:['Hacim 20 günlük ortalamanın çok altındaysa','Hacim ortalamanın belirgin üstündeyse','Hacmin önemi yoktur'],c:1,a:'Yüksek hacim, dönüş hareketine çok işlemin katıldığını gösterir. Yine de garanti değildir.'}]},
];
let dersNo=0;
function dersler(govde){
  const D=DERS[dersNo],bitti=kayit.ders.includes(dersNo);let dogru=0,cevap=0;
  const durum=el('p',{'aria-live':'polite'});
  const sorular=D.soru.map((q,qi)=>{
    const son=el('p',{'aria-live':'polite'}),alan=el('div',{class:'secenek'},q.s.map((x,i)=>el('button',{onclick:e=>{
      if(alan.dataset.bitti)return;alan.dataset.bitti='1';e.currentTarget.setAttribute('aria-pressed','true');cevap++;if(i===q.c)dogru++;
      [...alan.children].forEach((b,j)=>{b.disabled=true;if(j===q.c)b.classList.add('dogru');else if(j===i)b.classList.add('yanlis')});
      son.textContent=(i===q.c?'✓ Doğru. ':'✗ Tam değil. ')+q.a;
      if(cevap===D.soru.length){if(dogru===cevap){if(!kayit.ders.includes(dersNo)){kayit.ders.push(dersNo);kaydet()}durum.textContent='Ders tamamlandı.';nav.children[dersNo].textContent=etiket(dersNo)}
        else durum.replaceChildren('Bir kez daha dene. ',el('button',{onclick:()=>dersler(govde)},'Soruları tekrarla'))}
    }},x)));
    return el('div',{class:'card'},el('h3',{},`${qi+1}. ${q.m}`),q.r?resim(q.r,'Soru grafiği',q.v):null,alan,son)});
  const etiket=i=>`${kayit.ders.includes(i)?'✓ ':''}${i+1}. ${DERS[i].ad}`;
  const git=i=>{dersNo=i;dersler(govde);govde.scrollIntoView({block:'start'})};
  const nav=el('div',{class:'araclar'},DERS.map((_,i)=>el('button',{'aria-pressed':String(i===dersNo),onclick:()=>git(i)},etiket(i))));
  if(bitti)durum.textContent='Bu dersi daha önce tamamladın.';
  govde.replaceChildren(nav,el('h2',{},D.ad),el('p',{},D.giris),
    el('div',{class:'dersler'},D.ornek.map(([a,m,r,v])=>el('div',{class:'card ders'},resim(r,a,v),el('h3',{},a),el('p',{},m)))),
    el('p',{class:'mum-kural'},el('strong',{},'Aklında kalsın: '),D.kural),
    el('h2',{},'Kendini dene'),el('div',{class:'dersler'},sorular),durum,
    dersNo<DERS.length-1?el('button',{class:'btn-primary',onclick:()=>git(dersNo+1)},'Sonraki ders'):el('button',{class:'btn-primary',onclick:()=>bolumAc('av')},'Formasyon avına geç'));
}

/* ---------- 3. Formasyon avı ---------- */
const HISSE=[['THYAO','Türk Hava Yolları'],['GARAN','Garanti BBVA'],['ASELS','Aselsan'],['BIMAS','BİM'],['TUPRS','Tüpraş'],['EREGL','Erdemir'],['KCHOL','Koç Holding'],['SISE','Şişecam'],['AKBNK','Akbank'],['FROTO','Ford Otosan']];
const SONRA=5,HAK=3,gecmis=new Map();
async function gunler(kod){
  if(!gecmis.has(kod)){const d=await veri(kod+'.IS');gecmis.set(kod,(d.seansAcik?d.gunler.slice(0,-1):d.gunler).filter(m=>m.y>m.d))}
  return gecmis.get(kod);
}
const karistir=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* Kesit: hedefin öncesinde en az 8 mum görünür; sonrasında cevap için 5 gün kalır */
function soruBul(G,tip,n){
  const uy=[];for(let i=9;i<G.length-SONRA;i++)if(uyar(G,i,tip))uy.push(i);
  if(!uy.length)return null;
  const h=uy[Math.floor(Math.random()*uy.length)],yer=8+Math.floor(Math.random()*(n-9)),bas=Math.max(0,Math.min(h-yer,G.length-SONRA-n));
  return {h,bas};
}
let sonTip=null;
async function av(govde){
  const skor=el('p',{class:'muted small'}),kutu=el('div'),yazSkor=()=>{skor.textContent=`İlk denemede bulduğun: ${kayit.avD}/${kayit.av}`};
  govde.replaceChildren(el('p',{},'Grafikler gerçek BIST hisselerinden, son iki yıldan. Hissenin adı cevaptan sonra görünür.'),skor,kutu);yazSkor();
  async function yeni(){
    kutu.replaceChildren(el('p',{class:'bekle'},'Grafik geliyor…'));
    const n=kutu.clientWidth<560?20:32;let q=null,hata=null;
    dis:for(const tip of karistir(Object.keys(FORM)).sort((a,b)=>(a===sonTip)-(b===sonTip)))for(const [kod,ad] of karistir(HISSE)){
      try{const G=await gunler(kod),s=soruBul(G,tip,n);if(s){q={...s,G,tip,kod,ad,n};break dis}}catch(h){hata=h;break dis}}
    if(!kutu.isConnected)return;
    if(!q){kutu.replaceChildren(hataKarti(hata?.message??'Uygun grafik bulunamadı.',yeni));return}
    sonTip=q.tip;soruCiz(q);
  }
  function soruCiz({G,h,bas,tip,kod,ad,n}){
    const F=FORM[tip];let deneme=0,bitti=false,imlec=null,secili=null,bulunan=[];
    const ipucu=el('p',{class:'muted small',hidden:true},F.ipucu),oku=el('p',{class:'muted small tabular av-oku'},'Bir mumun üstüne gel, dört fiyatını gör. Bulduğunda tıkla.');
    const sonuc=el('div',{'aria-live':'polite'}),cizim=el('div',{class:'av-cizim',tabindex:'0',role:'group','aria-label':'Mum grafiği. Ok tuşlarıyla gez, Enter ile seç.'});
    const bilgi=i=>{const m=G[i];return `${bas+n>i?i-bas+1+'. mum · ':''}${m.k>=m.a?'Yeşil':'Kırmızı'} · Açılış ${sayi(m.a)} · En yüksek ${sayi(m.y)} · En düşük ${sayi(m.d)} · Kapanış ${sayi(m.k)}`};
    function ciz(){
      const W=Math.max(280,cizim.clientWidth),H=320,N=n+(bitti?SONRA:0),L=G.slice(bas,bas+N),yF=olcek(L,26,H-26),ad2=(W-58)/N,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,height:H,'aria-hidden':'true'});
      const mx=Math.max(...L.map(m=>m.y)),mn=Math.min(...L.map(m=>m.d));
      for(let k=0;k<4;k++){const v=mn+(mx-mn)*k/3;s.append(sv('line',{x1:0,x2:W-54,y1:yF(v),y2:yF(v),stroke:'var(--border)'}),sv('text',{x:W-50,y:yF(v)+4},sayi(v,v>=1000?0:1)))}
      if(bitti)s.append(sv('rect',{x:ad2*n,y:0,width:ad2*SONRA,height:H,fill:'var(--text)',opacity:.05}),sv('text',{x:ad2*(n+SONRA/2),y:H-6,'text-anchor':'middle'},'Sonrası'));
      L.forEach((m,j)=>{const i=bas+j,x=ad2*(j+.5);
        const isaret=bulunan.includes(i)?'var(--bull)':i===secili?'var(--bear)':i===imlec?'var(--accent)':null;
        if(isaret)s.append(sv('rect',{x:ad2*j,y:2,width:ad2,height:H-24,rx:4,fill:isaret,opacity:.2}));
        if(bulunan.includes(i))s.append(sv('text',{x,y:14,'text-anchor':'middle',class:'av-ok'},'▼'));
        s.append(mumSekli(m,x,ad2*.62,yF))});
      cizim.replaceChildren(s);
    }
    const bul=e=>{const r=cizim.getBoundingClientRect(),N=n+(bitti?SONRA:0),j=Math.floor((e.clientX-r.left)/((r.width-58)/N));return j>=0&&j<N?bas+j:null};
    cizim.addEventListener('pointermove',e=>{const i=bul(e);if(i===imlec)return;imlec=i;if(i!=null)oku.textContent=bilgi(i);ciz()});
    cizim.addEventListener('pointerleave',()=>{imlec=null;ciz()});
    cizim.addEventListener('click',e=>{const i=bul(e);if(i!=null)sec(i)});
    cizim.addEventListener('keydown',e=>{const y={ArrowRight:1,ArrowLeft:-1}[e.key];
      if(y){e.preventDefault();imlec=Math.max(bas,Math.min(bas+n-1+(bitti?SONRA:0),(imlec??bas-1)+y));oku.textContent=bilgi(imlec);ciz()}
      else if((e.key==='Enter'||e.key===' ')&&imlec!=null){e.preventDefault();sec(imlec)}});
    const liste=i=>el('ul',{class:'av-liste'},F.kural(G,i).map(([ok,m])=>el('li',{class:ok?'ok-yukari':'ok-asagi'},el('span',{'aria-hidden':'true'},ok?'✓ ':'✗ '),el('span',{class:'av-madde'},(ok?'Uyuyor. ':'Uymuyor. ')+m))));
    function sec(i){
      if(bitti||i>=bas+n)return;deneme++;const ok=uyar(G,i,tip);secili=ok?null:i;
      if(ok){bitir(i,`✓ Buldun${deneme>1?` (${deneme}. deneme)`:''}. Bu bir ${F.ad}.`,deneme===1);return}
      if(deneme>=HAK){bitir(h,`✗ Üç deneme bitti. İşaretli mum ${F.ad} idi.`,false);return}
      ciz();sonuc.replaceChildren(el('h3',{},`${i-bas+1}. mum değil. ${HAK-deneme} hakkın kaldı.`),liste(i));
    }
    function bitir(i,mesaj,ilk){
      bitti=true;secili=null;imlec=null;kayit.av++;if(ilk)kayit.avD++;kaydet();yazSkor();
      for(let k=bas;k<bas+n;k++)if(k>=9&&uyar(G,k,tip))bulunan.push(k);
      const m=G[i],e=G[i+1],f=(G[i+SONRA].k/m.k-1)*100,fe=(e.k/m.k-1)*100,on=G.slice(Math.max(0,i-20),i).map(x=>x.h).filter(x=>x>0),ho=on.length?on.reduce((a,b)=>a+b,0)/on.length:0;
      const art=x=>(x>0?'+':'')+yuzde(x,1),bek=F.yon,teyit=bek?(fe*bek>0?`Ertesi gün ${art(fe)}: beklenen yönde, teyit yönünde bir işaret.`:`Ertesi gün ${art(fe)}: beklenen yönde değil, teyit gelmedi.`):`Ertesi gün ${art(fe)}. Doji yön söylemez, yalnızca kararsızlık gösterir.`;
      ciz();dg.replaceChildren(el('button',{class:'btn-primary',onclick:yeni},'Sonraki grafik'));
      sonuc.replaceChildren(el('h3',{},mesaj),liste(i),
        el('p',{},el('strong',{},'Sonra ne oldu? '),`${ad} (${kod}), ${tarihYaz(m.tarih)}. ${teyit} ${SONRA} işlem günü sonra ${art(f)}.`,ho&&m.h?` O günkü hacim, önceki 20 günün ortalamasının ${sayi(m.h/ho,1)} katıydı.`:''),
        bulunan.length>1?el('p',{class:'muted small'},`Bu grafikte ${bulunan.length} tane vardı, hepsi işaretlendi.`):'',
        el('p',{class:'muted small'},'Tek bir örnek, formasyonun işe yaradığını da yaramadığını da kanıtlamaz.'));
    }
    const dg=el('div',{class:'araclar'},el('button',{onclick:()=>{ipucu.hidden=!ipucu.hidden}},'İpucu'),el('button',{onclick:()=>{if(!bitti)bitir(h,`İşaretli mum ${F.ad}.`,false)}},'Cevabı göster'));
    kutu.replaceChildren(el('div',{class:'card'},el('h2',{style:'margin-top:0'},`Bu grafikte ${F.ad} mumunu bul`),ipucu,cizim,oku,sonuc,dg));
    ciz();new ResizeObserver((_,g)=>{if(!cizim.isConnected)g.disconnect();else if(cizim.clientWidth)ciz()}).observe(cizim);
  }
  yeni();
}

/* ---------- sekme ---------- */
const BOLUM={canli:['1. Canlı mum',canli],ders:['2. Dersler',dersler],av:['3. Formasyon avı',av]};
let bolumAc=()=>{};
window.BorsaMum={acildi:false,ac(){
  if(this.acildi)return;this.acildi=true;
  const kok=document.getElementById('tab-candles'),govde=el('div',{class:'mum-govde'}),dg=Object.entries(BOLUM).map(([k,[a]])=>el('button',{class:'filter-btn',onclick:()=>bolumAc(k)},a));
  bolumAc=k=>{dur();dg.forEach((d,i)=>{const s=Object.keys(BOLUM)[i]===k;d.classList.toggle('active',s);d.setAttribute('aria-pressed',s)});govde.replaceChildren();BOLUM[k][1](govde)};
  kok.replaceChildren(baslik('Mum Okulu','Önce mumun nasıl oluştuğunu izle, sonra kısa dersleri bitir, en sonda gerçek grafiklerde formasyon ara.'),el('div',{class:'filter-bar'},dg),govde,
    el('p',{class:'muted small',style:'margin-top:18px'},'Formasyonların herkesin kabul ettiği tek bir tanımı yoktur. Buradaki av, piyasa grafiğindeki işaretlerden daha sıkı kurallar kullanır; ikisi her zaman aynı mumu göstermez.'));
  bolumAc('canli');
}};
window.BorsaMum.test={FORM,uyar,soruBul,HISSE,gunler}; // kuralları dışarıdan denetlemek için
})();
