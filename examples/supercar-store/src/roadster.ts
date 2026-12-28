import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
type Point=[number,number,number]
export function studio(canvas:HTMLCanvasElement){
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.93
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,60)
const pm=new T.PMREMGenerator(renderer)
const room=new RoomEnvironment()
const env=pm.fromScene(room,.03)
room.dispose()
pm.dispose()
scene.environment=env.texture
scene.environmentIntensity=1.05
const orbit=new OrbitControls(camera,canvas)
orbit.target.set(0,.64,0)
orbit.minPolarAngle=.4
orbit.maxPolarAngle=Math.PI*.49
orbit.enableZoom=false
orbit.enablePan=false
const body=new T.MeshPhysicalMaterial({color:'#ff5713',metalness:.48,roughness:.24,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide})
const metal=(color:string,metalness=.6,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
const glass=metal('#101724',.74,.14), black=metal('#16171b'),tyre=metal('#151519',.05,.74),chrome=metal('#bfc3cc',.92,.17),rim=metal('#bfc3cc',.85,.22),red=metal('#d21d11',.4)
const led=new T.MeshBasicMaterial({color:0xffffff}),tail=new T.MeshBasicMaterial({color:0xff1520})
function mesh(g:T.BufferGeometry,m:T.Material,pos:Point=[0,0,0],parent:T.Object3D=scene){
const obj=new T.Mesh(g,m);obj.position.set(...pos);parent.add(obj);return obj
}
function box(p:Point,size:Point,m:T.Material,r=.015,parent:T.Object3D=scene){return mesh(new RoundedBoxGeometry(...size,2,r),m,p,parent)}
function stripe(p:Point[],m:T.Material,r=.009){
return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),32,r,6,false),m)
}
function skin(rows:Point[][],m:T.Material){
const g=new T.BufferGeometry(),indices:number[]=[]
const count=rows[0].length
for(let i=1;i<rows.length;i++)for(let j=1;j<count;j++){
const a=i*count+j
indices.push(a-count-1,a-1,a,a,a-count,a-count-1)
}
g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
g.setIndex(indices);g.computeVertexNormals()
return mesh(g,m)
}
// Longitudinal stations: axle direction, centre height, fender height, half beam.
const stations=[[-2.35,.49,.46,.74],[-2.24,.59,.63,.94],[-1.95,.678,.78,1.01],[-1.48,.73,.921,1.054],[-1.1,.78,.88,1.01],[-.78,.798,.797,.96],[0,.77,.79,.96],[.67,.82,.862,1.012],[1.39,.864,.98,1.09],[2,.846,.875,1.025],[2.28,.86,.848,.965]]
const profile=new T.CatmullRomCurve3(stations.map(a=>new T.Vector3(a[0],a[1],a[2])))
function wheelArch(x:number){const d=Math.min(Math.abs(x+1.452),Math.abs(x-1.42));return d<.465?.408+Math.sqrt(.465**2-d*d):.19}
for(const s of [-1,1]){
const rows:Point[][]=[]
for(let i=0;i<=300;i++){
const f=i/30,k=Math.min(9,Math.floor(f)),v=profile.getPoint(f/10)
const x=v.x,h=v.y,y=v.z,w=s*T.MathUtils.lerp(stations[k][3],stations[k+1][3],f-k)
const low=wheelArch(x),mid=Math.max(y-.125,low+.02)
rows.push([[x,h,0],[x,h,w*.38],[x,h-.018,w*.58],[x,y-.024,w*.774],[x,y,w*.9],[x,y-.013,w*.966],[x,Math.max(y-.054,low+.015),w],[x,mid,w*1.005],[x,low+(mid-low)*.22,w*.983],[x,low,w*.99],[x,low,w*.85]])
}
skin(rows,body)
const canopy=[[-1.04,.775,.82,.76,.82],[-.82,.862,.805,.78,.85],[-.285,1.251,.644,.795,.876],[-.135,1.296,.63,.81,.88],[.46,1.303,.62,.854,.872],[.72,1.246,.635,.88,.84],[1.32,.93,.715,.895,.77],[1.58,.85,.77,.85,.8]]
const roof:Point[][]=canopy.map(([x,h,w,y,b])=>[[x,h,0],[x,h-.01,s*w*.62],[x,h-.042,s*w],[x,y,s*b]])
skin(roof,glass)
skin(roof.slice(2,6).map(row=>row.slice(0,3).map(([x,y,z]):Point=>[x,y+.01,z])),body)
stripe(roof.map(row=>row[2]),body,.029)
stripe(roof.map(row=>row[3]),black,.022)
skin([[[.45,1.255,.632*s],[.855,.87,.875*s],[1.84,.83,.914*s]],[[.72,1.227,.63*s],[1.33,.96,.78*s],[1.84,.84,.899*s]]],body)
stripe([[.37,1.254,.634*s],[.51,1.09,.75*s],[.665,.853,.882*s]],black,.024)
stripe([[-.8,.775,.898*s],[-.914,.63,.979*s],[-.852,.294,.973*s],[.24,.26,.973*s],[.608,.739,1.001*s],[.607,.825,.943*s]],black,.006)
stripe([[-.88,.159,.966*s],[.08,.157,.992*s],[.95,.19,1.036*s]],black,.043)
skin([[[.18,.27,.986*s],[.66,.657,1.026*s],[.94,.76,1.044*s]],[[.23,.245,.986*s],[.741,.31,1.024*s],[.881,.53,1.051*s]]],black)
stripe([[.14,.239,.99*s],[.73,.332,1.026*s],[.941,.737,1.052*s]],body,.026)
box([.268,.712,.989*s],[.163,.03,.021],black)
stripe([[-.603,.81,.86*s],[-.567,.887,1.046*s]],black,.024)
box([-.54,.923,1.079*s],[.215,.103,.155],body,.05)
box([-.437,.918,1.082*s],[.02,.079,.123],glass)
stripe([[-2.296,.538,.525*s],[-1.864,.684,.621*s],[-1.026,.766,.772*s]],black,.004)
const head:Point[]=[[-2.314,.554,.508*s],[-2.243,.617,.764*s],[-2.043,.731,.904*s]]
stripe(head,glass,.058)
stripe(head.map(([x,y,z])=>[x-.044,y+.038,z]),led,.014)
stripe(head.map(([x,y,z])=>[x-.057,y+.01,z]),led,.008)
for(const x of [-1.452,1.42]){
const y=.421,z=s*1.005
function disc(radius:number,depth:number,offset:number,m:T.Material){const o=mesh(new T.CylinderGeometry(radius,radius,depth,64),m,[x,y,z+s*offset]);o.rotation.x=Math.PI/2}
disc(.401,.244,-.073,tyre)
mesh(new T.TorusGeometry(.35,.07,18,80),tyre,[x,y,z])
disc(.326,.047,.049,black)
disc(.258,.02,.078,chrome)
box([x+.175,y,z+s*.087],[.098,.246,.046],red)
mesh(new T.TorusGeometry(.311,.014,8,64),rim,[x,y,z+s*.099])
for(let i=0;i<10;i++){
const a=i*Math.PI/5
const spoke=box([x+Math.cos(a)*.172,y+Math.sin(a)*.172,z+s*.107],[.281,.029,.033],rim,.01)
spoke.rotation.z=a+.13
const lug=a*2
if(i<5)mesh(new T.SphereGeometry(.012,8,8),chrome,[x+.052*Math.cos(lug),y+.052*Math.sin(lug),z+s*.139])
}
disc(.079,.041,.115,black)
disc(.031,.01,.14,chrome)
}
}
box([-2.241,.33,0],[.218,.352,1.795],body,.082)
box([-2.349,.303,0],[.04,.238,.942],black,.018)
box([-2.239,.156,0],[.295,.055,1.894],black)
box([2.191,.5,0],[.176,.69,1.929],body,.065)
box([2.284,.651,0],[.039,.245,1.87],black)
box([2.309,.714,0],[.02,.031,1.794],tail)
box([2.272,.252,0],[.11,.204,1.895],black)
for(const s of [-1,1]){
box([-2.34,.329,s*.699],[.042,.239,.286],black)
for(let i=0;i<4;i++)box([-2.364,.247+.051*i,s*.699],[.017,.009,.256],glass)
for(let i=0;i<5;i++)box([2.31,.239,s*(.045+.134*i)],[.14,.173,.018],tyre)
const pipe=mesh(new T.TorusGeometry(.063,.015,8,36),chrome,[2.335,.277,s*.77]);pipe.rotation.y=Math.PI/2
}
for(let i=0;i<20;i++)box([-2.372,.31,-.43+i*.045],[.01,.176,.007],glass)
const wing=new T.Group();scene.add(wing)
box([2.028,1.046,0],[.234,.053,2.1],black,.02,wing)
for(const s of [-1,1])box([1.98,.93,s*.568],[.09,.208,.037],black,.008,wing)
const map=document.createElement('canvas');map.width=map.height=256
const ctx=map.getContext('2d')!,grad=ctx.createRadialGradient(128,128,6,128,128,128)
grad.addColorStop(0,'#000d');grad.addColorStop(.64,'#0009');grad.addColorStop(1,'#0000')
ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
const texture=new T.CanvasTexture(map)
const shadow=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false})
mesh(new T.PlaneGeometry(6.65,3.28),shadow).rotation.x=-Math.PI/2
for(const x of [-1.452,1.42])for(const z of [-1,1])mesh(new T.PlaneGeometry(1.3,.77),shadow,[x,.004,z]).rotation.x=-Math.PI/2
const light=new T.DirectionalLight('#fff5e3',2.2);light.position.set(-4,7,3);scene.add(light)
function draw(){renderer.render(scene,camera);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.calls=String(renderer.info.render.calls)}
function reset(){camera.position.set(-4.83,2.23,6.53);orbit.update();draw()}
function resize(){
const {clientWidth:w,clientHeight:h}=canvas
renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=Math.max(22,2*Math.atan(.385/camera.aspect)*180/Math.PI);camera.updateProjectionMatrix();draw()
}
const observer=new ResizeObserver(resize);observer.observe(canvas)
orbit.addEventListener('change',draw);reset();resize()
return {reset,update(color:string,dark:boolean,track:boolean){body.color.set(color);rim.color.set(dark?'#393a40':'#c3c5ca');wing.visible=track;draw()},dispose(){
observer.disconnect();orbit.dispose();scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});texture.dispose();env.dispose();renderer.dispose()
}}
}

