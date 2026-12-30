import * as THREE from 'three';

const { PI, cos, sin, sqrt, abs, max, min } = Math, TAU = 2 * PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const templates = new Map(), paints = new WeakMap(), textures = new Map();

function random(seed) {
  return () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
}

// Pitted biscuit crumb, fine powdered sugar and confectioner's glaze.
// All texture data is local, tileable, deterministic and shared between copies.
function grain(name) {
  if (textures.has(name)) return textures.get(name);
  const n = 256, data = new Uint8Array(n*n*4), rand = random(810);
  const noise = new Float32Array(n*n);
  for (let i=0; i<n*n; ++i) noise[i] = rand()-.5;
  function sample(u, v, f) {
    const x = u / n * f, y = v / n * f, i = x|0, j = y|0, a = x-i, b = y-j;
    const k = (j%f)*n, l = ((j+1)%f)*n;
    return (noise[k+i]*(1-a)+noise[k+(i+1)%f]*a)*(1-b)
      + (noise[l+i]*(1-a)+noise[l+(i+1)%f]*a)*b;
  }
  for (let j=0,i=0; j<n; ++j) for (let k=0; k<n; ++k,i++) {
    const pore = noise[i], f = sample(k,j,64);
    let g = name === 'biscuit' ?
      183+45*sample(k,j,8)+47*sample(k,j,32)+50*f+60*pore-90*max(0,f*3+pore-.8)
      : name === 'sugar' ? 184 + 122*pore + 18*f
      : 129+141*pore+76*f;
    g = min(255,max(0,g));
    data.set([g,g,g,255],i*4);
  }
  const t = new THREE.DataTexture(data,n,n);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipMapLinearFilter;
  t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  textures.set(name,t);
  return t;
}

function finish(color, roughness=.35, kind=null, strength=.0008) {
  const m = new THREE.MeshStandardMaterial({color,roughness});
  if (kind) {
    m.bumpMap=grain(kind);
    m.bumpScale=strength;
    if (kind!=='fine') m.map=m.bumpMap;
  }
  m.envMapIntensity=roughness < .28 ? 1.24 : 1;
  return m;
}
const icing = finish(0xfff8ea,.47,'fine',.00024);
const ivory = finish(0xfff5e1,.225);
const cherry = finish(0xd71024,.225);
const vanilla = finish(0xfffbee,.54,'fine',.0006);
const dark = finish(0x371714,.25);
const gold = finish(0xffb521,.23);
const pine = finish(0x049774,.26);
const tint = (m, color) => {
  if (color==null) return m;
  let cache=paints.get(m);
  if (!cache) { cache=new Map(); paints.set(m,cache); }
  let x=cache.get(color);
  if (!x) {
    x=m.clone();
    x.color.set(color);
    if (cache.size>=256) cache.delete(cache.keys().next().value);
    cache.set(color,x);
  }
  return x;
};

// Assemble small details per finish in one indexed mesh, then normalize once.
function bakery() {
  const bins = new Map();
  function add(g,m) {
    let dst=bins.get(m);
    if (!dst) { dst={p:[], n:[], u:[], f:[]}; bins.set(m,dst); }
    const off=dst.p.length/3, a=g.attributes;
    for(const v of a.position.array) dst.p.push(v);
    for(const v of a.normal.array) dst.n.push(v);
    for(const v of a.uv.array) dst.u.push(v);
    if (g.index) for(const j of g.index.array) dst.f.push(j+off);
    else for(let j=0;j<a.position.count;j++) dst.f.push(j+off);
  }
  function bead(m,x,y,z,a,b=a,c=a,s=12) {
    add(new THREE.SphereGeometry(1,s,max(6,Math.round(s*.65))).scale(a,b,c).translate(x,y,z),m);
  }
  function ribbon(m, points, r, segments=14, sides=7, caps=true, loop=false) {
    const path = new THREE.CatmullRomCurve3(points.map(p=>V(...p)),loop);
    add(new THREE.TubeGeometry(path, segments,r,sides,loop),m);
    if (caps&&!loop) for(const p of [points[0],points[points.length-1]])
      bead(m,p[0],p[1],p[2],r,r,r,sides);
  }
  function pack(base) {
    const group = new THREE.Group(), bounds = new THREE.Box3();
    for(const [m,d] of bins) {
      const g = buffer(d.p,d.n,d.u,d.f);
      g.computeBoundingBox();
      bounds.union(g.boundingBox);
      const mesh=new THREE.Mesh(g,m);
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
    }
    const c=bounds.getCenter(V()), size=bounds.getSize(V()), s=1/max(size.x,size.y);
    for(const mesh of group.children) {
      mesh.geometry.translate(-c.x,-c.y,-bounds.min.z).scale(s,s,s);
      mesh.geometry.computeBoundingSphere();
    }
    return {group,base};
  }
  return {add,bead,ribbon,pack};
}
function buffer(p,n,u,f) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
  g.setIndex(f);
  if (n) g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  else g.computeVertexNormals();
  return g;
}

