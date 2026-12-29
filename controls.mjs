// Right-clicks use the vanilla carrot-on-a-stick use statistic. Only tagged
// stacks in the selected hand map to actions. No run_command chat events.
export function controls({fn,file,as,test,phase,fun,bar,t,tag,me,cfg}){
 const match=id=>'carrot_on_a_stick[custom_data~{cloud_ui:1b'+(id?',action:'+id:'')+'}]'
 const model=(id,icon,label,color='aqua')=>'carrot_on_a_stick[custom_data={cloud_ui:1b,action:'+id+'},item_model="minecraft:'+icon+'",custom_name='+JSON.stringify({...t(label,color,true),italic:false})+']'
 const place=(slot,...a)=>'item replace entity @s hotbar.'+(slot-1)+' with '+model(...a)
 const set=n=>'scoreboard players set @s cb '+n
 const held=(id,cmd)=>'execute if items entity @s weapon.mainhand '+match(id)+' run '+cmd
 const inBag=id=>['hotbar.*','inventory.*','weapon.offhand'].map(s=>'unless items entity @s '+s+' '+match(id)).join(' ')
 const owner='if entity @s[tag=cb.owner]'
 const sneak='if predicate cloud:sneak'
 file('data/cloud/predicate/sneak.json',{type:'minecraft:entity_properties',entity:'this',predicate:{'minecraft:flags':{is_sneaking:true}}})
 fn('ui/tick','scoreboard players remove @a[scores={cbcool=1..}] cbcool 1',
  'scoreboard players remove @a[scores={cbconfirm=1..}] cbconfirm 1',
  as('@a[scores={cbuse=1..}]','ui/use'))
 fn('ui/use','scoreboard players set @s cbuse 0',
  'execute if score @s cbcool matches 1.. run return 0',
  'execute unless items entity @s weapon.mainhand '+match()+' run return 0',
  'scoreboard players set @s cbcool 7',set(0),
  phase(0,held(3,fun('ui/register'))),
  'execute unless entity @s[tag=cb.play,tag=cb.packed] run return 0',
  held(4,fun('ui/leave')),
  [21,22,23].map(n=>phase(1,held(n,set(n)))),
  phase(2,held(30,fun('ui/floor'))),
  phase(2,held(40,'execute unless score @s cbready matches 1 run '+set(40))),
  phase(2,held(40,'execute if score @s cbready matches 1 run '+set(41))),
  phase(2,held(43,fun('ui/clear'))),
  [51,52,53,54,55].map(n=>phase(3,held(n,set(n)))),
  [61,62,63,64].map(n=>phase(4,held(n,set(n)))),
  phase('3..4',held(80,fun('view/rotate'))),phase('3..4',held(81,fun('view/height'))))
 fn('ui/register',set(3),
  'execute '+owner+' '+sneak+' if entity @s[tag=cb.queue] run return run '+set(2),
  'execute '+owner+' '+sneak+' run '+fun('ui/time'))
 fn('ui/time',cfg.map((n,i)=>test('#duration',n,'return run '+set(10+(i+1)%cfg.length))))
 fn('ui/leave','execute if entity @s[tag=cb.host] '+sneak+' run return run '+fun('ui/stop'),fun('ui/quit'))
 for(const [path,n,label] of [['quit',4,'右键退出本局'],['stop',71,'潜行右键中止全员比赛'],['clear',43,'右键清空场地，无法撤销']]){
  fn('ui/'+path,'execute if score @s cbintent matches '+n+' if score @s cbconfirm matches 1.. run return run '+fun('ui/confirm'),
   'scoreboard players set @s cbintent '+n,'scoreboard players set @s cbconfirm 40',me(t('2 秒内再次'+label+'。','red')))
 }
 fn('ui/confirm','scoreboard players set @s cbconfirm 0','scoreboard players operation @s cb = @s cbintent')
 fn('ui/floor','scoreboard players add @s cbfloor 1',
  'execute if score @s cbfloor matches 6.. run scoreboard players set @s cbfloor 0',
  ['草地','白色','沙地','木板','深灰','积雪'].map((label,i)=>[
   'execute if score @s cbfloor matches '+i+' run '+set(30+i),
   'execute if score @s cbfloor matches '+i+' run '+bar('@s',t('地面 · '+label,'green'))]))
 const card=[3,'nether_star','建筑赛 · 右键报名或取消','gold']
 fn('ui/card','execute unless entity @s[tag=cb.ticket] run '+fun('ui/welcome'),tag('@s','add','ticket'),
  'execute '+inBag(3)+' run '+fun('ui/offer'),
  held(3,'execute unless entity @s[tag=cb.owner] run '+bar('@s',t('右键报名 / 取消报名','yellow'))),
  held(3,'execute '+owner+' unless entity @s[tag=cb.queue] run '+bar('@s',t('右键报名  ✦  潜行右键切换时长','yellow'))),
  held(3,'execute '+owner+' if entity @s[tag=cb.queue] run '+bar('@s',t('右键取消报名  ✦  潜行右键开局','green'))))
 fn('ui/welcome',me(t('云端建筑赛  ✦  选中下界之星，对空气右键报名。','gold')),
  'execute '+owner+' run '+me(t('主持人潜行右键：报名前切换时长，报名后开始。','aqua')))
 fn('ui/offer',[9,8,7,6,5,4,3,2,1].map(s=>'execute unless items entity @s hotbar.'+(s-1)+' * run return run '+place(s,...card)),
  'execute unless entity @s[tag=cb.full] run '+me(t('快捷栏已满。腾出一格领取星星，或用 /trigger cb set 3 报名。','yellow')),
  tag('@s','add','full'))
 fn('ui/remove','clear @s '+match(),tag('@s','remove','ticket'),tag('@s','remove','full'))
 const exit=[4,'oak_door','退出 · 主持人潜行可中止','red']
 fn('ui/topic', [1,2,3].map((n,i)=>'$'+place(n,20+n,['emerald','diamond','amethyst_shard'][i],n+' · $(item'+n+')',['green','aqua','light_purple'][i])),
  place(9,...exit))
 const tools=[[6,30,'grass_block','切换地面','green'],[7,43,'lava_bucket','清空场地 · 二次确认','red'],[8,40,'lime_dye','完成 / 继续修改','yellow'],[9,...exit]]
 fn('ui/build',tools.map(([s,n,...a])=>'execute '+inBag(n)+' unless items entity @s hotbar.'+(s-1)+' * run '+place(s,n,...a)))
 fn('ui/watch','clear @s '+match(),
  ['red','orange','yellow','lime','purple'].map((color,i)=>phase(3,'execute unless score @s cbslot = #show cbs run '+place(i+1,51+i,color+'_concrete','★ '+(i+1)+' 分',['red','gold','yellow','green','light_purple'][i]))),
  phase(4,place(1,61,'arrow','上一座')),
  phase(4,place(2,62,'compass','回到正面')),phase(4,place(3,63,'spectral_arrow','下一座')),
  phase(4,'execute if entity @s[tag=cb.host] run '+place(5,64,'bell','全员返回大厅','gold')),
  place(6,80,'ender_pearl','切换方向'),place(7,81,'feather','切换观景高度'),place(9,...exit))
}
