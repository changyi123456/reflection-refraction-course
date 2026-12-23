(() => {
'use strict';
const $=s=>document.querySelector(s), fig=$('figure[data-lab]'), id=fig.dataset.lab;
const model=$('#model'), picture=$('#picture'), tools=$('.lab-tools'), modal=$('.wide-lab');
const canvas=model.querySelector('canvas'), g=canvas.getContext('2d'), controls=$('.lab-controls');
const W=480,H=252,T=2*Math.PI, rad=T/360, {cos,sin,sqrt,abs,round,hypot}=Math;
const mint='#74ebc3', gold='#ffd17c', sky='#7fcfff', paper='#f8f6e9', faint='#b9d3d3', grid='#426063', axis='#68888a';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const state={},sliders={},defaults={};
let paint, calculate, draw, gesture, action, ticker=0, run=null, ac, generation=0;
const num=(v,d=0)=>Number(v).toFixed(d).replace(/^-/,'−');
const deg=v=>num(v)+"°";
function line(x,y,u,v,c=grid,width=1,dash=[]){
 g.beginPath();g.setLineDash(dash);g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=width;g.stroke();g.setLineDash([]);
}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
function rect(x,y,w,h,c,r=0){
 g.fillStyle=c;g.beginPath();if(r&&g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill();
}
function path(points,c,width=0){
 g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
 if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
}
function arrow(x,y,u,v,c,width=2){
 const a=Math.atan2(v-y,u-x);line(x,y,u,v,c,width);
 path([[u,v],[u-9*cos(a-.44),v-9*sin(a-.44)],[u-9*cos(a+.44),v-9*sin(a+.44)]],c);
}
function text(s,x,y,c=paper,size=15,align='left',weight=600){
 g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px "PingFang TC","Noto Sans TC",system-ui,sans-serif';g.fillText(s,x,y);
}
function center(s,x,y,c,size,weight){text(s,x,y,c,size,'center',weight)}
function curve(x,y,w,amp,fn,c,width=2,dash=[]){
 g.beginPath();g.setLineDash(dash);
 for(let i=0;i<=w;i++)g.lineTo(x+i,y-amp*fn(i/w));
 g.strokeStyle=c;g.lineWidth=width;g.stroke();g.setLineDash([]);
}
function spectrumBar(x,y,w,h,mark){
 for(let i=0;i<w;i++)rect(x+i,y,1.1,h,spectrum(400+300*i/w));
 text('400',x,y+h+15,faint,14);center('550',x+w/2,y+h+15,faint,14);text('700 nm',x+w,y+h+15,faint,14,'right');
 if(mark>=400&&mark<=700){
  const m=x+w*(mark-400)/300;
  path([[m-6,y-9],[m+6,y-9],[m,y-1]],paper);
  line(m,y-1,m,y+h+2,'#152e31',2);
 }
}
function eye(x,y,c){
 path([[x-16,y],[x-7,y-8],[x+6,y-8],[x+16,y],[x+6,y+8],[x-7,y+8]],paper);
 dot(x,y,7,'#0b3339');dot(x,y,4.6,c);dot(x-1.5,y-2,1.6,'white');
}
function guide(question,limit,desc){
 $('.experiment').textContent=question;$('.assume').textContent=limit;
 canvas.setAttribute('aria-label',desc);
}
function range(key,label,lo,hi,step,value,fmt){
 const wrap=document.createElement('label');wrap.className='adjust';wrap.htmlFor=key;
 const span=document.createElement('span');span.textContent=label;
 const field=document.createElement('input');Object.assign(field,{type:'range',id:key,min:lo,max:hi,step,value});
 const number=document.createElement('output');number.htmlFor.add(key);
 wrap.append(span,field,number);controls.append(wrap);
 state[key]=defaults[key]=value;sliders[key]={field,number,fmt};
 field.oninput=()=>change(key,+field.value);
}
function row(){const node=document.createElement('div');node.className='lab-buttons';controls.append(node);return node}
function button(group,label,fn,primary=false){
 const el=document.createElement('button');el.type='button';el.textContent=label;
 el.className=primary?'lab-action':'lab-aux';el.onclick=fn;group.append(el);return el;
}
function change(key,v){
 const {field}=sliders[key];field.value=v;state[key]=+field.value;
 if(run?.key===key)stop();refresh();
}
function stats(a,b,c,d){
 const root=$('.readouts');root.replaceChildren();
 for(const [k,v] of [[a,b],[c,d]]){
  const cell=document.createElement('div'),value=document.createElement('b');
  value.textContent=v;cell.append(k,value);root.append(cell);
 }
}
function sync(key){
 const {field,number,fmt}=sliders[key];field.value=state[key];
 number.value=fmt(state[key]);field.setAttribute('aria-valuetext',number.value);
}
function refresh(){
 for(const k in sliders)sync(k);
 paint=calculate();render();
}
function render(){
 if(model.hidden)return;
 const scale=canvas.width/W;g.setTransform(scale,0,0,scale,0,0);
 g.lineCap='round';g.lineJoin='round';
 const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#143b40');bg.addColorStop(1,'#0c232d');
 rect(0,0,W,H,bg);draw(paint);
}
function stop(){
 generation++;cancelAnimationFrame(ticker);
 run=null;if(action)action.textContent=action.dataset.start;
}
function playButton(node,label,play){
 action=button(node,label,()=>run?stop():play(),true);action.dataset.start=label;
}
function scan(key,from,to,seconds){
 stop();run={type:'scan',key};action.textContent='暫停';
 const t0=performance.now();
 function step(t){
  const s=clamp((t-t0)/(seconds*1000),0,1),field=sliders[key].field;
  field.value=from+(to-from)*s;
  if(state[key]!==+field.value){state[key]=+field.value;refresh()}
  if(s<1)ticker=requestAnimationFrame(step);else stop();
 }
 step(t0);
}

const red='#ff806e', blue='#66bbff', violet='#c597ff', amber='#ffc279';
const angle=x=>num(x/rad,1)+'°', linear=(v,u)=>num(abs(v),1)+' '+u;
const direction=v=>abs(v)<1e-7?'垂直':v>0?'接近':'遠離';
function arc(x,y,r,c,a=0,b=T,thick=1.5){
 g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=c;g.lineWidth=thick;g.stroke()
}
function animate(key,lo,hi,sec=6,caption='播放'){
 const group=row();playButton(group,caption,()=>scan(key,state[key]>=hi?lo:state[key],hi,sec));
 return group
}
function speed(){
 guide('為什麼量測方向會影響讀值','固定式都卜勒雷達示意圖。','車輛速度沿車輛與雷達連線的分量');
 range('velocity','車速',10,120,5,80,v=>v+' km/h');
 range('angle','夾角',0,90,1,35,deg);
 const group=animate('angle',0,90);button(group,'垂直',()=>change('angle',90));
 calculate=()=>{
  const a=state.angle*rad,v=state.velocity,r=v*cos(a);
  stats('車速',v+' km/h','徑向速度量值',linear(r,'km/h'));return {a,v,r}
 };
 draw=({a,v,r})=>{
  const x=184,y=167,L=1.12,dx=cos(a),dy=-sin(a);
  g.save();g.translate(x,y);g.rotate(-a);
  rect(-260,-33,680,66,'#2d474e');line(-225,0,340,0,'#799191',2,[18,13]);
  rect(-39,-18,73,36,paper,10);rect(-23,-13,37,26,'#357586',5);rect(20,-11,6,22,sky,2);rect(-13,-15,18,30,'#dedecf',3);
  g.restore();
  line(x,y,445,y,faint,1,[5,5]);
  arrow(399,y+7,x+32,y+7,blue);arrow(x+34,y+15,400,y+15,amber);
  rect(401,148,31,36,grid,6);dot(410,166,6,mint);
  text('雷達',396,208,paper);arrow(x,y,x+v*L*dx,y+v*L*dy,gold,3.4);
  line(x+v*L*dx,y+v*L*dy,x+r*L,y,faint,1.4,[4,3]);
  if(r>.2)arrow(x,y,x+r*L,y,red,3);else dot(x,y,3,red);
  if(a>.1)arc(x,y,52,paper,-a,0);
  text('車輛速度',18,24,gold);text('徑向速度',18,48,red);
  text('發射波',290,228,blue);text('回波',368,228,amber)
 }
}
function flow(){
 guide('紅色與藍色在說什麼','示意圖，非病人影像。','血流方向與波束');
 range('angle','夾角（朝向探頭為 0°）',0,180,1,42,deg);
 range('legend','色階',0,1,1,0,v=>v?'反轉':'原圖');
 const group=animate('angle',0,180);button(group,'垂直',()=>change('angle',90));
 calculate=()=>{
  const a=state.angle*rad,r=cos(a);
  stats('血流',abs(r)<1e-6?'垂直於波束':r>0?'朝向探頭':'遠離探頭','徑向分量／速率',num(abs(r),2));return {a,r}
 };
 draw=({a,r})=>{
  const [toward,away]=state.legend?[blue,red]:[red,blue],col=abs(r)<1e-6?axis:r>0?toward:away;
  rect(219,13,42,33,paper,6);rect(213,36,54,11,axis,5);text('探頭',280,26);path([[226,48],[254,48],[312,245],[168,245]],'#90c6ff24');
  line(240,51,240,244,faint,1.5,[6,4]);
  g.save();g.translate(240,148);g.rotate(a-T/4);
  rect(-94,-25,188,50,'#96b2ac',24);rect(-93,-21,186,42,'#1a3441',20);
  g.globalAlpha=.24+.64*abs(r);rect(-89,-18,178,36,col,18);g.globalAlpha=1;
  for(let i=0;i<9;i++)dot(-70+i*17,10*cos(i*3),4,col);
  arrow(-56,0,61,0,paper,3);g.restore();
  text('朝向探頭',18,34,toward);text('遠離探頭',18,59,away);text('波束',321,221,sky)
 }
}
function weather(){
 guide('為什麼不同顏色不一定代表不同風速','未計入落速、波束仰角或實測資料。','三處粒子的徑向速度');
 range('bearing','運動方向',0,360,1,0,v=>({0:'東',90:'北',180:'西',270:'南',360:'東'})[v]||deg(v));
 range('velocity','速率',2,30,1,15,v=>v+' m/s');
 animate('bearing',0,360,8);
 calculate=()=>{
  const a=state.bearing*rad,v=state.velocity,dx=cos(a)*v,dy=-sin(a)*v;
  stats('西側　'+direction(dx),linear(dx,'m/s'),'東側　'+direction(-dx),linear(dx,'m/s'));return{dx,dy}
 };
 draw=({dx,dy})=>{
  const x=226,y=156;
  for(let i=30;i<137;i+=30)arc(x,y,i,grid);
  dot(x,y,6,gold);center('雷達',x,y+25,gold);text('接近',20,22,mint);text('遠離',20,45,red);text('徑向速度',356,22);
  for(const [X,Y,r,n] of [[91,y,dx,'西'],[361,y,-dx,'東'],[x,68,dy,'北']]){
   let c=abs(r)<1e-7?faint:r>0?mint:red;
   line(x,y,X,Y,c,1.3,[5,5]);dot(X,Y,15,c+'55');dot(X,Y,5,c);
   arrow(X,Y,X+dx*1.7,Y+dy*1.7,paper,2.7);
   center(n+'　'+linear(r,'m/s'),n==='北'?357:X,n==='北'?65:226,c,15)
  }
 }
}
function planet(){
 guide('為什麼要反覆測量恆星的譜線','質心、軌道及譜線均為示意，未按比例繪製，非特定系統資料。','恆星的徑向速度變化');
 range('phase','時間',0,360,1,118,v=>num(v/360,2)+' 週期');
 range('incline','軌道傾角',0,90,1,75,deg);
 animate('phase',0,360,7);
 calculate=()=>{
  const a=state.phase*rad,i=state.incline*rad,r=cos(a)*sin(i);
  stats('恆星',abs(r)<1e-6?'徑向速度為零':r>0?'遠離':'接近','譜線',abs(r)<1e-6?'無位移':r>0?'紅移':'藍移');return {a,i,r}
 };
 draw=({a,i,r})=>{
  const cx=100,cy=120;
  for(const radius of [29,81]){
   g.beginPath();g.ellipse(cx,cy,radius,Math.max(.2,radius*cos(i)),0,0,T);g.strokeStyle=axis;g.stroke()
  }
  const x=cx+29*cos(a),y=cy+29*sin(a)*cos(i);
  dot(cx-81*cos(a),cy-81*sin(a)*cos(i),6,sky);dot(x,y,19,'#ffcf6b44');dot(x,y,13,gold);dot(cx,cy,3,paper);
  center('恆星與行星',cx,22,gold);center('質心',cx,228);
  line(212,91,457,91,axis);curve(213,91,244,37,t=>cos(t*T)*sin(i),mint,2.4);
  const mark=213+244*a/T;
  line(mark,46,mark,137,faint,1,[4,4]);dot(mark,91-37*r,5,paper);center('徑向速度',335,22,mint);
  for(let n=0;n<224;n++)rect(220+n,168,1.2,28,'hsl('+(261-n*1.17)+',72%,61%)');
  for(const pos of [260,298,314,402]){
   line(pos,157,pos,166,paper,3);line(pos+21*r,168,pos+21*r,196,'#05161b',4)
  }
  text('短波長',215,222,sky);text('長波長',397,222,red)
 }
}
function pool(){
 guide('為何所見位置會改變','斜視時，局部虛像不一定位於物點正上方。','物點、折射光與反向延長線');
 range('angle','空氣中觀察角',0,62,1,45,deg);
 const group=animate('angle',0,62);button(group,'10°',()=>change('angle',10));button(group,'45°',()=>change('angle',45));
 calculate=()=>{
  const q=state.angle*rad,ray=b=>({x:Math.tan(Math.asin(sin(b)/1.333)),m:Math.tan(b)});
  const one=ray(q-.024),two=ray(q+.024),z=(two.x-one.x)/(two.m-one.m),u=one.x-z*one.m;
  stats('實深','100 cm','局部虛像的視深',num(z*100,1)+' cm');return {one,two,z,u}
 };
 draw=({one,two,z,u})=>{
  const x=120,y=95,D=117,U=x+u*D,Z=y+z*D;
  rect(0,y,W,160,'#204e66');line(0,y,W,y,sky,2);text('空氣',18,72);text('水',18,117,sky);
  line(x,y,x,y+D,axis,1,[4,4]);
  for(const ray of [one,two]){
   const p=x+ray.x*D;line(x,y+D,p,y,sky,2.2);line(p,y,p+ray.m*61,y-61,sky,2.2);
   line(p,y,U,Z,amber,2,[4,4]);line(p,y+18,p,y-16,faint,1,[4,3])
  }
  eye(x+(one.x+two.x)*D/2+(one.m+two.m)*31,y-62,mint);
  dot(x,y+D,5,paper);text('物點',x+12,y+D+8);dot(U,Z,5,amber);text('局部虛像',U-12,Z,amber,15,'right');
 }
}
function mirage(){
 guide('海市蜃樓如何形成','只畫一個物點的一條光線，也不足以判斷整幅影像正立或倒立。','熱路面上方的光線與反向延長線');
 range('amount','折射率隨高度變化',0,100,1,72,v=>v===0?'均勻':v<34?'弱':v<68?'中':'強');
 const group=animate('amount',0,100);button(group,'均勻',()=>change('amount',0));
 calculate=()=>{
  const b=state.amount/100;
  stats('光線',b?'連續彎曲':'直線','近地面折射率',b?'較小':'均勻');return{b}
 };
 draw=({b})=>{
  const grad=g.createLinearGradient(0,0,0,210);grad.addColorStop(0,'#265377');grad.addColorStop(1,'rgba(216,126,58,'+(.15+b*.65)+')');
  g.fillStyle=grad;g.fillRect(0,0,W,210);rect(0,210,W,42,'#263743');
  text('熱路面',20,231,amber);text('上方空氣',18,21);
  const x=48,y=426,dy=378;
  // In a linear index gradient the height is a cosh curve. Solve both fixed endpoints.
  const c=b?179/b:1,dx=dy/c,m=b?Math.asinh(42/(2*c*Math.sinh(dx/2))):0;


  const pathY=t=>b?54+c*(Math.cosh(dx/2+m)-Math.cosh(dx*(t-.5)-m)):54+42*t;
  const gradEnd=b?-Math.sinh(dx/2-m):42/dy;
  curve(x,0,dy,-1,pathY,sky,3);
  arrow(x+dy*.69,pathY(.69),x+dy*.75,pathY(.75),sky,2.5);
  const length=gradEnd<0?Math.min(330,114/(-gradEnd)):285;
  line(y,96,y-length,96-length*gradEnd,amber,2,[6,4]);eye(y,96,mint);dot(x,54,5,paper);
  text('反向延長線',309,232,amber)
 }
}

function sugar(){
 guide('如何用光來估飲料濃度','稜鏡與樣品界面上的臨界角','稜鏡、樣品與光線');
 range('index','樣品折射率',1.33,1.49,.001,1.36,v=>num(v,3));
 range('angle','入射角',35,79,1,61,deg);
 animate('angle',35,79);
 calculate=()=>{
  const n=state.index,a=state.angle*rad,c=Math.asin(n/1.60),t=1.6*sin(a)/n;
  stats('臨界角',angle(c),'折射角',t>1?'全反射':angle(Math.asin(t)));return{a,t,c}
 };
 draw=({a,t,c})=>{
  const x=234,y=110;
  rect(0,0,W,y,'#1c585f');rect(0,y,W,142,'#213c58');
  line(0,y,W,y,paper);line(x,12,x,231,axis,1.5,[5,4]);
  text('樣品',18,18,mint);text('稜鏡　n = 1.60',18,232,paper);
  line(x,y,x-163*sin(c),y+163*cos(c),amber,1.5,[5,5]);
  arrow(x-162*sin(a),y+162*cos(a),x,y,gold,3);
  arrow(x,y,x+161*sin(a),y+161*cos(a),t>1?gold:faint,t>1?3:1.2);
  if(t<=1){const b=Math.asin(t);arrow(x,y,x+114*sin(b),y-114*cos(b),mint,3)}
  arc(x,y,41,gold,T/4,T/4+a);text('法線',x-45,25,faint)
 }
}
function fiber(){
 guide('光為何能沿彎曲路徑傳送','圖中為局部直線段，非實際彎折半徑或損耗量測。','纖芯與包層的界面');
 range('angle','入射角',42,84,1,72,deg);
 range('index','包層折射率',1.25,1.49,.01,1.38,v=>num(v,2));
 animate('angle',42,84);
 calculate=()=>{
  const n=state.index,a=state.angle*rad,c=Math.asin(n/1.50),t=1.5*sin(a)/n;
  stats('臨界角',angle(c),'纖芯與包層',t>1?'全反射':angle(Math.asin(t)));return{a,t}
 };
 draw=({a,t})=>{
  rect(0,48,W,150,'#23495e');rect(0,99,W,48,'#386e79');text('包層',18,26,sky);text('纖芯　n = 1.50',18,225,mint);
  line(0,99,W,99,sky);line(0,147,W,147,sky);
  let x=6,y=123,dy=-24;
  for(let j=0;j<13&&x<W;j++){
   const nx=x+abs(dy)*Math.tan(a),ny=y+dy;arrow(x,y,nx,ny,gold,2.8);dot(nx,ny,3,paper);
   if(!j){line(nx,66,nx,138,faint,1,[4,3]);arc(nx,ny,19,faint,T/4,T/4+a)}
   if(t<=1){let b=Math.asin(t),l=Math.min(49/cos(b),(W-6-nx)/sin(b));arrow(nx,ny,nx+l*sin(b),ny-l*cos(b),mint,3);break}
   x=nx;y=ny;dy=dy<0?48:-48
  }
  if(t>1)text('全反射',375,224,gold)
 }
}
function rainbow(){
 guide('雨滴如何把陽光分成不同顏色','觀察者看見的整道彩虹是由許多水滴射出的光共同形成的。','水滴中紅光與紫光的光路');
 range('angle','入射角',15,84,.1,59,deg);
 range('step','光路',1,3,1,3,v=>['','進入水滴','反射一次','離開水滴'][v]);
 const group=animate('angle',15,84,8);button(group,'59°',()=>change('angle',59));
 calculate=()=>{
  const a=state.angle*rad,r=Math.asin(sin(a)/1.331),v=Math.asin(sin(a)/1.343);
  stats('紅光　與反向入射光夾角',angle(4*r-2*a),'紫光　與反向入射光夾角',angle(4*v-2*a));
  return{a,r,v}
 };
 draw=({a,r,v})=>{
  const cx=281,cy=119,R=93,x0=cx-R*cos(a),y0=cy-R*sin(a);
  dot(cx,cy,R,'#205674');arc(cx,cy,R,sky);line(x0,y0,cx,cy,faint,1,[4,3]);
  arrow(18,y0,x0,y0,paper,3);text('陽光',19,y0+20);
  for(const [b,col] of [[r,red],[v,violet]]){
   let x=x0,y=y0;
   for(let j=0;j<state.step;j++){
    const ang=[a-b,Math.PI+a-3*b,Math.PI+2*a-4*b][j];
    const dist=j===2?Math.min((x-12)/(-cos(ang)),(240-y)/sin(ang)):2*R*cos(b);
    const u=x+dist*cos(ang),w=y+dist*sin(ang);
    line(x,y,u,w,col,2);arrow(x,y,x+.54*(u-x),y+.54*(w-y),col,1.6);x=u;y=w
   }
  }
  text('紅光',399,86,red);text('紫光',399,112,violet);text('水滴',391,185,sky)
 }
}


const setup={pool,mirage,sugar,fiber,rainbow};
setup[id]();
function fit(){fig.classList.toggle('fits',fig.offsetHeight+28<=innerHeight)}
function resize(){
 const w=Math.max(480,Math.round(canvas.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1)));
 if(w!==canvas.width){canvas.width=w;canvas.height=round(w*H/W)}
 render();fit();
}
const scene=$('#scene');
const panels=scene?{scene,picture,model}:{picture,model};
function switchMode(key){
 if(key!=='model')stop();
 for(const [name,panel] of Object.entries(panels))panel.hidden=name!==key;
 for(const btn of tools.querySelectorAll('.mode')){
  btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-controls')===key));
 }
 $('.reset').hidden=$('.enlarge').hidden=key!=='model';
 resize();
}
for(const btn of tools.querySelectorAll('.mode'))btn.onclick=()=>switchMode(btn.getAttribute('aria-controls'));
const picks=scene?.querySelectorAll('.photo-picks button') || [];
for(const btn of picks)btn.onclick=()=>{
 for(const other of picks){
  const active=btn===other;
  other.setAttribute('aria-pressed',String(active));
  document.getElementById(other.getAttribute('aria-controls')).hidden=!active;
 }
 fit();
};

$('.reset').onclick=()=>{stop();Object.assign(state,defaults);refresh()};
$('.enlarge').onclick=()=>{modal.append(model);modal.showModal();resize()};
$('.exit-lab').onclick=()=>modal.close();
modal.onclose=()=>{picture.before(model);resize();$('.enlarge').focus({preventScroll:true})};
if(gesture){
 canvas.classList.add('touch');
 const locate=e=>{
  const box=canvas.getBoundingClientRect();gesture((e.clientX-box.x)*W/box.width,(e.clientY-box.y)*H/box.height);
 };
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);locate(e)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))locate(e)};
}
const observer=new ResizeObserver(resize);observer.observe(canvas);observer.observe(fig);
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',()=>{stop();observer.disconnect();ac?.close();ac=null});
window.addEventListener('pageshow',e=>{if(e.persisted){observer.observe(canvas);observer.observe(fig);resize()}});
refresh();tools.hidden=false;switchMode(scene?'scene':'model');
})();
