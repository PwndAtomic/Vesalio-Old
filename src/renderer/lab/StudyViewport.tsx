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
import './studyViewport.css';

export type StudyStatus='loading'|'ready'|'text';
type Model=NonNullable<ReturnType<ViewerEngine['createStudyModel']>>;
type Driver={setModel:(m:Model|null)=>void; setTools:(xray:boolean,context:boolean)=>void; reset:()=>void; dispose:()=>void};
function mount(host:HTMLDivElement):Driver{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 renderer.domElement.className='study-live-canvas';
 renderer.domElement.setAttribute('aria-label','Interactief anatomisch 3D-model');
 host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0xe8eaed);
 const pmrem=new THREE.PMREMGenerator(renderer);
 const room=new RoomEnvironment();
 const environment=pmrem.fromScene(room,.04);
 room.dispose();scene.environment=environment.texture;scene.environmentIntensity=.85;
 const camera=new THREE.PerspectiveCamera(32,1,.0001,100);
 const key=new THREE.DirectionalLight(0xfff1e0,1.7);
 key.position.set(2.4,4.2,3.2);scene.add(key);
 scene.add(new THREE.HemisphereLight(0xdfe8ff,0x3a342c,.22));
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
 let model:Model|null=null,dirty=true,raf=0,dead=false,xray=true,context=true;
 let width=0,height=0,initialFit=true;
 const radius=()=>Math.max(.0005,model?.box.getBoundingSphere(new THREE.Sphere()).radius??.1);
 const fit=()=>{
  if(!model||width<1||height<1)return;
  const center=model.box.getCenter(new THREE.Vector3()),r=radius();
  const dir=model.markerPoint?model.markerPoint.clone().sub(center):new THREE.Vector3(0,.12,1);
  if(dir.lengthSq()<r*r*.0001)dir.set(0,.12,1);
  dir.normalize();if(Math.abs(dir.y)>.92){dir.z+=.35;dir.normalize();}
  const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize();
  const up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const v=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=v*camera.aspect;
  let distance=r*.2;
  for(let i=0;i<8;i++){
   const p=new THREE.Vector3(i&1?model.box.max.x:model.box.min.x,i&2?model.box.max.y:model.box.min.y,i&4?model.box.max.z:model.box.min.z).sub(center);
   distance=Math.max(distance,p.dot(dir)+Math.max(Math.abs(p.dot(right))/(h*.85),Math.abs(p.dot(up))/(v*.85),r*.025));
  }
  controls.minDistance=r*.045;controls.maxDistance=Math.max(r*20,distance*3);
  controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,distance);
  camera.near=Math.max(.00001,r*.003);camera.far=Math.max(r*100,10);camera.updateProjectionMatrix();controls.update();
  gtao.updateGtaoMaterial({radius:Math.max(.001,r*.15),samples:16});
  initialFit=false;dirty=true;
 };
 const resize=()=>{
  const w=host.clientWidth,h=host.clientHeight;
  if(w<1||h<1||w===width&&h===height)return;
  width=w;height=h;
  const pr=Math.max(.5,Math.min(Math.max(1.5,Math.min((devicePixelRatio||1)*1.25,2.5)),Math.sqrt(6e6/(w*h))));
  renderer.setPixelRatio(pr);renderer.setSize(w,h,false);composer.setPixelRatio(pr);composer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  if(initialFit)fit();dirty=true;
 };
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const apply=()=>{
  if(!model)return;
  model.context.visible=context;
  model.context.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const m=o.material as THREE.MeshStandardMaterial;
   m.opacity=xray ? .26 : 1;m.transparent=xray;m.depthWrite=!xray;m.needsUpdate=true;
  });dirty=true;
 };
 const tick=()=>{
  if(dead)return;raf=requestAnimationFrame(tick);
  if(!model||!width||!height||document.hidden)return;
  if(controls.update())dirty=true;
  if(!dirty)return;dirty=false;
  // X-ray is rendered without opaque depth post-processing; full-quality AO when opaque.
  if(xray)renderer.render(scene,camera);else composer.render();
 };
 controls.addEventListener('change',()=>{dirty=true;});
 tick();
 return {
  setModel(next){
   if(model){scene.remove(model.group,model.context);model.dispose();}
   model=next;initialFit=true;
   if(next){scene.add(next.group,next.context);apply();fit();}
   else {renderer.clear();dirty=true;}
  },
  setTools(x,c){xray=x;context=c;apply();},
  reset:fit,
  dispose(){
   dead=true;cancelAnimationFrame(raf);ro.disconnect();controls.dispose();
   if(model){scene.remove(model.group,model.context);model.dispose();model=null;}
   gtao.dispose();composer.dispose();environment.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
 };
}

