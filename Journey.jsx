function Arrows({points,moving}){
 const path='M'+points.map(p=>p.join(' ')).join(' L')
 const total=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0)
 const count=Math.max(2,Math.round(total/44)),time=Math.max(1.8,total/58)
 const last=points.at(-1)
 return <g pointerEvents="none" className="routeArrows">
 <path d={path} fill="none" stroke="white" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round"/>
 <path d={path} fill="none" stroke="#2055d4" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round"/>
 {moving?Array.from({length:count},(_,i)=><path key={i} d="M-4 -5 L2 0 L-4 5" stroke="white" strokeWidth="3" fill="none"><animateMotion path={path} rotate="auto" dur={time+'s'} begin={-i*time/count+'s'} repeatCount="indefinite"/></path>):points.slice(1).map(([x,y],i)=>{
 const [a,b]=points[i]
 return <path key={i} d="M-5 -5 L2 0 L-5 5" fill="none" stroke="white" strokeWidth="3" transform={'translate('+(a+x)/2+','+(b+y)/2+') rotate('+Math.atan2(y-b,x-a)*180/Math.PI+')'}/>
 })}
 <circle cx={points[0][0]} cy={points[0][1]} r="10" fill="#194aca" stroke="white" strokeWidth="3"/>
 <circle cx={last[0]} cy={last[1]} r="8" fill="#be1e36" stroke="white" strokeWidth="3"/>
 </g>
}
function Journey({floor,origin,setOrigin,goal,moving,toggle,right,building}){
 const [hi,H]=S(document.documentElement.lang==='hi')
 const tr=(a,b)=>hi?b:a
 const stairs=origin==='stairs',lobby=origin==='lobby',ground=floor==='Ground'
 const level=tr(floor+' floor',({Ground:'भूतल',Basement:'बेसमेंट',First:'पहली मंज़िल',Second:'दूसरी मंज़िल',Third:'तीसरी मंज़िल',Fourth:'चौथी मंज़िल',Fifth:'पाँचवीं मंज़िल'})[floor]||floor)
 const turn=right?tr('right','दाएँ'):tr('left','बाएँ')
 const lift=tr('Lift A','लिफ्ट A')
 const start=stairs?tr('stairs','सीढ़ियों'):lift
 return <div className="journey">
 <div className="jbar"><strong>{tr('Route preview','रास्ते का डेमो')}</strong><button onClick={()=>H(!hi)}>{hi?'English':'हिन्दी'}</button></div>
 <p>{tr('Simulation only. No indoor GPS. Select your starting point and confirm the real route at reception.','यह केवल डेमो है। इनडोर GPS उपलब्ध नहीं है। सही रास्ता रिसेप्शन से पूछें।')}</p>
 <label>{tr('Starting landmark','शुरुआत की जगह')} <select id="landmark" value={origin} onChange={e=>setOrigin(e.target.value)}>
 <option value="lobby">{tr('Reception · Ground floor','रिसेप्शन · भूतल')}</option>
 <option value="lift">{lift} · {level}</option>
 <option value="stairs">{tr('Stairs','सीढ़ियाँ')} · {level}</option>
 </select></label>
 {lobby&&<div className="lobby">
 <svg viewBox="0 0 600 120" aria-label="Reception to lift simulation">
 <rect x="8" y="4" width="584" height="110" rx="15" fill="#deebe8"/>
 <path d="M95 52H530M375 52V99" stroke="#fff" strokeWidth="34" fill="none"/>
 <rect x="19" y="23" width="97" height="60" rx="8" fill="#164958"/>
 <text x="67" y="59" textAnchor="middle" fill="white" fontSize="18">{lift}</text>
 <text x="394" y="102" fontSize="17" fill="#123f4c">{tr('Reception','रिसेप्शन')}</text>
 <Arrows moving={moving} points={[[375,96],[375,52],[120,52]]}/>
 </svg></div>}
 <ol aria-live="polite">
 {lobby&&<li>{tr('From reception, go straight and turn left at the junction for Lift A.','रिसेप्शन से सीधे चलें और मोड़ पर लिफ्ट A के लिए बाएँ मुड़ें।')}</li>}
 {lobby&&!ground&&<li>{tr('Take Lift A '+(floor==='Basement'?'down':'up')+' to the '+level+'.','लिफ्ट A से '+level+' पर जाएँ।')}</li>}
 {lobby&&ground&&<li>{tr('Stay on the ground floor. No lift ride needed.','भूतल पर ही रहें। लिफ्ट लेने की ज़रूरत नहीं है।')}</li>}
 <li>{tr('On the '+level+', face the corridor from the '+start+'. Walk straight, then turn '+turn+' into ',level+' पर '+start+' से गलियारे की ओर सीधे चलें, फिर '+turn+' मुड़ें। ')}<b>{goal}</b></li>
 </ol>
 <button className="movement" onClick={toggle}>{moving?tr('Pause arrows','तीर रोकें'):tr('Animate arrows','तीर चलाएँ')}</button>
 </div>
}
