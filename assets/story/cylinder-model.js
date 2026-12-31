import * as T from './three/three.module.min.js';
import { RoundedBoxGeometry } from './three/RoundedBoxGeometry.js';

const V = T.Vector3, tau = Math.PI*2;
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}
const paint = (color,roughness=.52,metalness=.07) => new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(parent,geo,mat,x=0,y=0,z=0) {
  const item = new T.Mesh(geo, mat);
  item.position.set(x,y,z);
  item.castShadow = item.receiveShadow = true;
  parent.add(item);
  return item;
}
function box(parent,mat,x,y,z,w,h,d,r=.6) {
  return mesh(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z);
}
function cylinder(parent,mat,x,y,z,r,h,n=40) {
  return mesh(parent,new T.CylinderGeometry(r,r,h,n),mat,x,y,z);
}
function turn(parent,mat,points) {
  return mesh(parent,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),80),mat);
}

// Slight grain, cut from the same warm beech for the two mating parts.
function wood(base) {
  const mat=paint(base,.57,0);
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n timber=position;');
    shader.fragmentShader='varying vec3 timber;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p = timber;
      float grain = length(p.xz+vec2(35.,31.)) + .9*sin(p.y*.09+.8*sin(p.z*.22))+.28*sin(p.z*.6+p.x*.1);
      float fibres = sin(grain*7.8)+.5*sin(grain*12.4+p.x*.2)+.27*sin(grain*19.3);
      diffuseColor.rgb *= 1.+.044*fibres+.026*sin(grain*1.62)+.014*sin(2.3*p.z+5.6*p.x);
    `);
  };
  return mat;
}

export function makeParts(){
  const carbon=paint(0x20272d,.34,.5), seal=paint(0x0e1419,.65,.16);
  const grip=paint(0x343b40,.47,.44), rail=paint(0xa4afb4,.28,.81);
  const chrome=paint(0xdee1d9,.19,.83), brass=paint(0xd59a54,.32,.67);
  const oak=wood(0xc1783e), honey=wood(0xcd7328), walnut=wood(0x8e4923);
  const tool=new T.Group(), peg=new T.Group(), block=new T.Group();
  const lamp=new T.MeshBasicMaterial({color:0x58fca3});

  // The local origin is the pinch centre, 21 mm above the cylinder floor.
  turn(tool,carbon,[[0,47],[15,47],[16,48],[16,54],[15.3,55],[15.3,73],[14.6,74],[0,74]]);
  for(const [y,r,h,mat] of [[50,16.3,1,seal],[55,15.7,1,rail],[58,15.6,.85,seal],
                           [69,15.6,1.1,seal],[74,14.8,2,seal],[76,13.8,2.2,grip],[77.4,12.5,.8,rail],[78.8,11,2,carbon]]){
    cylinder(tool,mat,0,y,0,r,h);
  }
  function screw(parent,x,y,z,r,face=false){
    const unit=group(parent,x,y,z);
    if(face)unit.rotation.x=Math.PI/2;
    cylinder(unit,seal,0,0,0,r*1.12,.5,16);
    cylinder(unit,rail,0,.35,0,r,.6,16);
    cylinder(unit,seal,0,.68,0,r*.53,.14,6);
  }
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    screw(tool,8.3*Math.cos(a),79.85,8.3*Math.sin(a),1.12);
  }
  cylinder(tool,seal,0,79.8,0,4.5,.55);
  box(tool,seal,0,63,15.15,10,6,1.7,1);
  box(tool,lamp,0,63,16.1,4.7,1.8,.4,.45);
  for (const x of [-7.5,7.5]) screw(tool,x,63,13.2,1.1,true);
  // Strain relief and the flexible wrist lead.
  cylinder(tool,rail,0,71,-14,3.25,6).rotation.x=Math.PI/2;
  const lead=new T.CatmullRomCurve3([[0,71,-16],[4,74,-24],[17,76,-25],[27,69,-20],
    [28,54,-14],[20,49,-12],[11,49,-9]].map(p=>new V(...p)));
  mesh(tool,new T.TubeGeometry(lead,40,1.26,9,false),seal);
  box(tool,carbon,0,44,0,85,9,19,1.4);
  box(tool,rail,0,44,9.3,80,3.5,1.2,.5);
  box(tool,seal,0,44,9.95,79,1,.2,.1);
  box(tool,seal,0,39.5,0,82,2,13);
  for(const side of [-1,1]){
    box(tool,grip,side*42,43.4,0,2.3,10,19.6);
    screw(tool,side*38,44,10,1.3,true);
    screw(tool,side*35,48.5,0,1.5);
    screw(tool,side*21,48.5,0,1.5);
    box(tool,chrome,side*27,39.1,6,27,1.3,1.6,.28);
  }

  // Two opposed carriages. Pads translate on the rail and stay parallel.
  for(const side of [-1,1]){
    const jaw=group(tool);
    jaw.name=side<0?'left':'right';
    jaw.rotation.y=side<0?Math.PI:0;
    box(jaw,carbon,5,36.2,0,13,7.3,18,1.1);
    box(jaw,grip,5,32.1,0,10.8,3,14.4);
    const shape=new T.Shape();
    shape.moveTo(.7,30.8);shape.lineTo(10.4,30.8);shape.lineTo(10.4,20);
    shape.lineTo(4.2,-5);shape.lineTo(1.3,-6.1);shape.lineTo(.7,-4.4);shape.closePath();
    mesh(jaw,new T.ExtrudeGeometry(shape,{depth:10.7,bevelSegments:3,bevelThickness:.6,bevelSize:.55}),carbon,0,0,-5.35);
    box(jaw,seal,.9,1.6,0,1.8,14,11.8,.33);
    for(let i=0;i<6;i++)box(jaw,grip,.16,-3.8+i*2,0,.42,.67,11.7,.12);
    for(const face of [-1,1]){
      const sidePanel=group(jaw,5,25,face*6);
      if(face<0)sidePanel.rotation.y=Math.PI;
      screw(sidePanel,0,1.2,0,1.36,true);
      for(let i=0;i<3;i++)box(sidePanel,seal,0,-3.5-i*2,0,5.1,.7,.32,.14);
      box(sidePanel,rail,0,11.4,3.1,6.7,.75,.23,.1);
    }
  }

  // A solid cylinder with a small coloured mark on its top face.
  turn(peg,honey,[[0,0],[16.7,0],[17.6,.34],[18,1.2],[18,30.6],[17.6,31.45],[16.75,32],[0,32]]);
  cylinder(peg,paint(0x1a9992,.52,0),0,32.07,0,3.1,.2);
  cylinder(peg,brass,0,32.18,0,.64,.14,14);
  // A recessed, chamfered bore in a rounded square block. Its floor is visible.
  const outline=new T.Shape();
  outline.moveTo(-26,-28);outline.lineTo(26,-28);outline.quadraticCurveTo(28,-28,28,-26);
  outline.lineTo(28,26);outline.quadraticCurveTo(28,28,26,28);
  outline.lineTo(-26,28);outline.quadraticCurveTo(-28,28,-28,26);
  outline.lineTo(-28,-26);outline.quadraticCurveTo(-28,-28,-26,-28);
  const bore=new T.Path();bore.absarc(0,0,21.5,0,tau,true);outline.holes.push(bore);
  const body=mesh(block,new T.ExtrudeGeometry(outline,{depth:24,curveSegments:36,bevelSegments:4,bevelThickness:1.2,bevelSize:1.2}),oak,0,1.2,0);
  body.rotation.x=-Math.PI/2;
  cylinder(block,walnut,0,4,0,21.2,8,72);
  turn(block,walnut,[[20.21,24.8],[20.21,7.95]]);
  return {tool,peg,block,lamp};
}

export function setGap(hand,distance) {
  hand.getObjectByName('left').position.x=-distance;
  hand.getObjectByName('right').position.x=distance;
}

// Soft rectangular studio lights reflected in the machined metal.
export function lighting(scene) {
  const w=256,h=128,pixels=new Float32Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    let l=v < .42 ? .36 : .56;
    if(v>.5&&v<.87&&((u>.04&&u<.14)||(u>.63&&u<.68)))l=5.2;
    if(v>.76&&v<.92&&u>.27&&u<.56)l=3.9;
    if(v>.37&&v<.73&&u>.87&&u<.9)l=2;
    pixels.set([l,l*.993,l*.98,1],(y*w+x)*4);
  }
  const env=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
  env.mapping=T.EquirectangularReflectionMapping;
  env.needsUpdate=true;
  scene.environment=env;
  scene.environmentIntensity=.64;
  const sun=new T.DirectionalLight(0xfff4df,1.92);
  sun.position.set(-190,350,180);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-215,right:215,bottom:-194,top:194,near:80,far:820});
  sun.shadow.normalBias=.35;sun.shadow.bias=-.0002;sun.shadow.radius=3.7;
  scene.add(sun);
  const edge=new T.DirectionalLight(0xe0efff,1.8);
  edge.position.set(160,190,-260);
  scene.add(edge);
}

export function contactShadow(square){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;
      void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform float density;
      void main(){
        float r=${square?'length(max(abs(q)-.62,0.))+.62':'length(q)'};
        gl_FragColor=vec4(.2,.115,.075,density*(1.-smoothstep(.6,.98,r)));
      }`,
    uniforms:{density:{value:.39}}
  });
  const w=square?79:53;
  const m=new T.Mesh(new T.PlaneGeometry(w,w),mat);
  m.rotation.x=-Math.PI/2;
  return m;
}

export function stage(){
  const ground=new T.Group();
  const shade=new T.Mesh(new T.PlaneGeometry(840,780),new T.ShadowMaterial({opacity:.18}));
  shade.rotation.x=-Math.PI/2;shade.receiveShadow=true;ground.add(shade);
  const ink=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 xy; void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 xy; void main(){
      vec2 coord=xy/25.;
      vec2 a=abs(fract(coord-.5)-.5)/max(fwidth(coord),.0001);
      float l=1.-smoothstep(.08,.78,min(a.x,a.y));
      float d=1.-smoothstep(.6,1.6,length(a));
      float fade=1.-smoothstep(.5,1.1,length(xy/vec2(235.,168.)));
      gl_FragColor=vec4(.38,.43,.42,(.17*l+.29*d)*fade);
    }`
  });
  const grid=new T.Mesh(new T.PlaneGeometry(610,370),ink);
  grid.rotation.x=-Math.PI/2;grid.position.y=.03;ground.add(grid);
  return ground;
}
