import java.util.*;
import net.minecraft.server.*;
import net.minecraft.server.level.*;
import net.minecraft.server.packs.repository.*;
import net.minecraft.server.permissions.LevelBasedPermissionSet;
import net.minecraft.gametest.framework.GameTestServer;
import net.minecraft.world.level.*;
import net.minecraft.world.level.storage.*;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.presets.*;
import net.minecraft.core.registries.Registries;
import net.minecraft.core.BlockPos;
import net.minecraft.util.Util;

class LobbyTest extends Verify {
    // Unlike the default gametest factory, load the pack's additional level stems.
    static GameTestServer create(LevelStorageSource.LevelStorageAccess storage,PackRepository repo)throws Exception {
        repo.reload();
        var packs=new DataPackConfig(List.of("vanilla","file/CloudBuild-Lobby-26.4.zip"),List.of("minecart_improvements","redstone_experiments","trade_rebalance"));
        var config=new WorldDataConfiguration(packs,net.minecraft.world.flag.FeatureFlags.DEFAULT_FLAGS);
        var init=new WorldLoader.InitConfig(new WorldLoader.PackConfig(repo,config,false,false),net.minecraft.commands.Commands.CommandSelection.DEDICATED,LevelBasedPermissionSet.GAMEMASTER);
        WorldStem stem=WorldLoader.load(init,c->{
            var preset=c.datapackWorldRegistries().lookupOrThrow(Registries.WORLD_PRESET).getOrThrow(WorldPresets.FLAT_ALL_DIMENSIONS).value();
            var dims=preset.createWorldDimensions();
            var baked=dims.bake(c.datapackDimensions().lookupOrThrow(Registries.LEVEL_STEM));
            var settings=new LevelSettings("Lobby",GameType.SURVIVAL,LevelSettings.DifficultySettings.DEFAULT,true,c.dataConfiguration());
            var d=new PrimaryLevelData(settings,baked.specialWorldProperty(),baked.lifecycle());
            var cookie=new LevelDataAndDimensions.WorldDataAndGenSettings(d,new WorldGenSettings(new WorldOptions(123,false,false),dims));
            return new WorldLoader.DataLoadOutput<>(cookie,baked.dimensionsRegistryAccess());
        },WorldStem::new,Util.backgroundExecutor(),Runnable::run).get();
        var ctor=GameTestServer.class.getDeclaredConstructor(Thread.class,LevelStorageSource.LevelStorageAccess.class,PackRepository.class,WorldStem.class,Optional.class,boolean.class,int.class);
        ctor.setAccessible(true);
        return ctor.newInstance(Thread.currentThread(),storage,repo,stem,Optional.empty(),false,1);
    }


