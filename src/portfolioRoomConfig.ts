export const roomIds=['engineering','photography','business'] as const;
export type RoomId=typeof roomIds[number];
export const isRoom=(s:string):s is RoomId=>roomIds.includes(s as RoomId);
export const roomDetails={
 engineering:{name:'Engineering',tag:'The workshop',hint:'Explore the workbench, prototype printer and project displays.',exhibits:[{name:'Handheld prototype',target:'project-gameboy'},{name:'Recycling research',target:'project-filament'},{name:'3D printing workshop',target:'project-printing'}]},
 photography:{name:'Photography',tag:'The gallery',hint:'Select framed photographs or the studio equipment to explore my work.',exhibits:[{name:'Featured photography',target:'section-title'},{name:'Personal favorites',target:'favorite-posts'},{name:'Studio and commercial work',target:'section-title'}]},
 business:{name:'Business',tag:'The studio',hint:'Explore the client wall, creative desk and project displays.',exhibits:[{name:'McGowen Media',target:'business-media'},{name:'CPRINTABL3S',target:'business-printing'},{name:'Marketing and media',target:'business-campus'}]}
} as const;
export const roomOrder=['library',...roomIds] as const;
export function adjacentRoom(id:string,delta:number){const i=roomOrder.indexOf(id as typeof roomOrder[number]);return roomOrder[((i<0?0:i)+delta+roomOrder.length)%roomOrder.length]}
