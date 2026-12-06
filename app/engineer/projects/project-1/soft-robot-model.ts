// Project illustrations use geometric deformation, not a calibrated physics simulation.
type V = { x: number; y: number; z: number };
type Stroke = { points: V[]; color: string; line?: number; depth: number };
type Kind = 'extend' | 'left' | 'right' | 'cw' | 'ccw';
type Tube = { base: V; length: number; radius: number; kind?: Kind; pressure?: number; rotation?: number; wall?: number; fibers?: number; grooves?: boolean; reveal?: number; shift?: number; marker?: string };
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (x = 0, y = 0, z = 0): V => ({ x, y, z });
const lerp = (a: V, b: V, t: number): V => vec(mix(a.x,b.x,t), mix(a.y,b.y,t), mix(a.z,b.z,t));
const pulse = (time: number, start = 0) => (1 - Math.cos(Math.max(0,time-start) * Math.PI / 2.8)) / 2;

export function sceneLabel(chapter: number, time: number) {
  if (chapter === 0) return 'FINISHED ACTUATOR / AT REST';
  if (chapter === 1) return time < 2.2 ? '01  PRESSURIZE THE CHAMBER' : time < 4.3 ? '02  REVEAL THE EMBEDDED FIBERS' : '03  THE SHORTER SIDE GUIDES THE BEND';
  if (chapter === 2) return time < 1.5 ? 'SAME AIR INPUT / DIFFERENT FIBER PATTERNS' : 'FIVE MOTION FAMILIES';
  if (chapter === 3) return time < 1.3 ? 'FOLLOW THE BENDING + TWISTING MODULES' : time < 4 ? '01  CONNECT END TO END' : time < 6.5 ? '02  COMBINE THEIR MOTIONS' : '03  CONNECT SIDE BY SIDE';
  if (chapter === 4) return time < 4 ? '01  ADHESIVE + GUIDED WINDING' : time < 6 ? '02  SEALING COATS' : time < 7.8 ? '03  WAIT FOR THE COATS TO CURE' : '04  TIGHT ROD REMOVAL CAN SHIFT FIBERS';
  if (chapter === 5) return time < 2.5 ? '01  OPEN THE FIRST MOLD / FIND THE GROOVE' : time < 5.5 ? '02  PLACE THE STRING IN THE GROOVE BY HAND' : time < 7.7 ? '03  TRANSFER INTO THE SECOND MOLD' : '04  SECOND POUR / ENCAPSULATE THE FIBERS';
  return time < 2.5 ? '01  RELEASE THE FINISHED CASTING' : time < 4.8 ? '02  INSPECT THE EMBEDDED FIBER PATH' : '03  A FINISHED FINGER, READY TO MOVE';
}

