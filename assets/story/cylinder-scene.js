import * as T from './three/three.module.min.js';
import { makeParts, setGap, lighting, stage, contactShadow } from './cylinder-model.js';

const V = T.Vector3;
const point = (x,y,z) => new V(x,y,z);
const clamp = n => Math.max(0,Math.min(1,n));
const mix = (a,b,t) => a+(b-a)*t;
function ease(t,a,b){
  const x=clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
const xyz=(...coords)=>new T.CatmullRomCurve3(coords,false,'centripetal');
const robot=0x228157, error=0xcf4331, reactive=0x2361bc, proactive=0x1386b0;
const start=point(144,59,-28), split=point(91,58,-6), missed=point(94,21,32);
const grip=point(27,21,-6), socket=point(-98,41,24);
const approach=xyz(start,point(119,62,-24),split);
const deviation=xyz(split,point(91,39,16),missed);
const liftEmpty=xyz(missed,point(95,40,32),point(90,54,33));
const branches=[
  {start:7,grasp:9.05,lift:9.65,insert:13.05,release:13.53,clear:14.35,
    color:reactive,align:xyz(missed,point(94,54,34),point(62,63,19),point(29,51,-4),grip),
    carry:xyz(grip,point(27,64,-6),point(7,79,-25),point(-52,84,-29),point(-95,72,5),point(-98,64,24),socket)},
  {start:17,grasp:18.6,lift:19.2,insert:22.35,release:22.83,clear:23.65,
    color:proactive,align:xyz(split,point(62,65,-22),point(29,53,-10),grip),
    carry:xyz(grip,point(27,49,-6),point(9,65,21),point(-49,66,44),point(-94,62,31),point(-98,56,24),socket)}
];
const fov=21;
const heightAt=d=>2*d*Math.tan(fov*Math.PI/360);
const solid=color=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false});
function dot(parent,color,r){
  const mesh=new T.Mesh(new T.SphereGeometry(r,20,12),solid(color));
  parent.add(mesh);
  return mesh;
}
function tube(parent,curve,color,width=1.35){
  const geo=new T.TubeGeometry(curve,90,width,10,false);
  const path=new T.Mesh(geo,solid(color));
  parent.add(path);
  return path;
}
function show(path,fraction,opacity=1){
  path.visible=fraction>0 && opacity>0;
  path.geometry.setDrawRange(0,Math.round(fraction*90)*60);
  path.material.opacity=opacity;
}
function pulse(parent,color){
  const m=new T.Mesh(new T.RingGeometry(.85,1,48),solid(color));
  parent.add(m);
  return m;
}

// A motion clip bends in 3D during the demonstration. Its sampled vertices
// subsequently travel into the same action column on the two training rows.
function makeStrip(parent,curve,color) {
  const trail=tube(parent,curve,color);
  trail.frustumCulled=false;
  const attr=trail.geometry.getAttribute('position');
  const source=curve.getSpacedPoints(90);
  const centers=source.map(p=>p.clone());
  const side=new V(),out=new V(),vertex=new V(),tangent=new V();
  let last=0;
  return (fraction,opacity,unfold,camera,width,height,row,column)=>{
    show(trail,fraction,opacity);
    if(unfold===0 && last===0)return;
    last=unfold;
    const right=point(1,0,0).applyQuaternion(camera.quaternion);
    const up=point(0,1,0).applyQuaternion(camera.quaternion);
    const axis=point(0,0,-1).applyQuaternion(camera.quaternion);
    const middle=camera.position.clone().addScaledVector(axis,480)
      .addScaledVector(right,([.34,.591,.842][column]-.5)*width)
      .addScaledVector(up,(.5-(row ? .886 : .494))*height);
    const flight=Math.sin(Math.PI*unfold);
    centers.forEach((p,i)=>{
      p.copy(middle).addScaledVector(right,(.5-i/90)*width*.215)
        .lerp(source[i],1-unfold).addScaledVector(up,flight*(row?-15:22))
        .addScaledVector(axis,-flight*25);
    });
    // Rebuild the circular section after bending, so a twisting cut never
    // collapses to a one-pixel line on its way to the demonstration row.
    const radius=mix(1.35,height*.008,unfold);
    centers.forEach((p,i)=>{
      tangent.subVectors(centers[Math.min(i+1,90)],centers[Math.max(0,i-1)]).normalize();
      side.crossVectors(tangent,Math.abs(axis.dot(tangent))>.995?up:axis).normalize();
      out.crossVectors(tangent,side);
      for(let j=0;j<=10;j++){
        const theta=j*Math.PI/5;
        vertex.copy(p).addScaledVector(side,radius*Math.cos(theta)).addScaledVector(out,radius*Math.sin(theta));
        attr.setXYZ(i*11+j,vertex.x,vertex.y,vertex.z);
      }
    });
    attr.needsUpdate=true;
  };
}

