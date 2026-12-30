import * as T from 'three';

const {PI, sin, cos, abs, sqrt, pow, max, min, exp} = Math;
const tau=2*PI;
const sq=x=>x*x;
const signed=(a,s)=>Math.sign(a)*pow(abs(a),s);

// All of the finish is generated in memory. Long fibres run with the handle.
function finishMap(wood){
  const w=384,h=192,data=new Uint8Array(4*w*h);
  let seed=30193;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(let y=0;y<h;y++){
    const brushed=noise()*13;
    for(let x=0;x<w;x++){
      const u=x/w,v=y/h,i=(x+w*y)*4;
      if(wood){
        const s=tau*v;
        const p=sin(s*2+4*u)+.62*cos(5*s-2.9*u)+.22*sin(14*s+6*u);
        const k=s*13+1.85*p+1.8*sin(u*7-3*s)+.17*noise();
        const fibre=sin(k)+.4*sin(k*2+1.4)+.47*sin(k*3+s*3+.6*u);
        const pore=pow(.5+.5*cos(k*4+noise()*.3),8);
        const grain=15*fibre+10*cos(s*5+4*u)+10*noise()-21*pore;
        data[i]=max(23,98+grain);
        data[i+1]=max(12,46+.61*grain);
        data[i+2]=max(7,24+.28*grain);
      }else{
        const t=u-.17*v;
        const glint=48*exp(-sq((t-.155)*11))+26*exp(-sq((t-.683)*10));
        const reflection=179+glint+brushed+noise()*5+22*v-27*exp(-sq((t-.485)*7));
        data[i]=min(255,reflection*.97);
        data[i+1]=min(255,reflection);
        data[i+2]=min(255,reflection*1.04);
      }
      data[i+3]=255;
    }
  }
  const m=new T.DataTexture(data,w,h);
  m.colorSpace=T.SRGBColorSpace;
  m.wrapT=T.RepeatWrapping;
  m.magFilter=T.LinearFilter;
  m.minFilter=T.LinearMipmapLinearFilter;
  m.generateMipmaps=true;
  m.anisotropy=4;
  m.needsUpdate=true;
  return m;
}

// Sweep sections around a longitudinal axis. UVs split at the back seam.
function loft(rows, reverse=false){
  const positions=[],uv=[],faces=[],colors=[];
  const sides=rows[0].length, stride=sides+1;
  const triangle=(a,b,c)=>reverse?faces.push(a,c,b):faces.push(a,b,c);
  for(let i=0;i<rows.length;i++){
    const ring=rows[i];
    for(let j=0;j<=sides;j++){
      const [x,y,z,u,v,k=1]=ring[j%sides];
      positions.push(x,y,z);
      uv.push(u,v??j/sides);
      colors.push(k,k,k);
      if(i&&j){
        const a=i*stride+j-1;
        triangle(a-stride,a-stride+1,a);
        triangle(a-stride+1,a+1,a);
      }
    }
  }
  for(const end of [0,1]){
    const base=positions.length/3,ring=rows[end?rows.length-1:0];
    const mid=[0,0,0];
    for(const [x,y,z,u,v,k=1] of ring){
      positions.push(x,y,z);uv.push(u,v??.5);colors.push(k,k,k);
      mid[0]+=x/sides;mid[1]+=y/sides;mid[2]+=z/sides;
    }
    positions.push(...mid);uv.push(end,.5);colors.push(1,1,1);
    for(let j=0;j<sides;j++){
      const a=base+j,b=base+(j+1)%sides;
      triangle(base+sides,end?a:b,end?b:a);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(faces);g.computeVertexNormals();
  const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<rows.length*stride;i+=stride){
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,i+sides)).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
    n.setXYZ(i+sides,a.x,a.y,a.z);
  }
  return g;
}

function blade(){
  const rows=[],teeth=22,perTooth=10;
  for(let i=0;i<=teeth*perTooth;i++){
    const u=i/(teeth*perTooth),x=1.5*u-.75;
    const scallop=sqrt(max(0,1-sq((i%perTooth)/perTooth*2-1)));
    const toe=pow(max(0,1-u/.16),3);
    const heel=pow(max(0,(u-.975)/.025),2);
    const edge=.0092*scallop+.053*toe+.007*heel;
    const spine=.273+.012*sin(PI*u)-.190*pow(1-u,12);
    const height=spine-edge;
    const width=.014*(.38+.62*sqrt(1-sq(1-u)));
    // Two narrow ground faces catch a different reflection from the brushed flat.
    const bevel=(.022+.015*scallop)*min(1,height/.106);
    const row=[];
    for(const d of [1,-1]){
      const half=[
        [0,.064,1.34],[.24*bevel,.18,1.52],
        [.97*bevel,.507-.071*scallop,1.11],[bevel,.535-.071*scallop,.63],
        [bevel+.012*height,.55,.72],[.48*height,.82,.98],
        [.927*height,1,1.09],[.985*height,.967,1.27],[height,.72,1.36]
      ];
      if(d<0)half.reverse();
      for(const [dy,w,c] of half)row.push([x,edge+dy,d*w*width,u,dy/height,c]);
    }
    rows.push(row);
  }
  return loft(rows,true);
}

