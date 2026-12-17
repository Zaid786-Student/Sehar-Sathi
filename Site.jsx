function SiteView({geo}){
 const [ang,A]=S(-.32),[tilt,T]=S(.68),[zoom,Z]=S(1),[pan,M]=S([0,0]),[selected,F]=S(-1)
 const drag=Ref(null),moved=Ref(false)
 const c=Math.cos(ang),s=Math.sin(ang)
 const depth=([x,y])=>x*s+y*c
 const points=geo.outline?.length?geo.outline:geo.shapes.flat()
 const range=axis=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))]
 const [x1,x2]=range(0),[y1,y2]=range(1)
 const factor=zoom*Math.min(610/((x2-x1)*Math.abs(c)+(y2-y1)*Math.abs(s)),300/(((x2-x1)*Math.abs(s)+(y2-y1)*Math.abs(c))*tilt))
 function proj([x,y],z=0){
  x-=(x1+x2)/2;y-=(y1+y2)/2
  return [360+pan[0]+factor*(x*c-y*s),205+pan[1]+factor*depth([x,y])*tilt-z*Math.sqrt(1-tilt*tilt)]
 }
 const path=ps=>ps.map(p=>p.join(',')).join(' ')
 function tower({ring,i}){
  const picked=i===selected,base=ring.map(v=>proj(v))
  const h=Math.max(9,Math.min(54,14*factor))
  const roof=ring.map(v=>proj(v,h))
  return <g key={i} style={{cursor:'pointer'}} onClick={()=>{if(!moved.current)F(picked?-1:i)}}>
   {base.map((a,j)=>{const n=(j+1)%base.length,b=base[n];return {j,n,d:a[1]+b[1]}}).sort((a,b)=>a.d-b.d).map(({j,n})=>
    <polygon key={j} points={path([base[j],base[n],roof[n],roof[j]])} fill={picked?'#bd7936':roof[j][0]>roof[n][0]?'#205364':'#448090'}/>)}
   <polygon points={path(roof)} fill={picked?'#ffd881':'#8bccca'} stroke="#fff" strokeWidth="1.4"/>
   <title>Mapped outline {i+1}</title>
  </g>
 }
 const shapes=geo.shapes.map((ring,i)=>({ring,i,d:ring.reduce((v,p)=>v+depth(p),0)/ring.length})).sort((a,b)=>a.d-b.d)
 function reset(){A(-.32);T(.68);M([0,0]);Z(1);F(-1)}
 return <div className="modelSite">
 <div className="atlasTop"><h3>Site overview</h3><small>{geo.shapes.length} MAPPED {geo.shapes.length===1?'OUTLINE':'OUTLINES'}</small></div>
 <p>{geo.note} Heights are illustrative.</p>
 <div className="atlasView">
 <svg viewBox="0 0 720 390" aria-label="Hospital site footprint model" onPointerDown={e=>{moved.current=false;drag.current=[e.clientX,e.clientY,ang,tilt,...pan]}} onPointerMove={e=>{if(!drag.current||!e.buttons)return;let [x,y,a,t,u,v]=drag.current;let dx=e.clientX-x,dy=e.clientY-y;if(Math.hypot(dx,dy)<4)return;moved.current=true;if(zoom>1){M([u+dx,v+dy])}else{A(a+.01*dx);T(Math.max(.3,Math.min(.99,t+.005*dy)))}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 {geo.outline&&<polygon points={path(geo.outline.map(v=>proj(v)))} stroke="#4f9288" strokeDasharray="6 4" strokeWidth="2" fill="#cee6d8"/>}
 {shapes.map(tower)}
 </svg>
 <div className="atlasTools"><button onClick={()=>A(ang-.35)}>↶</button><button onClick={()=>A(ang+.35)}>↷</button><button onClick={()=>Z(Math.min(4,zoom+.5))}>+</button><button onClick={()=>Z(Math.max(.5,zoom-.5))}>−</button><button onClick={()=>{T(.99);A(0);M([0,0])}}>Top view</button><button onClick={reset}>Reset</button></div></div>
 <p>{selected>=0?'Outline '+(selected+1)+' selected. ':''}{zoom>1?'Drag to pan.':'Drag to rotate.'} <a href={geo.osm} target="_blank" rel="noreferrer">© OpenStreetMap contributors ↗</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a>{geo.ms&&<> · <a href="https://github.com/microsoft/GlobalMLBuildingFootprints" target="_blank" rel="noreferrer">Microsoft building footprints ↗</a></>}</p>
 </div>
}
function LocalGuide({site,need,reason}){
 const groups=site.groups
 const match=groups.findIndex(g=>g.some(row=>row[0]===need))
 const [group,G]=S(Math.max(0,match)),[preview,B]=S(false)
 const rows=groups[group],found=rows.findIndex(row=>row[0]===need)
 const [active,U]=S(null)
 const idx=active??(found>=0?found:0)
 const dest=match<0?null:groups[match].find(row=>row[0]===need)
 const [view,V]=S('Ground')
 return <div className="atlas"><div className="atlasTop"><div><small>LUCKNOW · HOSPITAL GUIDE</small><h2>{site.title}</h2></div><a href={site.source} target="_blank" rel="noreferrer">Hospital information ↗</a></div>
 <div className="matchCard"><strong>{reason}</strong>
 {dest?<><h3 className="deptHit">{dest[1]}</h3><div>Service match only. Confirm the correct building, floor and room at reception.</div></>:<p>No matching service in this directory. Check with the hospital.</p>}
 <button onClick={()=>B(!preview)}>{preview?'Return to mapped exterior':'Try simulated indoor route →'}</button></div>
 {preview?<div className="interior"><small>FICTIONAL TRAINING LAYOUT</small><h2>Indoor navigation demo</h2>
 <p className="notice">The hospital has no verified floor plan in this app. These demo levels, rooms and paths are invented for testing. Do not follow them on site.</p>
 <label>Simulated level <select value={view} onChange={e=>V(e.target.value)}>{['Ground','First','Second'].map(x=><option key={x}>{x}</option>)}</select></label>
 <div className="atlasChoices">{groups.map((g,j)=><button key={j} data-hot={group===j} onClick={()=>{G(j);U(null)}}>{g.map(v=>v[1]).join(' / ')}</button>)}</div>
 <Interior key={group+view} building={site.title} floor={view} rooms={rows.map(v=>v[1])} active={idx} targets={[idx]} onSelect={U}/>
 <div className="atlasChoices">{rows.map((r,j)=><button key={j} data-hot={idx===j} onClick={()=>U(j)}>{r[1]}</button>)}</div>
 </div>:<SiteView geo={site.geo}/>}
 <h3>Service directory</h3><p>Red marks the service matching your intake. The list is partial. Choose a service to explore the demo.</p>
 <div className="atlasChoices">{groups.flatMap((g,i)=>g.map(([code,name],j)=><button key={code} data-hot={code===need} onClick={()=>{G(i);U(j);B(true)}}>{name}</button>))}</div>
 </div>
}