// The stripes follow the actual candy surface, including the curled ends.
// Each ring gives position and surface normal as functions of polar angle.
function candyStripe(b, rings, sectors, bands, invert=false) {
  for (const [from,to,mat,steps] of bands) {
    const p=[],n=[],u=[],f=[];
    for (let i=0;i<sectors;i++) {
      const offset=p.length/3;
      for(let j=0;j<rings.length;j++) for(let k=0;k<=steps;k++) {
        const a=(i+from+(to-from)*k/steps)/sectors;
        const [x,y,z,nx,ny,nz]=rings[j](TAU*a);
        p.push(x,y,z); n.push(nx,ny,nz); u.push(a,j/(rings.length-1));
        if (j&&k) {
          const d=offset+j*(steps+1)+k, c=d-1, h=d-steps-1, g=h-1;
          if (j>1) f.push(g,...(invert?[c,h]:[h,c]));
          if (j<rings.length-1) f.push(h,...(invert?[c,d]:[d,c]));
        }
      }
    }
    b.add(buffer(p,n,u,f),mat);
  }
}
function peppermint(b) {
  const rings=[];
  for(let i=0;i<=20;i++) {
    const t=-PI*.5+PI*i/20, R=cos(t), y=sin(t), r=.5*R;
    const z=.16*y*(1+.34*R*R);
    const a=.16*R*(1+.34*(1-3*y*y)), c=.5*y, len=Math.hypot(a,c);
    rings.push(ph=>{
      const q=ph+1.01*(R-.15*R*R);
      return [cos(q)*r,sin(q)*r,z,a*cos(q)/len,a*sin(q)/len,c/len];
    });
  }
  candyStripe(b,rings,7,[[0,.44,cherry,4],[.44,.55,ivory,1],[.55,.615,cherry,1],[.615,1,ivory,4]]);
  return cherry;
}
function cane(b) {
  const r=.056, arc=.163, hi=.267, lo=-.452, tip=.133, start=hi-lo, last=start+PI*arc, L=last+hi-tip;
  const rings=[];
  function ring(t,rho=r,nz=0) {
    const angle=Math.min(PI,Math.max(0,(t-start)/arc)), a=cos(angle), c=sin(angle);
    const px=-arc*a, py=t<start?lo+t:t>last?hi-(t-last):hi+arc*c;
    const phase=t*TAU*4.5;
    rings.push(ph=>{
      const q=ph+phase, dx=-cos(q), dz=sin(q);
      return [px+dx*rho*a+c*nz*r,py-dx*rho*c+a*nz*r,rho*dz,
              dx*rho/r*a+c*nz,-dx*rho/r*c+a*nz,dz*rho/r];
    });
  }
  for(let i=4;i>0;i--) ring(0,r*cos(i*PI/8),-sin(i*PI/8));
  for(let i=0;i<=108;i++) ring(L*i/108);
  for(let i=1;i<=4;i++) ring(L,r*cos(i*PI/8),sin(i*PI/8));
  candyStripe(b,rings,1,[[0,.39,cherry,8],[.39,.51,ivory,3],[.51,.59,cherry,2],[.59,1,ivory,8]]);
  return cherry;
}
function gumdrop(b) {
  const jelly=finish(0xf02a45,.39,'sugar',.0036), sugar=finish(0xffecdf,.37);
  const profile=[[0,-.45],[.36,-.45],[.397,-.44],[.416,-.42],[.42,-.38],[.36,.1],[.34,.2],[.308,.28],[.26,.34],[.195,.394],[.134,.425],[.067,.442],[0,.447]];
  const dome=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),40);
  // Exclude the collapsed triangle on either end of each arc at the poles.
  const span=(profile.length-1)*6;
  dome.setIndex(new THREE.BufferAttribute(dome.index.array.filter((_,i)=>i%span>=3 && i%span<span-3),1));
  b.add(dome,jelly);
  const rand=random(456);
  for(let i=2;i<profile.length-1;i++) {
    const [x,y]=profile[i], [u,v]=profile[i+1], length=Math.hypot(x-u,y-v);
    const steps=Math.round(length*(x+u)*500);
    for(let j=0;j<steps;j++) {
      const q=rand(), a=rand()*TAU, r=x+(u-x)*q, h=.005+rand()*.0105;
      const g=new THREE.OctahedronGeometry(h).rotateY(rand()*TAU).rotateX(rand()*TAU);
      g.translate(r*cos(a),y+(v-y)*q,r*sin(a));
      b.add(g,rand()<.49?sugar:jelly);
    }
  }
  return jelly;
}
function lentil(b) {
  const shell=finish(0x15a491,.211);
  b.bead(shell,0,0,0,.50,.475,.235,30);
  return shell;
}

