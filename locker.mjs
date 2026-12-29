// Each player's durable copy is in command storage, keyed by all four UUID ints.
// Two isolated barrels are transient serialization buffers. They are emptied
// between commands and never contain the sole copy of a player's possessions.
export function lockers({fn,fun,sc,add,test,tag,me,t}) {
 const slots=[...Array.from({length:9},(_,i)=>'hotbar.'+i),...Array.from({length:27},(_,i)=>'inventory.'+i),
  'armor.head','armor.chest','armor.legs','armor.feet','weapon.offhand']
 const boxes=['0 -60 0','1 -60 0']
 const key='bags.p$(a)_$(b)_$(c)_$(d)'
 const id=()=>['a','b','c','d'].map((k,i)=>'data modify storage cloud:tmp id.'+k+' set from entity @s UUID['+i+']')
 const eligible='execute if dimension cloud:arena if loaded 0 -60 0'
 const scratch=boxes.map(p=>'data remove block '+p+' Items')
 const guard=['execute unless dimension cloud:arena run return 0','execute unless loaded 0 -60 0 run return 0',
  boxes.map(p=>'execute unless block '+p+' barrel run return 0')]
 const temp='storage cloud:tmp'
 const persist='storage cloud:lockers'
 const transfer=save=>slots.map((slot,i)=>{
  const item='entity @s '+slot,buffer='block '+boxes[Math.floor(i/27)]+' container.'+(i%27)
  const [from,to]=save?[item,buffer]:[buffer,item]
  return ['execute if items '+from+' * store success score #ok cbs run item replace '+to+' from '+from,
    'execute if score #ok cbs matches 0 run return 0']
 })
 fn('locker/init','execute unless dimension cloud:arena run return 0',
  'execute unless loaded 0 -60 0 run return 0',
  boxes.map(p=>'execute if block '+p+' air run setblock '+p+' barrel'),
  eligible+' if block '+boxes[0]+' barrel if block '+boxes[1]+' barrel run '+sc('#locker',1))
 fn('locker/read',guard,scratch,sc('#ok',1),transfer(true),
  'data modify '+temp+' copy set value {a:[],b:[],ready:1b}',
  boxes.map((p,i)=>'data modify '+temp+' copy.'+'ab'[i]+' set from block '+p+' Items'),scratch,'return 1')
 fn('locker/save',guard,id(),sc('#saved',0),
  'execute store result score #saved cbs run '+fun('locker/read'),
  'execute unless score #saved cbs matches 1 run return 0',
  fun('locker/commit')+' with storage cloud:tmp id')
 fn('locker/commit',
  '$execute if data '+persist+' '+key+' run return 0',
  '$execute store success score #ok cbs run data modify '+persist+' '+key+' set from '+temp+' copy',
  'execute unless score #ok cbs matches 1 run return 0',
  tag('@s','add','packed'),'clear @s')
 fn('locker/restore',guard,id(),'data remove '+temp+' saved',
  fun('locker/fetch')+' with storage cloud:tmp id',
  'execute unless data '+temp+' saved.ready run return 0',
  boxes.map((p,i)=>'data modify block '+p+' Items set from '+temp+' saved.'+'ab'[i]),
  'clear @s',sc('#ok',1),transfer(false),scratch,
  'execute store result score #saved cbs run '+fun('locker/read'),
  'execute unless score #saved cbs matches 1 run return 0',
  'execute store success score #mismatch cbs run data modify '+temp+' copy set from '+temp+' saved',
  'execute if score #mismatch cbs matches 1 run return 0',
  fun('locker/drop')+' with storage cloud:tmp id',
  tag('@s','remove','packed'),'data remove '+temp+' saved','data remove '+temp+' copy')
 fn('locker/fetch','$data modify '+temp+' saved set from '+persist+' '+key)
 fn('locker/drop','$data remove '+persist+' '+key)
}