    static void ticks(int count){for(int i=0;i<count;i++) step();}
    static void use(ServerPlayer p,int n,boolean shift) {
        ticks(8);
        p.setShiftKeyDown(shift);
        p.setPose(shift?net.minecraft.world.entity.Pose.CROUCHING:net.minecraft.world.entity.Pose.STANDING);
        p.getInventory().setSelectedSlot(n-1);
        var stack=p.getInventory().getSelectedItem();
        check(stack.is(net.minecraft.world.item.Items.CARROT_ON_A_STICK),"missing tool "+n+" for "+p.getScoreboardName()+" phase "+get("phase")+" "+p.entityTags()+" "+stack);
        stack.use(p.level(),p,net.minecraft.world.InteractionHand.MAIN_HAND);
        step();
        p.setShiftKeyDown(false);
        p.setPose(net.minecraft.world.entity.Pose.STANDING);
    }
    static void use(ServerPlayer p,int n){use(p,n,false);}
    static void exercise()throws Exception{
        System.out.println("Worlds: "+server.levelKeys());
        server.getPlayerList().setViewDistance(3);
        server.getPlayerList().setSimulationDistance(3);
        step();
        var w=server.overworld();
        var arena=server.getLevel(net.minecraft.resources.ResourceKey.create(Registries.DIMENSION,net.minecraft.resources.Identifier.parse("cloud:arena")));
        check(arena!=null,"arena missing");
        var p=player("Birch");var r=player("Spruce");step();
        for(int x:new int[]{0,160,320})w.setBlockAndUpdate(new BlockPos(x,120,0),net.minecraft.world.level.block.Blocks.DIAMOND_BLOCK.defaultBlockState());
        run("tp @a -12.75 121 9.5 123 -10");run("gamemode survival @a");run("give Spruce diamond 11");
        check(get("on")==0,"auto init");
        run("execute as Birch at @s run function cloud:set_lobby");
        run("execute as Birch at @s run function cloud:set_entry");
        waitFor("locker",1);ticks(23);
        check(p.entityTags().contains("cb.owner"),"owner");
        // Specifically join after set_lobby, wearing armor and carrying items.
        var q=player("Oak");run("tp Oak -12.75 121 9.5 123 -10");run("gamemode adventure Oak");
        run("item replace entity Oak armor.head with diamond_helmet");
        run("item replace entity Oak weapon.offhand with torch 12");
        run("item replace entity Oak hotbar.0 with diamond[custom_name='Keep Me'] 23");
        run("item replace entity Oak inventory.26 with oak_planks 44");
        ticks(22);
        check(q.entityTags().contains("cb.near")&&!q.entityTags().contains("cb.queue"),"new arrival");
        run("execute as Birch at @s run function cloud:remove_entry");
        check(!q.entityTags().contains("cb.near"),"remove entry");
        use(q,9);check(q.entityTags().contains("cb.queue"),"gear registration");
        use(p,9,true);check(get("duration")==480,"duration "+get("duration")+" "+p.entityTags());
        use(p,9);check(p.entityTags().contains("cb.queue"),"host registration");
        use(p,9,true);
        check(get("n")==2&&get("phase")==1&&q.entityTags().contains("cb.packed"),"start "+get("phase")+" "+p.entityTags()+" "+q.entityTags());
        use(q,2);use(p,2);waitFor("phase",2);
        check(p.level()==arena&&q.level()==arena&&p.isCreative()&&q.isCreative(),"entrance");
        check(r.level()==w&&r.getX()==-12.75&&!r.isCreative(),"outsider");
        int x=(int)p.getX();
        check(arena.getBlockState(new BlockPos(x+17,254,0)).toString().contains("light_gray_concrete"),"opaque wall");
        check(arena.getBlockState(new BlockPos(x,249,0)).toString().contains("barrier"),"ceiling");
        check(arena.getBlockState(new BlockPos(x,248,0)).isAir(),"128th layer");
        arena.setBlockAndUpdate(new BlockPos(x,248,0),net.minecraft.world.level.block.Blocks.GOLD_BLOCK.defaultBlockState());
        use(p,6);use(p,7);use(p,7);
        check(arena.getBlockState(new BlockPos(x,248,0)).isAir(),"clear top");
        run("give Birch emerald 2");
        use(p,8);use(q,8);waitFor("phase",3);
        check(arena.getBlockState(new BlockPos(x+17,254,0)).isAir(),"wall removal");
        var first=score("Birch","cbslot")==1?p:q;
        var other=first==p?q:p;
        use(other,5);check(score(other.getScoreboardName(),"cbvote")==5,"rating");
        use(other,6);use(other,7);check(other.getY()==175,"balcony");
        run("scoreboard players set #time cbs 1");waitFor("show",2);
        use(first,3);run("scoreboard players set #time cbs 1");waitFor("phase",4);
        check(get("pts1")==5&&get("pts2")==3,"results");
        use(p,3);use(p,5);
        check(p.level()==w&&q.level()==w&&Math.abs(p.getX()+12.75)<0.001&&p.getY()==121&&Math.abs(p.getYRot()-123)<0.01,"return "+p.position()+" "+q.entityTags());
        check(!p.isCreative()&&!p.isSpectator()&&q.gameMode.getGameModeForPlayer()==GameType.ADVENTURE,"modes");
        check(r.getInventory().getItem(0).getCount()==11,"outsider inventory");
        run("data get entity Oak Inventory");
        check(q.getInventory().getItem(0).getCount()==23&&q.getInventory().getItem(0).getHoverName().getString().equals("Keep Me"),"named stack");
        check(q.getInventory().getItem(35).getCount()==44&&q.getOffhandItem().getCount()==12&&!q.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.HEAD).isEmpty(),"gear restored");
        for(int i:new int[]{0,160,320})check(w.getBlockState(new BlockPos(i,120,0)).is(net.minecraft.world.level.block.Blocks.DIAMOND_BLOCK),"overwrite");
        ticks(23);use(p,9);use(p,9,true);use(p,1);waitFor("phase",2);
        run("scoreboard players set Birch cbexit 1");step();step();
        check(p.level()==w&&!p.isCreative()&&get("phase")==0,"reconnect");
        System.out.println("PAIR TEST OK");
        // Exercise all 36 bag slots, armor, offhand and a simultaneous abort.
        ticks(22);use(q,9);use(p,9);
        for(int i=0;i<36;i++){
            q.getInventory().setItem(i,new net.minecraft.world.item.ItemStack(net.minecraft.world.item.Items.PAPER,i+1));
        }
        use(p,9,true);
        check(q.entityTags().contains("cb.packed"),"full bag");
        use(p,9,true);use(p,9,true);
        check(get("phase")==0&&!q.entityTags().contains("cb.packed"),"abort vote");
        for(int i=0;i<36;i++)check(q.getInventory().getItem(i).getCount()==i+1,"full bag item "+i);
        check(q.getOffhandItem().getCount()==12,"full bag offhand");
        run("item replace entity Oak hotbar.8 with air");
        var group=new ArrayList<>(List.of(p,q,r));
        for(int i=3;i<=30;i++)group.add(player("Builder"+i));
        run("tp @a -12.75 121 9.5 123 -10");ticks(23);
        for(var client:group) {
            client.getInventory().setSelectedSlot(8);
            client.getInventory().getSelectedItem().use(w,client,net.minecraft.world.InteractionHand.MAIN_HAND);
        }
        step();
        for(var client:group)check(client.entityTags().contains("cb.queue"),"sign up "+client.getScoreboardName());
        use(p,9,true);check(get("phase")==0,"31 player limit");
        use(group.removeLast(),9);
        use(p,9,true);
        check(get("phase")==1&&get("n")==30,"30 start "+get("phase")+" n="+get("n"));
        run("scoreboard players set #time cbs 1");waitFor("phase",2);
        var used=new HashSet<Integer>();
        for(var client:group){
            int cx=(int)client.getX();
            check(client.level()==arena&&client.isCreative()&&used.add(cx),"distinct island "+cx);
            check(arena.getBlockState(new BlockPos(cx-17,200,0)).toString().contains("light_gray_concrete"),"screen "+cx);
        }
        System.out.println("30 UNIQUE PLOTS OK");
        run("scoreboard players set #time cbs 1");waitFor("phase",3);
        var seats=new HashSet<BlockPos>();
        for(var client:group){
            var foot=client.blockPosition();
            check(seats.add(foot)&&arena.getBlockState(foot).isAir()
                &&arena.getBlockState(foot.below()).is(net.minecraft.world.level.block.Blocks.BARRIER),"seat "+foot);
        }
        for(int i=1;i<=30;i++){
            run("scoreboard players set #time cbs 1");
            if(i<30)waitFor("show",i+1);else waitFor("phase",4);
            check(get("pts"+i)==87,"points "+i+" got "+get("pts"+i));
        }
        use(p,5);check(get("phase")==0,"reset");
        for(var client:group)check(client.level()==w&&!client.entityTags().contains("cb.packed"),"return "+client.getScoreboardName());
        check(q.getInventory().getItem(35).getCount()==36&&r.getInventory().getItem(0).getCount()==11,"group restoration");
        System.out.println("30 PLAYERS OK");
    }
}
