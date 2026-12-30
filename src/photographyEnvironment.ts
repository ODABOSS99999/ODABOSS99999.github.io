import * as T from 'three';

/** Only the physical gallery envelope. Exhibition frame layout and hit targets are separate. */
export interface PhotographyEnvironmentContext {
  scene: T.Scene;
  geo: T.BufferGeometry[];
  mats: T.Material[];
  textures: T.Texture[];
  labels: boolean;
}

const PAPER = 0xb9b0a2;
const CHARCOAL = 0x424a48;
const OAK = 0x8b6d4d;
const BRONZE = 0xa78b59;

// Stable, subtle material grain, no external images, network, or runtime randomness.
function grainTexture(kind: 'oak' | 'plaster') {
  const size = 128, bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const noise = ((((x + 13) * 374761393 ^ (y + 17) * 668265263) >>> 0) % 101) / 100 - .5;
    const wave = kind === 'oak' ? .5 * Math.sin(x * .55 + Math.sin(y * .13) * 1.5) + .35 * Math.sin(x * .19 + y * .034) : 0;
    const v = Math.round(244 + (kind === 'oak' ? wave * 9 + noise * 8 : noise * 5));
    const i = (y * size + x) * 4;
    bytes[i] = v; bytes[i + 1] = v; bytes[i + 2] = v; bytes[i + 3] = 255;
  }
  const texture = new T.DataTexture(bytes, size, size, T.RGBAFormat);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.LinearFilter; texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export const photographyLightTargets = [
  { name: 'left print', position: [-4.7, 5.91, -3.15], target: [-4.7, 3.60, -5.62], power: 38 },
  { name: 'central print', position: [0, 5.91, -3.15], target: [0, 3.59, -5.62], power: 40 },
  { name: 'right print', position: [4.7, 5.91, -3.15], target: [4.7, 3.60, -5.62], power: 38 },
  { name: 'left side print', position: [-5.00, 5.84, -1.8], target: [-7.48, 3.55, -1.8], power: 38 },
  { name: 'left side print forward', position: [-5.00, 5.84, 1.5], target: [-7.48, 3.55, 1.5], power: 38 },
  { name: 'right side print', position: [5.00, 5.84, -1.8], target: [7.48, 3.55, -1.8], power: 38 },
  { name: 'right side print forward', position: [5.00, 5.84, 1.5], target: [7.48, 3.55, 1.5], power: 38 },
  { name: 'camera showcase', position: [3.8, 5.89, .65], target: [3.8, 1.70, -.65], power: 72 }
] as const;