function heart(b) {
  const m=finish(0xea153b,.19);
  const shape=new THREE.Shape();
  shape.moveTo(0,.239);
  shape.bezierCurveTo(.04,.239,.083,.392,.259,.392);
  shape.bezierCurveTo(.407,.392,.505,.282,.505,.134);
  shape.bezierCurveTo(.505,-.101,.272,-.211,.065,-.411);
  shape.quadraticCurveTo(0,-.478,-.065,-.411);
  shape.bezierCurveTo(-.272,-.211,-.505,-.101,-.505,.134);
  shape.bezierCurveTo(-.505,.282,-.407,.392,-.259,.392);
  shape.bezierCurveTo(-.083,.392,-.04,.239,0,.239);
  const p=[],u=[],f=[], N=64, M=22;
  const outline=shape.getSpacedPoints(N);
  for(let i=0;i<=M;i++) {
    const a=i*PI/M-PI/2, s=cos(a), z=.22*sin(a);
    for(let j=0;j<N;j++) {
      const x=outline[j].x*s, y=outline[j].y*s;
      const crease=Math.exp(-((x/.11)**2))*min(1,max(0,.38+2*y));
      p.push(x,y,z*(1-.23*crease+.1*y));
      u.push(.5+x,.5+y);
      if (i) {
        const d=i*N+j,c=i*N+(j+1)%N;
        if(i>1) f.push(d-N,d,c-N);
        if(i<M) f.push(c-N,d,c);
      }
    }
  }
  const g=buffer(p,null,u,f);
  for(let j=0;j<N;j++) {
    g.attributes.normal.setXYZ(j,0,0,-1);
    g.attributes.normal.setXYZ(M*N+j,0,0,1);
  }
  b.add(g,m);
  return m;
}
function baked(b,shape,m,depth,edge,segments=8,z=0) {
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelSegments:4,bevelSize:edge,bevelThickness:edge,curveSegments:segments});
  g.translate(0,0,z);
  const a=g.attributes.position, t=g.attributes.uv;
  for(let i=0;i<a.count;i++) {
    t.setXY(i,.5+a.getX(i)+.23*a.getZ(i),.5+a.getY(i)+.33*a.getZ(i));
  }
  b.add(g,m);
}
function star(b) {
  const dough=finish(0xfaa443,.68,'biscuit',.0036);
  const corners=Array.from({length:10},(_,i)=>{
    const a=TAU*i/10, r=i%2?.239:.474;
    return new THREE.Vector2(sin(a)*r,cos(a)*r);
  });
  const shape=new THREE.Shape(), start=corners[0].clone().lerp(corners[9],.19);
  shape.moveTo(start.x,start.y);
  for(let i=0;i<10;i++) {
    const c=corners[i], next=corners[(i+1)%10], q=c.clone().lerp(next,.19), r=c.clone().lerp(next,.81);
    shape.quadraticCurveTo(c.x,c.y,q.x,q.y);
    shape.lineTo(r.x,r.y);
  }
  baked(b,shape,dough,.102,.029,4);
  const pts=shape.getPoints(3).slice(0,-1).map(p=>[p.x*.808,p.y*.808,.145]);
  b.ribbon(icing,pts,.021,70,8,false,true);
  b.bead(icing,0,0,.135,.06,.06,.042,12);
  for(let i=0;i<5;i++) {
    const a=TAU*i/5;
    b.bead(icing,.126*sin(a),.126*cos(a),.135,.018,.018,.014,7);
  }
  return dough;
}
function man(b) {
  const dough=finish(0xe38c40,.66,'biscuit',.0037);
  const cheeks=finish(0xf4766c,.52);
  const shape=new THREE.Shape();
  const half=[
    [0,.48],
    [.109,.48,.187,.412,.187,.307],
    [.187,.234,.149,.185,.101,.161],
    [.092,.152,.113,.154,.139,.158],
    [.227,.17,.354,.217,.364,.103],
    [.377,-.03,.187,.013,.166,-.056],
    [.152,-.116,.228,-.212,.262,-.304],
    [.314,-.444,.141,-.51,.075,-.399],
    [.037,-.335,.033,-.292,0,-.292]
  ];
  shape.moveTo(...half[0]);
  for(let i=1;i<half.length;i++) shape.bezierCurveTo(...half[i]);
  for(let i=half.length-1;i>0;i--) {
    const a=half[i],p=half[i-1];
    shape.bezierCurveTo(-a[2],a[3],-a[0],a[1],-p[p.length-2],p[p.length-1]);
  }
  baked(b,shape,dough,.085,.023,7);
  const z=.113;
  for(const d of [-1,1]) {
    const x=d*.079;
    b.bead(dark,x,.315,z,.027,.031,.019);
    b.bead(icing,x-.008,.326,z+.016,.0075,.0075,.005,7);
    b.bead(cheeks,d*.122,.262,z,.031,.019,.009);
    const cuff=[[.261,.159],[.245,.122],[.264,.084],[.247,.052],[.258,.019]];
    const boot=[[.078,-.355],[.115,-.327],[.157,-.334],[.188,-.295],[.241,-.291]];
    for(const points of [cuff,boot]) b.ribbon(icing,points.map(([x,y])=>[d*x,y,z]),.0125,13,7);
  }
  b.ribbon(icing,[[-.079,.258,z],[-.045,.227,z],[0,.218,z],[.045,.227,z],[.079,.258,z]],.013,16,8);
  b.ribbon(icing,[[-.117,.414,z],[-.071,.392,z],[-.021,.43,z],[.029,.401,z],[.079,.416,z]],.012);
  for(const d of [-1,1]) b.add(new THREE.SphereGeometry(1,12,8).scale(.052,.042,.022).rotateZ(.27*d).translate(.052*d,.111,z+.008),cherry);
  b.bead(cherry,0,.105,z+.025,.031);
  b.bead(pine,0,.008,z,.036,.036,.023);
  b.bead(cherry,0,-.098,z,.036,.036,.023);
  b.bead(pine,0,-.205,z,.036,.036,.023);
  return dough;
}

