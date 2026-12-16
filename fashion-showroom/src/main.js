import * as THREE from 'three';
import './style.css';
const products=[
{id:1,name:'Cream Knit',cat:'clothing',label:'ОДЕЖДА',desc:'Мягкий трикотажный свитер свободного кроя.',price:429000,colors:[['Cream','#d8cdb8'],['Wine','#682d3a'],['Forest','#315542'],['Black','#252622']],emoji:'🧶'},
{id:2,name:'Rust Work Jacket',cat:'clothing',label:'ОДЕЖДА',desc:'Структурированная куртка с рабочими деталями.',price:589000,colors:[['Rust','#a94b31'],['Navy','#202f4b'],['Olive','#53613d']],emoji:'🧥'},
{id:3,name:'Court Low Forest',cat:'shoes',label:'ОБУВЬ',desc:'Низкие кроссовки с контрастной подошвой.',price:699000,colors:[['Forest','#315542'],['Red','#b52e2e'],['Black','#252622']],emoji:'👟'},
{id:4,name:'Studio Runner',cat:'shoes',label:'ОБУВЬ',desc:'Лёгкие кроссовки для повседневного движения.',price:749000,colors:[['Stone','#c5bca9'],['Blue','#456a9c'],['Green','#456b50']],emoji:'🥾'},
{id:5,name:'Oversized Grey Hoodie',cat:'clothing',label:'НОВИНКА · ОДЕЖДА',desc:'Серое худи свободного кроя с высоким воротом, молнией и объёмными рукавами.',price:499000,colors:[['Heather Grey','#aaa9a5']],emoji:'🧥',image:'/hoodie.webp'}];
let active=products[0],color=0,bag=0,size='M';const $=s=>document.querySelector(s),fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const scene=new THREE.Scene();scene.background=new THREE.Color('#292a23');const camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(0,2.6,8);camera.lookAt(0,1.5,0);
const renderer=new THREE.WebGLRenderer({canvas:$('#view'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;scene.add(new THREE.HemisphereLight(0xffffff,0x393024,2));const light=new THREE.DirectionalLight(0xffe6bf,3);light.position.set(3,6,5);scene.add(light);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:'#454438'}));floor.rotation.x=-Math.PI/2;floor.position.y=-.1;scene.add(floor);
const gold=new THREE.MeshStandardMaterial({color:'#bba77d',metalness:.6,roughness:.35}),dark=new THREE.MeshStandardMaterial({color:'#262720'});
function box(w,h,d,mat,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
box(5,.1,.35,dark,0,3,-1.5);box(5,.07,.3,gold,0,2.85,-1.5);box(5,.12,.4,dark,0,.1,-1.4);
for(let i=0;i<5;i++){const mat=new THREE.MeshStandardMaterial({color:['#6b3140','#c8b99b','#334c3b','#343b50','#a85b3f'][i]});const g=new THREE.Group();g.position.set(-1.7+i*.85,1.8,-1.35);box(.55,.9,.18,mat,0,0,0,g);box(.2,.65,.18,mat,-.36,-.05,0,g).rotation.z=-.15;box(.2,.65,.18,mat,.36,-.05,0,g).rotation.z=.15;scene.add(g)}
const hero=new THREE.Group();scene.add(hero);
function drawHero(){
hero.clear();
const mat=new THREE.MeshStandardMaterial({color:active.colors[color][1],roughness:.88});
const seam=new THREE.MeshStandardMaterial({color:'#d1d0ca',roughness:.9});
const darkZip=new THREE.MeshStandardMaterial({color:'#777772',metalness:.45,roughness:.4});
function roundedPanel(w,h,d,r,material,x,y,z,parent=hero){
 const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
 const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:8});g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.position.set(x,y,z-d/2);m.castShadow=true;parent.add(m);return m;
}
if(active.cat==='shoes'){
 box(1.35,.22,.58,new THREE.MeshStandardMaterial({color:'#eee9dc'}),0,.1,0,hero);
 const toe=new THREE.Mesh(new THREE.SphereGeometry(.34,28,18),mat);toe.scale.set(1.25,.55,.9);toe.position.set(.35,.32,0);hero.add(toe);box(.45,.38,.5,mat,-.35,.3,0,hero);
}else if(active.id===5){
 // Oversized half-zip hoodie: relaxed body, dropped shoulders and full sleeves.
 roundedPanel(1.42,1.48,.48,.18,mat,0,.57,0);
 for(const side of [-1,1]){
  const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.205,.78,8,16),mat);
  sleeve.position.set(side*.88,.48,.015);sleeve.rotation.z=side===-1?-.27:.27;sleeve.castShadow=true;hero.add(sleeve);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.205,.22,.22,24),mat);
  cuff.position.set(side*1.04,-.13,.015);cuff.rotation.z=side===-1?-.27:.27;hero.add(cuff);
 }
 // High collar and hood behind the neck.
 const collar=new THREE.Mesh(new THREE.CylinderGeometry(.39,.43,.36,32,1,true),mat);
 collar.position.set(0,1.39,-.035);collar.castShadow=true;hero.add(collar);
 const hood=new THREE.Mesh(new THREE.SphereGeometry(.48,32,24),mat);
 hood.scale.set(1,.78,.48);hood.position.set(0,1.58,-.27);hood.castShadow=true;hero.add(hood);
 // Front half zipper and pull tab.
 box(.035,.43,.035,darkZip,0,1.13,.27,hero);
 box(.055,.09,.045,darkZip,0,.91,.28,hero);
 // Kangaroo pocket on the lower front.
 roundedPanel(.91,.42,.07,.07,mat,0,.24,.285);
 // Drawcords.
 for(const side of [-1,1]){
  const cord=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.28,8),seam);
  cord.position.set(side*.12,1.03,.30);cord.rotation.z=side*.08;hero.add(cord);
 }
 // Subtle panel seams.
 box(1.22,.018,.012,seam,0,-.17,.255,hero);
}else{
 roundedPanel(1.35,1.3,.38,.12,mat,0,.55,0);
 for(const s of [-1,1]){const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.75,6,12),mat);sleeve.position.set(s*.78,.5,0);sleeve.rotation.z=s*.22;hero.add(sleeve)}
}
hero.position.set(0,1.2,.2)
}
drawHero();let rot=0,drag=false,last=0;$('#view').addEventListener('pointerdown',e=>{drag=true;last=e.clientX;$('#view').setPointerCapture(e.pointerId)});$('#view').addEventListener('pointermove',e=>{if(drag){rot+=(e.clientX-last)*.009;last=e.clientX}});['pointerup','pointercancel'].forEach(ev=>$('#view').addEventListener(ev,()=>drag=false));
function resize(){const r=$('#view').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe($('#view'));resize();
function animate(t){requestAnimationFrame(animate);hero.rotation.y=rot+Math.sin(t*.0006)*.06;renderer.render(scene,camera)}animate(0);
function panel(){$('#category').textContent=active.label;$('#name').textContent=active.name;$('#desc').textContent=active.desc;$('#price').textContent=fmt(active.price)+' UZS';$('#colorName').textContent=active.colors[color][0];$('#swatches').innerHTML=active.colors.map((c,i)=>'<button class="swatch '+(i===color?'selected':'')+'" style="background:'+c[1]+'" data-i="'+i+'" aria-label="'+c[0]+'"></button>').join('');$('#swatches').querySelectorAll('button').forEach(b=>b.onclick=()=>{color=+b.dataset.i;drawHero();panel()})}
function choose(p){active=p;color=0;drawHero();panel()}
function grid(filter='all'){const list=products.filter(p=>filter==='all'||p.cat===filter);$('#grid').innerHTML=list.map(p=>'<button class="card" data-id="'+p.id+'"><div class="art">'+(p.image?'<img src="'+p.image+'" alt="'+p.name+'">':p.emoji)+'</div><div class="meta"><small>'+p.label+'</small><h3>'+p.name+'</h3><p>'+p.desc+'</p><b>'+fmt(p.price)+' UZS</b></div></button>').join('');$('#grid').querySelectorAll('.card').forEach(b=>b.onclick=()=>{choose(products.find(p=>p.id===+b.dataset.id));window.scrollTo({top:$('.showroom').offsetTop-20,behavior:'smooth'})})}
$('#sizes').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#sizes .selected')?.classList.remove('selected');b.classList.add('selected');size=b.textContent});
document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{document.querySelector('.filters .active').classList.remove('active');b.classList.add('active');grid(b.dataset.filter)});
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2200)}
$('#add').onclick=()=>{bag++;$('#count').textContent=bag;toast(active.name+' · '+size+' добавлен в корзину')};$('#cart').onclick=()=>toast(bag?'В корзине товаров: '+bag:'Корзина пока пуста');panel();grid();