export function buildPhotographyEnvironment({ scene, geo, mats, textures, labels }: PhotographyEnvironmentContext) {
  const root = new T.Group(); root.name = 'photography gallery architecture'; scene.add(root);
  const own = <G extends T.BufferGeometry>(geometry: G) => { geo.push(geometry); return geometry; };
  const standard = (color: number, metalness = 0, roughness = .8, map?: T.Texture) => {
    const m = new T.MeshStandardMaterial({ color, metalness, roughness, map: map ?? null }); mats.push(m); return m;
  };
  const basic = (color: number) => { const m = new T.MeshBasicMaterial({color, toneMapped:false}); mats.push(m); return m; };
  const mesh = (name: string, geometry: T.BufferGeometry, m: T.Material, x:number, y:number, z:number, parent:T.Object3D = root) => {
    const o = new T.Mesh(own(geometry), m); o.name = name; o.position.set(x,y,z); parent.add(o); return o;
  };
  const box = (name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent:T.Object3D=root) => mesh(name,new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  const oakGrain = grainTexture('oak'), plasterGrain = grainTexture('plaster'); textures.push(oakGrain, plasterGrain);
  const plaster = standard(PAPER,0,.94,plasterGrain);
  const charcoal = standard(CHARCOAL,0,.88,plasterGrain);
  const ceiling = standard(0x343b3b,0,.88);
  const blackenedBronze = standard(0x272d2a,.42,.5);
  const satinBronze = standard(BRONZE,.52,.49);
  const floorBase = standard(0x6b5440,0,.91);
  const benchWood = standard(OAK,0,.72,oakGrain);
  const cove = basic(0xd9be8e);
  const matteWhite = basic(0xf1dcc0);

  // Replace only the existing shared photography shell's surface materials. The original shell
  // and navigation remain intact; decor does not enter exhibit raycaster hit arrays.
  const surface = (name: string, material: T.Material) => {
    const o = scene.getObjectByName(name);
    if (o instanceof T.Mesh) o.material = material;
  };
  surface('room floor',floorBase); surface('rear wall',plaster);
  surface('left wall',charcoal); surface('right wall',charcoal); surface('ceiling',ceiling);
  scene.background = new T.Color(0x34403c);
  scene.fog = new T.Fog(0x34403c,28,48);

  // Warm, contemporary oak boards. All boards use ONE instanced mesh and shared material.
  const planks = new T.InstancedMesh(own(new T.BoxGeometry(1,1,1)), standard(0xffffff,0,.83,oakGrain), 256);
  planks.name = 'staggered warm oak floor';
  const transform = new T.Matrix4(); const quat = new T.Quaternion(); const pos = new T.Vector3(); const scale = new T.Vector3();
  let count = 0;
  for (let lane=0; lane<28; lane++) {
    let z=-5.72; const width=15.38/28;
    for (let j=0; z<10.02 && j<9; j++) {
      const nominal=1.8+((lane*7+j*3)%5)*.32;
      const length=Math.min(j===0&&lane%2?nominal*.62:nominal,10.02-z);
      pos.set(-7.69+width*(lane+.5),.006,z+length/2);
      scale.set(width-.014,.012,length-.016);
      transform.compose(pos,quat,scale); planks.setMatrixAt(count,transform);
      const color=new T.Color(OAK).multiplyScalar(.93+((lane*13+j*11)%7)*.018);
      planks.setColorAt(count,color); count++; z+=length;
    }
  }
  planks.count=count; planks.instanceMatrix.needsUpdate=true; if(planks.instanceColor)planks.instanceColor.needsUpdate=true; root.add(planks);

  // Architectural reveals form three shallow wall bays without intruding into artwork planes.
  // The actual artwork faces are in front of z=-5.68; all rear reveal geometry ends behind -5.70.
  for (const x of [-7.36,-2.46,2.46,7.36]) box('rear exhibition wall reveal',x,3.15,-5.745,.055,5.62,.038,blackenedBronze);
  box('upper exhibition wall reveal',0,5.98,-5.745,14.76,.07,.038,blackenedBronze);
  box('low exhibition wall reveal',0,.39,-5.745,14.76,.065,.038,blackenedBronze);
  box('recessed brass wall datum',0,.47,-5.724,14.7,.028,.026,satinBronze);
  for (const side of [-1,1]) {
    box('side dado rail',side*7.60,.40,1.9,.07,.10,15.2,blackenedBronze);
    box('side bronze datum',side*7.56,.48,1.9,.028,.026,15.1,satinBronze);
  }

  // A physical bronze-mounted ident, short and factual. No fabricated awards or exhibition claims.
  box('physical gallery sign backplate',0,5.57,-5.71,4.35,.58,.088,blackenedBronze);
  box('physical gallery sign bronze rim',0,5.57,-5.656,4.27,.51,.023,satinBronze);
  box('gallery sign face',0,5.57,-5.639,4.20,.445,.021,blackenedBronze);
  if(labels) {
    const c=document.createElement('canvas'); c.width=1536;c.height=220;
    const ctx=c.getContext('2d');
    if(ctx) {
      ctx.clearRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.fillStyle='#efe8d7';
      ctx.font='500 92px Georgia, serif';ctx.fillText('MCGOWEN MEDIA',768,109,1440);
      ctx.font='600 31px sans-serif';ctx.fillStyle='#d3bf97';ctx.fillText('S E L E C T E D   P H O T O G R A P H Y',768,177,1380);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;textures.push(tex);
      const signMat=new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false});mats.push(signMat);
      mesh('gallery sign lettering',new T.PlaneGeometry(4.08,.40),signMat,0,5.57,-5.620);
    }
  }

  // Gentle indirect edge light: visible recessed trim, not an oversized luminous ceiling grid.
  for(const side of [-1,1]){
    box('floating ceiling cove fascia',side*7.24,6.28,1.9,.66,.23,15.0,blackenedBronze);
    box('continuous warm ceiling cove',side*6.97,6.13,1.9,.055,.035,14.9,cove);
  }
  box('rear dropped ceiling fascia',0,6.28,-5.35,14.0,.23,.55,blackenedBronze);
  box('rear warm concealed light',0,6.125,-5.13,13.8,.035,.055,cove);
  box('rear exhibition light rail',0,6.21,-3.15,11.3,.115,.095,blackenedBronze);
  for(const x of [-5,5])box('side exhibition light rail',x,6.17,-.15,.095,.115,5.35,blackenedBronze);
  box('showcase light rail',3.8,6.21,.65,.95,.095,.10,blackenedBronze);

  // Existing far fill is toned down; diffuse illumination keeps side walls readable.
  scene.children.forEach(o=>{
    if(o instanceof T.HemisphereLight){o.color.set(0xfff4e6);o.groundColor.set(0xa09587);o.intensity=1.72}
    else if(o instanceof T.DirectionalLight){o.color.set(0xfff8ed);o.intensity=.94;}
  });
  for (const side of [-1,1]) { const l=new T.PointLight(0xffe7c5,14,17,2);l.name='diffuse ceiling cove light';l.position.set(side*6.15,5.55,.55);root.add(l); }
  const lampBody=new T.CylinderGeometry(.105,.105,.29,16);own(lampBody);
  const lensBody=new T.CylinderGeometry(.074,.074,.018,16);own(lensBody);
  for(const spec of photographyLightTargets){
    const fixture=new T.Group();fixture.name='aimed gallery spotlight: '+spec.name;
    fixture.position.fromArray(spec.position);fixture.lookAt(new T.Vector3(...spec.target));root.add(fixture);
    const shell=new T.Mesh(lampBody,blackenedBronze);shell.rotation.x=Math.PI/2;fixture.add(shell);
    const lens=new T.Mesh(lensBody,matteWhite);lens.rotation.x=Math.PI/2;lens.position.z=.151;fixture.add(lens);
    const target=new T.Object3D();target.name='gallery light target: '+spec.name;target.position.fromArray(spec.target);scene.add(target);
    const light=new T.SpotLight(0xffefda,spec.power,15,.38,.84,2);light.name='gallery key light: '+spec.name;light.position.fromArray(spec.position);light.target=target;scene.add(light);
  }

  // A slim, off-axis gallery bench leaves a center aisle and room controls uncluttered.
  const seat=new T.Group();seat.name='slim gallery viewing bench';seat.position.set(-4.15,0,1.50);root.add(seat);
  box('bench walnut seat',0,.58,0,2.72,.11,.72,benchWood,seat);
  box('bench soft bevel front',0,.548,.354,2.62,.065,.036,benchWood,seat);
  for (const x of [-.98,.98]) {
    box('bench slim steel support',x,.28,0,.075,.55,.52,blackenedBronze,seat);
    box('bench floor foot',x,.025,0,.24,.04,.60,blackenedBronze,seat);
  }
  return root;
}
