import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import type {Bootstrap,Structure} from '../../shared/types';
import type {ViewerEngine} from '../viewer/engine';
import {studySceneColor} from '../theme/lumora';
import './studyViewport.css';

export type StudyStatus='loading'|'ready'|'text';
type Model=NonNullable<ReturnType<ViewerEngine['createStudyModel']>>;
type ViewScope='region'|'detail'|'isolated'|'body';
type Driver={setModel:(m:Model|null)=>void; setTools:(xray:boolean,scope:ViewScope)=>void; setVisible:(visible:boolean)=>void;setMotion:(motion:boolean)=>void;setTheme:(theme:'light'|'dark')=>void;reset:()=>void; direction:(back:boolean)=>void; dispose:()=>void};
function mount(host:HTMLDivElement,preview=false):Driver{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
 renderer.domElement.className='study-live-canvas';
 renderer.domElement.setAttribute('aria-label',document.documentElement.lang==='nl'?'Interactief anatomisch 3D-model. Gebruik pijltoetsen om te draaien, plus/min om te zoomen en Shift+pijl om te verplaatsen.':'Interactive 3D anatomy model. Arrow keys rotate, plus/minus zoom, Shift+arrow pans.');
 renderer.domElement.tabIndex=0;
 host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(studySceneColor(document.documentElement.dataset.theme==='dark'?'dark':'light'));
 const pmrem=new THREE.PMREMGenerator(renderer);
 const room=new RoomEnvironment();
 const environment=pmrem.fromScene(room,.04);
 room.dispose();scene.environment=environment.texture;scene.environmentIntensity=.72;
 const camera=new THREE.PerspectiveCamera(32,1,.0001,100);
 const key=new THREE.DirectionalLight(0xfff1e0,1.7);
 key.position.set(2.4,4.2,3.2);scene.add(key);
 scene.add(new THREE.HemisphereLight(0xdfe8ff,0x3a342c,.38));
 const rim=new THREE.DirectionalLight(0xbfd4ff,.55);
 rim.position.set(-3,2.5,-3);scene.add(rim);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.enableDamping=true;controls.dampingFactor=.09;controls.screenSpacePanning=true;
 controls.zoomToCursor=true;controls.rotateSpeed=.7;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced)controls.enableDamping=false;
 const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,samples:4}));
 composer.addPass(new RenderPass(scene,camera));
 const gtao=new GTAOPass(scene,camera,2,2);gtao.blendIntensity=.85;
 composer.addPass(gtao);composer.addPass(new OutputPass());
 const hintGeometry=new THREE.RingGeometry(1,1.14,40),hintMaterial=new THREE.MeshBasicMaterial({color:0xc52e24,transparent:true,opacity:.9,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const hint=new THREE.Mesh(hintGeometry,hintMaterial);hint.visible=false;hint.renderOrder=1000;scene.add(hint);
 const dotGeometry=new THREE.CircleGeometry(1,32),dotMaterial=new THREE.MeshBasicMaterial({color:0xe72720,transparent:true,opacity:1,depthTest:false,depthWrite:false,toneMapped:false});
 const dot=new THREE.Mesh(dotGeometry,dotMaterial);dot.visible=false;dot.renderOrder=1001;scene.add(dot);
 let model:Model|null=null,dirty=true,raf=0,dead=false,xray=true,scope:ViewScope='region';
 let width=0,height=0,initialFit=true,userMoved=false,visible=true,motion=false,lastFrame=0;
 function invalidate(){dirty=true;if(visible&&!dead&&!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
 const radius=()=>Math.max(.0005,model?.box.getBoundingSphere(new THREE.Sphere()).radius??.1);
 const fit=()=>{
  if(!model||width<1||height<1)return;
  const targetRadius=radius(),targetCenter=model.box.getCenter(new THREE.Vector3());
  // Detail on a landmark centers its real anchor instead of its parent bone.
  const detailBox=model.markerPoint?new THREE.Box3().setFromCenterAndSize(model.markerPoint,new THREE.Vector3().setScalar(Math.max(targetRadius*.9,.008))):model.box.clone().expandByScalar(targetRadius*.28);
  const fitBox=scope==='body'?model.bodyBox:scope==='region'?model.regionBox:scope==='detail'?detailBox:model.box;
  const center=fitBox.getCenter(new THREE.Vector3()),r=Math.max(targetRadius,fitBox.getBoundingSphere(new THREE.Sphere()).radius);
  const dir=model.markerPoint&&scope!=='region'&&scope!=='body'?model.markerPoint.clone().sub(targetCenter):new THREE.Vector3(0,.12,1);
  if(dir.lengthSq()<targetRadius*targetRadius*.0001)dir.set(0,.12,1);
  dir.normalize();if(Math.abs(dir.y)>.92){dir.z+=.35;dir.normalize();}
  const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize();
  const up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const v=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=v*camera.aspect;
  let distance=r*.2;
  for(let i=0;i<8;i++){
   const p=new THREE.Vector3(i&1?fitBox.max.x:fitBox.min.x,i&2?fitBox.max.y:fitBox.min.y,i&4?fitBox.max.z:fitBox.min.z).sub(center);
   distance=Math.max(distance,p.dot(dir)+Math.max(Math.abs(p.dot(right))/(h*.94),Math.abs(p.dot(up))/(v*.92),r*.025));
  }
  controls.minDistance=targetRadius*.035;controls.maxDistance=Math.max(model.bodyBox.getBoundingSphere(new THREE.Sphere()).radius*20,distance*3);
  controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,distance);
  camera.near=Math.max(.00001,targetRadius*.002);camera.far=Math.max(r*100,10);camera.updateProjectionMatrix();controls.update();
  gtao.updateGtaoMaterial({radius:Math.max(.001,r*.15),samples:16});
  initialFit=false;invalidate();
 };
 const resize=()=>{
  const w=host.clientWidth,h=host.clientHeight;
  if(w<1||h<1||w===width&&h===height)return;
  width=w;height=h;
  const pr=Math.max(.5,Math.min(Math.max(1.5,Math.min((devicePixelRatio||1)*1.25,2.5)),Math.sqrt(6e6/(w*h))));
  const pixelRatio=preview?Math.min(pr,1.5):pr;
  renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);composer.setPixelRatio(pixelRatio);composer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  if(initialFit||!userMoved)fit();invalidate();
 };
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const apply=()=>{
  if(!model)return;
  model.context.visible=scope!=='isolated';
  if(scope==='body')model.expandBody();
  model.body.visible=scope==='body';
  const style=(o:THREE.Object3D)=>{
   if(!(o instanceof THREE.Mesh))return;
   const m=o.material as THREE.MeshStandardMaterial;
   // Skeleton stays readable in X-ray; softer tissues recede behind the highlighted target.
   m.opacity=xray?(o.userData.studyLayer==='skeleton' ? .76 : o.userData.studySupport ? .22 : .48):1;
   if(m.transparent!==xray){m.transparent=xray;m.needsUpdate=true;}m.depthWrite=!xray;
  };model.context.traverse(style);if(scope==='body')model.body.traverse(style);invalidate();
 };
 function tick(){
  raf=0;if(dead||!visible||!model||!width||!height||document.hidden)return;
  // Promotional preview only: a time-based orbit of the same real atlas geometry.
  const now=performance.now();
  if(motion){const delta=Math.min(.05,lastFrame?(now-lastFrame)/1000:1/60),offset=camera.position.clone().sub(controls.target),spherical=new THREE.Spherical().setFromVector3(offset);
   spherical.theta+=delta*.25;offset.setFromSpherical(spherical);camera.position.copy(controls.target).add(offset);dirty=true;
  }
  lastFrame=now;
  const moved=controls.update();if(moved)dirty=true;
  if(!dirty)return;dirty=false;
  // A small screen-space ring locates a tiny phalanx/landmark when the entire limb is framed.
  const p=model.markerPoint??model.box.getCenter(new THREE.Vector3());
  const d=Math.max(.0001,camera.position.distanceTo(p));
  const worldPerPixel=2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.max(1,height);
  const targetRadius=model.markerPoint?radius()*.022:radius();
  hint.visible=!!model.markerPoint||scope!=='isolated'&&targetRadius/worldPerPixel<15;
  if(hint.visible){hint.position.copy(p);hint.quaternion.copy(camera.quaternion);hint.scale.setScalar(model.markerPoint?worldPerPixel*10:Math.max(targetRadius*1.35,worldPerPixel*11));}
  dot.visible=!!model.markerPoint;
  if(dot.visible){dot.position.copy(p);dot.quaternion.copy(camera.quaternion);dot.scale.setScalar(worldPerPixel*4.5);}
  // X-ray is rendered without opaque depth post-processing; full-quality AO when opaque.
  if(xray)renderer.render(scene,camera);else composer.render();
  if(moved||motion)invalidate();
 }
 controls.addEventListener('change',invalidate);
 controls.addEventListener('start',()=>{userMoved=true;invalidate();});
 const keys=(event:KeyboardEvent)=>{
  if(!model||event.ctrlKey||event.metaKey||event.altKey)return;
  const directions:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const dir=directions[event.key],zoom=['+','=','-','_'].includes(event.key);
  if(!dir&&!zoom&&event.key!=='Home')return;
  event.preventDefault();event.stopPropagation();userMoved=true;
  if(event.key==='Home'){userMoved=false;fit();return;}
  const offset=camera.position.clone().sub(controls.target),dist=offset.length();
  if(zoom)offset.setLength(THREE.MathUtils.clamp(dist*(event.key==='+'||event.key==='=' ? .85 : 1.18),controls.minDistance,controls.maxDistance));
  else if(dir&&event.shiftKey){const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);const shift=right.multiplyScalar(dir[0]*dist*.065).addScaledVector(up,-dir[1]*dist*.065);controls.target.add(shift);}
  else if(dir){const spherical=new THREE.Spherical().setFromVector3(offset);spherical.theta+=dir[0]*Math.PI/12;spherical.phi=THREE.MathUtils.clamp(spherical.phi+dir[1]*Math.PI/12,.05,Math.PI-.05);offset.setFromSpherical(spherical);}
  camera.position.copy(controls.target).add(offset);controls.update();invalidate();
 };
 renderer.domElement.addEventListener('keydown',keys);
 document.addEventListener('visibilitychange',invalidate);
 invalidate();
 return {
  setModel(next){
   if(model){scene.remove(model.group,model.context,model.body);model.dispose();}
   model=next;initialFit=true;userMoved=false;
   if(next){scene.add(next.group,next.context,next.body);apply();fit();}
   else {hint.visible=false;dot.visible=false;renderer.clear();invalidate();}
  },
  setVisible(on){visible=on;lastFrame=0;if(!on&&raf){cancelAnimationFrame(raf);raf=0;}if(on)invalidate();},
  setMotion(on){motion=preview&&on&&!reduced;lastFrame=0;invalidate();},
  setTheme(theme){scene.background=new THREE.Color(studySceneColor(theme));invalidate();},
  setTools(x,c){const changed=scope!==c;xray=x;scope=c;apply();if(changed){userMoved=false;fit();}},
  reset(){userMoved=false;fit();},
  direction(back){if(!model)return;userMoved=true;const d=camera.position.distanceTo(controls.target);camera.position.copy(controls.target).add(new THREE.Vector3(0,.05,back?-1:1).normalize().multiplyScalar(d));controls.update();invalidate();},
  dispose(){
   dead=true;cancelAnimationFrame(raf);ro.disconnect();renderer.domElement.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',invalidate);controls.dispose();
   if(model){scene.remove(model.group,model.context,model.body);model.dispose();model=null;}
   hintGeometry.dispose();hintMaterial.dispose();dotGeometry.dispose();dotMaterial.dispose();gtao.dispose();composer.dispose();environment.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
 };
}

export function StudyViewport({boot,engine,structure,marker,cardKey,onStatus,nl=true,controls=true,visible=true,theme,preview=false,motion=false}:{
 boot:Bootstrap;engine:ViewerEngine;structure?:Structure;marker?:string;cardKey:string;
 onStatus:(s:{key:string;status:StudyStatus})=>void;nl?:boolean;controls?:boolean;visible?:boolean;theme?:'light'|'dark';preview?:boolean;motion?:boolean;
}){
 const host=useRef<HTMLDivElement>(null),driver=useRef<Driver|null>(null);
 const [xray,setXray]=useState(!preview),[scope,setScope]=useState<ViewScope>('region'),[back,setBack]=useState(false);
 const [state,setState]=useState<{key:string;status:StudyStatus}>({key:'',status:'loading'});
 const status=state.key===cardKey?state.status:'loading';
 const callback=useRef(onStatus);callback.current=onStatus;
 const presentation=useRef({visible,theme,motion});presentation.current={visible,theme,motion};
 useEffect(()=>()=>{driver.current?.dispose();driver.current=null;},[]);
 useEffect(()=>{
  let alive=true;
  const publish=(s:StudyStatus)=>{if(alive){setState({key:cardKey,status:s});callback.current({key:cardKey,status:s});}};
  driver.current?.setModel(null);setXray(!preview);setScope('region');setBack(false);
  if(!structure){publish('text');return;}
  publish('loading');
  const load=async()=>{
   try{
    const structures=new Map(boot.layers.flatMap(l=>l.structures).map(s=>[s.id,s])),ids=new Set<string>();
    const visit=(id:string)=>{if(ids.has(id))return;ids.add(id);structures.get(id)?.members?.forEach(visit);};
    visit(structure.id);
    const layers=boot.layers.filter(l=>l.status==='ready'&&(l.id==='skeleton'||l.structures.some(s=>ids.has(s.id))||((structure.layer==='nerves'||structure.layer==='vessels')&&l.id==='muscles')));
    // Missing supporting tissue must not turn a valid target into a text-only card.
    await Promise.allSettled(layers.map(l=>engine.ensureLayer(l.id)));
    if(!alive||!host.current)return;
    const model=engine.createStudyModel(structure.id,marker);
    if(!model){publish('text');return;}
    try {if(!driver.current)driver.current=mount(host.current,preview);driver.current.setVisible(presentation.current.visible);driver.current.setMotion(presentation.current.motion);if(presentation.current.theme)driver.current.setTheme(presentation.current.theme);driver.current.setTools(!preview,'region');driver.current.setModel(model);}
    catch{model.dispose();throw Error('Study renderer unavailable');}
    publish('ready');
   }catch{if(alive){driver.current?.setModel(null);publish('text');}}
  };
  void load();return()=>{alive=false;};
 },[boot,engine,structure,marker,cardKey,preview]);
 useEffect(()=>driver.current?.setTools(xray,scope),[xray,scope]);
 useEffect(()=>{driver.current?.setVisible(visible);if(theme)driver.current?.setTheme(theme);},[visible,theme]);
 useEffect(()=>driver.current?.setMotion(motion),[motion]);
 const T=(a:string,b:string)=>nl?a:b;
 return <div className="study-live" data-state={status}>
  <div ref={host} className="study-live-host"/>
  {controls&&status==='ready'&&<div className="study-live-tools">
   <div role="group" aria-label={T('3D-bediening','3D controls')}>
    <select className="study-scope-select" aria-label={T('Weergave','View scope')} value={scope} onChange={e=>setScope(e.target.value as ViewScope)}><option value="region">{T('Regio','Region')}</option><option value="detail">{T('Detail','Detail')}</option><option value="isolated">{T('Apart','Isolate')}</option><option value="body">{T('Hele lichaam','Whole body')}</option></select>
    <button className="study-desktop-scope" type="button" aria-pressed={scope==='region'} onClick={()=>setScope('region')}>{T('Regio','Region')}</button>
    <button className="study-desktop-scope" type="button" aria-pressed={scope==='body'} onClick={()=>setScope('body')}>{T('Hele lichaam','Whole body')}</button>
    <button className="study-desktop-scope" type="button" aria-pressed={scope==='detail'} onClick={()=>setScope('detail')}>{T('Detail','Detail')}</button>
    <button className="study-desktop-scope" type="button" aria-pressed={scope==='isolated'} onClick={()=>setScope('isolated')}>{T('Apart','Isolate')}</button>
    <button type="button" aria-pressed={xray} onClick={()=>setXray(v=>!v)}>X-ray</button>
    <button className="study-desktop-scope" type="button" aria-label={T('Voorzijde','Front view')} onClick={()=>{setBack(false);driver.current?.direction(false)}}>{T('Voor','Front')}</button>
    <button className="study-desktop-scope" type="button" aria-label={T('Achterzijde','Back view')} onClick={()=>{setBack(true);driver.current?.direction(true)}}>{T('Achter','Back')}</button>
    <button className="study-mobile-direction" type="button" aria-label={T('Voor- of achteraanzicht','Front or back view')} onClick={()=>{setBack(!back);driver.current?.direction(!back)}}>{T('Draai','Turn')}</button>
    <button type="button" onClick={()=>{setBack(false);driver.current?.reset()}}>{T('Centreer','Reset')}</button>
   </div>
   <small>{T('Sleep, zoom en verplaats','Drag, zoom and pan')}</small>
  </div>}
  {status==='loading'&&<div className="study-live-loading" role="status">{T('3D-model laden…','Loading 3D model…')}</div>}
 </div>;
}
