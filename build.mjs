import { mkdirSync,writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
const files=new Map()
const lobby=process.argv.includes('--lobby')
const world=lobby?'cloud:arena':'minecraft:overworld'
function file(p,body){files.set(p,typeof body==='string'?body:JSON.stringify(body,null,2))}
function fn(name,...lines){
 const body=lines.flat(Infinity).filter(Boolean).join('\n').trim().replace(/^ +/gm,'')+'\n'
 file('data/cloud/function/'+name+'.mcfunction',body)
}
const N=lobby?30:8, ids=Array.from({length:N},(_,i)=>i+1), each=f=>ids.map(f)
const all='@a[tag=cb.play]', host='@a[tag=cb.host]', wait='@a[tag=!cb.play]'
const sc=(k,v)=>'scoreboard players set '+k+' cbs '+v
const op=(k,o,v)=>'scoreboard players operation '+k+' cbs '+o+' '+v+' cbs'
const add=(k,v)=>'scoreboard players '+(v<0?'remove ':'add ')+k+' cbs '+Math.abs(v)
const test=(k,v,c)=>'execute if score '+k+' cbs matches '+v+' run '+c
const phase=(v,c)=>test('#phase',v,c)
const fun=n=>'function cloud:'+n
const as=(s,n)=>'execute as '+s+' at @s run '+fun(n)
const act=(n,c)=>'execute if score @s cb matches '+n+' run '+c
const json=JSON.stringify
const t=(text,color='white',bold=false)=>({text,color,bold})
const val=(name,objective='cbs',color='gold')=>({score:{name,objective},color})
const name=s=>({selector:s,color:'aqua'})
const topic=(key='theme')=>({nbt:key,storage:'cloud:game',color:'yellow',bold:true})
const btn=(label,n,color='green')=>lobby?t(' 〔'+label+'〕',color,true):({...t(' 〔'+label+'〕',color,true),click_event:{action:'run_command',command:'/trigger cb set '+n}})
const say=(s,...a)=>'tellraw '+s+' '+json(['',...a])
const me=(...a)=>say('@s',...a)
const title=(s,...a)=>'title '+s+' title '+json(['',...a])
const sub=(s,...a)=>'title '+s+' subtitle '+json(['',...a])
const bar=(s,...a)=>'title '+s+' actionbar '+json(['',...a])
const ding=(s,sound='ui.button.click',pitch=1)=>'execute as '+s+' at @s run playsound minecraft:'+sound+' master @s ~ ~ ~ 0.65 '+pitch
const tag=(s,op,n)=>'tag '+s+' '+op+' cb.'+n
const D='dark_aqua',G='gold',A='aqua',Y='yellow',L='green',P='light_purple',R='red',S='gray'
const line=t('━━━━━━━━   云 端 建 筑 赛   ━━━━━━━━',A,true)
const menuHint=t(lobby?'    选中道具后右键':'    /trigger cb 打开菜单',S)
// Leave the central chunk available for the server's inventory transfer buffer.
const center=i=>[160*i,0]
const pos=i=>'execute in '+world+' positioned '+center(i).join(' 120 ')+' run '
const height=lobby?128:24
const area='dx=30,dy='+(height+10)+',dz=30'
const slot=i=>'@a[tag=cb.play,scores={cbslot='+i+'}]'
const here='dx=26,dy='+height+',dz=26'
const cfg=[180,300,480,0], durations=['3 分钟','5 分钟','8 分钟','不限时']
const timer=(n,c,label)=>[sc('#time',n),'bossbar set cloud:timer max '+Math.max(n,1),'bossbar set cloud:timer value '+Math.max(n,1),'bossbar set cloud:timer color '+c,'bossbar set cloud:timer name '+json(['',...label]),'bossbar set cloud:timer players '+all,'bossbar set cloud:timer visible true']
file('pack.mcmeta',{pack:{min_format:[129,0],max_format:[129,0],description:'云端建筑赛  ✦  1–8 人  |  Java 26.4 专用新世界'}})
for(const k of ['load','tick'])file('data/minecraft/tags/function/'+k+'.json',{values:['cloud:'+k]})
fn('load','scoreboard objectives add cbs dummy','execute unless score #on cbs matches 0.. run '+fun('init'))
fn('init',sc('#on',0),sc('#phase',0),sc('#round',0),sc('#duration',300),sc('#clock',0),
 ['cb trigger','cbslot dummy','cbround dummy','cbvote dummy','cbready dummy','cbexit minecraft.custom:minecraft.leave_game'].map(o=>'scoreboard objectives add '+o),
 'bossbar add cloud:timer "云端建筑赛"','bossbar set cloud:timer visible false')
fn('setup','# Dedicated new world only. Set up the hub after its chunks load.',
 'execute if score #on cbs matches 1.. run return 0',
 'gamerule minecraft:advance_time false','gamerule minecraft:advance_weather false','gamerule minecraft:spawn_mobs false','gamerule minecraft:show_advancement_messages false',
 'gamerule minecraft:fall_damage false','gamerule minecraft:fire_spread_radius_around_player 0','gamerule minecraft:tnt_explodes false',
 'gamerule minecraft:keep_inventory true','gamerule minecraft:immediate_respawn true','gamerule minecraft:respawn_radius 0',
 'gamerule minecraft:locator_bar false','gamerule minecraft:send_command_feedback false','gamerule minecraft:allow_entering_nether_using_portals false',
 'time set 5000','weather clear','execute in minecraft:overworld run forceload add -16 -16 15 15',sc('#on',1))
const loaded=[[-15,-15],[-15,15],[15,-15],[15,15]].map(([x,z])=>'if loaded ~'+x+' ~ ~'+z).join(' ')
fn('tick','execute unless score #on cbs matches 1.. run return 0',
 test('#on',1,pos(0)+'execute '+loaded+' run '+fun('hub/build')),
 'execute unless score #on cbs matches 2 run return 0',
 as('@a[tag=!cb.known]','enter'),as('@a[scores={cbexit=1..}]','enter'),
 'execute unless entity '+host+' if entity @a run '+fun('host'),
 'execute if entity '+all+' unless entity @a[tag=cb.host,tag=cb.play] run '+fun('host'),
 as('@a[scores={cb=1..}]','input'),
 'scoreboard players set @a[scores={cb=..-1}] cb 0','scoreboard players enable @a cb',
 phase(0,as('@a','hub/pads')),
 'execute unless score #phase cbs matches 0 as '+wait+' unless entity @s[x=-15,y=116,z=-15,dx=30,dy=25,dz=30] run '+fun('hub/home'),
 phase(2,fun('build/bounds')),
 'execute if score #phase cbs matches 1.. unless entity '+all+' run return 0',
 add('#clock',1),test('#clock','20..',fun('second')))
fn('host',tag(host,'remove','host'),tag('@a[tag=cb.play,limit=1]','add','host'),'execute unless entity '+host+' run '+tag('@a[limit=1]','add','host'),say('@a',name(host),t(' 是本局房主。',Y)),as(host,'menu'))
fn('enter','scoreboard players set @s cbexit 0','scoreboard players set @s cb 0',tag('@s','add','known'),tag('@s','remove','host'),
 'execute unless score @s cbround = #round cbs run '+tag('@s','remove','play'),
 phase(0,tag('@s','remove','play')),
 'execute unless entity @s[tag=cb.play] run '+fun('hub/home'),
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 2 run gamemode creative @s',
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 3..4 run '+fun('view/current'),
 'execute if entity @s[tag=cb.play] run bossbar set cloud:timer players '+all,
 'execute if entity '+host+' run '+fun('menu'))
fn('hub/home','gamemode adventure @s','execute in minecraft:overworld run tp @s 0.5 121 9.5 180 0',
 'spawnpoint @s 0 121 9 180 0',tag('@s','remove','pad'),tag('@s','remove','play'),'clear @s')
fn('hub/pads','execute unless entity @s[x=-15,y=116,z=-15,dx=30,dy=25,dz=30] run '+fun('hub/home'),
 'execute unless block ~ ~-1 ~ lime_concrete unless block ~ ~-1 ~ light_blue_concrete unless block ~ ~-1 ~ yellow_concrete run '+tag('@s','remove','pad'),
 'execute if entity @s[tag=cb.pad] run return 0',
 'execute if block ~ ~-1 ~ lime_concrete run '+fun('hub/start'),
 'execute if block ~ ~-1 ~ light_blue_concrete run '+fun('hub/time'),
 'execute if block ~ ~-1 ~ yellow_concrete run '+fun('hub/toggle'))
fn('hub/toggle',tag('@s','add','pad'),'execute if entity @s[tag=cb.out] run return run '+fun('hub/join'),tag('@s','add','out'),me(t('你将留在大厅。',Y),btn('重新参赛',3)))
fn('hub/join',tag('@s','remove','out'),me(t('已加入下一局！',L)))
fn('hub/time',tag('@s','add','pad'),'execute unless entity @s[tag=cb.host] run return run '+me(t('由房主选择时长。',Y)),op('#old','=','#duration'),
 cfg.map((d,i)=>test('#old',d,sc('#duration',cfg[(i+1)%4]))),fun('hub/announce'))
fn('hub/announce',cfg.map((d,i)=>test('#duration',d,say('@a',t('建造时长  ✦  ',A),t(durations[i],Y,true)))),ding('@a'))
fn('input','execute if entity @s[tag=cb.host] if score #phase cbs matches 1.. if score @s cb matches 70 run '+me(t('本局将结束，不会计分。',R),btn('确认返回大厅',71,R)),
 'execute if entity @s[tag=cb.host] if score #phase cbs matches 1.. if score @s cb matches 71 run '+fun('reset'),phase(0,fun('hub/input')),
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 1 run '+fun('topic/input'),
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 2 run '+fun('build/input'),
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 3 run '+fun('vote/input'),
 'execute if entity @s[tag=cb.play] if score #phase cbs matches 4 run '+fun('view/input'),
 act(1,fun('menu')),'scoreboard players set @s cb 0')
fn('hub/input',act(3,fun('hub/toggle')),act(2,fun('hub/start')),
 'execute unless entity @s[tag=cb.host] run return 0',cfg.map((d,i)=>act(10+i,sc('#duration',d))),act('10..13',fun('hub/announce')))
fn('menu',me(line),phase(0,fun('hub/menu')),
 'execute if score #phase cbs matches 1.. if entity @s[tag=!cb.play] run '+me(t('比赛进行中，请在大厅等下一局。',Y)),
 [null,'topic','build','vote','view'].slice(1).map((k,i)=>'execute if entity @s[tag=cb.play] if score #phase cbs matches '+(i+1)+' run '+fun(k+'/menu')),
 'execute if entity @s[tag=cb.host] if score #phase cbs matches 1.. unless score #phase cbs matches 4 run '+me(btn('中止本局…',70,R)),
 me(t('菜单快捷指令  /trigger cb',S)))
fn('hub/menu',me(t('默认全员参赛  ·  单人练习 / 多人互评',Y)),
 'execute if entity @s[tag=cb.out] run '+me(t('你已休息',S),btn('重新参赛',3)),
 'execute unless entity @s[tag=cb.out] run '+me(t('你将参赛',L),btn('本局休息',3,Y)),
 'execute unless entity @s[tag=cb.host] run return run '+me(t('等待房主开始。',A)),
 me(t('时长',A),...durations.map((s,i)=>btn(s,i+10,Y))),me(btn('▶ 开始选题',2),t('  或踩绿色平台',S)))
fn('hub/start',tag('@s','add','pad'),'execute unless entity @s[tag=cb.host] run return run '+me(t('请等房主开始。',Y)),
 'execute if entity @s[tag=cb.out] run return run '+me(t('请先重新参赛。',Y),btn('参赛',3)),
 'execute store result score #n cbs if entity @a[tag=!cb.out]',
 'execute if score #n cbs matches 9.. run return run '+me(t('最多 8 人，请其他人先选休息。',R)),
 tag('@a[tag=!cb.out]','add','play'),add('#round',1),'scoreboard players operation '+all+' cbround = #round cbs',
 'scoreboard players set '+all+' cbslot 0','scoreboard players set '+all+' cbready 0',
 each(i=>[test('#n',i+'..','scoreboard players set @a[tag=cb.play,scores={cbslot=0},limit=1,sort=random] cbslot '+i),
 test('#n',i+'..',pos(i)+'forceload add ~-16 ~-16 ~15 ~15'),sc('#pts'+i,0)]),
 sc('#clock',0),fun('topic/start'))
fn('second',sc('#clock',0),op('#step','=','#phase'),
 ['hub','topic','build','vote','view','prepare'].map((x,i)=>test('#step',i,fun(x+'/second'))),
 'execute if score #phase cbs matches 1..3 if score #time cbs matches 0.. store result bossbar cloud:timer value run scoreboard players get #time cbs')
fn('hub/second',cfg.map((d,i)=>test('#duration',d,bar('@a',t('房主 ',Y),name(host),t('  ✦  '+durations[i],L),menuHint))))

const themes='树屋 热气球 灯塔 龙 水族馆 蘑菇屋 火箭 生日蛋糕 雪人 海盗船 机器人 风车 城堡 熊猫 恐龙 过山车 水下基地 蜜蜂 汉堡 摩天轮 猫咪 火山 飞碟 樱花树 飞机 圣诞树 章鱼 金字塔 外星人 沙漠绿洲 鲸鱼 钢琴 云端小镇 鬼屋 甜甜圈 魔法塔 太空站 火车 鲨鱼 企鹅 小黄鸭 天空之桥 茶壶 巨型花园 海龟 月球车 拱门 雪山木屋'.split(' ')
const choices=[1,2,3]
const rng=(k,n)=>n===1?sc(k,1):'execute store result score '+k+' cbs run random value 1..'+n
const copyData=(to,src)=>'data modify storage cloud:game '+to+' set from storage cloud:game '+src
fn('topic/start',sc('#phase',1),'scoreboard players set '+all+' cbvote 0',
 'data modify storage cloud:game pool set value '+json(themes),
 choices.map(i=>[rng('#pick',themes.length-i+1),add('#pick',-1),'execute store result storage cloud:game index int 1 run scoreboard players get #pick cbs',fun('topic/draw'+i)+' with storage cloud:game']),
 timer(18,'yellow',[t('选题投票  ✦  按 T 点击聊天选项',Y)]),
 sub(all,t('按 T 打开聊天，点击一个主题',A)),title(all,t('选择主题',Y,true)),ding(all,'block.amethyst_block.chime'),as(all,'topic/menu'))
for(const i of choices)fn('topic/draw'+i,'$'+copyData('item'+i,'pool[$(index)]'),'$data remove storage cloud:game pool[$(index)]')
fn('topic/menu',me(t('按 T 点击主题，平票时随机决定。',A)),me(...choices.map(i=>({...t(' 〔',Y,true),extra:[topic('item'+i),t('〕 ',Y)],click_event:btn('',i+20).click_event}))))
fn('topic/input',choices.map(i=>act(20+i,'scoreboard players set @s cbvote '+i)),choices.map(i=>act(20+i,me(t('已选择  ',L),topic('item'+i)))))
fn('topic/second',add('#time',-1),bar(all,t('按 T 选择主题   ',Y),val('#time'),t(' 秒',Y),menuHint),
 'execute unless entity @a[tag=cb.play,scores={cbvote=0}] run '+sc('#time',0),test('#time','..0',fun('topic/end')))
fn('topic/end',sc('#max',-1),sc('#ties',0),
 choices.map(i=>['execute store result score #v'+i+' cbs if entity @a[tag=cb.play,scores={cbvote='+i+'}]',op('#max','>','#v'+i)]),
 choices.map(i=>'execute if score #v'+i+' cbs = #max cbs run '+add('#ties',1)),
 choices.map(i=>test('#ties',i,rng('#pick',i))),
 choices.map(i=>['execute if score #v'+i+' cbs = #max cbs run '+add('#pick',-1),test('#pick',0,copyData('theme','item'+i)),test('#pick',0,sc('#pick',-10))]),
 sc('#phase',5),sc('#next',1),'bossbar set cloud:timer visible false',
 title(all,topic()),say(all,t('本局主题  ✦  ',A),topic(),t('   正在准备浮岛…',S)),fun('prepare/second'))
fn('prepare/second',each(i=>test('#next',i,pos(i)+'execute '+loaded+' run '+fun('plot/new'))),
 'execute if score #next cbs > #n cbs run '+fun('build/start'))
const tp=(s,i,view=false)=>'execute in '+world+' run tp '+s+' '+(center(i)[0]+0.5)+(view?' 131 '+(center(i)[1]+21.5)+' 180 19':' 121 '+(center(i)[1]+11.5)+' 180 0')
fn('build/start',sc('#phase',2),op('#time','=','#duration'),
 'gamemode creative '+all,each(i=>tp(slot(i),i)),
 'bossbar set cloud:timer color blue','bossbar set cloud:timer players '+all,
 'bossbar set cloud:timer name '+json(['',t('建造主题  ✦  ',A),topic()]),
 test('#time','1..','execute store result bossbar cloud:timer max run scoreboard players get #time cbs'),
 test('#time','1..','bossbar set cloud:timer visible true'),
 sub(all,t('双击空格飞行   ·   E 选方块   ·   T 看菜单',A)),title(all,topic()),ding(all,'entity.player.levelup'),as(all,'build/menu'))
fn('build/bounds',each(i=>pos(i)+'execute positioned ~-13 ~ ~-13 as '+slot(i)+' unless entity @s['+here+'] run '+tp('@s',i)))
const floors=[['草地','grass_block'],['白色','white_concrete'],['沙地','sandstone'],['木板','oak_planks'],['深灰','gray_concrete'],['积雪','snow_block']]
fn('build/menu',me(t('主题  ',A),topic(),t('    27 × 27 格  ·  高 24 格',S)),
 me(t('地面',A),...floors.map(([k],i)=>btn(k,i+30,Y))),
 me(btn('完成建造',40),btn('继续修改',41,A),btn('清空确认…',42,R)),me(t('所有在线选手完成后提前结束。',S)))
fn('build/input',act(40,'scoreboard players set @s cbready 1'),act(40,me(t('已完成，等待其他选手。',L),btn('继续修改',41,A))),
 act(41,'scoreboard players set @s cbready 0'),act(41,me(t('已取消完成。',Y))),
 act(42,me(t('只清空你自己的场地，无法撤销。',R),btn('确认清空',43,R))),
 'execute if score @s cb matches 30..35 run '+fun('build/edit'),act(43,fun('build/edit')))
fn('build/edit',each(i=>'execute if score @s cbslot matches '+i+' run '+pos(i)+fun('build/ground')), 'scoreboard players set @s cbready 0',ding('@s','block.stone.place'))
fn('build/ground',floors.map(([,b],i)=>act(30+i,'fill ~-13 ~ ~-13 ~13 ~ ~13 '+b)),act(43,fun('plot/clear')),act(43,'fill ~-13 ~ ~-13 ~13 ~ ~13 white_concrete'))
fn('build/second',
 test('#duration','1..',add('#time',-1)),test('#duration','1..',bar(all,topic(),t('   ✦   剩余 ',A),val('#time'),t(' 秒',Y),menuHint)),
 test('#duration',0,bar(all,topic(),t('   ✦   不限时',L),menuHint)),
 [60,30,10,5,4,3,2,1].map(n=>test('#time',n,ding(all,'block.note_block.pling',1.2))),
 test('#time','1..10','bossbar set cloud:timer color red'),
 'execute unless entity @a[tag=cb.play,scores={cbready=0}] run return run '+fun('build/end'),
 'execute if score #duration cbs matches 1.. if score #time cbs matches ..0 run '+fun('build/end'))
fn('build/end','gamemode spectator '+all,'clear '+all,ding(all,'block.beacon.activate'),
 sc('#show',1),test('#n',1,'return run '+fun('view/start')),fun('vote/start'))
fn('vote/start',sc('#phase',3),'scoreboard players set '+all+' cbvote 0',as(all,'view/current'),
 timer(16,'purple',[topic(),t('   ✦   作品 ',P),val('#show'),t(' / ',S),val('#n')]),
 sub(all,t('按 T 评分   ·   不能给自己投票',Y)),title(all,t('作品 #',A),val('#show')),
 as(all,'vote/menu'))
fn('vote/menu','execute if score @s cbslot = #show cbs run return run '+me(t('这是你的作品，欣赏一下吧！',Y)),
 me(t('作品 #',A),val('#show'),t('   点击评分，可改票。未投计 3 分。',S)),
 me(...['1 分','2 分','3 分','4 分','5 分'].map((s,i)=>btn(s,51+i,[R,G,Y,L,P][i]))))
fn('vote/input','execute unless score @s cb matches 51..55 run return 0',
 'execute if score @s cbslot = #show cbs run return run '+me(t('不能给自己评分。',R)),
 'scoreboard players operation @s cbvote = @s cb','scoreboard players remove @s cbvote 50',me(t('已评 ',L),val('@s','cbvote'),t(' 分',L)),ding('@s'))
fn('vote/second',add('#time',-1),bar(all,t('按 T 评分   ✦   ',P),val('#time'),t(' 秒',Y),menuHint),
 test('#time','..0',fun('vote/end')))
fn('vote/end',op('#sum','=','#n'),add('#sum',-1),op('#third','=','#sum'),op('#sum','+=','#third'),op('#sum','+=','#third'),
 'execute as @a[tag=cb.play,scores={cbvote=1..5}] unless score @s cbslot = #show cbs run '+fun('vote/add'),
 each(i=>test('#show',i,op('#pts'+i,'=','#sum'))),add('#show',1),
 'execute if score #show cbs > #n cbs run return run '+fun('view/start'),fun('vote/start'))
fn('vote/add','scoreboard players operation #sum cbs += @s cbvote',add('#sum',-3))
fn('view/current','gamemode spectator @s',each(i=>test('#show',i,tp('@s',i,true))))
fn('view/start',sc('#phase',4),'bossbar set cloud:timer visible false',sc('#show',1),
 say(all,line),test('#n','2..',fun('view/rank')),test('#n',1,title(all,t('练习完成',L,true))),
 'scoreboard players operation '+all+' cbs = #show cbs',ding(all,'ui.toast.challenge_complete'),as(all,'view/current'),as(all,'view/menu'))
fn('view/rank',each(i=>[sc('#rank'+i,1),each(j=>i!==j?'execute if score #n cbs matches '+j+'.. if score #pts'+j+' cbs > #pts'+i+' cbs run '+add('#rank'+i,1):null)]),
 ids.slice().reverse().map(i=>'execute if score #n cbs matches '+i+'.. if score #rank'+i+' cbs matches 1 run '+sc('#show',i)),
 each(r=>each(i=>'execute if score #n cbs matches '+i+'.. if score #rank'+i+' cbs matches '+r+' run '+say(all,t(r===1?'★ 冠军  ':'第 '+r+' 名  ',r===1?Y:S),t('作品 #'+i+'  '),name(slot(i)),t('   '),val('#pts'+i),t(' 分',G)))),
 title(all,t('评选结束',G,true)),each(i=>'execute if score #rank'+i+' cbs matches 1 run '+title(slot(i),t('★  你是冠军  ★',Y,true))))
fn('view/menu',me(t('主题  ',A),topic(),t('   自由参观，下一局会重置赛场。',S)),
 me(btn('上一座',61,A),btn('回到正面',62,Y),btn('下一座',63,A)),
 'execute if entity @s[tag=cb.host] run '+me(btn('全员返回大厅',64)))
fn('view/input','execute if score @s cb matches 61..63 run '+fun('view/move'),
 'execute if score @s cb matches 64 if entity @s[tag=cb.host] run '+fun('reset'))
fn('view/move',op('#saved','=','#show'),'execute if score @s cbs matches 1.. run '+op('#show','=','@s'),
 act(61,add('#show',-1)),act(63,add('#show',1)),test('#show',0,op('#show','=','#n')),
 'execute if score #show cbs > #n cbs run '+sc('#show',1),op('@s','=','#show'),fun('view/current'),bar('@s',t('作品 #',A),val('#show')),op('#show','=','#saved'))
fn('view/second',bar(all,t('自由参观  ✦  按 T 翻页，房主可返回大厅',A),menuHint))
fn('reset','execute unless score #on cbs matches 2 run return 0',sc('#phase',0),'bossbar set cloud:timer visible false',
 'bossbar set cloud:timer players',each(i=>test('#n',i+'..',pos(i)+'forceload remove ~-16 ~-16 ~15 ~15')),
 tag('@a','remove','out'),as('@a','hub/home'),as('@a','hub/menu'))


const rel=(...a)=>a.map(n=>'~'+n).join(' ')
const fill=(x,y,z,X,Y,Z,b)=>'fill '+rel(x,y,z)+' '+rel(X,Y,Z)+' '+b
const block=(x,y,z,b)=>'setblock '+rel(x,y,z)+' '+b
const square=(r,y,b)=>fill(-r,y,-r,r,y,r,b)
const walls=(r,y,h,b)=>[fill(-r,y,-r,-r,h,r,b),fill(r,y,-r,r,h,r,b),fill(1-r,y,-r,r-1,h,-r,b),fill(1-r,y,r,r-1,h,r,b)]
const corners=f=>[-1,1].flatMap(x=>[-1,1].map(z=>f(x,z)))
fn('plot/clear','execute positioned ~-15 ~-5 ~-15 run kill @e[type=!player,'+area+']',
 Array.from({length:Math.ceil(height/32)},(_,i)=>fill(-13,i*32+1,-13,13,Math.min((i+1)*32,height),13,'air')))
fn('plot/new',fun('plot/clear'),square(15,-2,'deepslate_tiles'),square(15,-1,'polished_andesite'),square(15,0,'polished_blackstone_bricks'),
 walls(14,0,0,'cyan_concrete'),square(13,0,'white_concrete'),walls(14,1,height+1,'barrier'),square(13,height+1,'barrier'),
 corners((x,z)=>[fill(x*15,1,z*15,x*15,5,z*15,'polished_deepslate'),block(x*15,2,z*15,'gold_block'),block(x*15,5,z*15,'sea_lantern'),block(x*15,6,z*15,'cyan_concrete'),
  fill(x*15,7,z*15,x*15,11,z*15,'dark_oak_fence'),block(x*15,12,z*15,'lantern'),
  fill(x*14,9,z*15,x*12,11,z*15,'cyan_wool'),fill(x*13,10,z*15,x*11,10,z*15,'yellow_wool'),block(x*11,11,z*15,'cyan_wool')]),
 [-10,-5,0,5,10].map(i=>[-1,1].map(k=>[block(i,0,k*14,'sea_lantern'),block(k*14,0,i,'sea_lantern')])),add('#next',1))
const label=(x,y,z,str,col,scale=1)=>'summon text_display '+rel(x,y,z)+' {Tags:["cb.label"],billboard:"vertical",background:0,shadow:1b,line_width:350,text:'+json(t(str,col,true))+',transformation:{scale:['+Array(3).fill(scale+'f')+'],translation:[0f,0f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]}}'
const pad=(x,b,s,col)=>[fill(x-2,0,-2,x+2,0,2,'polished_blackstone'),fill(x-1,0,-1,x+1,0,1,b+'_concrete'),label(x+.5,2,.5,s,col,1.45)]
fn('hub/build',square(15,-3,'deepslate_tiles'),square(15,-2,'polished_blackstone_bricks'),square(15,-1,'smooth_quartz'),square(15,0,'dark_oak_planks'),square(14,0,'spruce_planks'),square(12,0,'moss_block'),square(10,0,'smooth_sandstone'),
 walls(15,1,1,'dark_oak_fence'),fill(-3,0,-14,3,0,14,'birch_planks'),fill(-14,0,-3,14,0,3,'birch_planks'),
 [-1,1].map(s=>[fill(s*3,0,-12,s*3,0,13,'stripped_spruce_log[axis=z]'),fill(-13,0,s*3,13,0,s*3,'stripped_spruce_log[axis=x]'),
 [-12,-8,-4,4,8,12].map(i=>[block(s*3,0,i,'ochre_froglight'),block(i,0,s*3,'ochre_froglight'),block(i,1,s*15,'stripped_dark_oak_log'),block(i,2,s*15,'lantern'),block(s*15,1,i,'stripped_dark_oak_log'),block(s*15,2,i,'lantern')])]),
 corners((a,b)=>{const x=a*10,z=b*10;return [fill(x-2,0,z-2,x+2,0,z+2,'moss_block'),fill(x,1,z,x,6,z,'cherry_log'),fill(x-3,4,z-2,x+3,5,z+2,'cherry_leaves[persistent=true]'),fill(x-2,4,z-3,x+2,5,z+3,'cherry_leaves[persistent=true]'),fill(x-2,6,z-2,x+2,6,z+2,'cherry_leaves[persistent=true]'),fill(x-1,7,z-1,x+1,7,z+1,'cherry_leaves[persistent=true]'),block(x-2*a,3,z,'lantern[hanging=true]'),block(x,3,z-2*b,'lantern[hanging=true]'),block(x-a,1,z,'pink_tulip'),block(x+a,1,z-b,'allium'),block(x-a*2,1,z-b,'azure_bluet')]}),
 [-1,1].map(a=>[fill(a*6,1,-8,a*6,7,-8,'stripped_dark_oak_log'),fill(a*6-1,1,-9,a*6+1,1,-7,'polished_deepslate'),block(a*6,2,-8,'gold_block'),fill(a*7,4,-8,a*8,7,-8,'cyan_wool'),fill(a*5,6,-8,a*5,6,-8,'stripped_dark_oak_log'),block(a*4,6,-8,'lantern[hanging=true]')]),
 fill(-9,7,-8,9,7,-8,'dark_oak_log[axis=x]'),fill(-8,8,-9,8,8,-7,'warped_planks'),fill(-6,9,-8,6,9,-8,'warped_planks'),
 label(.5,5,-7.5,'云 端 建 筑 赛',Y,3.2),label(.5,4,-7.5,'踩踏色块  ·  按 T 点击菜单',A,1.35),
 pad(-6,'light_blue','更换时长',A),pad(0,'lime','开始选题',L),pad(6,'yellow','参赛 / 休息',Y),
 'setworldspawn 0 121 9 180 0',sc('#on',2),say('@a',t('大厅已就绪！',L)))
if(lobby){
 const {configure}=await import('./lobby.mjs')
 configure({files,file,fn,all,host,sc,op,add,test,phase,fun,as,act,t,val,name,btn,say,me,bar,ding,tag,pos,slot,cfg,durations,tp,each,menuHint,topic,center})
}
const root=lobby?'out/lobby/':'out/'
for(const [path,body] of files){
 const out=root+path
 mkdirSync(dirname(out),{recursive:true})
 writeFileSync(out,body)
}
writeFileSync(root+'paths.txt',[...files.keys(),'pack.png'].join('\n'))
console.log(files.size+' entries')