function rectangle(w,h,r) {
  const s=new THREE.Shape(), x=w/2-r, y=h/2-r;
  s.moveTo(-x,y+r);
  s.lineTo(x,y+r); s.quadraticCurveTo(x+r,y+r,x+r,y);
  s.lineTo(x+r,-y); s.quadraticCurveTo(x+r,-y-r,x,-y-r);
  s.lineTo(-x,-y-r); s.quadraticCurveTo(-x-r,-y-r,-x-r,-y);
  s.lineTo(-x-r,y); s.quadraticCurveTo(-x-r,y+r,-x,y+r);
  s.closePath();
  return s;
}
function choco(b) {
  const cocoa=finish(0x75351e,.327,'fine',.00016);
  baked(b,rectangle(.635,.97,.019),cocoa,.045,.013,4);
  const layers=[[.309,.309,.021,.051],[.307,.307,.022,.066],[.252,.252,.029,.145],
    [.242,.242,.029,.151],[.226,.226,.025,.154],[.175,.175,.017,.154],
    [.158,.158,.015,.15],[.147,.147,.014,.144],[.125,.125,.012,.143]];
  for(let j=0;j<3;j++) for(let i=0;i<2;i++) {
    const p=[],u=[],f=[];
    let N=0;
    for(let k=0;k<layers.length;k++) {
      const [w,h,r,z]=layers[k],points=rectangle(w,h,r).getPoints(3).slice(0,-1);
      N=points.length;
      points.forEach(({x,y},idx)=>{
        p.push(x+.33*(i-.5),y+.331*(j-1),z);
        u.push(x+.5,y+.5);
        if(k) {
          const a=k*N+idx, c=k*N+(idx+1)%N;
          f.push(a-N,a,c-N,c-N,a,c);
        }
      });
    }
    const start=(layers.length-1)*N;
    for(let k=1;k<N-1;k++) f.push(start,start+k+1,start+k);
    b.add(buffer(p,null,u,f),cocoa);
  }
  return cocoa;
}
function mallow(b) {
  const rose=finish(0xff91b2,.53,'fine',.0008);
  const mint=finish(0x8ddbd6,.56,'fine',.0008);
  const lemon=finish(0xffdc8c,.56,'fine',.0008);
  [rose,vanilla,mint,lemon].forEach((m,k)=>{
    const p=[];
    for(let j=0;j<=32;j++) {
      const t=j/32, a=(t*1.12+k/4)*TAU;
      p.push([.134*cos(a),t-.5,.134*sin(a)]);
    }
    b.ribbon(m,p,.134,48,13);
  });
  return rose;
}
function pretzel(b, white=false) {
  const crust=white ? finish(0xffefd2,.315,'fine',.00026) : finish(0xe88a35,.412,'biscuit',.0029);
  const curve=new THREE.CatmullRomCurve3([
    V(-.26,-.225,.112),V(-.169,-.135,.111),V(.018,.021,.088),V(.173,.244,.021),
    V(.325,.258,.008),V(.426,.14,.006),V(.388,-.076,0),V(.214,-.239,0),
    V(0,-.286,0),V(-.214,-.239,0),V(-.388,-.076,0),V(-.426,.14,.006),
    V(-.325,.258,.008),V(-.173,.244,.014),V(-.014,.03,-.034),V(.169,-.135,.111),V(.26,-.225,.112)
  ]);
  const radius=white?.084:.074;
  b.add(new THREE.TubeGeometry(curve,105,radius,13),crust);
  for(const x of [-.26,.26]) b.bead(crust,x,-.225,.112,radius);
  if(white) return crust;
  const rand=random(5387);
  for(let i=0;i<46;i++) {
    const t=(i+rand())/46, v=curve.getPointAt(t), dir=curve.getTangentAt(t), a=rand()*2.13-1.065;
    v.addScaledVector(V(-dir.y,dir.x,0).normalize(),.075*sin(a));
    v.z+=.075*cos(a);
    const g=new THREE.BoxGeometry(.012+rand()*.015,.016+rand()*.018,.017).rotateX(rand()*1.1).rotateZ(rand()*TAU);
    b.add(g.translate(...v.toArray()),icing);
  }
  return crust;
}
function bow(b) {
  const silk=finish(0xd41426,.305,'fine',.00021);
  const tail=new THREE.Shape();
  tail.moveTo(.014,.02);
  tail.bezierCurveTo(.12,.015,.15,-.11,.363,-.195);
  tail.lineTo(.255,-.216);
  tail.lineTo(.265,-.338);
  tail.bezierCurveTo(.124,-.261,.055,-.155,.014,.02);
  const left=new THREE.ExtrudeGeometry(tail,{depth:.012,bevelSize:.009,bevelThickness:.012,bevelSegments:3,curveSegments:9});
  b.add(left,silk);
  b.add(left.clone().rotateY(PI).translate(0,0,.012),silk);
  for(const d of [-1,1]) {
    const p=[],u=[],f=[],N=30,M=20;
    for(let i=0;i<N;i++) {
      const t=TAU*i/N, s=cos(t)*.5+.5, w=.064+.111*s;
      const norm=V(cos(t)*.074,0,sin(t)*.212).normalize();
      for(let j=0;j<M;j++) {
        const a=TAU*j/M, y=w*sin(a), r=.019*cos(a), fold=.013*cos(sin(a)*TAU)*(1-s);
        p.push(d*(.25+.212*cos(t)+norm.x*r-.12*y+.24*y*y), .095*s+y, .137+.074*sin(t)+norm.z*r+fold-.21*y);
        u.push(i/N,j/M);
        const h=i*M+j, k=i*M+(j+1)%M, l=((i+1)%N)*M+j, q=((i+1)%N)*M+(j+1)%M;
        if(d>0) f.push(h,k,l,k,q,l); else f.push(h,l,k,k,l,q);
      }
    }
    b.add(buffer(p,null,u,f),silk);
  }
  b.bead(silk,0,.013,.149,.112,.127,.106,20);
  return silk;
}
function flake(b) {
  const frost=finish(0xfffcf4,.402,'fine',.001);
  const hex=[];
  for(let i=0;i<6;i++) {
    const a=TAU*i/6, point=(x,y,z=0)=>[x*cos(a)+y*sin(a),-x*sin(a)+y*cos(a),z];
    hex.push(point(0,.15));
    b.ribbon(frost,[point(0,0),point(0,.463)],.028,2,9,false);
    for(const d of [-1,1]) {
      for(const [h,r] of [[.205,.112],[.335,.081]]) {
        const p=point(d*r,h+r*.797);
        b.ribbon(frost,[point(0,h),p],.022,2,8,false);
        b.bead(frost,...p,.024,.024,.023,7);
      }
    }
    b.bead(frost,...point(0,.463),.037,.037,.03,10);
    b.bead(frost,...point(.069,.119),.024,.024,.024,7);
  }
  for(let i=0;i<6;i++) b.ribbon(frost,[hex[i],hex[(i+1)%6]],.021,2,8,false);
  b.bead(frost,0,0,.017,.068,.068,.052,13);
  return frost;
}

