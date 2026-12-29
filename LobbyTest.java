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
    static void exercise()throws Exception{
        System.out.println("Worlds: "+server.levelKeys());
        step();
        var w=server.overworld();
        var arena=server.getLevel(net.minecraft.resources.ResourceKey.create(Registries.DIMENSION,net.minecraft.resources.Identifier.parse("cloud:arena")));
        check(arena!=null,"arena missing");
        var p=player("Birch");var q=player("Oak");var r=player("Spruce");step();
        for(int x:new int[]{0,160,320})w.setBlockAndUpdate(new BlockPos(x,120,0),net.minecraft.world.level.block.Blocks.DIAMOND_BLOCK.defaultBlockState());
        run("tp @a -12.75 121 9.5 123 -10");run("gamemode survival @a");run("gamemode adventure Oak");
        run("give Spruce diamond 11");step();
        check(get("on")==0,"auto init");
        run("execute as Birch at @s run function cloud:set_lobby");
        run("data get storage cloud:lobby");step();
        check(get("on")==2&&p.entityTags().contains("cb.owner"),"setup");
        run("execute as Birch at @s run function cloud:set_entry");
        for(int j=0;j<22;j++)step();
        check(q.entityTags().contains("cb.near")&&!q.entityTags().contains("cb.queue"),"entry");
        run("execute as Birch at @s run function cloud:remove_entry");
        check(!q.entityTags().contains("cb.near"),"remove entry");
        run("item replace entity Oak armor.head with diamond_helmet");click("Oak",3);
        check(!q.entityTags().contains("cb.queue"),"helmet");
        run("item replace entity Oak armor.head with air");
        run("item replace entity Oak weapon.offhand with torch");click("Oak",3);
        check(!q.entityTags().contains("cb.queue"),"offhand");
        run("item replace entity Oak weapon.offhand with air");
        run("function cloud:plot/new");
        click("Spruce",3);check(!r.entityTags().contains("cb.queue")&&r.getInventory().getItem(0).getCount()==11,"occupied");
        click("Birch",3);click("Oak",3);click("Oak",2);
        check(get("phase")==0,"host restriction");
        click("Birch",2);check(get("n")==2&&get("phase")==1,"join "+p.entityTags()+" "+q.entityTags());
        click("Birch",21);click("Oak",21);waitFor("phase",2);
        check(p.level()==arena && q.level()==arena && p.isCreative() && q.isCreative(),"entrance");
        check(r.level()==w && r.getX()==-12.75 && !r.isCreative(),"outsider");
        click("Birch",30);click("Birch",43);
        run("give Birch emerald 2");
        click("Birch",40);click("Oak",40);waitFor("phase",3);
        check(p.isSpectator()&&p.getInventory().isEmpty(),"round items");
        run("scoreboard players set #time cbs 1");waitFor("show",2);
        run("scoreboard players set #time cbs 1");waitFor("phase",4);
        click("Birch",64);
        check(p.level()==w && q.level()==w && Math.abs(p.getX()+12.75)<0.001&&p.getY()==121&&Math.abs(p.getYRot()-123)<0.01,"return "+p.position());
        check(!p.isCreative()&&!p.isSpectator()&&q.gameMode.getGameModeForPlayer()==GameType.ADVENTURE,"modes");
        check(r.getInventory().getItem(0).getCount()==11,"other player inventory");
        for(int x:new int[]{0,160,320})check(w.getBlockState(new BlockPos(x,120,0)).is(net.minecraft.world.level.block.Blocks.DIAMOND_BLOCK),"overwrite");
        click("Birch",3);click("Birch",2);click("Birch",22);waitFor("phase",2);
        click("Birch",4);step();check(get("phase")==0&&p.level()==w,"solo exit");
        click("Birch",3);click("Birch",2);
        run("give Birch emerald 1");click("Birch",21);waitFor("phase",0);
        check(!p.getInventory().isEmpty() && p.level()==w && !p.isCreative(),"recheck at start");
        run("clear Birch");click("Birch",3);click("Birch",2);click("Birch",22);waitFor("phase",2);
        run("scoreboard players set Birch cbexit 1");step();step();
        check(p.level()==w&&!p.isCreative()&&get("phase")==0,"reconnect");
    }
}