export function drawSoftRobot(ctx: CanvasRenderingContext2D, width: number, height: number, chapter: number, time: number) {
  ctx.clearRect(0,0,width,height);
  const scale = Math.min(width / 650, height / 470);
  const ox = width / 2, oy = height * 0.5;
  const shapes: Stroke[] = [];
  const yaw = 0.38, pitch = 0.22;
  const project = (p: V): V => {
    const x = p.x * Math.cos(yaw) + p.z * Math.sin(yaw);
    const z = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
    return vec(x, -p.y * Math.cos(pitch) + z * Math.sin(pitch), p.y * Math.sin(pitch) + z * Math.cos(pitch));
  };
  const screen = (p: V) => ({ x: ox + p.x * scale, y: oy + p.y * scale });
  function add(points: V[], color: string, line?: number, front = false) {
    const pts = points.map(project);
    shapes.push({points:pts,color,line,depth:pts.reduce((sum,p)=>sum+p.z,0)/pts.length+(front?1000:0)});
  }
  function label(text: string, p: V, color = '#bed0df', size = 10, align: CanvasTextAlign = 'center') {
    const q=screen(project(p)); ctx.save(); ctx.fillStyle=color; ctx.font=`${Math.max(8, size * Math.min(scale,1.1))}px monospace`;ctx.textAlign=align;ctx.fillText(text,q.x,q.y);ctx.restore();
  }
  function box(base: V, sx: number, sy: number, sz: number, alpha=1, color='mold') {
    const ps=[vec(-sx/2,-sy/2,-sz/2),vec(sx/2,-sy/2,-sz/2),vec(sx/2,sy/2,-sz/2),vec(-sx/2,sy/2,-sz/2),vec(-sx/2,-sy/2,sz/2),vec(sx/2,-sy/2,sz/2),vec(sx/2,sy/2,sz/2),vec(-sx/2,sy/2,sz/2)].map(p=>vec(p.x+base.x,p.y+base.y,p.z+base.z));
    const faces=[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7],[0,1,5,4]];
    faces.forEach((f,i)=>add(f.map(j=>ps[j]), color==='connector'?`rgba(${[62,93,114][i%3]},${[111,153,177][i%3]},${[139,184,202][i%3]},${alpha})`:`rgba(${[39,54,68][i%3]},${[58,78,94][i%3]},${[76,100,119][i%3]},${alpha})`));
    for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]) add([ps[a],ps[b]],`rgba(179,208,227,${alpha*.35})`,.7);
  }
  function cylinder(base: V, radius: number, length: number, color: string, alpha=1) {
    const sides=28;
    for(let j=0;j<sides;j++) {
      const a=j/sides*Math.PI*2,b=(j+1)/sides*Math.PI*2;
      add([vec(base.x+radius*Math.cos(a),base.y,base.z+radius*Math.sin(a)),vec(base.x+radius*Math.cos(a),base.y+length,base.z+radius*Math.sin(a)),vec(base.x+radius*Math.cos(b),base.y+length,base.z+radius*Math.sin(b)),vec(base.x+radius*Math.cos(b),base.y,base.z+radius*Math.sin(b))],color);
    }
    for(const y of [base.y,base.y+length]) add(Array.from({length:sides},(_,j)=>vec(base.x+radius*Math.cos(j/sides*Math.PI*2),y,base.z+radius*Math.sin(j/sides*Math.PI*2))),`rgba(172,197,212,${alpha*.7})`);
  }
  function tube(o: Tube) {
    const pressure=o.pressure??0,kind=o.kind??'left',rot=o.rotation??0,wall=o.wall??1;
    const bend=(kind==='left'?1:kind==='right'?-1:0)*pressure*1.65;
    const length=o.length*(kind==='extend'?1+pressure*.34:1+(kind==='cw'||kind==='ccw'?pressure*.04:0))+o.radius*Math.abs(bend)*.8;
    const twist=(kind==='cw'?1:kind==='ccw'?-1:0)*pressure*2.6;
    const radius=o.radius*(1+pressure*.045);
    function transform(p: V): V {return vec(o.base.x+p.x*Math.cos(rot)-p.y*Math.sin(rot),o.base.y+p.x*Math.sin(rot)+p.y*Math.cos(rot),o.base.z+p.z);}
    function center(t: number) {const r=bend===0?0:length/bend;return vec(bend===0?0:-r*(1-Math.cos(bend*t)),bend===0?length*t:r*Math.sin(bend*t),0);}
    function surface(t: number, phi: number, extra=0) {
      const a=phi+twist*t,c=center(t),radial=(radius+extra)*Math.cos(a);
      return transform(vec(c.x+radial*Math.cos(bend*t),c.y+radial*Math.sin(bend*t),(radius+extra)*Math.sin(a)));
    }
    function visible(t:number,phi:number) {
      const a=phi+twist*t,normal=vec(Math.cos(a)*Math.cos(bend*t),Math.cos(a)*Math.sin(bend*t),Math.sin(a));
      return project(vec(normal.x*Math.cos(rot)-normal.y*Math.sin(rot),normal.x*Math.sin(rot)+normal.y*Math.cos(rot),normal.z)).z>0;
    }
    const sides=28,bands=24;
    // In cutaway view a smaller blue chamber remains inside the faded silicone skin.
    if(wall<.85) {
      for(let i=0;i<bands;i++) for(let j=0;j<sides;j++) {
        const a=j/sides*Math.PI*2,b=(j+1)/sides*Math.PI*2;
        add([surface(i/bands,a,-radius*.32),surface((i+1)/bands,a,-radius*.32),surface((i+1)/bands,b,-radius*.32),surface(i/bands,b,-radius*.32)],'rgba(74,160,184,0.15)');
      }
    }
    for(let i=0;i<bands;i++) for(let j=0;j<sides;j++) {
      const a=j/sides*Math.PI*2,b=(j+1)/sides*Math.PI*2,light=68+14*Math.cos(a-.65);
      const pts=[surface(i/bands,a),surface((i+1)/bands,a),surface((i+1)/bands,b),surface(i/bands,b)];
      add(pts,`hsla(207,24%,${light}%,${wall})`);
    }
    for(const t of [0,1]) {
      add(Array.from({length:sides},(_,j)=>surface(t,j/sides*Math.PI*2)),`rgba(195,214,226,${Math.max(.24,wall)})`);
      if(wall<.85) add(Array.from({length:sides},(_,j)=>surface(t,j/sides*Math.PI*2,-radius*.35)),'rgba(26,75,94,0.8)');
    }
    const fibers=o.fibers??1,reveal=o.reveal??1,turns=kind==='cw'||kind==='ccw'?5:12;
    const dirs=kind==='cw'?[1]:kind==='ccw'?[-1]:[-1,1];
    for(const direction of dirs) {
      for(let i=0;i<360;i++) {
        const a=i/360,b=(i+1)/360;
        const phi=(t:number)=>direction*t*Math.PI*2*turns+.3+(o.shift??0)*Math.sin(t*27)*Math.exp(-t*4);
        if(!visible((a+b)/2,phi((a+b)/2)))continue;
        if(o.grooves) add([surface(a,phi(a),.2),surface(b,phi(b),.2)],'rgba(32,65,87,0.6)',1.8,true);
        if(fibers>0&&a<=reveal) add([surface(a,phi(a),.9),surface(b,phi(b),.9)],direction===1?`rgba(133,232,246,${fibers*.9})`:`rgba(235,244,245,${fibers*.75})`,.95,true);
      }
    }
    if(kind==='left'||kind==='right') for(const phi of (kind==='right'?[.44,.6,.76]:[2.38,2.54,2.7])) for(let i=0;i<64;i++) {
      if(visible((i+.5)/64,phi)&&fibers>0&&i/64<=reveal) add([surface(i/64,phi,1.1),surface((i+1)/64,phi,1.1)],`rgba(247,181,126,${fibers})`,1.15,true);
    }
    if(o.marker) {
      add([transform(center(1)),surface(1,.2,1)],o.marker,4,true);
      for(let i=0;i<16;i++)add([surface(.88+i/160,.2,1.4),surface(.88+(i+1)/160,.2,1.4)],o.marker,3,true);
    }
    return {tip:transform(center(1)),angle:rot+bend,surface,center:(t:number)=>transform(center(t)),length};
  }
  function hand(at: V, alpha=1) {
    // An outline grip indicates hand placement without obscuring the fiber path.
    const paths=[[[38,-30],[21,-26],[12,-13],[0,-5],[-3,5],[5,10],[21,3],[27,9],[15,23],[20,31],[33,23],[43,8],[55,0]],[[18,1],[29,-5],[39,-4]],[[25,9],[36,3],[44,4]]];
    for(const path of paths)add(path.map(([x,y])=>vec(at.x+x,at.y+y,at.z+50)),`rgba(226,208,191,${alpha*.85})`,1.5,true);
  }
  function ring(at: V, rotation=0, alpha=1) {
    for(const offset of [-5,5])for(let j=0;j<36;j++) {
      const a=j/36*Math.PI*2,b=(j+1)/36*Math.PI*2;
      const point=(phi:number)=>vec(at.x+24*Math.cos(phi)*Math.cos(rotation)-offset*Math.sin(rotation),at.y+24*Math.cos(phi)*Math.sin(rotation)+offset*Math.cos(rotation),at.z+24*Math.sin(phi));
      add([point(a),point(b)],`rgba(126,224,237,${alpha})`,2,true);
    }
  }
  function mold(open: number, alpha=1, y=0, tall=270) {
    for(const sign of [-1,1]) {
      const x=sign*(47+open*107);
      box(vec(x,y,-16),66,tall,82,alpha);
      // Bright recessed half-round cavity line on each opened mold face.
      for(const side of [-1,1])add([vec(x+side*15,y-tall*.44,29),vec(x+side*15,y+tall*.44,29)],`rgba(126,181,205,${alpha*.65})`,1);
      for(const yy of [-tall*.39,tall*.39])add([vec(x-20,y+yy,29),vec(x+20,y+yy,29)],`rgba(126,181,205,${alpha*.45})`,1);
    }
  }
  function flush() {
    shapes.sort((a,b)=>a.depth-b.depth);
    for(const s of shapes) {
      ctx.beginPath();s.points.forEach((p,i)=>{const q=screen(p);if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);});
      if(s.line){ctx.strokeStyle=s.color;ctx.lineWidth=s.line*Math.max(.65,scale);ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
      else{ctx.closePath();ctx.fillStyle=s.color;ctx.fill();}
    }
    shapes.length=0;
  }
  const annotations: (()=>void)[]=[];
  const kinds: Kind[]=['extend','left','right','cw','ccw'];
  const names=['Extend','Bend left','Bend right','Twist CW','Twist CCW'];
  const lineupX=[-240,-120,0,120,240];
  const motion=ease((time-1.2)/2.6);

  if(chapter===0) {
    tube({base:vec(0,-155),length:300,radius:34,kind:'left',fibers:.7});
  } else if(chapter===1) {
    const reveal=ease((time-2)/2),p=time<4.5?ease(time/2)*.9:.9-.75*pulse(time,4.5);
    const actuator=tube({base:vec(38,-145),length:290,radius:34,pressure:p,wall:mix(1,.15,reveal),fibers:1});
    const base=actuator.center(.1),inner=actuator.surface(.55,2.54);
    add([vec(base.x,base.y-50,base.z),base],'rgba(126,230,243,.8)',2,true);
    annotations.push(()=>label('AIR IN',vec(base.x,base.y-67,base.z),'#a1e7f0'));
    if(reveal>.6)annotations.push(()=>{label('HOLLOW CHAMBER',vec(125,75),'#9de5ef',10);label('FIBER-LIMITED SIDE',vec(inner.x-62,inner.y-3,inner.z),'#f6b57e',9);});
  } else if(chapter===2) {
    const p=motion*(time<4?1:.75+.25*Math.cos((time-4)*Math.PI/2.8));
    kinds.forEach((kind,i)=>{
      tube({base:vec(lineupX[i],-108),length:180,radius:15,kind,pressure:p*(i===1||i===2?.6:1),marker:i>=3?(i===3?'#ffc18d':'#9de8f3'):undefined});
      annotations.push(()=>label(names[i],vec(lineupX[i],-151),i===1||i===3?'#e5edf3':'#a9c0d2',10));
    });
  } else if(chapter===3) {
    const carry=ease((time-1.2)/2.2),side=ease((time-6.5)/1.8);
    const p=time<3.4?mix(.9,0,carry):.9*pulse(time,3.4);
    kinds.forEach((kind,i)=>{
      if(i===1||i===3)return;
      if(carry<.99)tube({base:vec(lineupX[i],-108),length:180*(1-carry*.9),radius:15*(1-carry*.8),kind,pressure:.9,wall:1-carry,fibers:1-carry,marker:i>=3?'#9de8f3':undefined});
    });
    const lowerBase=lerp(vec(-120,-108),vec(mix(35,-65,side),-150),carry);
    const lower=tube({base:lowerBase,length:mix(180,155,carry),radius:mix(15,20,carry),kind:'left',pressure:p*mix(.6,1,carry)});
    const tangent=vec(-Math.sin(lower.angle),Math.cos(lower.angle));
    const endBase=vec(lower.tip.x+tangent.x*18,lower.tip.y+tangent.y*18,lower.tip.z);
    const tipBase=lerp(vec(120,-108),lerp(endBase,vec(65,-150),side),carry);
    tube({base:tipBase,length:mix(180,mix(135,210,side),carry),radius:mix(15,19,carry),kind:'cw',pressure:p,rotation:carry*(1-side)*lower.angle,marker:'#ffc18d'});
    if(carry>.2&&side<1)ring(lerp(lower.tip,endBase,.5),lower.angle,carry*(1-side));
    if(side>0){box(vec(0,-151,-5),160,21,52,side,'connector');ring(vec(-65,-140),0,side);ring(vec(65,-140),0,side);}
    annotations.push(()=>label(side>.5?'SIDE BY SIDE':'END TO END',vec(0,-199),'#9ce1ed',11));
  } else if(chapter===4) {
    const winding=ease(time/4),coats=ease((time-4)/2),pull=ease((time-7.8)/2.4);
    cylinder(vec(0,-185-pull*75),19,370,'rgba(84,106,123,0.95)');
    const body=tube({base:vec(0,-140+pull*14),length:280,radius:33,kind:'left',fibers:1,reveal:winding,wall:.68,shift:pull*.18});
    if(coats>0)tube({base:vec(0,-140+pull*14),length:280,radius:36+coats*2,kind:'extend',fibers:0,wall:.1+coats*.16});
    if(time<4.5){
      const guide=body.surface(winding,.3);
      cylinder(vec(145,-35),25,24,'rgba(192,140,98,.9)');
      box(vec(guide.x+47,guide.y,18),35,18,28,1,'connector');
      add([vec(145,-12,15),vec(guide.x+47,guide.y,30),guide],'#f4b785',1.6,true);
      annotations.push(()=>label('WINDING GUIDE',vec(165,guide.y+30),'#a6dbe6',9));
    }
    if(pull>0)hand(vec(27,-145+pull*14));
  } else if(chapter===5) {
    const opening=ease(time/2),lay=ease((time-2.5)/3),transfer=ease((time-5.5)/2.2),pour=ease((time-7.7)/3);
    const open=opening*(1-transfer);
    mold(open,.85,0);
    const casting=tube({base:vec(0,-130),length:260,radius:31,kind:'left',grooves:true,fibers:lay,reveal:lay,wall:.92});
    if(time<5.5&&time>2.2){const contact=casting.surface(lay,.3);hand(vec(contact.x,contact.y,contact.z));add([vec(152,-100,20),vec(contact.x+37,contact.y-25,contact.z+45),contact],'#f6b680',1.8,true);}
    if(transfer>.2){
      // The open front in this diagram makes the second pour and inner casting visible.
      tube({base:vec(0,-130),length:260*pour,radius:39,kind:'extend',fibers:0,wall:.3*pour});
      if(pour<.98&&pour>0)add([vec(38,210,0),vec(38,-130+260*pour,0)],'#a4e9ed',5,true);
    }
    if(time<2.5)annotations.push(()=>label('EMPTY MOLDED GROOVE',vec(0,-193),'#bed0df',10));
    else if(time<5.5)annotations.push(()=>label('STRING FOLLOWS THE GROOVE',vec(0,-193),'#f6b680',10));
    else annotations.push(()=>label('INNER CASTING + FIBER + SECOND POUR',vec(0,-193),'#a4e9ed',9));
  } else {
    const release=ease(time/2.5),inspection=ease((time-2.5)/1.1)*(1-ease((time-4)/1)),p=time<5?0:.9*pulse(time,5);
    if(release<1)mold(release,1-release, -release*50);
    const size=1+inspection*.26;
    tube({base:vec(25,-150*size),length:300*size,radius:34*size,kind:'left',pressure:p,fibers:1});
    if(release<.95)hand(vec(57,-105+release*85),1-release);
    if(inspection>.2)annotations.push(()=>label('FIBERS HELD INSIDE THE SILICONE',vec(0,-210),'#f6b680',9));
  }
  flush();
  annotations.forEach(draw=>draw());
  // The scene phase is a readable caption rather than a fictitious pressure measurement.
  ctx.save();ctx.fillStyle='#b5cad9';ctx.font=`${width<420?8:10}px monospace`;ctx.textAlign='center';
  ctx.fillText(sceneLabel(chapter,time),width/2,height-7);ctx.restore();
}