function cameraShot(camera,t,offset){
  const focus=ease(t,0,4.9)-ease(t,7.2,10.7);
  const overhead=ease(t,13.9,16.65)-ease(t,17.6,20.5);
  const overview=ease(t,21.9,24.6);
  const yaw=-.24+.5*focus+.31*ease(t,7,12)-.39*overhead-.23*overview+offset.x;
  const pitch=.47+.18*focus+.47*overhead+.21*overview+offset.y;
  const target=point(10+16*focus-16*ease(t,9.5,12)+12*overhead+4*overview,62-9*focus+10*ease(t,8.8,10.9)-12*ease(t,11.55,13.1)-2*overhead+1*overview,2+10*focus);
  const distance=603-88*focus+54*overhead-27*overview+120*Math.min(1,Math.hypot(offset.x,offset.y)*1.75);
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(distance).add(target);
  camera.lookAt(target);camera.updateMatrixWorld();
}

function robotPose(t){
  const second=t>=16.45;
  const b=branches[+second];
  // Run the same poses in reverse, returning the cylinder to its starting spot.
  const r= t<14.85||second?t:mix(14.35,7,ease(t,14.85,15.98));
  const firstPart=1-ease(t,15.98,16.45);
  const green=ease(t,.12,2.44),red=ease(t,2.44,3.68);
  const after=ease(t,4.22,5.11)*(1-ease(t,5.8,6.75));
  const close=ease(t,3.68,4.22)*firstPart;
  const align=ease(r,b.start,b.grasp),squeeze=ease(r,b.grasp,b.lift);
  const carry=ease(r,b.lift,b.insert),release=ease(r,b.insert,b.release),retreat=ease(r,b.release,b.clear);
  let center=approach.getPointAt(green),gap=31;
  const cylinder=grip.clone();cylinder.y=0;
  if(t>=2.44 && t<7){
    center=after>0?liftEmpty.getPointAt(after):deviation.getPointAt(red);
    gap=mix(31,3,close);
  }else if(t>=7){
    if(!second && t>=15.98){
      center=deviation.getPointAt(firstPart);
      gap=mix(31,3,close);
    }else{
      center=carry>0?b.carry.getPointAt(carry):b.align.getPointAt(align);
      center.y+=44*retreat;
      gap=(second?31:mix(3,31,ease(r,b.start,b.start+.65)))-13*squeeze+13*release;
      if(carry>0)cylinder.copy(center).sub(point(0,21+44*retreat,0));
      cylinder.y-=12*ease(r,b.insert+.06,b.insert+.29);
    }
  }
  return {center,cylinder,gap,green,red,after,align,squeeze,carry,second};
}

