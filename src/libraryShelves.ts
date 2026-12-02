import * as T from 'three';

export const shelfCorner = { x: -5.36, z: -3.36, radius: 1.55 };
export const shelfLevels = [.35, 1.95, 3.55, 5.15] as const;
export const bookcase = { left: 2.18, right: 6.68, ladderX: 5.65, ladderZ: -3.52 };
const depth = .70;
const bayWidth = 2.62;

export const shelfBays = [
  { x: -6.91 + depth, z: shelfCorner.z + bayWidth / 2, yaw: Math.PI / 2 },
  {
    x: shelfCorner.x - (shelfCorner.radius - depth) * Math.SQRT1_2,
    z: shelfCorner.z - (shelfCorner.radius - depth) * Math.SQRT1_2,
    yaw: Math.PI / 4,
  },
  { x: shelfCorner.x + bayWidth / 2, z: -4.91 + depth, yaw: 0 },
] as const;

export function shelfPoint(bay: number, across: number, height: number, forward: number) {
  const {x, z, yaw} = shelfBays[bay];
  return new T.Vector3(
    x + across * Math.cos(yaw) + forward * Math.sin(yaw),
    height,
    z - across * Math.sin(yaw) + forward * Math.cos(yaw),
  );
}

type Box = (x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material,parent?:T.Object3D) => T.Mesh;
type ShelfMaterials = { wood:T.Material; millwork:T.Material; trim:T.Material; backing:T.Material };

export function buildLibraryShelves(
  scene: T.Scene,
  geometries: T.BufferGeometry[],
  box: Box,
  { wood, millwork, trim, backing }: ShelfMaterials,
) {
  function arc(y:number,height:number,inset:number,width:number,material:T.Material) {
    const {x,z,radius}=shelfCorner;
    const profile=new T.Shape();
    profile.absarc(x,z,radius-inset,Math.PI,Math.PI*1.5,false);
    profile.absarc(x,z,radius-inset-width,Math.PI*1.5,Math.PI,true);
    profile.closePath();
    const geometry=new T.ExtrudeGeometry(profile,{depth:height,bevelEnabled:false,curveSegments:28});
    geometry.rotateX(Math.PI/2);
    geometries.push(geometry);
    const mesh=new T.Mesh(geometry,material);
    mesh.position.y=y+height/2;
    scene.add(mesh);
  }

  function cabinet(parent:T.Group,width:number) {
    box(0,2.66,-depth+.035,width,5.25,.06,backing,parent);
    for(const y of shelfLevels) {
      box(0,y,-depth/2,width,.14,depth,wood,parent);
      box(0,y+.04,.008,width,.027,.034,trim,parent);
    }
    box(0,.14,-depth/2,width,.31,depth+.04,millwork,parent);
    box(0,5.30,-depth/2,width,.19,depth+.04,millwork,parent);
    box(0,5.43,-depth/2,width,.09,depth+.10,wood,parent);
  }

  function post(parent:T.Group,x:number) {
    box(x,2.7,-depth/2,.14,4.96,depth,wood,parent);
    box(x,2.7,.014,.20,4.96,.05,millwork,parent);
    for(const y of [.38,5.13])box(x,y,.032,.24,.13,.058,wood,parent);
  }

  for(const bay of [0,2]) {
    const {x,z,yaw}=shelfBays[bay];
    const side=new T.Group();
    side.position.set(x,0,z);
    side.rotation.y=yaw;
    scene.add(side);
    cabinet(side,bayWidth);
    post(side,(bay===0?-1:1)*(bayWidth/2-.07));
  }

  arc(2.66,5.25,.004,.066,backing);
  for(const y of shelfLevels) {
    arc(y,.14,0,depth,wood);
    arc(y+.04,.027,depth-.009,.035,trim);
  }
  arc(.14,.31,0,depth+.02,millwork);
  arc(5.30,.19,0,depth+.02,millwork);
  arc(5.43,.09,0,depth+.05,wood);

  // Continue the same cabinet along the back wall below and around the window.
  const windowBay=new T.Group();
  windowBay.position.set((shelfBays[2].x+bayWidth/2+bookcase.left)/2,0,-4.91+depth);
  scene.add(windowBay);
  const windowWidth=bookcase.left-shelfBays[2].x-bayWidth/2;
  box(0,2.66,-depth+.035,windowWidth,5.25,.06,backing,windowBay);
  box(0,.14,-depth/2,windowWidth,.31,depth+.04,millwork,windowBay);
  box(0,5.30,-depth/2,windowWidth,.19,depth+.04,millwork,windowBay);
  box(0,5.43,-depth/2,windowWidth,.09,depth+.10,wood,windowBay);
  for(const y of [shelfLevels[0],shelfLevels[1],2.86]) {
    box(0,y,-depth/2,windowWidth,.14,depth,wood,windowBay);
    box(0,y+.04,.008,windowWidth,.027,.034,trim,windowBay);
  }
  for(const x of [-1.17,0,1.17])box(x,1.15,-depth/2,.12,1.46,depth,wood,windowBay);

  const books=new T.Group();
  books.name='miscellaneous-bookcase';
  books.position.set((bookcase.left+bookcase.right)/2,0,-4.91+depth);
  scene.add(books);
  const width=bookcase.right-bookcase.left;
  cabinet(books,width);
  post(books,-width/2+.07);
  post(books,0);
  post(books,width/2-.07);

  return books;
}
