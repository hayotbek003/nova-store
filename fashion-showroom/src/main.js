import * as THREE from 'three';
import { createHoodieView } from './hoodie-view.js';
import './style.css';
const products=[
{id:1,name:'Cream Knit',cat:'clothing',label:'ОДЕЖДА',desc:'Мягкий трикотажный свитер свободного кроя.',price:429000,colors:[['Cream','#d8cdb8'],['Wine','#682d3a'],['Forest','#315542'],['Black','#252622']],emoji:'🧶'},
{id:2,name:'Rust Work Jacket',cat:'clothing',label:'ОДЕЖДА',desc:'Структурированная куртка с рабочими деталями.',price:589000,colors:[['Rust','#a94b31'],['Navy','#202f4b'],['Olive','#53613d']],emoji:'🧥'},
{id:3,name:'Court Low Forest',cat:'shoes',label:'ОБУВЬ',desc:'Низкие кроссовки с контрастной подошвой.',price:699000,colors:[['Forest','#315542'],['Red','#b52e2e'],['Black','#252622']],emoji:'👟'},
{id:4,name:'Studio Runner',cat:'shoes',label:'ОБУВЬ',desc:'Лёгкие кроссовки для повседневного движения.',price:749000,colors:[['Stone','#c5bca9'],['Blue','#456a9c'],['Green','#456b50']],emoji:'🥾'},
{id:5,name:'Oversized Grey Hoodie',cat:'clothing',label:'НОВИНКА · ОДЕЖДА',desc:'Серое худи свободного кроя с высоким воротом, молнией и объёмными рукавами.',price:499000,colors:[['Heather Grey','#aaa9a5']],emoji:'🧥',image:'/hoodie.webp'}];
let active=products[0],color=0,bag=0,size='M';const $=s=>document.querySelector(s),fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const scene=new THREE.Scene();scene.background=new THREE.Color('#292a23');const camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(0,2.6,8);camera.lookAt(0,1.5,0);
const canvas=$('#view'), zoomPanel=$('#view-zoom'), fallback=$('#view-fallback');
let renderer, hoodieView;
try {
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.shadowMap.type=THREE.PCFShadowMap;
} catch {
 canvas.hidden=true;
 fallback.hidden=false;
}
scene.add(new THREE.HemisphereLight(0xffffff,0x393024,2));const light=new THREE.DirectionalLight(0xffe6bf,3);light.position.set(3,6,5);scene.add(light);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:'#454438'}));floor.rotation.x=-Math.PI/2;floor.position.y=-.1;scene.add(floor);
const gold=new THREE.MeshStandardMaterial({color:'#bba77d',metalness:.6,roughness:.35}),dark=new THREE.MeshStandardMaterial({color:'#262720'});
function box(w,h,d,mat,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
box(5,.1,.35,dark,0,3,-1.5);box(5,.07,.3,gold,0,2.85,-1.5);box(5,.12,.4,dark,0,.1,-1.4);
for(let i=0;i<5;i++){const mat=new THREE.MeshStandardMaterial({color:['#6b3140','#c8b99b','#334c3b','#343b50','#a85b3f'][i]});const g=new THREE.Group();g.position.set(-1.7+i*.85,1.8,-1.35);box(.55,.9,.18,mat,0,0,0,g);box(.2,.65,.18,mat,-.36,-.05,0,g).rotation.z=-.15;box(.2,.65,.18,mat,.36,-.05,0,g).rotation.z=.15;scene.add(g)}
const hero=new THREE.Group();scene.add(hero);
function drawHero(){
const isHoodie=active.id===5;
if(!renderer){
 fallback.querySelector('img').hidden=!isHoodie;
 fallback.querySelector('span').hidden=isHoodie;
 return;
}
if(isHoodie && !hoodieView){
 hoodieView=createHoodieView(canvas,zoomPanel);
 hoodieView.resize(camera.aspect);
}
hoodieView?.setActive(isHoodie);
if(isHoodie)return;
hero.traverse(object=>{
 if(!object.isMesh)return;
 object.geometry.dispose();
 object.material.dispose();
});
hero.clear();
const mat=new THREE.MeshStandardMaterial({color:active.colors[color][1],roughness:.88});
function roundedPanel(w,h,d,r,material,x,y,z,parent=hero){
 const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
 const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:8});g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.position.set(x,y,z-d/2);m.castShadow=true;parent.add(m);return m;
}
if(active.cat==='shoes'){
 box(1.35,.22,.58,new THREE.MeshStandardMaterial({color:'#eee9dc'}),0,.1,0,hero);
 const toe=new THREE.Mesh(new THREE.SphereGeometry(.34,28,18),mat);toe.scale.set(1.25,.55,.9);toe.position.set(.35,.32,0);hero.add(toe);box(.45,.38,.5,mat,-.35,.3,0,hero);
}else{
 roundedPanel(1.35,1.3,.38,.12,mat,0,.55,0);
 for(const s of [-1,1]){const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.75,6,12),mat);sleeve.position.set(s*.78,.5,0);sleeve.rotation.z=s*.22;hero.add(sleeve)}
}
hero.position.set(0,1.2,.2)
}
drawHero();let rot=0,drag=false,last=0;
canvas.addEventListener('pointerdown',e=>{if(active.id!==5){drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{if(drag&&active.id!==5){rot+=(e.clientX-last)*.009;last=e.clientX}});
['pointerup','pointercancel','lostpointercapture'].forEach(event=>canvas.addEventListener(event,()=>drag=false));
function resize(){
 const bounds=canvas.getBoundingClientRect();
 if(!bounds.width||!bounds.height)return;
 renderer.setSize(bounds.width,bounds.height,false);
 camera.aspect=bounds.width/bounds.height;
 camera.updateProjectionMatrix();
 hoodieView?.resize(camera.aspect);
}
let lastFrame=0;
function animate(time){
 requestAnimationFrame(animate);
 const delta=Math.min((time-lastFrame)/1000,.1);
 lastFrame=time;
 const isHoodie=active.id===5;
 renderer.shadowMap.enabled=isHoodie;
 renderer.toneMapping=isHoodie?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;
 if(isHoodie)hoodieView.render(renderer,delta);
 else{
  hero.rotation.y=rot+Math.sin(time*.0006)*.06;
  renderer.render(scene,camera);
 }
}
if(renderer){new ResizeObserver(resize).observe(canvas);resize();requestAnimationFrame(animate)}
function panel(){$('#category').textContent=active.label;$('#name').textContent=active.name;$('#desc').textContent=active.desc;$('#price').textContent=fmt(active.price)+' UZS';$('#colorName').textContent=active.colors[color][0];$('#swatches').innerHTML=active.colors.map((c,i)=>'<button class="swatch '+(i===color?'selected':'')+'" style="background:'+c[1]+'" data-i="'+i+'" aria-label="'+c[0]+'"></button>').join('');$('#swatches').querySelectorAll('button').forEach(b=>b.onclick=()=>{color=+b.dataset.i;drawHero();panel()})}
function choose(p){active=p;color=0;drawHero();panel()}
function grid(filter='all'){const list=products.filter(p=>filter==='all'||p.cat===filter);$('#grid').innerHTML=list.map(p=>'<button class="card" data-id="'+p.id+'"><div class="art">'+(p.image?'<img src="'+p.image+'" alt="'+p.name+'">':p.emoji)+'</div><div class="meta"><small>'+p.label+'</small><h3>'+p.name+'</h3><p>'+p.desc+'</p><b>'+fmt(p.price)+' UZS</b></div></button>').join('');$('#grid').querySelectorAll('.card').forEach(b=>b.onclick=()=>{choose(products.find(p=>p.id===+b.dataset.id));window.scrollTo({top:$('.showroom').offsetTop-20,behavior:'smooth'})})}
$('#sizes').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#sizes .selected')?.classList.remove('selected');b.classList.add('selected');size=b.textContent});
document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{document.querySelector('.filters .active').classList.remove('active');b.classList.add('active');grid(b.dataset.filter)});
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2200)}
$('#add').onclick=()=>{bag++;$('#count').textContent=bag;toast(active.name+' · '+size+' добавлен в корзину')};$('#cart').onclick=()=>toast(bag?'В корзине товаров: '+bag:'Корзина пока пуста');panel();grid();