export function StudyViewport({boot,engine,structure,marker,cardKey,onStatus,nl=true}:{
 boot:Bootstrap;engine:ViewerEngine;structure?:Structure;marker?:string;cardKey:string;
 onStatus:(s:{key:string;status:StudyStatus})=>void;nl?:boolean;
}){
 const host=useRef<HTMLDivElement>(null),driver=useRef<Driver|null>(null);
 const [xray,setXray]=useState(true),[context,setContext]=useState(true);
 const [state,setState]=useState<{key:string;status:StudyStatus}>({key:'',status:'loading'});
 const status=state.key===cardKey?state.status:'loading';
 const callback=useRef(onStatus);callback.current=onStatus;
 useEffect(()=>()=>{driver.current?.dispose();driver.current=null;},[]);
 useEffect(()=>{
  let alive=true;
  const publish=(s:StudyStatus)=>{if(alive){setState({key:cardKey,status:s});callback.current({key:cardKey,status:s});}};
  driver.current?.setModel(null);setXray(true);setContext(true);
  if(!structure){publish('text');return;}
  publish('loading');
  const load=async()=>{
   try{
    const structures=boot.layers.flatMap(l=>l.structures),ids=new Set<string>();
    const visit=(id:string)=>{if(ids.has(id))return;ids.add(id);structures.find(s=>s.id===id)?.members?.forEach(visit);};
    visit(structure.id);
    const layers=boot.layers.filter(l=>l.status==='ready'&&(l.id==='skeleton'||l.structures.some(s=>ids.has(s.id))));
    await Promise.all(layers.map(l=>engine.ensureLayer(l.id)));
    if(!alive||!host.current)return;
    const model=engine.createStudyModel(structure.id,marker);
    if(!model){publish('text');return;}
    try {if(!driver.current)driver.current=mount(host.current);driver.current.setTools(true,true);driver.current.setModel(model);}
    catch{model.dispose();throw Error('Study renderer unavailable');}
    publish('ready');
   }catch{if(alive){driver.current?.setModel(null);publish('text');}}
  };
  void load();return()=>{alive=false;};
 },[boot,engine,structure,marker,cardKey]);
 useEffect(()=>driver.current?.setTools(xray,context),[xray,context]);
 const T=(a:string,b:string)=>nl?a:b;
 return <div className="study-live" data-state={status}>
  <div ref={host} className="study-live-host"/>
  {status==='ready'&&<div className="study-live-tools">
   <div role="group" aria-label={T('3D-bediening','3D controls')}>
    <button type="button" aria-pressed={xray} onClick={()=>setXray(v=>!v)}>X-ray</button>
    <button type="button" aria-pressed={context} onClick={()=>setContext(v=>!v)}>{T('Context','Context')}</button>
    <button type="button" onClick={()=>driver.current?.reset()}>{T('Centreer','Reset view')}</button>
   </div>
   <small>{T('Sleep om te draaien · knijp/scroll om te zoomen · twee vingers/rechtermuisknop om te verplaatsen','Drag to rotate · pinch/scroll to zoom · two fingers/right mouse to pan')}</small>
  </div>}
  {status==='loading'&&<div className="study-live-loading" role="status">{T('3D-model laden…','Loading 3D model…')}</div>}
 </div>;
}
