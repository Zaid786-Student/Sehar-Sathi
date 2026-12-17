const spots=[
 ['Main gate','मुख्य द्वार',0,4,'hospital entrance'],
 ['OPD','ओपीडी',-3,-1,'outpatient department'],
 ['Pathology','पैथोलॉजी',0,-1,'pathology laboratory'],
 ['Radiology','रेडियोलॉजी',3,-1,'radiology centre'],
 ['Pharmacy','दवा की दुकान',3,1,'pharmacy'],
 ['Dental','दंत विभाग',-3,1,'dental clinic'],
 ['Help desk','सहायता केंद्र',0,1,'hospital help desk']
]
const terms=[
 [/\bcbc\b|complete blood count|सीबीसी/i,'CBC','पूर्ण रक्त गणना',2],
 [/x[ -]?ray|एक्स.?रे/i,'X-ray','एक्स-रे',3],
 [/\bmri\b|एमआरआई/i,'MRI','एमआरआई',3],
 [/\bct scan\b|सीटी स्कैन/i,'CT scan','सीटी स्कैन',3],
 [/\b(tab(let)?s?|caps?(ule)?s?|pharmacy|medicin(es|e)|syrup|mg|rx)\b|दवा|गोली/i,'Medicine reference','दवा का उल्लेख',4],
 [/dental|dentist|दंत/i,'Dental','दंत चिकित्सा',5],
 [/follow[ -]?up|opd|ओपीडी/i,'OPD / follow-up','ओपीडी या अगली मुलाकात',1],
 [/help desk|सहायता/i,'Help desk','सहायता केंद्र',6]
]
function App(){
 const [hi,H]=S(false),[text,V]=S(''),[busy,B]=S(false),[msg,M]=S(''),[a,A]=S(0),[b,D]=S(4),[ready,R]=S(false),[preview,P]=S(''),[code,K]=S(''),[qr,Q]=S(''),[voice,W]=S(''),[target,U]=S(''),[exam,setExam]=S(null)
 const t=(en,h)=>hi?h:en
 const name=i=>spots[i][+hi]
 const matches=terms.filter(([re])=>re.test(text))
 const file=Ref(),cam=Ref(),map=Ref()
 function stop(){window.speechSynthesis?.cancel();W('')}
 function say(line,lang=hi){
 stop()
 if(!window.speechSynthesis)return W(t('Voice unavailable','आवाज़ उपलब्ध नहीं है'))
 const u=new SpeechSynthesisUtterance(line)
 u.lang=lang?'hi-IN':'en-IN';u.rate=.87
 const local=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith(lang?'hi':'en'))
 if(local)u.voice=local
 u.onerror=()=>W(t('Check your device speech settings.','आवाज़ की सेटिंग जाँचें।'))
 speechSynthesis.speak(u)
 }
 function change(v){stop();R(false);V(v)}
 async function scan(f){
 if(!f||!confirm(t("Send this image to Groq for transcription? Use a sample without personal details.","इस फ़ोटो को पढ़ने के लिए Groq को भेजें? निजी जानकारी वाली फ़ोटो न भेजें।")))return
 if(!f)return
 B(true);change('');P('');M(t('Reading with Groq…','Groq से पढ़ रहे हैं…'))
 try{
 if(f.size>16000000)throw Error()
 const pic=await createImageBitmap(f),canvas=document.createElement('canvas')
 const r=Math.min(1,2400/Math.max(pic.width,pic.height))
 canvas.width=pic.width*r;canvas.height=pic.height*r
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 P(canvas.toDataURL('image/jpeg',.9))
 const body=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.9))
 const res=await fetch('/scan',{method:'POST',body})
 if(!res.ok)throw Error()
 const lines=(await res.text()).trim()
 V(lines);M(lines?t('Check every line against the image.','हर पंक्ति मूल फ़ोटो से मिलाएँ।'):t('No readable text. Type below.','पाठ नहीं मिला। नीचे लिखें।'))
 }catch{M(t('Scan unavailable. Use a clear image under 16 MB or type below.','स्कैन नहीं हुआ। छोटी साफ़ फ़ोटो चुनें या नीचे लिखें।'))}finally{B(false)}
 }
 function locate(v){
 const m=/^(?:SS-DEMO-)?([0-6])$/i.exec(v.trim())
 if(!m)return Q(t('Use a demo marker 0–6.','० से ६ तक का कोड डालें।'))
 A(+m[1]);K('');Q(t('Start updated','शुरुआत बदली')+' · '+name(+m[1]))
 }
 async function readQR(f){
 if(!f)return
 try{const detector=new BarcodeDetector({formats:['qr_code']});const [item]=await detector.detect(f);locate(item.rawValue)}
 catch{Q(t('Enter the number printed under the QR.','QR के नीचे का नंबर लिखें।'))}
 }
 const dest=target.trim()||spots[b][4]+' near me'
 E(()=>{document.querySelector('#rx-text').value=ready?text:'';document.querySelector('#rx-result').textContent=''},[ready,text])
 E(()=>{const sync=()=>H(document.documentElement.lang==='hi');sync();const observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});return()=>observer.disconnect()},[])
 return <div className="rxplus"><button onClick={()=>{stop();H(!hi)}}>{hi?'English':'हिन्दी'}</button><div className="grid"><section><h2><b>1</b>{t('Read prescription','पर्चा पढ़ें')}</h2>
 <div className="row"><button className="primary" disabled={busy} onClick={()=>cam.current.click()}>{t('Take photo','फ़ोटो लें')}</button><button disabled={busy} onClick={()=>file.current.click()}>{t('Upload image','फ़ोटो चुनें')}</button>
 <button disabled={busy} onClick={async()=>scan(await (await fetch('sample.jpg')).blob())}>{t('Try sample','नमूना देखें')}</button></div>
 {[file,cam].map((ref,i)=><input key={i} hidden ref={ref} type="file" accept="image/*" capture={i?'environment':undefined} onChange={e=>{scan(e.target.files[0]);e.target.value=''}}/>)}
 <p>{t('Scans send your image to Groq. Use a demo image or type below. Check every line before use.','स्कैन के लिए फ़ोटो Groq को भेजी जाएगी। नमूना चुनें या नीचे लिखें। हर पंक्ति जाँचें।')}</p>
 {preview&&<details><summary>{t('View original image','मूल फ़ोटो देखें')}</summary><img src={preview} width="100%"/></details>}
 <p role="status">{msg}</p>
 <textarea aria-label="Prescription" disabled={busy} value={text} placeholder={t('Or type prescription text here…','या पर्चे की जानकारी यहाँ लिखें…')} onChange={e=>change(e.target.value)}/>
 <div className="row"><button disabled={busy} onClick={()=>{change('');P('');M('')}}>{t('Clear scan','मिटाएँ')}</button>
 <button disabled={!text.trim()} onClick={()=>R(true)} className="primary">{t('I checked the text','मैंने जाँच लिया')}</button></div>
 {ready&&<div><p>{t('Read-back uses your device voice. Only play checked text.','आवाज़ आपके डिवाइस से आती है। केवल जाँचा हुआ पाठ सुनें।')}</p><button onClick={()=>say(text,/[\u0900-\u097F]/.test(text))}>{t('Listen to original','मूल पाठ सुनें')} ♫</button><button onClick={stop}>{t('Stop','रोकें')}</button></div>}