// Low chocolate buttons and raspberry drops use the same mould, with two
// different curvatures. A tiny colour lookup keeps the sprinkles in one mesh.
function sugarButton(b,pink=false) {
  const base=pink ? finish(0xf32465,.217) : finish(0x482116,.336,'fine',.00017);
  const top=pink?.385:.146;
  const profile=[[0,0],[.433,0],[.472,.008],[.493,.03]];
  for(let i=0;i<13;i++) {
    const t=i*PI/24;
    profile.push([.5*cos(t), .054+top*sin(t)]);
  }
  const shell=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40).rotateX(PI/2);
  const span=(profile.length-1)*6;
  shell.setIndex(new THREE.BufferAttribute(shell.index.array.filter((_,i)=>i%span>=3 && i%span<span-3),1));
  b.add(shell,base);
  const dots=finish(0xfffaf0,.405);
  const colors=[0xfffdf3,0xff284f,0x06c8a9,0xffdc24,0xff78b8,0xff8024,0x65beff,0xfff3e7];
  if(!pink) {
    const data=new Uint8Array(colors.flatMap(c=>[c>>16,(c>>8)&255,c&255,255]));
    const map=new THREE.DataTexture(data,colors.length,1);
    map.colorSpace=THREE.SRGBColorSpace;
    map.needsUpdate=true;
    dots.map=map;
  }
  const rand=random(680), count=pink?181:245;
  const ico=new THREE.IcosahedronGeometry(1,0);
  ico.setAttribute('normal',ico.getAttribute('position').clone());
  for(let j=0;j<count;j++) {
    const angle=j*2.39996323+.028*rand();
    const q=(j+.45)/count;
    const r=pink ? .499*sqrt(q*(1.88-.88*q)) : .484*sqrt(q);
    const x=r*cos(angle), y=r*sin(angle), z=.054+top*sqrt(1-4*r*r);
    const h=(.79+.31*rand())*(pink?.033:.029);
    const normal=V(4*x,4*y,(z-.054)/(top*top)).normalize();
    const pos=V(x,y,z).addScaledVector(normal,h*.49);
    const g=ico.clone().rotateY(angle).scale(h,h,h).translate(pos.x,pos.y,pos.z);
    const u=((rand()*colors.length|0)+.5)/colors.length;
    for(let i=0;i<g.attributes.uv.count;i++) g.attributes.uv.setXY(i,u,.5);
    b.add(g,dots);
  }
  return base;
}
function domino(b) {
  const butter=finish(0xffcc88,.65,'biscuit',.0028);
  baked(b,rectangle(.61,.934,.067),butter,.083,.032,5);
  const rim=rectangle(.516,.83,.052).getPoints(4).slice(0,-1).map(q=>[q.x,q.y,.116]);
  b.ribbon(butter,rim,.014,82,6,false,true);
  for(const [x,y] of [[-.147,.262],[.147,.262],[0,0],[-.147,-.262],[.147,-.262]]) {
    b.bead(icing,x,y,.117,.081,.081,.048,13);
  }
  return butter;
}
function cat(b) {
  const cocoa=finish(0x4e251c,.296,'fine',.00022);
  const rose=finish(0xf78887,.386);
  // Rounded upper corners on the ears, like a pressed chocolate mould.
  const head=new THREE.Shape();
  head.moveTo(-.279,.19);
  head.bezierCurveTo(-.286,.347,-.26,.485,-.223,.459);
  head.lineTo(-.114,.35);
  head.quadraticCurveTo(0,.381,.114,.35);
  head.lineTo(.223,.459);
  head.bezierCurveTo(.26,.485,.286,.347,.279,.19);
  head.bezierCurveTo(.279,.039,.127,.002,0,.002);
  head.bezierCurveTo(-.127,.002,-.279,.039,-.279,.19);
  baked(b,head,cocoa,.086,.036,7,.056);
  b.bead(cocoa,0,-.196,.053,.22,.266,.144,20);
  b.ribbon(cocoa,[[.039,-.381,.011],[.222,-.37,.011],[.34,-.277,.011],[.36,-.151,.011],[.417,-.054,.011]],.052,25,10);
  for(const d of [-1,1]) {
    b.bead(cocoa,.143*d,-.321,.066,.103,.119,.097,12);
    b.bead(cocoa,.078*d,-.406,.15,.081,.059,.067,12);
    b.bead(icing,.117*d,.197,.18,.057,.063,.029,12);
    b.bead(dark,.11*d,.197,.204,.023,.04,.013,10);
    b.bead(icing,.11*d-.008,.215,.215,.009,.009,.006,7);
    b.ribbon(icing,[[0,.121,.185],[.032*d,.091,.185],[.071*d,.108,.185]],.011,8,7);
    for(const dy of [-1,1]) b.ribbon(icing,[[.159*d,.11+.018*dy,.183],[.24*d,.11+.028*dy,.183]],.007,2,6);
  }
  b.bead(rose,0,.135,.19,.035,.024,.016);
  b.bead(gold,0,-.044,.18,.045,.045,.032);
  return cocoa;
}
function bear(b) {
  const amber=finish(0xfa8510,.185);
  amber.transparent=true;
  amber.opacity=.90;
  const mould=(x,y,z,a,c,d,rotation=0,detail=14)=>{
    b.add(new THREE.SphereGeometry(1,detail,10).scale(a,c,d).rotateZ(rotation).translate(x,y,z),amber);
  };
  mould(0,.234,0,.219,.202,.139,0,20);
  mould(0,-.109,0,.207,.28,.158,0,20);
  mould(0,.182,.123,.119,.091,.059);
  mould(0,.215,.172,.051,.035,.027);
  for(const d of [-1,1]) {
    mould(.166*d,.396,0,.093,.092,.076);
    mould(.086*d,.292,.121,.031,.034,.023);
    mould(.209*d,-.065,.047,.094,.156,.109,.44*d);
    mould(.133*d,-.358,.049,.119,.131,.126,-.21*d);
    mould(.133*d,-.373,.144,.082,.092,.038,-.21*d);
  }
  return amber;
}
const recipes={peppermint,cane,drop:gumdrop,lentil,heart,star,man,choco,mallow,pretzel,bow,flake,
  nonpareil:sugarButton,berry:b=>sugarButton(b,true),domino,ivory:b=>pretzel(b,true),cat,bear};

/** Returns a placeable group. Shared materials and geometries are immutable.
 * The bounding box is centred in XY, longest XY dimension = 1, near face at z = 0. */
export function sweet(type,color=null) {
  if(!Object.prototype.hasOwnProperty.call(recipes,type)) throw new Error('Unbekannte Süßigkeit: '+type);
  if(!templates.has(type)) {
    const b=bakery(), base=recipes[type](b);
    templates.set(type,b.pack(base));
  }
  const {group,base}=templates.get(type), instance=group.clone();
  instance.name=type;
  if(color!=null) {
    for(const child of instance.children) if(child.material===base) child.material=tint(base,color);
  }
  return instance;
}
