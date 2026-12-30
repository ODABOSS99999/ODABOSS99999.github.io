import * as T from 'three';

type Target = 'project-gameboy' | 'project-filament' | 'project-printing';
export type EngineeringExhibitContext = {
 scene:T.Scene; hits:T.Object3D[]; geo:T.BufferGeometry[]; mats:T.Material[]; textures:T.Texture[];
 loadPhoto?:(url:string, material:T.MeshBasicMaterial)=>void; labels?:boolean;
};
// Interpretive museum models, not the originals' CAD or hardware specifications.
export const engineeringEvidence={gameboy:'/projects/gameboy-learntobot-reel.jpg',filament:'/projects/science-fair.webp'} as const;
export function addEngineeringExhibits({scene,hits,geo,mats,textures,loadPhoto,labels=true}:EngineeringExhibitContext){
 const tracked=<M extends T.Material>(m:M)=>{mats.push(m);return m};
 const material=(color:number,metalness=0,roughness=.66)=>tracked(new T.MeshStandardMaterial({color,metalness,roughness}));
 const ink=material(0x23343c,.16), steel=material(0xa9bec3,.55,.42), anodized=material(0x516b79,.5);
 const enamel=material(0xe7e9e0,.1,.42), amber=material(0xd78b49,.15), oak=material(0x9d7955,.04), leaf=material(0x456f63);
 const pcb=material(0x335953), dark=material(0x141f26), cream=material(0xf2eadd);
 const glass=tracked(new T.MeshStandardMaterial({color:0x8abcb9,transparent:true,opacity:.38,depthWrite:false,roughness:.27,side:T.DoubleSide}));
 const chipColors=[material(0x6eae9d),material(0x91b6ad),material(0xbed5cb)];
 const group=(name:string,x:number,y:number,z:number,parent:T.Object3D=scene)=>{const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o};
 const mesh=(name:string,geom:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene)=>{geo.push(geom);const o=new T.Mesh(geom,m);o.name=name;o.position.set(x,y,z);parent.add(o);return o};
 const box=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent:T.Object3D=scene)=>mesh(name,new T.BoxGeometry(w,h,d),m,x,y,z,parent);
 const cyl=(name:string,x:number,y:number,z:number,r:number,h:number,m:T.Material,parent:T.Object3D=scene)=>mesh(name,new T.CylinderGeometry(r,r,h,24),m,x,y,z,parent);
 const disk=(name:string,x:number,y:number,z:number,r:number,h:number,m:T.Material,parent:T.Object3D=scene)=>{const o=cyl(name,x,y,z,r,h,m,parent);o.rotation.x=Math.PI/2;return o};
 const ring=(name:string,x:number,y:number,z:number,r:number,tube:number,m:T.Material,parent:T.Object3D=scene)=>mesh(name,new T.TorusGeometry(r,tube,10,36),m,x,y,z,parent);
 const attach=(obj:T.Object3D,target:Target)=>{obj.userData.exhibit=target;hits.push(obj);return obj};
 function sign(title:string,subtitle:string,x:number,y:number,z:number,w:number,h:number,parent:T.Object3D=scene,bg='#263b43',fg='#f8f3e7'){
   const m=tracked(new T.MeshBasicMaterial({color:new T.Color(bg),toneMapped:false}));
   if(labels&&typeof document!=='undefined'){
     const c=document.createElement('canvas');c.height=384;c.width=Math.max(768,Math.min(2048,Math.round(c.height*w/h)));
     const ctx=c.getContext('2d');if(ctx){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#d49858';ctx.fillRect(0,0,c.width,16);
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 136px Arial, sans-serif';ctx.fillText(title,c.width/2,subtitle?147:205,c.width*.92);
      if(subtitle){ctx.fillStyle='#d8e5df';ctx.font='500 66px Arial, sans-serif';ctx.fillText(subtitle,c.width/2,274,c.width*.9);}
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.push(t);m.color.set(0xffffff);m.map=t;
     }
   }
   return box('sign:'+title,x,y,z,w,h,.026,m,parent);
 }
 function frame(name:string,url:string,x:number,y:number,z:number,w:number,h:number,target:Target){
  const f=group(name,x,y,z);box('steel gallery frame',0,0,0,w+.22,h+.22,.13,ink,f);box('warm mounting card',0,0,.076,w+.12,h+.12,.018,cream,f);
  const pm=tracked(new T.MeshBasicMaterial({color:0xeee9da,toneMapped:false}));const photo=box('owner photograph',0,0,.092,w,h,.012,pm,f);photo.userData.source=url;loadPhoto?.(url,pm);attach(f,target);return f;
 }
 // Rear discovery wall: preserve supplied source photos' native aspect ratios.
 const f1=frame('handheld-project-display',engineeringEvidence.gameboy,-4.65,3.78,-5.68,1.35,2.40,'project-gameboy');
 sign('LEARNTOBOT','Handheld build',0,-1.51,.15,1.74,.39,f1);
 const f2=frame('recycling-research-display',engineeringEvidence.filament,5.95,4.10,-5.68,1.8,2.40,'project-filament');
 sign('SCIENCE FAIR','PET material study',0,-1.51,.15,2.15,.39,f2);
 const board=group('PET materials research exhibit',0,3.75,-5.60);
 box('powder-coated panel',0,0,0,4.8,2.15,.14,ink,board);
 sign('PET BOTTLES → FILAMENT','Reusing plastic for 3D printing',0,.66,.085,4.48,.68,board);
 for(const [x,title] of [[-1.46,'PET'],[0,'FILAMENT'],[1.46,'PRINT']] as const)sign(title,'',x,-.13,.087,1.14,.46,board,'#455e62');
 for(const x of [-.75,.75]){box('concept flow arrow',x,-.13,.11,.23,.045,.022,amber,board);const tip=mesh('flow arrowhead',new T.ConeGeometry(.075,.13,3),amber,x+.16,-.13,.12,board);tip.rotation.z=-Math.PI/2;}
 sign('DISTRICT 1ST  /  REGIONAL 2ND','2022–2023',0,-.78,.09,4.46,.48,board);attach(board,'project-filament');
 function table(name:string,x:number,z:number,w:number,d:number,top:T.Material){const b=group(name,x,0,z);box('work surface',0,1.50,0,w,.18,d,top,b);
  for(const xx of [-w/2+.24,w/2-.24])for(const zz of [-d/2+.2,d/2-.2]){box('square tube leg',xx,.72,zz,.16,1.45,.16,ink,b);box('bench foot',xx,.07,zz,.29,.1,.26,ink,b);}
  for(const zz of [-d/2+.2,d/2-.2])box('lower brace',0,.32,zz,w-.42,.12,.105,ink,b);return b;
 }
 const bench=table('industrial workbench',-2.1,-1.85,4.85,1.85,oak);
 box('drawer enclosure',-1.38,.85,.13,1.66,1.08,1.18,anodized,bench);
 for(let i=0;i<3;i++){box('drawer front',-1.38,1.18-i*.32,.75,1.56,.28,.07,steel,bench);box('recessed drawer pull',-1.38,1.18-i*.32,.80,.39,.05,.035,ink,bench);}
 box('cutting mat',.80,1.616,0,2.08,.025,1.40,leaf,bench);
 for(let i=-3;i<=3;i++)box('cutting surface grid',.80+i*.25,1.631,0,.012,.003,1.4,steel,bench);
 for(let i=-2;i<=2;i++)box('cutting surface grid',.80,1.631,i*.25,2.08,.003,.012,steel,bench);
 // Physical PET specimen station: bottle / fragments / spool. Illustrative, not a
 // claim about the original experiment's apparatus, methods or specifications.
 const pet=group('PET bottle and filament sample station',-3.37,1.61,-1.89);
 const bottle=group('representative recycled bottle',-.72,0,-.04,pet);
 const outline=[[0,0],[.18,0],[.22,.04],[.21,.20],[.21,.59],[.18,.72],[.08,.81],[.08,.91],[.02,.91]].map(([r,y])=>new T.Vector2(r,y));
 mesh('PET bottle sample',new T.LatheGeometry(outline,32),glass,0,0,0,bottle);
 for(const y of [.17,.27,.37,.47,.57]){const r=ring('bottle molded band',0,y,0,.20,.013,leaf,bottle);r.rotation.x=Math.PI/2}
 cyl('bottle cap',0,.92,0,.1,.075,leaf,bottle);
 const jar=group('plastic fragment specimen jar',0,0,.03,pet);
 cyl('sample jar base',0,.04,0,.225,.075,steel,jar);cyl('sample transparent container',0,.28,0,.22,.48,glass,jar);
 for(let i=0;i<17;i++){const t=i*2.399,r=.145*Math.sqrt((i%7+1)/7);const fragment=box('illustrative PET fragment',Math.cos(t)*r,.11+Math.floor(i/8)*.09,Math.sin(t)*r,.07,.035,.08,chipColors[i%3],jar);fragment.rotation.set(i*.34,i*.71,i*.21)}
 cyl('specimen lid',0,.54,0,.23,.07,steel,jar);
 const spool=group('filament spool sample',.72,.34,0,pet);disk('spool core',0,0,0,.16,.24,ink,spool);
 for(let i=0;i<6;i++)ring('filament winding',0,0,-.11+i*.044,.205,.027,leaf,spool);
 for(const z of [-.15,.15]){ring('spool rim',0,0,z,.295,.035,ink,spool);disk('spool flange',0,0,z,.295,.035,anodized,spool)}
 box('specimen stand',.72,.035,0,.66,.07,.54,ink,pet);attach(pet,'project-filament');
 attach(sign('PET RESEARCH','Illustrative samples',-2.95,1.23,-.85,1.75,.56),'project-filament');
 // Raised handheld with a separate representative shell/board. Not exact electronics.
 const handheld=group('handheld prototype exhibit',-1.12,2.29,-1.85);handheld.rotation.x=-.12;
 box('custom enclosure body',0,0,0,.86,1.23,.18,enamel,handheld);box('dark display bezel',0,.25,.102,.65,.49,.026,dark,handheld);box('screen glass',0,.25,.121,.53,.36,.013,leaf,handheld);
 for(let i=0;i<3;i++)box('pixel display motif',-.15+i*.15,.25+(i===1?.07:0),.132,.078,.078,.007,cream,handheld);
 box('direction pad horizontal',-.22,-.22,.115,.24,.085,.04,ink,handheld);box('direction pad vertical',-.22,-.22,.116,.085,.24,.04,ink,handheld);
 for(const [x,y] of [[.19,-.20],[.31,-.10]])disk('rounded play button',x,y,.12,.066,.04,amber,handheld);
 for(const x of [-.08,.08])box('system button',x,-.44,.12,.12,.045,.025,anodized,handheld);
 for(let i=0;i<3;i++)box('speaker motif',.27,-.42-i*.042,.107,.14,.014,.008,ink,handheld);
 box('display cradle',-1.12,1.68,-1.90,.98,.13,.61,ink);
 const components=group('interpretive custom shell and electronics',-.23,2.08,-1.77);components.rotation.y=-.15;
 box('rear shell sample',0,0,0,.52,.79,.07,enamel,components);box('generic electronics board',0,0,.065,.44,.62,.036,pcb,components);box('generic board module',0,.13,.094,.22,.16,.032,ink,components);
 for(const x of [-.16,.16])for(let i=0;i<6;i++)box('board contact motif',x,-.21+i*.068,.094,.037,.025,.01,steel,components);
 box('assembly support',0,-.45,0,.60,.1,.40,ink,components);attach(handheld,'project-gameboy');attach(components,'project-gameboy');
 attach(sign('HANDHELD','Model · <$5 bulk parts/unit',-.95,1.23,-.83,1.70,.56),'project-gameboy');
 // Representative printer and generic samples, keeping the existing target and location.
 const stand=table('printer stand',2.85,-1.80,3.38,2.08,steel);box('printer stand shelf',0,.40,0,2.92,.12,1.48,anodized,stand);
 const printer=group('civilian 3D printer exhibit',2.85,1.64,-1.85);
 box('printer base',0,.10,0,2.28,.20,1.78,ink,printer);box('printing platform',0,.27,.04,1.70,.10,1.34,material(0x485a61,.2),printer);
 for(const x of [-1.08,1.08])for(const z of [-.81,.81]){box('frame extrusion upright',x,1.17,z,.12,2.18,.12,steel,printer);box('corner bracket',x,.30,z,.22,.20,.20,anodized,printer)}
 for(const z of [-.81,.81])box('top cross rail',0,2.25,z,2.28,.12,.12,steel,printer);
 for(const x of [-1.08,1.08])box('top depth rail',x,2.25,0,.12,.12,1.75,steel,printer);
 box('horizontal carriage rail',0,1.45,0,2.11,.13,.17,steel,printer);box('print carriage',.36,1.34,.06,.37,.30,.31,amber,printer);box('small carriage front',.36,1.34,.23,.19,.16,.03,ink,printer);
 box('representative sample part',-.20,.43,.03,.52,.24,.44,amber,printer);box('representative stepped top',-.28,.59,.03,.36,.10,.36,amber,printer);
 for(let i=0;i<4;i++)box('printed layer motif',-.20,.34+i*.055,.255,.50,.009,.007,enamel,printer);
 const samples=group('civilian material samples',1.20,.19,-.35,printer);
 box('sample block',0,.10,0,.28,.20,.28,leaf,samples);box('sample block',0,.10,.40,.28,.20,.28,amber,samples);box('sample block',0,.10,.80,.28,.20,.28,enamel,samples);
 const badge=sign('CPRINTABL3S','Model · 30+ orders',-.68,1.11,1.07,2.10,.56,stand);
 attach(printer,'project-printing');attach(badge,'project-printing');
 // Soft targeted lighting improves tabletop readability without extra renderer work.
 for(const [x,tx,ty,tz] of [[-4.1,-3.37,2,-1.89],[-.8,-1.12,2.2,-1.85],[3.4,2.85,2.4,-1.85]]){
  const l=new T.SpotLight(0xe8f3ff,28,20,.52,.65,1.6);l.position.set(x,5.80,.2);l.target.position.set(tx,ty,tz);scene.add(l,l.target);
 }
}

