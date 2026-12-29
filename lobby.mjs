/** Server edition. Shared voting, scoring and plot art come from build.mjs.
 * Only the arena dimension may run block- or entity-editing functions.
 */
import {lockers} from './locker.mjs'
import {controls} from './controls.mjs'
import {gallery} from './gallery.mjs'
export function configure(ctx){
 const {files,file,fn,all,host,sc,op,add,test,phase,fun,as,act,t,val,name,btn,say,me,bar,ding,tag,pos,slot,cfg,durations,tp,each,menuHint,topic}=ctx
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
 file('pack.mcmeta',{pack:{min_format:[129,0],max_format:[129,0],description:'云端建筑赛  ✦  1–30 人  |  Java 26.4 自建大厅版'}})
 file('data/cloud/dimension/arena.json',{type:'minecraft:overworld',generator:{type:'minecraft:flat',settings:{
  biome:'minecraft:the_void',layers:[{block:'minecraft:air',height:1}],structure_overrides:[],features:false,lakes:false
 }}})
 for(const k of ['hub/build','hub/pads','hub/time','hub/toggle','hub/home','host','enter']) files.delete(path(k))
 for(const k of ['plot/clear','plot/new','build/ground'])fn(k,notArena,body(k))
 lockers(ctx)
 controls(ctx)
 gallery({...ctx,body})
 const arena='execute in cloud:arena run '
 const locker=arena+'forceload add 0 0'
 const plots=lines=>lines.map(l=>l.replace('~-16 ~-16 ~15 ~15','~-32 ~-32 ~31 ~31'))
 // Snapshot the index: plot/new increments #next, but we want only one island per tick.
 fn('prepare/frame',op('#current','=','#next'),
  body('prepare/second').map(l=>l.replaceAll('~15','~31').replaceAll('~-15','~-31').replace('#next cbs matches','#current cbs matches')))
 fn('prepare/second',bar(all,t('正在准备场地  ',blue),val('#next'),t(' / '),val('#n')))
 // Upgrade without resetting the saved point, duration or host permissions.
 fn('load','scoreboard objectives add cbs dummy',
  'execute unless data storage cloud:lobby installed run '+fun('init'),
  ['cbuse minecraft.used:minecraft.carrot_on_a_stick','cbcool dummy','cbconfirm dummy','cbintent dummy','cbfloor dummy','cbplot dummy','cbside dummy','cbheight dummy','cbnear dummy'].map(o=>'scoreboard objectives add '+o),
  sc('#locker',0),'execute if data storage cloud:lobby point.pitch run '+sc('#on',2),test('#on',2,locker),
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
  sc('#on',2),locker,tag('@s','add','owner'),me(t('已记录当前位置与朝向。你已成为主持人。',green)),
  me(t('可选：在大厅入口执行 /function cloud:set_entry',gray)),fun('menu'))
 fn('set_entry',reject('unless entity @s[type=player]','请在游戏内执行。'),
  reject('unless score #on cbs matches 2','请先用 /function cloud:set_lobby 设置大厅。'),
  reject('unless dimension minecraft:overworld','请站在主世界大厅内。'),lobbyMacro('hub/near'),
  reject('unless score @s cbnear matches 1','入口需在大厅返回点附近。'),
  'data modify storage cloud:lobby entry set value {}',
  ['x','y','z'].map((k,i)=>'data modify storage cloud:lobby entry.'+k+' set from entity @s Pos['+i+']'),
  tag('@a[tag=cb.near]','remove','near'),
  me(t('入口已绑定。开局前走近 1.5 格就会显示操作指南。',green)))
 fn('remove_entry','data remove storage cloud:lobby entry',tag('@a[tag=cb.near]','remove','near'),me(t('已取消入口。',green)))
 fn('hub/entry',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) as @a[tag=cb.near] unless entity @s[distance=..2.5] run tag @s remove cb.near',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) as @a[distance=..1.5,tag=!cb.near] run function cloud:hub/invite')
 fn('hub/invite',tag('@s','add','near'),fun('menu'),bar('@s',t('手持下界之星，对空气右键报名',gold)))
 // Names, coordinates and scores for players outside a game are never used for teleportation.
 fn('hub/near','scoreboard players set @s cbnear 0',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) if entity @s[distance=..24] run scoreboard players set @s cbnear 1')
 fn('hub/scan','scoreboard players set @a cbnear 0',
  '$execute in minecraft:overworld positioned $(x) $(y) $(z) run scoreboard players set @a[distance=..24] cbnear 1',
  as('@a[tag=cb.ticket,scores={cbnear=0}]','ui/remove'),
  as('@a[tag=cb.queue,scores={cbnear=0}]','hub/leave'),
  as('@a[tag=!cb.packed,gamemode=!spectator,scores={cbnear=1}]','ui/card'))
 fn('hub/back','$execute in minecraft:overworld run tp @s $(x) $(y) $(z) $(yaw) $(pitch)')
 fn('hub/check',lobbyMacro('hub/near'),sc('@s',0),
  reject('unless score @s cbnear matches 1','请到主世界大厅返回点 24 格内。'),
  reject('if entity @s[gamemode=spectator]','请先退出旁观模式。'),
  reject('if data entity @s RootVehicle','请先离开坐骑或载具。'),
  reject('if entity @s[tag=cb.packed]','已有暂存背包，请先完成返场。'),
  ['player.cursor','player.crafting.*'].map(k=>reject('if items entity @s '+k+' *','请先收起鼠标和合成栏里的物品。')),
  sc('@s',1))
 fn('hub/join',fun('hub/check'),'execute unless score @s cbs matches 1 run return 0',
  tag('@s','add','queue'),'scoreboard players set @s cbexit 0',
  say(queue,name('@s'),t(' 已报名。',green)),fun('hub/menu'))
 fn('hub/leave',tag('@s','remove','queue'),me(t('已退出报名。',gold),btn('重新报名',3)))
 fn('hub/menu',me(t('1–30 人  ·  开局时自动暂存背包和装备',gold)),
  unless('queue',me(t('手持下界之星右键报名',green))),
  self('queue',me(t('已报名，右键可取消。',gold))),
  me(t('已报名  ',blue),name(queue)),
  unless('owner','return 0'),me(t('潜行右键 · 报名前切换时长，报名后开局',blue)))
 fn('hub/input',act(3,'return run '+fun('hub/toggle')),act(2,'return run '+fun('hub/start')),
  unless('owner','return 0'),cfg.map((d,i)=>act(10+i,sc('#duration',d))),act('10..13',fun('hub/announce')))
 fn('hub/toggle',self('queue','return run '+fun('hub/leave')),fun('hub/join'))
 fn('hub/announce',cfg.map((d,i)=>test('#duration',d,me(t('建造时长  ✦  ',blue),t(durations[i],gold,true)))))
 fn('hub/second',cfg.map((d,i)=>test('#duration',d,bar(queue,t('已报名  ✦  '+durations[i],green),menuHint))),
  lobbyMacro('hub/scan'),'execute if data storage cloud:lobby entry run function cloud:hub/entry with storage cloud:lobby entry')
 fn('hub/verify',fun('hub/check'),'execute if score @s cbs matches 1 run return 1',
  tag('@s','remove','queue'),sc('#invalid',1))
 const preflight=[sc('#invalid',0),as(queue,'hub/verify')]
 const oldStart=body('hub/start')
 fn('hub/start',reject('unless entity @s[tag=cb.owner]','仅主持人可以开始比赛。'),
  reject('unless entity @s[tag=cb.queue]','请先手持下界之星右键报名。'),
  sc('#arena',0),'execute in cloud:arena run '+sc('#arena',1),
  reject('unless score #arena cbs matches 1','独立赛场未加载，已停止开局。请重启服务器。'),
  preflight,reject('if score #invalid cbs matches 1','有玩家不符合入场条件，已取消其报名。请检查名单。'),
  'execute store result score #n cbs if entity '+queue,
  reject('if score #n cbs matches 31..','最多 30 人，请其他选手先取消报名。'),
  reject('unless score #locker cbs matches 1','暂存区尚未就绪，请稍后再试。'),
  tag('@s','add','host'),tag(queue,'add','play'),as(all,'pack'),
  'execute if entity @a[tag=cb.play,tag=!cb.packed] run return run '+fun('pack_failed'),
  plots(oldStart.slice(oldStart.findIndex(l=>l.startsWith('scoreboard players add #round')))))
 fn('pack',fun('ui/remove'),'scoreboard players set @s cbconfirm 0',modes.map((m,i)=>'execute if entity @s[gamemode='+m+'] run scoreboard players set @s cbmode '+i),
  arena+fun('locker/save'))
 fn('pack_failed',say(all,t('背包暂存未成功，已取消本局。',red)),as(all,'release'))
 fn('tick','scoreboard players enable @a cb','execute unless score #on cbs matches 2 run return 0',
  test('#locker',0,arena+fun('locker/init')),
  as('@a[tag=cb.play]','guard'),as('@a[tag=cb.queue,tag=!cb.play,scores={cbexit=1..}]','hub/leave'),
  'execute if score #phase cbs matches 1.. unless entity '+all+' run '+fun('reset'),
  'execute if entity '+all+' unless entity '+host+' run '+fun('transfer'),
  fun('ui/tick'),as('@a[scores={cb=1..}]','input'),'scoreboard players set @a[scores={cb=..-1}] cb 0',
  phase(2,fun('build/bounds')),phase(5,fun('prepare/frame')),phase(6,fun('reveal/frame')),
  add('#clock',1),test('#clock','20..',fun('second')))
 fn('guard','execute unless score @s cbround = #round cbs run return run '+fun('release'),
  phase(0,'return run '+fun('release')),
  'execute if score @s cbexit matches 1.. run return run '+fun('release'),
  'execute if entity @s[tag=cb.inside] unless dimension cloud:arena run return run '+fun('release'))
 fn('transfer',tag('@a[tag=cb.play,limit=1]','add','host'),say(all,name(host),t(' 接管本局。',gold)),as(host,'menu'))
 fn('input',act(4,self('play',fun('release'))),body('input'))
 fn('menu',body('menu').filter(l=>!l.includes('中止本局')&&!l.includes('菜单快捷指令')),
  self('play',me(t('9 号门右键两次退出，房主潜行右键两次中止。',gray))))
 fn('topic/start',body('topic/start').map(l=>l.replace('按 T 点击聊天选项','右键选择道具').replace('按 T 打开聊天，点击一个主题','选择 1–3 号道具，右键投票')),
  'execute as '+all+' run function cloud:ui/topic with storage cloud:game')
 fn('topic/menu',me(t('右键投票    1  ',blue),topic('item1'),t('    2  ',blue),topic('item2'),t('    3  ',blue),topic('item3')))
 fn('topic/second',body('topic/second').map(l=>l.replace('按 T 选择主题','1–3 号道具投票')))
 // The opaque screen sits outside the barrier. Build and remove each face
 // independently so even a 128-block high plot stays below the fill limit.
 const walls=material=>[
  'fill ~-17 ~-4 ~-17 ~17 ~134 ~-17 '+material,
  'fill ~-17 ~-4 ~17 ~17 ~134 ~17 '+material,
  'fill ~-17 ~-4 ~-16 ~-17 ~134 ~16 '+material,
  'fill ~17 ~-4 ~-16 ~17 ~134 ~16 '+material]
 fn('plot/new',body('plot/new').slice(0,-1),walls('light_gray_concrete'),add('#next',1))
 fn('plot/reveal',notArena,walls('air'))
 const reveal=each(i=>test('#n',i+'..',pos(i)+fun('plot/reveal')))
 const build=body('build/start')
 fn('build/start',as(all,'build/enter'),
  'execute if entity @a[tag=cb.play,tag=!cb.inside] run return run '+fun('reset'),
  build.filter(l=>!l.startsWith('gamemode creative ')&&!l.startsWith('execute in cloud:arena run tp ')).map(l=>l.replace('T 看菜单','6–9 号道具')))
 fn('build/enter',unless('packed','return 0'),
  each(i=>'execute if score @s cbslot matches '+i+' run '+tp('@s',i)),
  'execute at @s if dimension cloud:arena run '+tag('@s','add','inside'),
  unless('inside','return 0'),'clear @s','gamemode creative @s','scoreboard players set @s cbfloor 1',
  'attribute @s minecraft:waypoint_transmit_range modifier add cloud:hidden -1 add_multiplied_total',fun('ui/build'))
 fn('build/menu',me(t('27 × 27 格  ·  高 128 格    ',blue),topic()),
  me(t('6 换地面   7 清空   8 完成或撤回   9 退出   ·   选中后右键',gold)))
 fn('build/second',as(all,'ui/build'),body('build/second'))
 fn('build/input',body('build/input').map(l=>l.replace('已完成，等待其他选手。','已完成，重新右键 8 号道具可撤回。')))
 const finish=body('build/end')
 fn('build/end',sc('#phase',6),sc('#next',1),'bossbar set cloud:timer visible false',
  'execute as '+all+' run attribute @s minecraft:waypoint_transmit_range modifier remove cloud:hidden',
  finish[0],'execute as '+all+' at @s if dimension cloud:arena if entity @s[tag=cb.inside] run clear @s')
 fn('reveal/frame',each(i=>test('#next',i,pos(i)+fun('plot/reveal'))),add('#next',1),
  'execute if score #next cbs > #n cbs run '+fun('reveal/done'))
 fn('reveal/done',sc('#clock',0),finish.slice(2))
 fn('vote/start',body('vote/start').map(l=>l.replace('按 T 评分','右键评分')))
 fn('vote/menu','execute if score @s cbslot = #show cbs run return run '+me(t('这是你的作品。6 换方向，7 换高度。',gold)),
  me(t('右键评分 1–5 分，可改票。未投计 3 分。6 换方向，7 换高度。',blue)))
 fn('vote/second',body('vote/second').map(l=>l.replace('按 T 评分','1–5 评分 · 6 转向 · 7 升降')))
 fn('view/menu',me(t('1 上一座 · 2 正面 · 3 下一座 · 6 转向 · 7 升降 · 9 退出',blue)),
  self('host',me(t('5 号铃铛右键，全员回大厅。',gold))))
 fn('view/second',bar(all,t('1–3 翻页   6 转向   7 升降   9 退出',blue),menuHint))
 fn('release',self('inside','attribute @s minecraft:waypoint_transmit_range modifier remove cloud:hidden'),
  self('packed',arena+fun('locker/restore')),
  self('packed','return 0'),
  self('inside',fun('exit_arena')),
  ['inside','play','queue','host'].map(k=>tag('@s','remove',k)),
  'scoreboard players set @s cbexit 0','scoreboard players set @s cb 0',
  'bossbar set cloud:timer players '+all,me(t('已离开本局。',green)))
 fn('exit_arena',
  'execute at @s if dimension cloud:arena run '+lobbyMacro('hub/back'),
  modes.map((m,i)=>'execute if score @s cbmode matches '+i+' run gamemode '+m+' @s'))
 fn('reset','execute unless score #on cbs matches 2 run return 0',
  'execute if score #phase cbs matches 0 run return 0',phase(2,fun('plot/open')),sc('#phase',0),'bossbar set cloud:timer visible false',
  as(all,'release'),'bossbar set cloud:timer players',each(i=>test('#n',i+'..',pos(i)+'forceload remove ~-32 ~-32 ~31 ~31')))
 fn('plot/open',reveal)
 // Check the emitted command files, including inherited functions.
 for(const [p,s] of files)if(p.endsWith('.mcfunction')){
  if(/\b(?:spawnpoint|setworldspawn|gamerule|weather)\b|time set |clear @a|in minecraft:overworld run (?:fill|kill|setblock|forceload)/m.test(s))throw Error('unsafe: '+p)
  if(/(?:^|run )(?:fill |setblock |kill )/m.test(s)&&!s.startsWith(notArena))throw Error('missing arena guard: '+p)
 }
}
