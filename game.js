import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101a2a);
scene.fog = new THREE.Fog(0x101a2a, 12, 42);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .1, 100);
camera.position.set(0,1.65,5);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));
scene.add(new THREE.HemisphereLight(0xbad7ff,0x263018,2));
const sun = new THREE.DirectionalLight(0xffffff,2.3); sun.position.set(-5,10,7); sun.castShadow=true; scene.add(sun);

const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60,60),mat(0x283b35));
floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
const grid = new THREE.GridHelper(60,60,0x668477,0x405c50); grid.position.y=.012; scene.add(grid);
for(let i=0;i<4;i++){
 const wall=new THREE.Mesh(new THREE.BoxGeometry(60,4,.5),mat(0x24344c));
 wall.position.set(0,2,i<2?-18:18); scene.add(wall);
}
for(let i=0;i<2;i++){const wall=new THREE.Mesh(new THREE.BoxGeometry(.5,4,36),mat(0x24344c));wall.position.set(i?18:-18,2,0);scene.add(wall);}

const spiders=[];
const bullets=[];
let score=0, weaponLevel=0, lastShot=0, gameStarted=false;
const weaponNames=['Web Popper','Sticky Blaster','Pulse Cannon','Swarm Buster'];
const weaponCosts=[0,30,75,150];
const weaponPower=[1,1.5,2.5,5];
const scoreEl=document.querySelector('#score'), hudScore=document.querySelector('#hudScore');
const weaponEl=document.querySelector('#weapon'), hudWeapon=document.querySelector('#hudWeapon');
const waveEl=document.querySelector('#wave');
function setScore(n){score+=n;scoreEl.textContent=score;hudScore.textContent=score;updateShop();}
function updateShop(){
 document.querySelectorAll('[data-weapon]').forEach(b=>{const l=+b.dataset.weapon;b.disabled=weaponLevel>=l||score<weaponCosts[l];b.textContent=`${weaponNames[l]} — ${weaponCosts[l]} pts${weaponLevel>=l?' ✓':''}`;});
}
function equip(l){if(l<=weaponLevel||score<weaponCosts[l])return;score-=weaponCosts[l];scoreEl.textContent=score;hudScore.textContent=score;weaponLevel=l;weaponEl.textContent=hudWeapon.textContent=weaponNames[l];updateShop();}
document.querySelectorAll('[data-weapon]').forEach(b=>b.addEventListener('click',()=>equip(+b.dataset.weapon)));
document.querySelector('#desktopShop').addEventListener('click',()=>{document.querySelector('#overlay').style.display='grid';});
document.querySelector('#start').addEventListener('click',()=>{document.querySelector('#overlay').style.display='none';gameStarted=true;});
updateShop();

const spiderGeo=new THREE.SphereGeometry(.22,12,10);
const spiderMat=mat(0x17131b,.55), eyeMat=new THREE.MeshBasicMaterial({color:0xff3b57});
function makeSpider(pos, size=1, generation=0){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.SphereGeometry(.22*size,12,10),spiderMat);body.scale.set(1,.72,1.25);body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.13*size,10,8),mat(0x332331));head.position.z=-.22*size;g.add(head);
 for(let j=0;j<2;j++){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035*size,8,6),eyeMat);eye.position.set((j?1:-1)*.07*size,-.015*size,-.32*size);g.add(eye);}
 for(let j=0;j<8;j++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.018*size,.025*size,.42*size,6),mat(0x3b2932));leg.rotation.z=(j%2?-.85:.85);leg.rotation.x=(j<4?-.55:.55);leg.position.set((j%2?1:-1)*.2*size,.02*size,(Math.floor(j/2)-1.5)*.09*size);g.add(leg);}
 g.position.copy(pos);scene.add(g);
 spiders.push({group:g,health:weaponPower[weaponLevel],size,generation,speed:1.1+Math.random()*.7,phase:Math.random()*6});
}
function spawnInitial(){makeSpider(new THREE.Vector3((Math.random()-.5)*8,.35,-5-Math.random()*6));}
for(let i=0;i<5;i++)spawnInitial();