// Each profile specifies station, centre height, vertical radius and half-width.
function grip(profile,roundness=.68){
  const x0=profile[0][0],len=profile.at(-1)[0]-x0;
  const rows=profile.map(([x,cy,ry,rz])=>{
    const row=[];
    for(let j=0;j<40;j++){
      const a=tau*j/40;
      row.push([x,cy+ry*signed(cos(a),roundness),rz*signed(sin(a),roundness),(x-x0)/len]);
    }
    return row;
  });
  return loft(rows);
}

const stations=[
  [.823,.194,.082,.062],[.838,.195,.086,.068],[.864,.196,.087,.072],
  [.920,.199,.082,.074],[.994,.202,.078,.073],[1.095,.203,.079,.075],
  [1.223,.203,.084,.079],[1.350,.199,.086,.081],[1.48,.194,.084,.078],
  [1.57,.187,.081,.075],[1.646,.179,.082,.074],[1.701,.169,.09,.078],
  [1.736,.166,.089,.078],[1.755,.166,.079,.069],[1.766,.166,.058,.051],
  [1.77,.166,.031,.027]
];

function createKnife(){
  const g=new T.Group();
  g.name='Brotmesser';
  function add(name,geometry,mat){
    const o=new T.Mesh(geometry,mat);
    o.name=name;
    o.castShadow=o.receiveShadow=true;
    g.add(o);
    return o;
  }
  const brushed=finishMap(false), walnut=finishMap(true);
  const bladeFinish=new T.MeshStandardMaterial({
    map:brushed,color:0xf9fcff,metalness:.61,roughness:.26,envMapIntensity:3.4,
    vertexColors:true,bumpMap:brushed,bumpScale:.00012
  });
  const steel=new T.MeshStandardMaterial({color:0xe5e8ec,metalness:.75,roughness:.205,envMapIntensity:3.4});
  const brass=new T.MeshStandardMaterial({color:0xc99253,metalness:.79,roughness:.22,envMapIntensity:3.15});
  const wood=new T.MeshStandardMaterial({map:walnut,bumpMap:walnut,bumpScale:.00068,roughness:.345});
  const black=new T.MeshStandardMaterial({color:0x301c15,roughness:.35});
  add('Wellenschliff',blade(),bladeFinish);
  add('Kropf',grip([
    [.676,.170,.101,.016],[.686,.169,.103,.024],[.710,.169,.105,.041],
    [.739,.168,.107,.056],[.751,.17,.106,.062],[.76,.18,.097,.064],
    [.781,.19,.09,.065],[.806,.193,.085,.067],[.818,.193,.083,.066]
  ]),steel);
  const collar=(x0,x1,ry,rz)=>grip([[x0,.193,ry,rz],[x1,.194,ry,rz]]);
  add('Einlage',collar(.817,.828,.084,.067),black);
  add('Messingring',collar(.819,.825,.085,.0675),brass);
  add('Griffschalen',grip(stations),wood);
  add('Durchgehender Erl',grip(stations.map(([x,y,ry])=>[x,y,ry+.0009,.0065]),.44),steel);
  // Flush, domed nickel pins and narrow brass liners through both scales.
  const lining=new T.CylinderGeometry(.0228,.0228,2,28);
  const pin=new T.CylinderGeometry(.0188,.0188,2,28);
  const dome=new T.SphereGeometry(1,24,12);
  for(const j of [4,7,10]){
    const [x,y,,z]=stations[j];
    for(const [geo,m,d] of [[lining,brass,.0006],[pin,steel,.0011]]){
      const o=add('Niete',geo,m);
      o.scale.y=z+d;o.position.set(x,y,0);o.rotation.x=PI/2;
    }
    for(const d of [-1,1]){
      const p=add('Nietkopf',dome,steel);
      p.scale.set(.0186,.0186,.0029);p.position.set(x,y,d*(z+.001));
    }
  }
  return g;
}

let template;
// Local X points from the tip to the handle. The centre of the cutting edge
// rests at (0,0,0) on the XZ work surface.
export function makeKnife(){
  if(!template)template=createKnife();
  return template.clone();
}
