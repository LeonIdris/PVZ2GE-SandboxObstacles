const labels={
 gravestone_tutorial:'教学墓碑',gravestone_egypt:'埃及墓碑',gravestone_pirate:'海盗墓碑',gravestone_cowboy:'西部墓碑',gravestone_future:'未来墓碑',gravestone_dark:'黑暗墓碑',gravestoneSunOnDestruction:'阳光墓碑',gravestonePlantfoodOnDestruction:'能量豆墓碑',gravestone_iceage:'冰河墓碑',gravestone_lostcity:'失落之城墓碑',
 kongfu_rack_torch:'火把架',kongfu_rack_blade:'刀架',kongfu_rack_bomb:'炸弹架',kongfu_rack_flag:'旗架',kongfu_rack_nunchaku:'双截棍架',kongfu_rack_hammer:'锤架',kongfu_rack_helmet:'头盔架',kongfu_rack_fan:'扇架',kongfu_rack_3section_staff:'三节棍架',kongfu_TNT:'火药桶',
 surfboard:'冲浪板',surfboard_veteran:'精英冲浪板',planttarget_iceblock:'植物冰块',zombietarget_iceblock:'僵尸冰块',zombietarget_birthday_present:'生日礼盒',zomboss_iceage_glacier_block:'冰川巨块',planttarget_squid:'章鱼',backpack:'背包',tent:'帐篷',eightiesarcadecabinet:'街机',speaker:'音箱',
 powertile_alpha:'能量瓷砖 α',powertile_beta:'能量瓷砖 β',powertile_gamma:'能量瓷砖 γ',powertile_delta:'能量瓷砖 δ',powertile_epsilon:'能量瓷砖 ε',railcart:'矿车',rail:'轨道',endangered:'保护标记',potholepool:'深水坑',potholepuddle:'浅水坑',shallowpuddle:'浅水洼',slider_up:'向上滑块',slider_down:'向下滑块',slider_up_modern:'现代向上滑块',slider_down_modern:'现代向下滑块',goldtile:'黄金地砖',taichitile:'太极地砖',flame_spreader_trap:'火焰陷阱',boulder_trap_falling_forward:'向前滚石陷阱',boulder_trap_falling_backward:'向后滚石陷阱',thunder_trap:'雷电陷阱',
 sapfling:'树脂',goo:'黏液',butter:'黄油',cranjelly:'蔓越莓果冻',moltenpool:'熔岩池',lavaguava:'岩浆番石榴熔岩'
}
const sections=['墓碑','障碍','地砖','轨道','液体','特殊','传送门']
const worlds={tutorial:'教学',egypt:'埃及',pirate:'海盗',cowboy:'西部',west:'西部',future:'未来',dark:'黑暗',beach:'海滩',sky:'天空',kongfu:'功夫',iceage:'冰河',lostcity:'失落之城',eighties:'摇滚',dino:'侏罗纪',modern:'现代',chicken:'鸡群',rome:'罗马',circus1:'马戏团'}
function worldName(key){
 const base=key.replace(/^dangerroom_/,'').replace(/_above$/,'').replace(/_?2$/,'')
 return (key.startsWith('dangerroom_')?'危机房 · ':'')+(worlds[base]||base)+(key.endsWith('2')?' II':'')+(key.endsWith('_above')?' · 水上':'')
}
Object.assign(labels,{plantfoodsap:'强化树脂',sap:'树脂液',poison_tile:'毒液地格',goopuddle:'黏液水洼',goopuddle_eternal:'永久黏液水洼',moltenpool_mint:'薄荷熔岩池',lava:'岩浆',lava_mint:'薄荷岩浆',powertile:'能量瓷砖',protect_plant:'植物保护格',gravestone:'普通墓碑'})
const kinds={TombstoneType:'Tombstone',TileType:'Tile',TileLiquidType:'TileLiquid'}
function catalog(data,enums,vases){
 const entries=[],seen=new Set()
 function add(group,kind,key,base=key,name=labels[base]||key){
  const id=kind+'/'+key
  if(seen.has(id))return
  seen.add(id);entries.push({group,kind,key,base,name})
 }
 // Resolve the same alias the game will use. Never pass unknown names to SpawnGridItem:
 // GE silently substitutes a random gravestone for an unrecognised type.
 const claimed=new Set()
 for(const row of [...(data.CurrentLevel||[]),...(data.GridItemTypes||[])]){
  const kind=kinds[row?.objclass],props=row?.objdata
  if(!kind||!props||!Array.isArray(row.aliases))continue
  const names=row.aliases.filter(x=>typeof x==='string'&&x.length&&!claimed.has(kind+'/'+x))
  if(!names.length)continue
  const base=props[kind+'BasedOn']||names.find(x=>Number.isInteger(enums[kind]?.[x]))||names[0]
  const key=names.includes(base)?base:names[0]
  if(!Number.isInteger(enums[kind]?.[base])&&!props[kind+'Redirection']?.length)continue
  for(const n of names)claimed.add(kind+'/'+n)
  const group=kind==='Tombstone'?(/gravestone/i.test(base)?0:1):kind==='TileLiquid'?4:base==='railcart'||base==='rail'?3:2
  const name=group===3&&key.startsWith(base+'_')?worldName(key.slice(base.length+1))+labels[base]:labels[key]||labels[base]||key
  add(group,kind,key,base,name)
 }
 add(5,'mold','mold','mold','霉菌')
 add(5,'crack','crack','crack','地裂')
 for(const v of vases?.features||[])for(const color of Object.keys(v.RES||{})){
  if(v.CODENAME&&v.RES[color])add(5,'vase',v.CODENAME+'/'+color,v.CODENAME,'花瓶 · '+color)
 }
 for(const row of data.PortalTypes||[])if(row.objclass==='PortalType'&&row.aliases?.[0])add(6,'portal',row.aliases[0],row.aliases[0],worldName(row.aliases[0]))
 return sections.map((name,i)=>({name,items:entries.filter(e=>e.group===i)})).filter(g=>g.items.length)
}
const valid=x=>!!x&&!x.dead&&x.node?.isValid!==false
function railGroups(square,col){
 let group=[]
 const finish=()=>{
  if(!group.length)return
  const carts=group.flatMap(r=>(r.inLnC?.tilesInSquare||[]).filter(t=>valid(t)&&t.linkedCarts!=null))
  for(const [index,r] of group.entries()){
   r.group=group.slice();r.carts=carts.slice()
   r.readDetails?.({RailPos:index===0?0:index===group.length-1?2:1})
  }
  group=[]
 }
 for(let i=0;i<square.LaneCount;i++){
  const cell=square.getLnC(i,col)
  if(valid(cell?.rail))group.push(cell.rail)
  else finish()
 }
 finish()
}
function portals(cell,Portal){
 if(!Portal)return []
 return (cell.inLane?.icecubeLayer?.children||[]).map(n=>n.getComponent(Portal)).filter(p=>valid(p)&&p.inLnC===cell)
}
async function place(env,c,e){
 const {square,Portal,tiles}=env
 const plants=c.getAllPlants?.()||[]
 let obj
 switch(e.kind){
 case 'Tombstone':
  if(c.haveTomb||c.tombstone||c._tombwaiting)throw Error('该格已有障碍，先按 Delete 清除')
  obj=await c.SpawnTomb(e.key,true,false,true,true,true)
  if(!obj&&!c.haveTomb&&!c._tombwaiting&&env.tombs&&env.sameBoard(c)){
   const t=await env.tombs.getTombCompByType(e.key)
   if(t){
    if(!env.sameBoard(c)||c.haveTomb){t.node.destroy();return}
    t.node.setParent(c.inLane.tombLayer,true)
    t.worldPosition=c.plantPoint.worldPosition.toVec2()
    t.setInLnC(c);t.judgeInLnC();obj=t
   }
  }
  break
 case 'Tile':{
  const rail=e.base==='rail',cart=e.base==='railcart'
  if(rail&&c.rail||cart&&c.cart)throw Error('该格已放置')
  if((c.tilesInSquare||[]).some(t=>valid(t)&&t.ID===tiles[e.base]))throw Error('已有同类地砖')
  obj=await c.SpawnTile(e.key,rail?{RailPos:1}:{},false)
  if(obj&&rail)c.rail=obj
  if(obj&&(rail||cart))railGroups(square,c.cIndex)
  break
 }
 case 'TileLiquid':
  obj=await c.SpawnTileLiquid(e.key,{})
  if(!obj&&env.liquids&&env.sameBoard(c)){
   const t=await env.liquids.getTileLiquidCompByType(e.key)
   if(t){
    if(!env.sameBoard(c)){t.node.destroy();return}
    t.node.parent=c.inLane.tileLiquidLayer;t.inLnC=c;obj=t
   }
  }
  break
 case 'mold':
  if(valid(c.mold))throw Error('已有霉菌')
  c.addMold();obj=c.mold;break
 case 'crack':
  c.crackleCountdown=Infinity;obj=c.crackleCountdown>0;break
 case 'vase':
  if(c.vases?.length||c.haveTomb)throw Error('请先清除此格的障碍')
  obj=await c.SpawnVase(e.base,2,0,e.key.slice(e.base.length+1))
  break
 case 'portal':
  if(plants.length)throw Error('传送门会弹走植物，请选空格')
  if(!Portal||portals(c,Portal).length)throw Error('该格无法再放传送门')
  c.spawnPortal(e.key);obj=portals(c,Portal)[0];break
 }
 if(!obj)throw Error('GE 拒绝放置，请检查格子地形或已有障碍')
 c.readIndex?.()
}
function layers(c,env){
 const out=[],seen=new Set()
 function item(x,name,remove){
  if(!valid(x)||seen.has(x))return
  seen.add(x);out.push({name,remove})
 }
 item(c.tombstone,'障碍',()=>c.tombstone?.die(false))
 for(const v of [...(c.vases||[])])item(v,'花瓶',()=>{v.setInLnC(null);v.node.destroy()})
 for(const p of portals(c,env.Portal))item(p,'传送门',()=>p.node.destroy())
 if(c.crackleCountdown>0)out.push({name:'地裂',remove:()=>{c.crackleCountdown=0}})
 const mold=c.mold
 item(mold,'霉菌',()=>{c.mold=null;mold.node.destroy()})
 item(c.iceTile,'冰面',()=>c.iceTile?.die())
 for(const obj of [...(c.TileLiquids||[])].reverse())item(obj,'液体',()=>obj.die())
 const cart=c.cart,rail=c.rail
 const tile=t=>{
  if(!valid(t))return
  const isRail=t===rail||t.ID===env.tiles.rail
  const isCart=t===cart||t.ID===env.tiles.railcart
  item(t,isRail?'轨道':isCart?'矿车':'地砖',()=>{
   t.inLnC=null
   if(t===c.rail)c.rail=null
   if(isCart||isRail)railGroups(env.square,c.cIndex)
  })
 }
 tile(cart)
 for(const t of [...(c.tilesInSquare||[])].reverse())if(t!==rail)tile(t)
 tile(rail)
 return out
}
function clear(env,c,one){
 const list=layers(c,env)
 let count=0,failed=0
 for(const x of one?list.slice(0,1):list){
  try{x.remove();count++}catch(err){failed++;env.warn(String(err))}
 }
 if(count)c.readIndex?.()
 return {count,failed}
}