const handSpheres=[];
const controllers=[];
for(let i=0;i<2;i++){
 const c=renderer.xr.getController(i);scene.add(c);controllers.push(c);
 const h=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),new THREE.MeshStandardMaterial({color:i?0x42d9ff:0xffb84a,roughness:.3}));scene.add(h);handSpheres.push(h);
 c.addEventListener('selectstart',()=>shootFrom(c));
}
const controllerGrips=[];
for(let i=0;i<2;i++){const g=renderer.xr.getControllerGrip(i);scene.add(g);controllerGrips.push(g);}
const raycaster=new THREE.Raycaster();
function shootFrom(source){
 if(!gameStarted)return;
 const now=performance.now();if(now-lastShot<([0,330,520,850][weaponLevel]))return;lastShot=now;
 const origin=new THREE.Vector3(),dir=new THREE.Vector3(0,0,-1);
 if(source){source.getWorldPosition(origin);source.getWorldDirection(dir);dir.negate();}
 else {camera.getWorldPosition(origin);camera.getWorldDirection(dir);}
 const b=new THREE.Mesh(new THREE.SphereGeometry(.055+weaponLevel*.018,10,8),new THREE.MeshBasicMaterial({color:[0x8cf7ff,0x4dffb2,0xffdf63,0xff5bce][weaponLevel]}));
 b.position.copy(origin);scene.add(b);bullets.push({mesh:b,dir:dir.normalize(),life:2.5,power:weaponPower[weaponLevel]});
}
addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(!renderer.xr.isPresenting)shootFrom(null);});
const clock=new THREE.Clock();
const tempVec=new THREE.Vector3();
let previousHands=[null,null];
let velocity=new THREE.Vector3();
function animate(){
 const dt=Math.min(clock.getDelta(),.04), t=clock.elapsedTime;
 if(gameStarted){
   const inVR=renderer.xr.isPresenting;
   if(inVR){
     // Gorilla/monkey locomotion: pushing a planted hand away from the body moves the player in the opposite direction.
     for(let i=0;i<2;i++){
       controllers[i].getWorldPosition(tempVec);handSpheres[i].position.copy(tempVec);
       if(previousHands[i]){
         const delta=tempVec.clone().sub(previousHands[i]);
         const nearGround=tempVec.y<1.25;
         const nearWall=Math.abs(tempVec.x)>16.8||Math.abs(tempVec.z)>16.8;
         if((nearGround||nearWall)&&delta.length()>.006){
           const push=delta.clone().multiplyScalar(-2.9);
           push.y=Math.max(-.8,Math.min(1.1,push.y));
           camera.position.add(push);
         }
       }
       previousHands[i]=tempVec.clone();
     }
     camera.position.y=Math.max(1.0,Math.min(5.5,camera.position.y));
   } else {
     const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
     const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
     if(keys['w'])camera.position.addScaledVector(forward,dt*4);
     if(keys['s'])camera.position.addScaledVector(forward,-dt*4);
     if(keys['a'])camera.position.addScaledVector(right,-dt*4);
     if(keys['d'])camera.position.addScaledVector(right,dt*4);
     if(keys[' '])camera.position.y=Math.min(4,camera.position.y+dt*3);
     camera.position.y=Math.max(1.4,camera.position.y-dt*2);
   }
   camera.position.x=THREE.MathUtils.clamp(camera.position.x,-16.5,16.5);
   camera.position.z=THREE.MathUtils.clamp(camera.position.z,-16.5,16.5);
   for(let i=spiders.length-1;i>=0;i--){
     const s=spiders[i],p=s.group.position;
     const target=new THREE.Vector3(camera.position.x,.3,camera.position.z);
     const d=target.clone().sub(p);d.y=0;
     if(d.length()>1.1)p.addScaledVector(d.normalize(),s.speed*dt);
     p.y=.28*s.size+Math.sin(t*5+s.phase)*.04;
     s.group.rotation.y=Math.atan2(d.x,d.z);
     s.group.children.forEach((child,j)=>{if(j>2)child.rotation.z=Math.sin(t*9+s.phase+j)*.15;});
   }
   for(let i=bullets.length-1;i>=0;i--){
     const b=bullets[i];b.mesh.position.addScaledVector(b.dir,dt*19);b.life-=dt;
     let hit=-1;
     for(let j=spiders.length-1;j>=0;j--)if(b.mesh.position.distanceTo(spiders[j].group.position)<.45*spiders[j].size){hit=j;break;}
     if(hit>=0){
       const s=spiders[hit];scene.remove(s.group);spiders.splice(hit,1);setScore(10*s.generation+10);
       // Every defeated spider multiplies: two smaller offspring appear, up to a safe size cap.
       if(s.generation<5){for(let k=0;k<2;k++){const offset=new THREE.Vector3((k?1:-1)*(.45*s.size),0,(Math.random()-.5)*.5);makeSpider(s.group.position.clone().add(offset),Math.max(.42,s.size*.72),s.generation+1);}}
       scene.remove(b.mesh);bullets.splice(i,1);continue;
     }
     if(b.life<=0){scene.remove(b.mesh);bullets.splice(i,1);}
   }
   waveEl.textContent=`Swarm: ${spiders.length}`;
   if(spiders.length===0)for(let i=0;i<3;i++)spawnInitial();
 }
 renderer.render(scene,camera);
}
const keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
renderer.setAnimationLoop(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
renderer.xr.addEventListener('sessionstart',()=>document.body.classList.add('vr'));
renderer.xr.addEventListener('sessionend',()=>{document.body.classList.remove('vr');previousHands=[null,null];});
