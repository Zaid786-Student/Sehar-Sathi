function Interior({rooms,active,targets,onSelect,floor,building}){
 const [yaw,rotate]=S(-.23),[pitch,tilt]=S(.76),[zoom,scale]=S(1)
 const [origin,setOrigin]=S('lobby'),[moving,move]=S(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const index=targets.length===1?targets[0]:targets.includes(active)?active:-1
 const stairs=origin==='stairs',sideSign=index%2===0?-1:1
 const right=stairs?sideSign<0:sideSign>0
 let door
 const drag=Ref(null),moved=Ref(false)
 const c=Math.cos(yaw),s=Math.sin(yaw),zScale=Math.sqrt(1-pitch*pitch)
 const size=zoom*Math.min(745/(15*Math.abs(c)+9*Math.abs(s)),410/((15*Math.abs(s)+9*Math.abs(c))*pitch+1.9*zScale))
 const depth=(x,y)=>x*s+y*c
 const p=(x,y,z=0)=>[410+(x*c-y*s)*size,245+(depth(x,y)*pitch-z*zScale)*size]
 const pts=arr=>arr.map(a=>a.join(',')).join(' ')
 const shapes=[],labels=[]
 function box(x,y,w,d,z,h,top,front='#83a0ad',side='#527483',room=-1){
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,y+b*d/2])
  const lo=corners.map(v=>p(...v,z)),hi=corners.map(v=>p(...v,z+h))
  shapes.push({order:depth(x,y)+z*.1,node:<g key={shapes.length} onClick={()=>{if(room>=0&&!moved.current)onSelect(room)}} style={{cursor:room>=0?'pointer':'inherit'}}>
   {corners.map(([u,v],j)=>{const n=(j+1)%4,[a,b]=corners[n]
    return depth((u+a)/2-x,(v+b)/2-y)>0&&<polygon key={j} points={pts([lo[j],lo[n],hi[n],hi[j]])} fill={j%2?side:front}/>})}
   <polygon points={pts(hi)} fill={top} stroke="#ffffff" strokeWidth=".65"/>
  </g>})
 }
 function label(x,y,z,name,fill,room=-1){
  const [u,v]=p(x,y,z),w=Math.max(60,Math.min(198,20+name.length*9))
  labels.push(<g key={labels.length} transform={'translate('+u+','+v+')'} onClick={()=>{if(room>=0&&!moved.current)onSelect(room)}} data-room={room>=0?room:undefined} data-match={targets.includes(room)}>
   <rect x={-w/2} y="-16" width={w} height="32" rx="9" fill={fill} stroke="white" strokeWidth="1.5"/>
   <text y="6" textAnchor="middle" fontSize="16" fontWeight="700" fill="white">{name}</text></g>)
 }
 const base=[[-7.35,-4.45],[7.35,-4.45],[7.35,4.45],[-7.35,4.45]]
 const plane=(coords,h,color)=><polygon points={pts(coords.map(v=>p(...v,h)))} fill={color}/>
 const partitions=[],tiles=[]
 for(let side of [-1,1]){
  const indices=rooms.map((_,i)=>i).filter(i=>(i%2?1:-1)===side)
  const count=indices.length||1,w=10/count
  for(let j=0;j<count;j++){
   const i=indices[j]??-1,x=-5+w*(j+.5),y=side*2.66,hot=targets.includes(i),selected=i>=0&&i===active
   if(index>=0&&i===index)door=x
   const shade=hot?'#ffb1aa':selected?'#88dacf':i<0?'#e3ecee':'#d2e6ef'
   tiles.push(<polygon key={tiles.length} points={pts([[x-w/2,side*1],[x+w/2,side*1],[x+w/2,side*4.26],[x-w/2,side*4.26]].map(v=>p(...v)))} fill={shade} stroke={hot?'#bc2438':'white'} strokeWidth="3" onClick={()=>{if(i>=0&&!moved.current)onSelect(i)}}/>)
   const wall=hot?'#e95759':'#f8fcff',facade=hot?'#b42a40':'#98b1bb'
   box(x,side*4.23,w,.14,0,.94,wall,facade)
   for(let end of [-1,1]){
    box(x+end*(w+1.14)/4,side*1.05,(w-1.14)/2,.14,0,.66,wall,facade)
    box(x+end*.57,side*1.05,.09,.2,0,.96,hot?'#a52934':'#17827b')
   }
   box(x-w/2,y,.13,3.22,0,.84,wall,facade)
   if(j===count-1)box(x+w/2,y,.13,3.22,0,.84,wall,facade)
   if(i>=0){
    box(x-w*.29,side*3.49,1.29,.7,0,.48,'#fafcfc','#8bb1bb','#4d858e')
    box(x-w*.29,side*3.49,.75,.37,.49,.06,'#23566a')
    box(x+w*.31,side*3.58,.75,.56,0,.37,'#569e99')
    const parts=rooms[i].split(' · ')
    const name=/^\d+$/.test(parts[0])?'Room '+parts[0]:parts[0].length===1?'Block '+parts[0]:parts[0].length>18?'Listing '+(i+1):parts[0]
    label(x,y,.38,name,hot?'#be1e36':selected?'#007469':'#193f52',i)
   }else label(x,y,0,'Waiting','#617985')
  }
 }
 box(-6.12,0,1.91,2.6,0,1.52,'#708b9a','#345565','#496d7b')
 for(const t of [-1,1])box(-5.13,t*.46,.08,.88,0,1.32,'#f0fbff','#91a6b3','#ccdce3')
 label(-6.12,0,1.63,'Lift A','#174a5f')
 for(let j=0;j<9;j++)box(6.12,1.6-j*.39,1.62,.38,0,.14*(j+1),'#fcffff')
 label(6.15,0,1.1,'Stairs','#174a5f')
 if(index<0)label(0,0,.02,'Corridor','#52726e')
 const restore=()=>{rotate(-.23);tilt(.76);scale(1)}
 return <div className="modelFlow">{index>=0?<Journey floor={floor} building={building} goal={rooms[index]} origin={origin} setOrigin={setOrigin} moving={moving} toggle={()=>move(!moving)} right={right}/>:targets.length>1?<p className="notice">Multiple matches. Select your assigned room below or on the model to preview the route.</p>:null}
 <div className="cutaway">
 <div className="modelNote">Illustrative 3D layout · Room positions, doors, lift and stairs are simulated. Confirm the route at reception.</div>
 <svg viewBox="0 0 820 480" aria-label="Illustrative floor model. Drag to rotate." onPointerDown={e=>{moved.current=false;drag.current=[e.clientX,e.clientY,yaw,pitch]}} onPointerMove={e=>{if(!drag.current||!e.buttons)return;const [x,y,a,b]=drag.current,dx=e.clientX-x,dy=e.clientY-y;if(Math.hypot(dx,dy)>4){moved.current=true;rotate(a+dx*.011);tilt(Math.max(.42,Math.min(.995,b+dy*.004)))}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 {plane(base,-.38,'#577884')}{plane(base,0,'#eff7fa')}{plane([[-5.1,-1],[5.1,-1],[5.1,1],[-5.1,1]],.01,'#b7ded5')}
 {tiles}{shapes.sort((a,b)=>a.order-b.order).map(v=>v.node)}{index>=0&&<Arrows moving={moving} points={[p(stairs?5.04:-5.04,0,.06),p(door,0,.06),p(door,sideSign*1.55,.06)]}/>}{labels}
 </svg>
 {index>=0&&<div className="jlegend">● Blue start · {stairs?'Stairs':'Lift A'} → {rooms[index]} · {floor} floor</div>}
 <div className="atlasTools"><button onClick={()=>rotate(yaw-.32)}>↶</button><button onClick={()=>rotate(yaw+.32)}>↷</button><button onClick={()=>scale(Math.min(1.65,zoom+.15))}>+</button><button onClick={()=>scale(Math.max(.65,zoom-.15))}>−</button><button onClick={()=>{rotate(0);tilt(.995);scale(1)}}>Top view</button><button onClick={restore}>Reset</button></div>
 </div></div>
}
