// Spectators cannot use held items. Enclosed, invisible viewing balconies
// keep players in adventure mode while they vote and inspect tall builds.
export function gallery({fn,add,fun,each,pos,body}){
 const levels=[[10,15],[54,12],[100,10],[139,40]]
 const dirs=[[0,1,180],[-1,0,-90],[0,-1,0],[1,0,90]]
 const rel=(...p)=>p.map(v=>'~'+v).join(' ')
 const decks=levels.map(([y])=>dirs.map(([x,z])=>{
  const r=x*25,s=z*25
  return 'fill '+rel(r-5,y,s-5)+' '+rel(r+5,y+5,s+5)+' barrier hollow'
 }))
 fn('plot/new',body('plot/new').slice(0,-1),decks,add('#next',1))
 fn('view/current','gamemode adventure @s','scoreboard players operation @s cbplot = #show cbs',
  'scoreboard players set @s cbside 0','scoreboard players set @s cbheight 0',fun('view/camera'),fun('ui/watch'))
 fn('view/camera',each(i=>'execute if score @s cbplot matches '+i+' run '+pos(i)+fun('view/place')))
 fn('view/place',levels.map(([y,pitch],k)=>dirs.map(([x,z,yaw],j)=>
  'execute if score @s cbheight matches '+k+' if score @s cbside matches '+j+' positioned '+rel(x*25+.5,y+1,z*25+.5)+' rotated '+yaw+' 0 run '+fun('view/seats'+k))))
 // Thirty distinct standing positions. Local offsets rotate with the balcony.
 levels.forEach(([,pitch],k)=>fn('view/seats'+k,each(i=>{
  const x=(((i-1)%6)-2.5)*1.45,z=(2-Math.floor((i-1)/6))*1.65
  return 'execute if score @s cbslot matches '+i+' run tp @s ^'+x.toFixed(2)+' ^ ^'+z.toFixed(2)+' ~ '+pitch
 })))
 for(const [path,obj] of [['rotate','cbside'],['height','cbheight']])fn('view/'+path,
  'scoreboard players add @s '+obj+' 1','execute if score @s '+obj+' matches 4.. run scoreboard players set @s '+obj+' 0',fun('view/camera'))
 fn('view/move',body('view/move').map(l=>l.replaceAll('@s cbs','@s cbplot')))
}
