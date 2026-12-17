const {useState:S,useEffect:E,useRef:Ref}=React
const directory=fetch('/data/campuses.json').then(r=>r.json()).catch(()=>({}))
function intent(text){
 if(/emergency|bleeding|stroke|chest pain|breathless|accident/i.test(text))return null
 const pairs={sports:/sports medicine|sports injury/i,traumaopd:/trauma surgery opd/i,dental:/dental|dentist|tooth|teeth|daant|दांत|दाँत/i,heart:/cardiology|heart check/i,eye:/eye|ophthal/i,orthopaedics:/ortho|fracture|bone/i,child:/pediatr|child/i,neurology:/neurology/i,imaging:/\bmri|ct scan/i,ent:/\bent\b|ear pain/i,pharmacy:/pharmacy/i,lab:/pathology|cbc/i,urology:/urology|prostate/i,kidney:/nephrology|kidney/i,physio:/physiotherapy/i,endocrinology:/endocrinology/i,gastro:/gastroenterology/i,pulmonary:/pulmonary medicine/i,immunology:/immunology/i}
 const found=Object.keys(pairs).filter(k=>pairs[k].test(text))
 if(found.length)return found.length===1?found[0]:null
 const mapped=mapCareNeedToSpecialty(text)
 return mapped.matched?({'General Medicine':'medicine','General Surgery':'surgery','Gynecology & Obstetrics':'gyn',Oncology:'oncology',Dermatology:'skin',Dentistry:'dental',Cardiology:'heart',Ophthalmology:'eye',Orthopedics:'orthopaedics',Pediatrics:'child',Neurology:'neurology',ENT:'ent',Nephrology:'kidney',Urology:'urology'})[mapped.specialty]:null
}
function BuildingMap({profile,request}){
 const [data,load]=S(null)
 E(()=>{directory.then(load)},[])
 const h=profile.selectedDetails
 if(!data)return <p>Loading directory…</p>
 const site=data[h.id]
 if(site?.geo)return <LocalGuide key={h.id} site={site} reason={request?'Prescription selection':profile.careNeed} need={request||intent(profile.careNeed)}/>
 if(!site?.buildings?.length)return <div className="atlas"><small>MY HOSPITAL</small><h2>Indoor map unavailable</h2><p>Use Directions for the hospital entrance area. Ask reception for the correct building and room.</p>{h.phone&&<a className="btn btn-secondary" href={'tel:'+h.phone}>Call {h.phone}</a>}</div>
 return <Campus reason={request?"Prescription selection":profile.careNeed} site={site} need={request||intent(profile.careNeed)}/>
}
function Campus({site,need,reason}){
 const list=site.buildings,match=site.services?.[need],initial=Array.isArray(match)?match:[match]
 const recommendations=initial[2]===undefined?[]:[initial[2]].flat()
 const recommended=list.find(b=>b[0]===initial[0])
 const hit=recommended?.[6]?.[initial[1]]
 const single=recommendations.length===1?recommendations[0]:-1
 const [id,pick]=S(initial[0]),[focused,focus]=S(!!hit),[level,L]=S(initial[1]??-1),[unit,U]=S(single)
 const [angle,A]=S(-.22),[tilt,T]=S(.68),[zoom,Z]=S(1),drag=Ref(),moved=Ref(false)
 const chosen=list.find(b=>b[0]===id),floors=chosen?.[6]||[],current=floors[level]
 const info=site.info?.[id]
 const [inside,enter]=S(!!hit)
 const isDemo=current?.[3]==='demo'
 const matched=id===initial[0]&&level===initial[1]
 const targets=matched?recommendations:[]
 const source=current?.[3]==='eye'&&unit!==1?null:isDemo?null:(Array.isArray(current?.[2])?current[2][unit]:current?.[2])||site.source
 const previewTargets=targets.length?targets:unit>=0?[unit]:[]
 const model=Ref()
 function reveal(){requestAnimationFrame(()=>model.current?.querySelector(".cutaway")?.scrollIntoView({block:'center',behavior:'smooth'}))}
 E(()=>{if(hit)reveal()},[])
 function floorClick(j){L(j);U(id===initial[0]&&j===initial[1]?single:-1);enter(true);reveal()}
 function destination(){pick(initial[0]);L(initial[1]??-1);U(single);focus(true);enter(!!hit);Z(1);reveal()}
 const minX=Math.min(...list.map(b=>b[2]-b[4]/2)),maxX=Math.max(...list.map(b=>b[2]+b[4]/2))
 const minY=Math.min(...list.map(b=>b[3]-b[5]/2)),maxY=Math.max(...list.map(b=>b[3]+b[5]/2))
 const cx=(maxX+minX)/2,cy=(maxY+minY)/2,c=Math.cos(angle),s=Math.sin(angle)
 const width=maxX-minX,height=maxY-minY
 const scale=Math.min(680/(Math.abs(c)*width+Math.abs(s)*height),310/((Math.abs(s)*width+Math.abs(c)*height)*tilt),2.35)
 const [progress,P]=S(0),ref=Ref(0)
 E(()=>{
  const from=ref.current,start=performance.now();let frame
  function draw(t){const u=Math.min(1,(t-start)/480);ref.current=from+((focused?1:0)-from)*u*u*(3-2*u);P(ref.current);if(u<1)frame=requestAnimationFrame(draw)}
  frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame)
 },[focused])
 function select(b,open=true){enter(false);if(b[0]!==id){L(b[0]===initial[0]?initial[1]??-1:-1);U(b[0]===initial[0]?single:-1)}pick(b[0]);focus(open||!!b[6]?.length);Z(1)}
 function reset(){enter(false);focus(false);A(-.22);T(.68);Z(1)}
 const amount=chosen?progress:0
 const k=zoom*(scale+(chosen?Math.min(3,220/Math.max(chosen[4],chosen[5]))-scale:0)*amount)
 const depth=(x,y)=>s*x+c*y
 function project(x,y,z){
  x-=cx+((chosen?.[2]??cx)-cx)*amount;y-=cy+((chosen?.[3]??cy)-cy)*amount
  return [370+(c*x-s*y)*k,227+depth(x,y)*tilt*k-z]
 }
 const points=ps=>ps.map(p=>p.join(',')).join(' ')
 function drawBlock([code,title,x,y,w,d,levels]){
  const hot=id===code; if(hot&&levels)d*=1-amount*.78;const base=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,y+b*d/2])
  const count=levels?.length||1
  const step=Math.min(74,274/count),rise=hot?amount:0
  const zShift=(count-1)*step*rise/2
  return <g key={code} opacity={hot?1:1-amount*.93} pointerEvents={focused&&!hot?'none':'auto'} onClick={()=>{if(!moved.current)select(list.find(b=>b[0]===code))}}>
   {Array.from({length:count},(_,j)=>{
    const z=j*((1-rise)*8+rise*step)-zShift,h=levels?7+rise*6:Math.min(40,Math.max(8,w*k*.27))
    const top=base.map(p=>project(...p,z+h)),low=base.map(p=>project(...p,z))
    const marked=hot&&(level<0||j===level)
    return <g key={j} onClick={e=>{if(focused&&hot&&levels&&!moved.current){e.stopPropagation();floorClick(j)}}}>
    {base.map(([u,v],i)=>{const n=(i+1)%4,[a,b]=base[n]
     if(depth((u+a)/2-x,(v+b)/2-y)<=0)return null
     return <g key={i}><polygon points={points([low[i],low[n],top[n],top[i]])} fill={marked?i%2?'#952935':'#bb4145':i%2?'#37657a':'#6893a1'}/>
     {Math.hypot(top[i][0]-top[n][0],top[i][1]-top[n][1])>24&&<line x1={top[i][0]} y1={top[i][1]+h*.5} x2={top[n][0]} y2={top[n][1]+h*.5} stroke="#193b52" strokeWidth={Math.max(2,h*.38)} strokeDasharray="5 4"/>}</g>})}
    <polygon points={points(top)} stroke="white" strokeWidth="1.2" fill={marked?'#fc7766':'#a8ced5'}/>
    </g>
   })}
   {hot&&focused&&levels?.map(([name],j)=><g key={name} transform={'translate(370,'+(218+zShift-step*j)+')'} onClick={e=>{e.stopPropagation();if(!moved.current){floorClick(j)}}}><rect x="-83" y="-16" width="166" height="32" rx="9" fill={level===j?'#b72b36':'#123e4a'}/><text y="6" textAnchor="middle" fill="white" fontSize="17">{name}</text></g>)}
   <title>{code} · {title}</title>
  </g>
 }
 const [px,py]=chosen?project(chosen[2],chosen[3],chosen[6]?.length*8||Math.min(40,Math.max(8,chosen[4]*k*.27))):[0,0]
 const tx=Math.max(122,Math.min(618,px)),ty=Math.max(24,py-44)
 return <div className="atlas"><div className="atlasTop"><div><small>MY HOSPITAL  /  {list.length} {list.length===1?'BUILDING':'LOCATIONS'} INCLUDED</small><h2>{site.title}</h2></div><a href={site.source} target="_blank" rel="noreferrer">Official map or chart ↗</a></div>
 <p className="notice">{site.coverage}</p>
 <div className="matchCard"><strong>{reason}</strong>{recommended?<><div>{recommended[1]}{hit?' → '+hit[0]+' floor':''}{hit&&recommendations.length?' → '+recommendations.map(j=>hit[1][j]).join(' / '):''}</div>
 {hit?.[3]==='demo'?'Example floor and destination only. Ask reception for the real location.':hit?.[3]==='eye'?'Published floor · simulated room and route.':recommendations.length>1?'Both rooms match. Confirm the assigned room at the desk.':hit?'Red shows a directory match for your visit. Confirm it at reception.':'Building match only. Ask the desk for the patient floor and room.'}
 <button onClick={destination}>{hit?'Show my 3D route →':'View matched building →'}</button></>:<div>No specific room match. Confirm with the hospital before choosing a destination.</div>}</div>
 <div className="atlasChoices" style={{marginBottom:12}}><button onClick={reset}>All buildings</button>{list.filter(b=>[67,68,71].includes(b[0])).map(b=><button key={b[0]} data-hot={id===b[0]} onClick={()=>select(b)}>{b[1]}</button>)}</div>
 <label>Explore inside <select id="destination" value={id??''} onChange={e=>select(list.find(b=>String(b[0])===e.target.value),false)}><option disabled value="">Select a destination</option>{list.map(b=><option key={b[0]} value={b[0]}>{b[0]} · {b[1]}</option>)}</select></label>
 <div className="routebar" aria-live="polite">{chosen?<><em/>{id} · {chosen[1]}{current?' → '+current[0]:''}{current?.[1][unit]?' → '+current[1][unit]:''}</>:need?'No confirmed match for this service. Check with reception.':'Select a location to highlight it.'}</div>
 {focused&&info&&<p className="notice">{info[0]} <a target="_blank" rel="noreferrer" href={info[1]}>Source ↗</a></p>}
 {focused&&floors.length>0&&<div className="atlasChoices" style={{marginBottom:12}}><b>Floor</b>{floors.map(([name],j)=><button key={name} data-hot={level===j} onClick={()=>floorClick(j)}>{name}{floors[j][3]==='demo'?' · demo':''}</button>)}</div>}
 {inside&&focused&&current?<div className="interior"><button onClick={()=>enter(false)}>← Building view</button><small>{isDemo?'SIMULATED FLOOR · DEMO ONLY':'3D FLOOR PREVIEW'}</small><h2>{chosen[1]} · {current[0]} floor</h2>
 <div ref={model} className="modelAnchor"><Interior building={chosen[1]} floor={current[0]} key={id+'-'+level} rooms={current[1]} active={unit} targets={previewTargets} onSelect={U}/></div>
 <p>{targets.length?'Red highlights your visit match. Other listings are for reference.':'Select a listing to preview a simulated route.'}</p>
 <div className="rooms">{current[1].map((v,j)=><button key={j} data-match={previewTargets.includes(j)} aria-pressed={unit===j} onClick={()=>U(j)}><span>{v.split(' · ')[0]}</span>{v.split(' · ').slice(1).join(' · ')||'Select service'} ↗</button>)}</div>
 {unit>=0&&<div className="roomDetail" aria-live="polite"><strong>{current[1][unit]}</strong><p>{chosen[1]} · {current[0]} floor</p>{source?<a href={source} target="_blank" rel="noreferrer">View published details ↗</a>:<strong>Simulated location only</strong>}</div>}</div>:<div className="atlasView"><svg viewBox="0 0 740 440" aria-label="Interactive hospital directory" onPointerDown={e=>{drag.current=[e.clientX,e.clientY,angle,tilt];moved.current=false}} onPointerMove={e=>{if(!drag.current||!e.buttons)return;const [x,y,a,t]=drag.current,dx=e.clientX-x,dy=e.clientY-y;if(Math.hypot(dx,dy)>5){moved.current=true;A(a+dx*.01);T(Math.min(.94,Math.max(.25,t+dy*.003)))}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 <polygon points={points([[minX-16,minY-16],[maxX+16,minY-16],[maxX+16,maxY+16],[minX-16,maxY+16]].map(v=>project(...v,0)))} fill="#d5e9df"/>
 {site.roads?.map((road,i)=><polyline key={i} points={points(road.map(([x,y])=>project(x,y,0)))} fill="none" stroke="white" strokeWidth={9*k} strokeLinejoin="round"/>)}
 {[...list].sort((a,b)=>depth(a[2]-b[2],a[3]-b[3])).map(drawBlock)}
 {chosen&&!(focused&&floors.length>0)&&<g onClick={()=>{if(!moved.current)select(chosen)}}><line x1={px} y1={py} x2={tx} y2={ty} stroke="#b32f36" strokeWidth="3"/><circle cx={px} cy={py} r="6" fill="#af2031" stroke="white"/><rect x={tx-119} y={ty-19} width="238" height="38" rx="10" fill="#a92733"/><text x={tx} y={ty+6} textAnchor="middle" fill="white" fontSize="16">{id} · {chosen[1]}</text></g>}
 </svg><div className="atlasTools"><button onClick={()=>A(angle-.32)}>↶</button><button onClick={()=>A(angle+.32)}>↷</button><button onClick={()=>Z(Math.min(2,zoom+.2))}>+</button><button onClick={()=>Z(Math.max(.6,zoom-.2))}>−</button><button onClick={reset}>Reset</button></div></div>}
 {!inside&&<p>Drag to rotate and tilt. {focused&&floors.length?'Select a floor label or a layer to open the directory.':'Select a building to zoom in.'}</p>}
 {focused&&!floors.length&&<p>Floor and room details unavailable. Confirm your destination at the desk. <button onClick={reset}>← Campus</button></p>}
 {!focused&&chosen&&<button onClick={()=>select(chosen)}>Explore {chosen[1]} →</button>}
  {!focused&&<div className="atlasChoices" style={{maxHeight:175,overflow:'auto',marginTop:14}}>{list.map(b=><button data-hot={b[0]===id} key={b[0]} onClick={()=>select(b)}>{b[0]} · {b[1]}</button>)}</div>}
 </div>
}