<hr/><h2><b>2</b>{t('Recognized services','पहचानी गई सेवाएँ')}</h2>
 <p>{t('Keywords only, including possible past or cancelled tests. Confirm orders and doses with your clinician.','केवल शब्दों का मिलान है। पुराने या रद्द टेस्ट भी दिख सकते हैं। जाँच और दवा की मात्रा डॉक्टर से पूछें।')}</p>
 {!ready?<p>{t('Review the text to unlock matches.','सेवाएँ देखने के लिए पाठ की जाँच करें।')}</p>:<>
 {!matches.length&&<p>{t('No known keywords. Select a destination manually.','मिलान नहीं मिला। जगह खुद चुनें।')}</p>}
 {matches.map(([re,en,h,i])=><article key={en}><strong>{en} · {h}</strong><p>{text.split('\n').filter(v=>re.test(v)).join(' • ')}</p><button onClick={()=>{D(i);setExam(en);U('');map.current.scrollIntoView({behavior:'smooth'})}}>{name(i)} ↗</button></article>)}
 {!!matches.length&&<button onClick={()=>say(matches.map(row=>row[hi?2:1]+'. '+name(row[3])).join('. '))}>{t('Listen to services','सेवाएँ सुनें')} ♫</button>}</>}
 </section><section ref={map}><h2><b>3</b>{t('Find your way','रास्ता खोजें')}</h2>
 <div className="warn">{t('Directory coverage varies. Confirm the exact location at the desk.','सही स्थान की पुष्टि अस्पताल में करें।')}</div>
 <div className="pair">{[a,b].map((v,i)=><label key={i}>{i?t('Destination','मंज़िल'):t('Starting point','शुरुआत')}<select value={v} onChange={e=>{if(i){D(+e.target.value);setExam(null);U('')}else A(+e.target.value)}}>{spots.map((_,j)=>i===1&&j===0?null:<option key={j} value={j}>{name(j)}</option>)}</select></label>)}</div>
 <button className="primary" onClick={()=>previewService(b,a,exam)}>{t('Open hospital guide','अस्पताल गाइड')} ↗</button><button onClick={()=>say(t('Selected destination: '+name(b),'चुनी हुई जगह '+name(b)))}>{t('Listen','सुनें')} ♫</button><button onClick={stop}>■</button>
 <p role="status">{voice}</p>
 <details><summary>{t('Set start with a QR marker','QR से शुरुआत चुनें')}</summary>
 <input type="file" accept="image/*" capture="environment" onChange={e=>{readQR(e.target.files[0]);e.target.value=''}}/>
 <div className="row"><input placeholder="SS-DEMO-1" value={code} onChange={e=>K(e.target.value)}/><button onClick={()=>locate(code)}>OK</button></div><p>{qr}</p><button onClick={()=>window.print()}>{t('Print demo markers','डेमो कोड प्रिंट करें')}</button></details>
 <hr/><h2>{t('Real-world directions','असली रास्ता')}</h2>
 <p>{t('Google Maps uses your location if permitted. Enter an exact place or choose a nearby result in Maps. No prescription is sent.','अनुमति मिलने पर Google Maps आपकी जगह इस्तेमाल करेगा। सही पता लिखें या पास की जगह चुनें। पर्चा नहीं भेजा जाएगा।')}</p>
 <input className="full" aria-label="Place" value={target} placeholder={dest} onChange={e=>U(e.target.value)}/>
 <div className="row"><a className="primary" href={'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination='+encodeURIComponent(dest)} target="_blank" rel="noreferrer">{t('Walking directions','पैदल रास्ता')} ↗</a><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(dest)} target="_blank" rel="noreferrer">{t('Find nearby','पास में खोजें')} ↗</a></div>
 </section></div><div className="print">{codes.map((rows,i)=><div key={i}><svg viewBox="-4 -4 29 29">{rows.map((line,y)=>line.map((black,x)=>black&&<rect key={x} x={x} y={y} width="1" height="1"/>))}</svg>{spots[i][0]} · SS-DEMO-{i}</div>)}</div></div>
}

const root=ReactDOM.createRoot(document.querySelector('#campus-root'))
let pending=null,version=0,start=0
function previewService(b,a,exam){
 if(!Storage.getProfile()?.selectedDetails){document.querySelector('li[data-tab="hospitals"] button').click();return}
 pending=(b===3&&['MRI','CT scan'].includes(exam))?'imaging':['gate','opd','lab','xray','pharmacy','dental','help'][b];start=a;version++
 document.querySelector('li[data-tab="checklist"] button').click()
}
window.openGuide=profile=>{
 const h=profile.selectedDetails
 root.render(h?<BuildingMap key={h.id+'-'+version} profile={profile} request={pending} start={pending?start:0}/>:null)
 pending=null
}
if(location.hash==='#checklist'&&Storage.getProfile())window.openGuide(Storage.getProfile())
ReactDOM.createRoot(document.querySelector('#reader-root')).render(<App/>)