// Miniature physical poses for the separated clips reuse the same meshes.
function examples(parent,parts){
  const cards=[];
  for (let row=0;row<2;row++)for(let col=0;col<3;col++){
    const cell=new T.Group(),model=new T.Group();
    const hand=parts.tool.clone(),peg=parts.peg.clone(),base=parts.block.clone();
    model.add(hand,peg);
    if(col===2){base.position.set(0,0,0);model.add(base);}
    cell.add(model);parent.add(cell);
    model.rotation.order='YXZ';
    model.rotation.x=.34;
    model.rotation.y=-.16;
    cell.traverse(child=>{child.castShadow=child.receiveShadow=false;});
    cards.push({row,col,cell,hand,peg});
  }
  return (t,camera,w,h)=>{
    for(const {row,col,cell,hand,peg} of cards){
      const delay=27.1+col*.35+row*.22;
      const scale=ease(t,delay,delay+.76);
      cell.visible=scale>0;
      if(!cell.visible)continue;
      cell.quaternion.copy(camera.quaternion);
      cell.position.set(([.34,.591,.842][col]-.5)*w,(.5-(row ? .827 : .435))*h,-480)
        .applyQuaternion(camera.quaternion).add(camera.position);
      cell.scale.setScalar(scale*h/531);
      const k=ease(t,delay+.38,delay+1.55);
      const x=col===0?(row?17:38)*(1-k*.56):0;
      hand.position.set(x,col===0?(row?44:46):col===1?21:64-23*k,0);
      setGap(hand,col===0?(row?31:5+26*k):col===1?31-13*k:18+13*ease(k,.86,1));
      peg.position.set(-x,col===2?43-23*k-12*ease(k,.86,1):0,0);
      hand.rotation.y=-.09;
    }
  };
}