// Use a single Cocos input surface. Only the launcher owns a hit area when folded.
function makeHUD(cc,canvas,handle){
 const root=new cc.Node('Garden-SandboxObstacles')
 try{
  root.layer=canvas.layer
  root.parent=canvas
  const hit=root.addComponent(cc.UITransform),screen=canvas.getComponent(cc.UITransform)
  const g=root.addComponent(cc.Graphics),labels=[]
  const colors={
   dark:[10,30,40,249],shade:[4,15,22,168],item:[35,67,80,255],mint:[115,235,190,255],
   gold:[255,218,104,255],ink:[9,33,40,255],white:[245,251,255,255],muted:[185,214,225,255],
   danger:[151,55,55,255],red:[255,144,124,255],hover:[57,96,107,255]
  }
  for(const key of Object.keys(colors))colors[key]=new cc.Color(...colors[key])
  let used=0,regions=[],zoom=1
  function begin(folded,leftSide){
   const {width:w,height:h}=screen
   zoom=Math.min(1,w/786,h/450)
   root.setScale(zoom,zoom,1)
   const W=w/zoom,H=h/zoom,bar=(leftSide?-1:1)*(W/2-66)
   hit.setContentSize(folded?118:W,folded?40:H)
   root.setPosition(folded?bar*zoom:0,0,0)
   used=0;regions=[];g.clear()
   return {W,H,bar}
  }
  function rect(x,y,w,h,fill,r=8){
   g.fillColor=colors[fill];g.roundRect(x-w/2,y-h/2,w,h,r);g.fill()
  }
  function label(x,y,str,size=17,color='white',limit=1000){
   if(!labels[used]){
    const node=new cc.Node('Caption')
    node.layer=root.layer;node.parent=root;node.addComponent(cc.UITransform)
    labels.push(node.addComponent(cc.Label))
   }
   const l=labels[used++]
   l.node.active=true;l.node.setPosition(x,y,0)
   const length=Array.from(str).reduce((a,c)=>a+(c.charCodeAt(0)<128?0.61:1),0)
   l.fontSize=Math.min(size,Math.floor(limit/Math.max(1,length)))
   l.lineHeight=l.fontSize+5;l.color=colors[color];l.string=str
  }
  function button(id,x,y,w,h,str,fill='item',size=17){
   regions.push({id,x,y,w,h})
   rect(x,y,w,h,fill)
   label(x,y,str,size,fill==='mint'||fill==='gold'?'ink':'white',w-12)
  }
  function end(){for(let i=used;i<labels.length;i++)labels[i].node.active=false}
  function point(x,y){return hit.convertToNodeSpaceAR(new cc.Vec3(x,y,0))}
  function action(x,y){
   const p=point(x,y)
   return regions.find(r=>Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.y-r.y)<=r.h/2)?.id
  }
  function mark(x,y,w,h,erase){
   const p=point(x,y)
   g.lineWidth=3;g.strokeColor=erase?colors.red:colors.gold
   g.roundRect(p.x-w/(2*zoom)+2,p.y-h/(2*zoom)+2,w/zoom-4,h/zoom-4,7);g.stroke()
  }
  const E=cc.Node.EventType
  for(const [name,kind] of [['MOUSE_DOWN','down'],['MOUSE_MOVE','move'],['MOUSE_UP','up'],['MOUSE_WHEEL','wheel']]){
   root.on(E[name],ev=>{
    ev.preventSwallow=false
    ev.propagationStopped=true
    handle(kind,ev)
   })
  }
  return {root,begin,rect,label,button,end,action,mark,screen}
 }catch(err){root.destroy();throw err}
}
// GP Next and GE share one WebView. Anchor the editor to the visible game rectangle,
// independently of scene cameras, Canvas component order and Cocos render layers.
function webHUD(cc,doc,handle){
 const host=doc.createElement('div')
 host.id='garden-sandbox-obstacles'
 host.style.cssText='position:fixed;pointer-events:none;overflow:hidden;z-index:9000;user-select:none;font-family:"Microsoft YaHei",sans-serif;line-height:1.15'
 const plane=doc.createElement('div')
 plane.style.cssText='position:absolute;left:50%;top:50%;transform-origin:0 0;pointer-events:none'
 host.appendChild(plane)
 const palette={dark:'#0a1e28fa',shade:'#040f16a8',item:'#234350',mint:'#73ebbe',gold:'#ffda68',ink:'#092128',white:'#f5fbff',muted:'#b9d6e1',danger:'#973737',red:'#ff907c'}
 const screen={width:0,height:0},pool=[],buttons=[]
 let bounds,pixel,zoom,used,folded,bar,surface
 const posKey='garden.sandboxobstacles.launcher.v1'
 let saved=null,drag=null
 try{
  const p=JSON.parse(doc.defaultView.localStorage.getItem(posKey))
  if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))saved=p
 }catch{}
 const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
 function sync(){
  surface=doc.getElementById('GameCanvas')||doc.querySelector('canvas')
  const b=surface?.getBoundingClientRect()
  const w=b?.width||doc.documentElement.clientWidth,h=b?.height||doc.documentElement.clientHeight
  bounds={left:b?.width?b.left:0,top:b?.height?b.top:0,width:w,height:h}
  if(!(w>0&&h>0))return false
  pixel=h/640;screen.height=640;screen.width=w/pixel
  Object.assign(host.style,{left:bounds.left+'px',top:bounds.top+'px',width:w+'px',height:h+'px'})
  plane.style.transform='scale('+pixel+')'
  return true
 }
 function begin(small,leftSide){
  folded=small;buttons.length=used=0
  host.style.pointerEvents=folded?'none':'auto'
  zoom=Math.min(1,screen.width/786,screen.height/450)
  const H=screen.height/zoom
  bar=(leftSide?-1:1)*(screen.width/zoom/2-66)
  return {W:screen.width/zoom,H,bar}
 }
 function part(x,y,w,h,color,r,kind='div'){
  let el=pool[used]
  if(!el||el.localName!==kind){
   const next=doc.createElement(kind)
   if(el)el.replaceWith(next);else plane.appendChild(next)
   el=pool[used]=next
  }
  used++
  el.style.cssText='all:initial;position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;user-select:none;pointer-events:none;font-family:"Microsoft YaHei",sans-serif;'
  Object.assign(el.style,{left:(x-w/2)*zoom+'px',top:(-y-h/2)*zoom+'px',width:w*zoom+'px',height:h*zoom+'px',background:palette[color]||'transparent',borderRadius:r*zoom+'px'})
  return el
 }
 function rect(x,y,w,h,fill,r=8){part(x,y,w,h,fill,r)}
 function caption(el,str,size,color,limit){
  const length=Array.from(str).reduce((a,c)=>a+(c.charCodeAt(0)<128?0.61:1),0)
  el.textContent=str;el.style.color=palette[color]
  el.style.fontSize=Math.min(size,limit/Math.max(1,length))*zoom+'px'
 }
 function label(x,y,str,size=17,color='white',limit=1000){
  caption(part(x,y,Math.min(limit,screen.width/zoom),size+8,null,0),str,size,color,limit)
 }
 function button(id,x,y,w,h,str,fill='item',size=17){
  if(folded){
   x=saved?clamp(saved.x*screen.width/zoom,screen.width/zoom/2-w/2-4):bar
   y=saved?clamp(saved.y*screen.height/zoom,screen.height/zoom/2-h/2-4):0
  }
  buttons.push({id,x,y,w,h})
  const el=part(x,y,w,h,fill,9,'button')
  el.type='button';el.tabIndex=-1;el.dataset.action=id
  el.title=folded?'轻点打开，按住拖动位置':''
  el.style.touchAction='none'
  Object.assign(el.style,{pointerEvents:'auto',cursor:'pointer',fontWeight:'bold',boxShadow:'0 2px 5px #00172280',border:'1px solid #ffffff3b'})
  if(folded)el.style.cursor='grab'
  caption(el,str,size,fill==='mint'||fill==='gold'?'ink':'white',w-12)
 }
 function end(){for(let i=used;i<pool.length;i++)pool[i].style.display='none'}
 function action(x,y){
  return buttons.find(r=>Math.abs((x-screen.width/2)/zoom-r.x)<=r.w/2&&Math.abs((y-screen.height/2)/zoom-r.y)<=r.h/2)?.id
 }
 function transform(){
  const view=cc.view||cc.legacyCC?.view,viewport=view?.getViewportRect?.()
  const sx=view?.getScaleX?.(),sy=view?.getScaleY?.()
  if(sx&&sy&&viewport&&surface?.width&&surface?.height)
   return {x:-viewport.x/sx,y:-viewport.y/sy,kx:surface.width/sx/screen.width,ky:surface.height/sy/screen.height}
  const size=view?.getVisibleSize?.()||cc.find?.('Canvas')?.getComponent(cc.UITransform)
  if(!size?.width||!size?.height)throw Error('无法获取游戏画布尺寸')
  const o=view?.getVisibleOrigin?.()
  return {x:o?.x||0,y:o?.y||0,kx:size.width/screen.width,ky:size.height/screen.height}
 }
 function toGame(x,y){
  const t=transform()
  return {x:t.x+x*t.kx,y:t.y+y*t.ky}
 }
 function mark(x,y,w,h,erase){
  const t=transform()
  const el=part(((x-t.x)/t.kx-screen.width/2)/zoom,((y-t.y)/t.ky-screen.height/2)/zoom,w/t.kx/zoom,h/t.ky/zoom,null,7)
  el.style.border='3px solid '+(erase?palette.red:palette.gold)
 }
 function cancelDrag(){
  if(drag&&folded)pool[0].style.cursor='grab'
  drag=null
 }
 host.addEventListener('pointercancel',cancelDrag)
 host.addEventListener('lostpointercapture',cancelDrag)
 for(const [type,kind] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['click',''],['contextmenu',''],['wheel','']]){
  host.addEventListener(type,ev=>{
   ev.stopPropagation();ev.preventDefault()
   if(!kind)return
   const x=(ev.clientX-bounds.left)/pixel,y=(bounds.top+bounds.height-ev.clientY)/pixel
   if(folded){
    if(kind==='down'&&ev.button===0&&buttons[0]){
     const b=buttons[0]
     drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,bx:b.x,by:b.y}
     host.setPointerCapture?.(ev.pointerId)
     pool[0].style.cursor='grabbing'
     return
    }
    if(!drag||drag.id!==ev.pointerId)return
    const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y
    const b=buttons[0]
    if(drag.moved||Math.hypot(dx,dy)>=5){
     drag.moved=true
     b.x=clamp(drag.bx+dx/(pixel*zoom),screen.width/zoom/2-b.w/2-4)
     b.y=clamp(drag.by-dy/(pixel*zoom),screen.height/zoom/2-b.h/2-4)
     pool[0].style.left=(b.x-b.w/2)*zoom+'px'
     pool[0].style.top=(-b.y-b.h/2)*zoom+'px'
     if(kind==='up'){
      saved={x:b.x*zoom/screen.width,y:b.y*zoom/screen.height}
      try{doc.defaultView.localStorage.setItem(posKey,JSON.stringify(saved))}catch{}
      cancelDrag()
     }
     return
    }
    if(kind!=='up')return
    cancelDrag()
    handle('down',{getButton:()=>0,getUILocationX:()=>x,getUILocationY:()=>y})
   }
   handle(kind,{getButton:()=>ev.button,getUILocationX:()=>x,getUILocationY:()=>y})
  },{passive:false})
 }
 sync()
 doc.body.appendChild(host)
 const root={get isValid(){return host.isConnected},destroy(){host.remove()}}
 return {root,begin,rect,label,button,end,action,mark,screen,sync,toGame}
}
function resolveEngine(engine){
 const cc=engine.getCc(),load=n=>engine.getSystemModule('chunks:///_virtual/'+n+'.ts')
 const square=load('Square').Square,level=load('levelController').LevelPlay
 const data=load('JSONs').PvZ2ObjectContainer
 const enums={Tombstone:load('Tombs').TombEnum,Tile:load('Tiles').TileEnum,TileLiquid:load('TileLiquids').TileLiquidEnum}
 const vases=load('Vases')?.vases
 return {cc,UI:load('UI')?.UIInGame,square,level,data,enums,vases,Portal:load('Portal')?.Portal,tombs:load('Tombs').tombs,liquids:load('TileLiquids').tileliquids}
}
function install(ctx,refs){
 const {cc,square,level,data,enums,vases,Portal,tombs,liquids,UI}=refs
 let hud,groups,session,scene,failedSession,alive=true,mode='fold',tool='put',leftSide=false
 let group=0,page=0,entry,over,pressed,info='',pending=null,width=0,height=0
 const pageSize=16
 const web=typeof document!=='undefined'&&!!document.createElement
 let reason=''
 const sandbox=()=>alive&&level.component&&!level.component.gameWon&&!level.component.gameLost&&
  (level.sandBoxModeOn||level.component.levelDefinition?.SandBoxMode)
 const current=()=>sandbox()&&level.component===session&&scene===cc.director.getScene()&&hud?.root.isValid
 const ready=()=>current()&&level.gameStarted&&!UI?.component?.paused&&square.component&&square.LaneCount>0&&square.ColumnCount>0
 const env={square,tiles:enums.Tile,Portal,tombs,liquids,warn:msg=>ctx.log.warn(msg),
  sameBoard:c=>ready()&&c.node?.isValid&&square.getLnC(c.lIndex,c.cIndex)===c}
 function close(){
  if(hud?.root.isValid){hud.root.active=false;hud.root.destroy()}
  hud=null;pending=null;session=null;pressed=null;over=null;mode='fold';info=''
 }
 function fault(e){
  failedSession=level.component
  close()
  env.warn('障碍物界面停用 '+String(e))
  ctx.ui.toast('障碍物编辑器已收起 · '+String(e.message||e).slice(0,72))
 }
 function offset(){
  const p=session.uiPos,o=session.LawnCameraProp?.Offset
  return {x:(p?.x||0)+(o?.x||0),y:(p?.y||0)+(o?.y||0)}
 }
 function cellAt(x,y){
  const d=offset(),r=square.judgeLIndex(y+d.y),c=square.judgeCIndex(x+d.x)
  if(r<0||c<0||r>=square.LaneCount||c>=square.ColumnCount)return null
  const cell=square.getLnC(r,c)
  return cell?.node?.isValid&&cell.isInLawn()?cell:null
 }
 function render(){
  if(!current())return
  const {rect,label,button,mark}=hud
  const {W,H,bar}=hud.begin(mode==='fold',leftSide)
  width=hud.screen.width;height=hud.screen.height
  if(mode==='fold'){
   button('open',0,0,118,40,reason?'障碍物 · '+reason:'障碍物  ＋',reason?'gold':'mint',18)
  }else if(mode==='pick'){
   rect(0,0,W,H,'shade',0)
   rect(0,0,758,422,'dark',17)
   const groupData=groups[group],items=groupData.items,pages=Math.ceil(items.length/pageSize)
   label(-297,178,'沙盒障碍物',22,'mint')
   label(20,178,'选择物件后点草坪，可连续放置',16,'muted')
   button('exit',316,178,86,36,'收起')
   groups.forEach((g,i)=>button('group'+i,(i-(groups.length-1)/2)*104,129,98,38,g.name,i===group?'mint':'item'))
   items.slice(page*pageSize,(page+1)*pageSize).forEach((item,i)=>{
    button('item'+i,((i%4)-1.5)*182,72-Math.floor(i/4)*50,175,43,item.name,
     item===entry&&tool==='put'?'gold':'item')
   })
   if(page>0)button('prev',-300,-126,114,34,'上一页')
   label(0,-126,'第 '+(page+1)+' / '+pages+' 页     共 '+items.length+' 项',16,'muted')
   if(page+1<pages)button('next',300,-126,114,34,'下一页')
   button('one',-273,-174,174,40,'清一层')
   button('cell',-91,-174,174,40,'清整格')
   button('ask',91,-174,174,40,'清全场','danger')
   button('back',273,-174,174,40,entry||tool!=='put'?'返回草坪':'取消')
  }else if(mode==='confirm'){
   rect(0,0,W,H,'shade',0);rect(0,0,480,202,'dark',16)
   label(0,55,'清除全场障碍物？',23,'red')
   label(0,12,'包括地砖、轨道、液体和传送门，无法撤销。',17,'white')
   button('cancel',-110,-51,196,44,'取消','item',18)
   button('erase',110,-51,196,44,'确认清除','danger',18)
  }else{
   if(over){
    const p=square.getSquareWorldPosition(over.lIndex,over.cIndex),d=offset()
    mark(p.x-d.x,p.y-d.y,square.SquareWidth,square.SquareHeight,tool!=='put')
   }
   rect(bar,0,120,324,'dark',12)
   button('open',bar,134,106,40,tool==='put'?'换物件':'选障碍物','mint')
   label(bar,97,tool==='put'?entry.name:tool==='one'?'清一层':'清整格',15,'gold',111)
   button('one',bar,62,106,36,'清一层',tool==='one'?'gold':'item')
   button('cell',bar,20,106,36,'清整格',tool==='cell'?'gold':'item')
   button('ask',bar,-22,106,36,'清全场','danger')
   button('flip',bar,-64,106,36,'换边')
   button('exit',bar,-106,106,36,'收起')
   label(bar,-142,info||'点草坪操作',14,'gold',111)
  }
  hud.end()
 }
 function report(results){
  const count=results.reduce((a,b)=>a+b.count,0),failed=results.reduce((a,b)=>a+b.failed,0)
  info='已清除 '+count+' 项'+(failed?'，失败 '+failed+' 项':'')
 }
 async function put(c){
  const task={entry}
  pending=task;info='正在放置…'
  try{
   await place(env,c,task.entry)
   if(pending===task)info='已放置 '+task.entry.name
  }catch(err){
   if(pending===task)info=String(err.message||err)
   env.warn(String(err))
  }finally{
   if(pending===task){
    pending=null
    try{render()}catch(err){fault(err)}
   }
  }
 }
 function choose(id){
  info='';over=null
  if(id==='exit')mode='fold'
  else if(id==='open'){
   mode='pick'
   const ui=UI?.component
   if(ui&&ui.index!==-1)ui.tryChangingIndex?.(-1)
  }
  else if(id==='flip')leftSide=!leftSide
  else if(id==='back')mode=entry||tool!=='put'?'edit':'fold'
  else if(id==='prev')page--
  else if(id==='next')page++
  else if(id.startsWith('group')){group=Number(id.slice(5));page=0}
  else if(id.startsWith('item')){
   entry=groups[group].items[page*pageSize+Number(id.slice(4))]
   tool='put';mode='edit'
  }else if(id==='one'||id==='cell'){tool=id;mode='edit'}
  else if(id==='ask')mode='confirm'
  else if(id==='cancel')mode='pick'
  else if(id==='erase'&&mode==='confirm'){
   report(square.getAllLnC().filter(c=>c?.isInLawn()).map(c=>clear(env,c,false)))
   mode='fold';ctx.ui.toast(info)
  }
 }
 function target(x,y){
  const button=hud.action(x,y)
  if(button||mode!=='edit')return button
  // The solid toolbar and its caption are never lawn targets.
  const z=Math.min(1,width/786,height/450)
  const edge=(leftSide?x:width-x)/z
  if(edge<127&&Math.abs(y-height/2)<163*z)return null
  const p=hud.toGame?.(x,y)||{x,y}
  return cellAt(p.x,p.y)
 }
 function handle(kind,ev){
  try{
   if(!ready()||reason){
    if(kind==='up'&&reason)ctx.ui.toast('障碍物 · '+reason)
    pressed=null;return
   }
   if(kind==='wheel')return
   const t=target(ev.getUILocationX(),ev.getUILocationY())
   if(pending&&t!=='exit'){pressed=null;return}
   if(kind==='move'){
    const cell=t&&typeof t==='object'?t:null
    if(over!==cell){over=cell;render()}
    return
   }
   if(kind==='down'){pressed=ev.getButton()===0?t:null;return}
   const ok=pressed&&pressed===t&&ev.getButton()===0
   pressed=null
   if(!ok)return
   if(typeof t==='string'){
    if(t==='exit')pending=null
    choose(t)
   }
   else if(mode==='edit'&&env.sameBoard(t)){
    over=t
    if(tool==='put')void put(t)
    else report([clear(env,t,tool==='one')])
   }
   render()
  }catch(err){fault(err)}
 }
 function tick(){
  try{
   if(!sandbox()){if(hud)close();failedSession=null;return}
   if(hud&&!current())close()
   if(!web&&(!level.gameStarted||UI?.component?.paused)){if(hud)close();return}
   let dirty=false
   if(!hud){
    if(failedSession===level.component)return
    scene=cc.director.getScene()
    if(!scene)return
    if(web){
     if(!document.body)return
     hud=webHUD(cc,document,handle)
    }else{
     const canvas=scene.getComponentInChildren(cc.Canvas)?.node
     const size=canvas?.isValid&&canvas.getComponent(cc.UITransform)
     if(!size?.width||!size?.height)return
     hud=makeHUD(cc,canvas,handle)
    }
    session=level.component;group=page=0;entry=null;tool='put';leftSide=false;groups=null
    dirty=true
   }
   if(hud.sync&&!hud.sync())return
   let wait=!level.gameStarted?'请先开始对局':UI?.component?.paused?'请先继续游戏':!ready()?'等待草坪加载':''
   if(!wait&&!groups){
    const items=catalog(data,enums,vases)
    if(items.some(g=>g.items.some(e=>e.kind==='Tombstone'||e.kind==='Tile')))groups=items
    else wait='等待物件数据'
   }
   if(wait!==reason){
    reason=wait;mode='fold';pressed=null;over=null;dirty=true
   }
   if(dirty||hud.screen.width!==width||hud.screen.height!==height)render()
  }catch(err){fault(err)}
 }
 ctx.events.onDispose(()=>{alive=false;close()})
 ctx.runtime.setInterval(tick,250,{label:'obstacle-editor'})
 ctx.log.info('沙盒障碍物编辑器已加载，开局后点右侧的障碍物按钮')
}
let refs,startError
export default {
 startup(ctx){
  refs=null;startError=null
  try{refs=resolveEngine(ctx.engine)}catch(err){startError=String(err)}
 },
 setup(ctx){
  try{
   if(!refs)throw Error(startError||'游戏模块未就绪')
   install(ctx,refs)
  }catch(err){ctx.log.warn('沙盒障碍物编辑器已停用：'+String(err));ctx.ui?.toast?.('障碍物初始化失败 · '+String(err.message||err).slice(0,72))}
 }
}
