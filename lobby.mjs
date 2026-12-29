/** Server edition. Shared voting, scoring and plot art come from build.mjs.
 * Only the arena dimension may run block- or entity-editing functions.
 */
export function configure({files,file,fn,all,host,sc,op,add,test,phase,fun,as,act,t,val,name,btn,say,me,bar,ding,tag,pos,slot,cfg,durations,tp,each,menuHint}){
 const path=k=>'data/cloud/function/'+k+'.mcfunction'
 const body=k=>files.get(path(k)).trim().split('\n')
 const queue='@a[tag=cb.queue]'
 const gold='yellow',green='green',blue='aqua',red='red',gray='gray'
 const self=(flag,cmd)=>'execute if entity @s[tag=cb.'+flag+'] run '+cmd
 const unless=(flag,cmd)=>'execute unless entity @s[tag=cb.'+flag+'] run '+cmd
 const stop=(s)=>'return run '+me(t(s,red))
 const reject=(cond,s)=>'execute '+cond+' run '+stop(s)
 const notArena='execute unless dimension cloud:arena run return 0'
 const lobbyMacro=k=>fun(k)+' with storage cloud:lobby point'
 const modes=['survival','creative','adventure','spectator']
 file('pack.mcmeta',{pack:{min_format:[129,0],max_format:[129,0],description:'云端建筑赛  ✦  自建大厅版  |  Java 26.4 原版 / Fabric'}})
 file('data/cloud/dimension/arena.json',{type:'minecraft:overworld',generator:{type:'minecraft:flat',settings:{
  biome:'minecraft:the_void',layers:[{block:'minecraft:air',height:1}],structure_overrides:[],features:false,lakes:false
 }}})
 for(const k of ['hub/build','hub/pads','hub/time','hub/toggle','hub/home','host','enter']) files.delete(path(k))
 for(const k of ['plot/clear','plot/new','build/ground'])fn(k,notArena,body(k))
 // First install never enrolls, teleports, or edits any player's world.
 fn('load','scoreboard objectives add cbs dummy',
  'execute unless data storage cloud:lobby installed run '+fun('init'),
  'scoreboard players enable @a cb')
 fn('init',body('init'),'scoreboard objectives add cbmode dummy',
  'data modify storage cloud:lobby installed set value 1b')
 fn('setup',fun('set_lobby'))
 fn('set_lobby',reject('unless entity @s[type=player]','请由管理员站在大厅里执行。'),
  reject('unless score #phase cbs matches 0','请先结束本局。'),
  reject('unless dimension minecraft:overworld','请在主世界大厅设置返回点。'),
  sc('#arena',0),'execute in cloud:arena run '+sc('#arena',1),
  reject('unless score #arena cbs matches 1','未加载独立赛场，请完整重启服务器。'),
  'data modify storage cloud:lobby point set value {}',
  ['x','y','z','yaw','pitch'].map((k,i)=>'data modify storage cloud:lobby point.'+k+' set from entity @s '+(i<3?'Pos['+i+']':'Rotation['+(i-3)+']')),
  'execute unless data storage cloud:lobby point.pitch run return 0',
  sc('#on',2),tag('@s','add','owner'),me(t('已记录当前位置与朝向。你已成为主持人。',green)),
  me(t('可选：在大厅入口执行 /function cloud:set_entry',gray)),fun('menu'))
 fn('set_entry',reject('unless entity @s[type=player]','请在游戏内执行。'),
  reject('unless score #on cbs matches 2','请先用 /function cloud:set_lobby 设置大厅。'),
  reject('unless dimension minecraft:overworld','请站在主世界大厅内。'),lobbyMacro('hub/near'),
  reject('unless score @s cbs matches 1','入口需在大厅返回点附近。'),
  'data modify storage cloud:lobby entry set value {}',
  ['x','y','z'].map((k,i)=>'data modify storage cloud:lobby entry.'+k+' set from entity @s Pos['+i+']'),
  tag('@a[tag=cb.near]','remove','near'),
  me(t('入口已绑定。开局前走近 1.5 格就会打开聊天菜单。',green)))
 fn('remove_entry','data remove storage cloud:lobby entry',tag('@a[tag=cb.near]','remove','near'),me(t('已取消入口。',green)))
 fn('hub/entry',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) as @a[tag=cb.near] unless entity @s[distance=..2.5] run tag @s remove cb.near',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) as @a[distance=..1.5,tag=!cb.near] run function cloud:hub/invite')
 fn('hub/invite',tag('@s','add','near'),fun('menu'),bar('@s',t('按 T 点击报名参赛',gold)))
 // Names, coordinates and scores for players outside a game are never used for teleportation.
 fn('hub/near',sc('@s',0),'$execute in minecraft:overworld positioned $(x) $(y) $(z) if entity @s[distance=..24] run '+sc('@s',1))
 fn('hub/back','$execute in minecraft:overworld run tp @s $(x) $(y) $(z) $(yaw) $(pitch)')
 fn('hub/check',lobbyMacro('hub/near'),
  'execute unless score @s cbs matches 1 run return 0',
  'execute if entity @s[gamemode=spectator] run '+sc('@s',0),
  'execute if data entity @s RootVehicle run '+sc('@s',0),
  'execute if data entity @s Inventory[0] run '+sc('@s',0),
  ['hotbar.*','inventory.*','armor.*','weapon.offhand','player.cursor','player.crafting.*'].map(k=>'execute if items entity @s '+k+' * run '+sc('@s',0)))
 const warning='请到大厅 24 格内，下车并收好背包、装备和副手物品后再报名。旁观模式无法报名。'
 fn('hub/join',fun('hub/check'),reject('unless score @s cbs matches 1',warning),
  tag('@s','add','queue'),'scoreboard players set @s cbexit 0',
  say(queue,name('@s'),t(' 已报名。',green)),fun('hub/menu'))
 fn('hub/leave',tag('@s','remove','queue'),me(t('已退出报名。',gold),btn('重新报名',3)))
 fn('hub/menu',me(t('大厅内空背包报名   ·   1–8 人',gold)),
  unless('queue',me(btn('报名参赛',3),t('  请先收好所有物品',gray))),
  self('queue',me(btn('取消报名',3,gold),t('  等待主持人开始',gray))),
  me(t('已报名  ',blue),name(queue)),
  unless('owner','return 0'),me(t('时长',blue),...durations.map((s,i)=>btn(s,i+10,gold))),
  me(btn('▶ 开始选题',2),t('  主持人也需报名',gray)))
 fn('hub/input',act(3,'return run '+fun('hub/toggle')),act(2,'return run '+fun('hub/start')),
  unless('owner','return 0'),cfg.map((d,i)=>act(10+i,sc('#duration',d))),act('10..13',fun('hub/announce')))
 fn('hub/toggle',self('queue','return run '+fun('hub/leave')),fun('hub/join'))
 fn('hub/announce',cfg.map((d,i)=>test('#duration',d,say('@a[tag=cb.queue]',t('建造时长  ✦  ',blue),t(durations[i],gold,true)))),unless('queue',me(t('时长设置已更新。',green))))
 fn('hub/second',cfg.map((d,i)=>test('#duration',d,bar(queue,t('已报名  ✦  '+durations[i],green),menuHint))),
  'execute if data storage cloud:lobby entry run function cloud:hub/entry with storage cloud:lobby entry')
 fn('hub/verify',fun('hub/check'),'execute if score @s cbs matches 1 run return 1',
  tag('@s','remove','queue'),sc('#invalid',1),me(t(warning,red)))
 const preflight=[sc('#invalid',0),as(queue,'hub/verify')]
 const oldStart=body('hub/start')
 fn('hub/start',reject('unless entity @s[tag=cb.owner]','仅主持人可以开始比赛。'),
  reject('unless entity @s[tag=cb.queue]','请先点击报名参赛。'),
  sc('#arena',0),'execute in cloud:arena run '+sc('#arena',1),
  reject('unless score #arena cbs matches 1','独立赛场未加载，已停止开局。请重启服务器。'),
  preflight,reject('if score #invalid cbs matches 1','有玩家不符合入场条件，已取消其报名。请检查名单。'),
  'execute store result score #n cbs if entity '+queue,
  reject('if score #n cbs matches 9..','最多 8 人，请其他选手先取消报名。'),
  tag('@s','add','host'),tag(queue,'add','play'),oldStart.slice(oldStart.findIndex(l=>l.startsWith('scoreboard players add #round'))))
 fn('tick','scoreboard players enable @a cb','execute unless score #on cbs matches 2 run return 0',
  as('@a[tag=cb.play]','guard'),as('@a[tag=cb.queue,tag=!cb.play,scores={cbexit=1..}]','hub/leave'),
  'execute if score #phase cbs matches 1.. unless entity '+all+' run '+fun('reset'),
  'execute if entity '+all+' unless entity '+host+' run '+fun('transfer'),
  as('@a[scores={cb=1..}]','input'),'scoreboard players set @a[scores={cb=..-1}] cb 0',
  phase(2,fun('build/bounds')),add('#clock',1),test('#clock','20..',fun('second')))
 fn('guard','execute unless score @s cbround = #round cbs run return run '+fun('release'),
  phase(0,'return run '+fun('release')),
  'execute if score @s cbexit matches 1.. run return run '+fun('release'),
  'execute if entity @s[tag=cb.inside] unless dimension cloud:arena run return run '+fun('release'))
 fn('transfer',tag('@a[tag=cb.play,limit=1]','add','host'),say(all,name(host),t(' 接管本局。',gold)),as(host,'menu'))
 fn('input',act(4,self('play',fun('release'))),body('input'))
 fn('menu',body('menu'),self('play',me(btn('离开本局',4,'red'))))
 // Enter only with empty inventory, rechecking after topic voting and chunk loading.
 const build=body('build/start')
 fn('build/start',preflight,test('#invalid',1,say(all,t('入场条件发生变化，本局取消。请收好物品再报名。',red))),
  test('#invalid',1,'return run '+fun('reset')),as(all,'build/enter'),
  'execute if entity @a[tag=cb.play,tag=!cb.inside] run return run '+fun('reset'),
  build.filter(l=>!l.startsWith('gamemode creative ')&&!l.startsWith('execute in cloud:arena run tp ')))
 fn('build/enter',modes.map((m,i)=>'execute if entity @s[gamemode='+m+'] run scoreboard players set @s cbmode '+i),
  each(i=>'execute if score @s cbslot matches '+i+' run '+tp('@s',i)),
  'execute at @s if dimension cloud:arena run '+tag('@s','add','inside'),
  self('inside','gamemode creative @s'))
 fn('build/end',body('build/end').map(l=>l.startsWith('clear ')?'execute as '+all+' at @s if dimension cloud:arena if entity @s[tag=cb.inside] run clear @s':l))
 fn('release',self('inside',fun('exit_arena')),
  ['inside','play','queue','host'].map(k=>tag('@s','remove',k)),
  'scoreboard players set @s cbexit 0','scoreboard players set @s cb 0',
  'bossbar set cloud:timer players '+all,me(t('已离开本局。',green),btn('比赛菜单',1,blue)))
 fn('exit_arena','execute at @s if dimension cloud:arena run clear @s',
  'execute at @s if dimension cloud:arena run '+lobbyMacro('hub/back'),
  modes.map((m,i)=>'execute if score @s cbmode matches '+i+' run gamemode '+m+' @s'))
 fn('reset','execute unless score #on cbs matches 2 run return 0',
  'execute if score #phase cbs matches 0 run return 0',sc('#phase',0),'bossbar set cloud:timer visible false',
  as(all,'release'),'bossbar set cloud:timer players',each(i=>test('#n',i+'..',pos(i)+'forceload remove ~-16 ~-16 ~15 ~15')))
 // Check the emitted command files, including inherited functions.
 for(const [p,s] of files)if(p.endsWith('.mcfunction')){
  if(/\b(?:spawnpoint|setworldspawn|gamerule|weather)\b|time set |clear @a|in minecraft:overworld run (?:fill|kill|setblock|forceload)/m.test(s))throw Error('unsafe: '+p)
  if(/(?:^|run )(?:fill |setblock |kill )/m.test(s)&&!s.startsWith(notArena))throw Error('missing arena guard: '+p)
 }
}