export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(fov,2,1,1400);
  lighting(scene);
  const bench=stage(),parts=makeParts(),rig=new T.Group(),paths=new T.Group(),samples=new T.Group();
  const {tool,peg,block,lamp}=parts;
  scene.add(rig,paths,samples);
  const socketShade=contactShadow(true),footprint=contactShadow(false);
  rig.add(bench,tool,peg,block,socketShade,footprint);
  socketShade.position.set(socket.x,.08,socket.z);
  block.position.set(socket.x,0,socket.z);
  const mini=examples(samples,parts);
  const prefix=tube(paths,approach,robot,1.53);
  const origin=dot(paths,robot,2.1);origin.position.copy(start);
  const cutPoint=pulse(paths,reactive);
  const cursor=branches.map(({carry,color})=>{
    const bead=dot(paths,color,2.95);
    const arrow=new T.Mesh(new T.ConeGeometry(3.15,7.6,20),solid(color));
    arrow.position.copy(carry.getPointAt(.57));
    arrow.quaternion.setFromUnitVectors(point(0,1,0),carry.getTangentAt(.57));
    paths.add(arrow);
    return {bead,arrow};
  });
  const dash=[];
  for (const curve of [deviation,liftEmpty]) {
    const n=curve===deviation?9:5;
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+.6)/n;
      const stroke=new T.Mesh(new T.TubeGeometry(new T.LineCurve3(curve.getPointAt(a),curve.getPointAt(b)),1,1.3,10),solid(error));
      paths.add(stroke);dash.push({stroke,a,b,leg:curve===deviation?0:1});
    }
  }
  const strips=branches.map(b=>[b.align,new T.LineCurve3(grip,grip.clone().add(point(0,.001,0))),b.carry].map(curve=>makeStrip(paths,curve,b.color)));
  const contact=dot(paths,reactive,2.5),fork=dot(paths,robot,2.55),fail=dot(paths,error,2.85);
  const trace=dot(paths,robot,2.3);
  const splitRing=pulse(paths,robot),failRing=pulse(paths,error);
  const remembered=dot(paths,error,2.2);
  const echo=pulse(paths,error);
  fork.position.copy(split);fail.position.copy(missed);contact.position.copy(grip);
  const offset={x:0,y:0};
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,1750/w));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }
  resize();
  const mark=(obj,pos,amount)=>{
    obj.visible=amount>0&&amount<1;
    obj.position.copy(pos);obj.quaternion.copy(camera.quaternion);
    obj.scale.setScalar(4+13*amount);obj.material.opacity=1-amount;
  };
  function render(t) {
    const p=robotPose(t);
    const leave=ease(t,24.55,25.95);
    const clean=ease(t,24.85,26.1);
    const h=heightAt(480),w=h*camera.aspect;
    cameraShot(camera,t,{x:offset.x*(1-leave),y:offset.y*(1-leave)});
    const active=p.second?1:0;
    const tint=t<2.44?robot:t<7?error:branches[active].color;
    tool.position.copy(p.center);
    tool.rotation.y=.08+.27*(1-ease(t,1,3))-.32*p.carry;
    setGap(tool,p.gap);
    lamp.color.set(tint).multiplyScalar(2.5);
    peg.position.copy(p.cylinder);
    tool.position.y+=215*leave;
    bench.position.y=block.position.y=-240*leave;
    socketShade.position.y=.08-240*leave;
    footprint.position.set(peg.position.x,.095-240*leave,peg.position.z);
    footprint.material.uniforms.density.value=.48*(1-ease(peg.position.y,0,25));
    peg.position.y-=240*leave;
    rig.visible=leave<1;
    trace.visible=t<23.7;
    trace.position.copy(p.center);trace.material.color.set(tint);
    origin.visible=clean<1;
    origin.material.opacity=1-clean;
    show(prefix,p.green*(1-clean),1-clean);
    mark(cutPoint,grip,ease(t,25.32,26.15));
    for(const {stroke,a,b,leg} of dash) {
      const pct=leg?p.after:p.red;
      stroke.visible=pct>a&&clean<1;
      stroke.material.opacity=clamp((pct-a)/(b-a))*(1-clean)*(p.second ? .54+.4*Math.sin(p.align*Math.PI) : 1);
    }
    fork.visible=p.green>.98&&clean<1;
    fail.visible=p.red>.96&&clean<1;
    fork.material.opacity=fail.material.opacity=1-clean;
    contact.visible=t>9.1&&clean<1;
    contact.material.opacity=1-clean;
    mark(splitRing,split,t<10?ease(t,2.18,3.2):ease(t,16.25,17.88));
    // At the fork the original miss and the new approach share a clock.
    remembered.visible=t>17&&t<18.62;
    if(remembered.visible)remembered.position.copy(deviation.getPointAt(p.align));
    mark(echo,missed,ease(t,18.44,19.19));
    mark(failRing,missed,t<5.5?ease(t,3.74,5.3):ease(t,6.26,7.64));
    for(let row=0;row<2;row++) {
      const prior=row===0 && t>=14.85;
      const opacity=prior?1-.74*ease(t,14.85,15.8)+.74*ease(t,23.55,24.5):1;
      const fractions=prior?[1,1,1]:row===active?[p.align,p.squeeze,p.carry]:[0,0,0];
      const {bead,arrow}=cursor[row];
      arrow.visible=fractions[2]>.67&&t<25.6;
      arrow.material.opacity=opacity*(1-ease(t,25.1,25.6));
      const along=ease(t,23.68+row*.21,25.4+row*.21);
      bead.visible=along>0&&along<1;
      if(bead.visible)bead.position.copy(branches[row].carry.getPointAt(along));
      strips[row].forEach((part,col)=>{
        const at=25.55+row*.25+col*.31;
        part(fractions[col],opacity,ease(t,at,at+1.93),camera,w,h,row,col);
      });
    }
    samples.visible=t>27;
    if(samples.visible)mini(t,camera,w,h);
    renderer.render(scene,camera);
    return [missed,branches[0].carry.getPointAt(.51),split].map(v=>{
      const q=v.clone().project(camera);
      return [(q.x+1)*.5,(1-q.y)*.5];
    });
  }
  return {render,resize,offset};
}
