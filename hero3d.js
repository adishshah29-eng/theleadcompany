import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,Shape,ExtrudeGeometry,MeshPhysicalMaterial,MeshBasicMaterial,BoxGeometry,PMREMGenerator,Color,Raycaster,Vector2,Vector3,Points,BufferGeometry,Float32BufferAttribute,PointsMaterial,DirectionalLight,AmbientLight,SRGBColorSpace,ACESFilmicToneMapping,MathUtils} from './assets/vendor/three.min.js';

const root=document.documentElement;
const track=document.querySelector('.hero-track');
const canvas=document.querySelector('#stage');
const beats=[...document.querySelectorAll('.beat')];
const tags=[...document.querySelectorAll('.tag')];
const dots=[...document.querySelectorAll('.steps-dots i')];
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const ease=t=>1-Math.pow(1-clamp(t),3);
const inOut=t=>{t=clamp(t);return t*t*(3-2*t)};
const lerp=MathUtils.lerp;

let renderer;
try{
  renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
}catch(err){renderer=null}
if(!renderer||!renderer.getContext()){console.info('WebGL unavailable; showing the static hero.');root.classList.add('nogl')}
else boot();

function boot(){
  renderer.outputColorSpace=SRGBColorSpace;
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;

  const scene=new Scene();
  const camera=new PerspectiveCamera(34,1,.1,100);

  // A small studio of bright panels, baked into a reflection map so the metal has something to mirror.
  const studio=new Scene();studio.background=new Color(0x0b1622);
  const panel=(w,h,x,y,z,color,rx=0,ry=0)=>{
    const m=new Mesh(new BoxGeometry(w,h,.2),new MeshBasicMaterial({color}));
    m.position.set(x,y,z);m.rotation.set(rx,ry,0);studio.add(m);
  };
  panel(14,3,0,9,2,0xffffff,Math.PI/2.3);
  panel(3,12,-10,0,3,0xffa070,0,Math.PI/3);
  panel(3,12,10,0,-2,0x5d8cff,0,-Math.PI/3);
  panel(10,2,0,-8,4,0xffe2d0,-Math.PI/2.4);
  panel(4,4,0,2,-10,0xff582a);
  const pmrem=new PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(studio,.03).texture;
  pmrem.dispose();

  // The mark, extruded. Coordinates come straight from assets/mark.svg (54 x 44 box).
  const shapes=[
    [[0,40],[22,2],[32,2],[10,40]],
    [[16,40],[37,4],[42,13],[26,40]],
    [[32,40],[45,18],[50,27],[42,40]]
  ];
  const tones=[0xff582a,0xff6d38,0xff8247];
  const names=['Strategy','Marketing','Technology'];
  const S=.115,cx=25,cy=21;
  const blades=shapes.map((pts,i)=>{
    const sh=new Shape();
    pts.forEach(([x,y],k)=>{const px=(x-cx)*S,py=-(y-cy)*S;k?sh.lineTo(px,py):sh.moveTo(px,py)});
    sh.closePath();
    const geo=new ExtrudeGeometry(sh,{depth:.62,bevelEnabled:true,bevelThickness:.07,bevelSize:.06,bevelSegments:4,curveSegments:1});
    geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new Vector3());geo.translate(-c.x,-c.y,-c.z);const home={x:c.x,y:c.y};
    const mat=new MeshPhysicalMaterial({color:tones[i],metalness:.2,roughness:.32,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:1.7,emissive:0xff4a14,emissiveIntensity:.22});
    const mesh=new Mesh(geo,mat);
    const pivot=new Group();pivot.add(mesh);pivot.userData={i,mesh,mat,lift:0,home};
    // Each blade starts somewhere different, tumbling, and flies to its slot as the page scrolls.
    const start=[[1.2,3.6,-4,2.6,-3,1.8],[5.2,-.6,-6,-3.4,2.4,-2],[1.8,-3.4,-3,1.4,3.8,2.6]][i];
    pivot.userData.from={x:start[0],y:start[1],z:start[2],rx:start[3],ry:start[4],rz:start[5]};
    return pivot;
  });
  scene.add(new AmbientLight(0xffffff,.9));
  const key=new DirectionalLight(0xfff0e6,2.4);key.position.set(-4,6,8);scene.add(key);
  const rim=new DirectionalLight(0x6f9bff,1.6);rim.position.set(6,-2,-4);scene.add(rim);
  const logo=new Group(),funnel=new Group();funnel.rotation.z=-Math.PI/2;blades.forEach(b=>funnel.add(b));logo.add(funnel);scene.add(logo);

  // Drifting dust gives the empty space some depth and parallax.
  const N=420,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*26;pos[i*3+1]=(Math.random()-.5)*15;pos[i*3+2]=-12+Math.random()*16}
  const dustGeo=new BufferGeometry();dustGeo.setAttribute('position',new Float32BufferAttribute(pos,3));
  const dust=new Points(dustGeo,new PointsMaterial({color:0xffb089,size:.035,transparent:true,opacity:.55,depthWrite:false}));
  scene.add(dust);

  // Leads: small sparks pour in over the wide mouth, narrow to the throat and drop out of the stem.
  const L=170,leadSeed=Array.from({length:L},()=>({x:(Math.random()*2-1),z:(Math.random()-.5)*1.4,t:Math.random(),v:.55+Math.random()*.5}));
  const leadGeo=new BufferGeometry();leadGeo.setAttribute('position',new Float32BufferAttribute(new Float32Array(L*3),3));const leadPos=leadGeo.attributes.position.array;
  const leadMat=new PointsMaterial({color:0xffe2cf,size:.2,transparent:true,opacity:0,depthWrite:false});
  leadMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n  if(length(gl_PointCoord-.5)>.5) discard;')};
  const leads=new Points(leadGeo,leadMat);
  logo.add(leads);
  function moveLeads(time,amount){
    leadSeed.forEach((d,k)=>{
      const t=(d.t+time*.00006*d.v)%1,u=t<.75?t/.75:1;
      leadPos[k*3]=lerp(d.x*2.2,d.x*.3-.2,Math.pow(u,1.2));
      leadPos[k*3+1]=t<.75?lerp(3.6,-2.2,u):lerp(-2.2,-3.7,(t-.75)/.25);
      leadPos[k*3+2]=d.z*lerp(1,.25,u);
    });
    leadGeo.attributes.position.needsUpdate=true;
    leads.material.opacity=.85*amount;
  }

  const ray=new Raycaster(),mouse=new Vector2(9,9);
  let tx=0,ty=0,px=0,py=0,hover=-1,progress=0,shown=0,width=0,height=0,visible=true,live=false;
  const quiet=()=>root.classList.contains('quiet');
  const portrait=()=>width/height<.9;

  function size(){
    const r=canvas.getBoundingClientRect();
    width=Math.max(1,r.width);height=Math.max(1,r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }

  function scrollProgress(){
    if(quiet())return .3; // reduced motion: hold the assembled mark
    const r=track.getBoundingClientRect();
    const range=r.height-innerHeight;
    return range>1?clamp(-r.top/range):0;
  }

  const tmp=new Vector3();
  function frame(){
    live=false;
    const p=progress;
    const still=quiet();
    shown+=(p-shown)*(still?1:.12);
    const s=still?.36:shown;

    // Phase 1: fly in and lock together.  Phase 2: spread apart so each blade can be read.  Phase 3: merge, spin, dive through.
    const spread=inOut((s-.36)/.1)*(1-inOut((s-.68)/.1));
    const dive=ease((s-.74)/.26);
    const spin=inOut((s-.7)/.2)*Math.PI*2;
    const gap=portrait()?.3:.6;

    blades.forEach((b,i)=>{
      const d=b.userData,f=d.from;
      const a=ease((s/.34)-i*.13);
      const lift=d.lift=lerp(d.lift,hover===i&&spread>.5?1:0,.14);
      const h=d.home;
      b.position.set(lerp(f.x,h.x,a)+(i-1)*gap*spread,lerp(f.y,h.y,a),lerp(f.z,0,a)+lift*.9);
      b.rotation.set(lerp(f.rx,0,a),lerp(f.ry,0,a)+(i-1)*.2*spread,lerp(f.rz,0,a));
      d.mat.emissiveIntensity=.22+lift*.45;
    });

    px+=(tx-px)*.07;py+=(ty-py)*.07;
    logo.rotation.y=spin+px*.45+Math.sin(s*5)*.05*(1-spread);
    logo.rotation.x=py*.3;
    const fit=portrait()?.45:.9;
    logo.scale.setScalar(fit*(1+dive*.0));
    logo.position.x=portrait()?0:lerp(2.7,.9,spread)*(1-dive);
    logo.position.y=portrait()?lerp(1.2,-1.6,spread):0;

    camera.position.set(px*.5,py*.35,lerp(portrait()?17:14.5,3.4,dive));
    camera.lookAt(0,portrait()?lerp(.9,0,spread):0,0);
    moveLeads(still?9e3:performance.now(),clamp((s-.12)/.2)*(1-dive));
    dust.rotation.y=s*.9+performance.now()*.00002;
    dust.position.z=s*3;
    dust.material.opacity=.55*(1-dive*.6);

    // Hand-offs: copy beats, HUD labels, step dots, canvas fade.
    const show=still?[1,0,0]:[1-inOut((s-.22)/.1),inOut((s-.34)/.08)*(1-inOut((s-.6)/.08)),inOut((s-.74)/.1)];
    beats.forEach((el,i)=>{
      const v=show[i];
      el.style.opacity=v.toFixed(3);
      el.style.transform='translateY('+((i?1:-1)*(1-v)*26).toFixed(1)+'px)';
      el.style.visibility=v<.01?'hidden':'visible';
      el.inert=v<.6;
    });
    dots.forEach((d,i)=>d.classList.toggle('on',i===(s<.3?0:s<.7?1:2)));
    tags.forEach((t,i)=>{
      const spot=[[3.9,1.04+gap*spread],[3.7,-.46],[2.1,-1.84-gap*spread]][i];
      tmp.set(spot[0],spot[1],0);
      tmp.applyMatrix4(logo.matrixWorld);
      tmp.project(camera);
      t.style.left=((tmp.x*.5+.5)*width).toFixed(1)+'px';
      t.style.top=((-tmp.y*.5+.5)*height-18).toFixed(1)+'px';
      const v=spread>.85?1:0;
      t.style.opacity=v;t.style.visibility=v?'visible':'hidden';t.tabIndex=v?0:-1;
      t.classList.toggle('hot',hover===i);
    });
    canvas.style.opacity=String(1-.5*inOut((s-.8)/.12)-.5*inOut((s-.94)/.06));

    renderer.render(scene,camera);
    if(!still)wake();
    else if(Math.abs(p-shown)>.0005||px*px+py*py>1e-6||Math.abs(tx-px)+Math.abs(ty-py)>.001||blades.some(b=>Math.abs(b.userData.lift-(hover===b.userData.i?1:0))>.01))wake();
  }
  function wake(){if(!live&&visible){live=true;requestAnimationFrame(frame)}}

  function onScroll(){progress=scrollProgress();wake()}
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',()=>{size();onScroll()});
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)wake()}).observe(track);
  document.addEventListener('leadmotion',()=>{progress=scrollProgress();shown=progress;wake()});

  canvas.addEventListener('pointermove',e=>{
    if(quiet())return;
    const r=canvas.getBoundingClientRect();
    mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    if(e.pointerType==='mouse'){tx=mouse.x;ty=-mouse.y}
    ray.setFromCamera(mouse,camera);
    const hit=ray.intersectObjects(blades.map(b=>b.userData.mesh))[0];
    hover=hit?blades.findIndex(b=>b.userData.mesh===hit.object):-1;
    canvas.style.cursor=hover>-1&&shown>.4&&shown<.7?'pointer':'default';
    wake();
  });
  canvas.addEventListener('pointerleave',()=>{hover=-1;tx=ty=0;mouse.set(9,9);wake()});
  canvas.addEventListener('click',()=>{if(hover>-1&&shown>.4&&shown<.7)goTo(hover)});
  tags.forEach((t,i)=>{t.onclick=()=>goTo(i);t.onpointerenter=()=>{hover=i;wake()};t.onpointerleave=()=>{hover=-1;wake()};t.onfocus=()=>{hover=i;wake()};t.onblur=()=>{hover=-1;wake()}});

  // Blades map to the first three services: strategy, marketing, websites and apps.
  function goTo(i){
    const open=document.querySelectorAll('#services details');
    open.forEach((d,k)=>{d.open=k===i});
    document.querySelector('#services').scrollIntoView({behavior:quiet()?'auto':'smooth'});
  }

  size();progress=scrollProgress();shown=progress;
  root.classList.add('gl');
  document.dispatchEvent(new Event('herogl'));
  frame();
  addEventListener('load',()=>{size();onScroll()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.remove('gl')});
  canvas.addEventListener('webglcontextrestored',()=>{root.classList.add('gl');wake()});
}
