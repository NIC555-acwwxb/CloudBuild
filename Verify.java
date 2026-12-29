import java.nio.file.*;
import java.util.*;
import com.mojang.authlib.GameProfile;
import net.minecraft.SharedConstants;
import net.minecraft.server.*;
import net.minecraft.server.level.*;
import net.minecraft.server.network.*;
import net.minecraft.server.packs.repository.*;
import net.minecraft.world.level.*;
import net.minecraft.world.level.storage.*;
import net.minecraft.network.*;
import net.minecraft.network.protocol.PacketFlow;
import net.minecraft.gametest.framework.GameTestServer;

public class Verify {
    static GameTestServer server;
    static void run(String command) {
        server.getCommands().performPrefixedCommand(server.createCommandSourceStack(),command);
    }
    static void check(boolean b,String msg) {
        if(!b) throw new AssertionError(msg);
    }
    static int score(String key,String obj) {
        var board=server.getScoreboard();
        var s=board.getPlayerScoreInfo(net.minecraft.world.scores.ScoreHolder.forNameOnly(key),board.getObjective(obj));
        return s==null?-999:s.value();
    }
    static int get(String k){return score("#"+k,"cbs");}
    static void step(){server.getFunctions().tick();}
    static void waitFor(String key,int n) throws Exception {
        for(int i=0;i<1200 && get(key)!=n;i++){
          for(var level:server.getAllLevels()){
            level.tick(()->true);
            for(int j=0;j<200 && level.getChunkSource().pollTask();j++){}
          }
            long until=System.nanoTime()+3_000_000;
            server.managedBlock(()->System.nanoTime()>=until);
            step();
        }
        check(get(key)==n,key+" expected "+n+" got "+get(key)+" next "+get("next"));
    }
    static void click(String who,int id){
        run("execute as "+who+" at @s run trigger cb set "+id);
        step();
    }
    static void test() throws Exception {
        var p=player("Birch");step();step();
        check(p.getY()==121 && p.entityTags().contains("cb.host"),"spawn "+p.position()+" "+p.entityTags());
        var q=player("Oak");step();
        click("Birch",10);check(get("duration")==180,"time");
        click("Oak",2);check(get("phase")==0,"host");
        click("Birch",2);check(get("n")==2 && get("phase")==1,"start");
        run("data get storage cloud:game");
        click("Birch",21);click("Oak",21);
        waitFor("phase",2);
        run("data get storage cloud:game theme");
        run("execute if data storage cloud:game theme run scoreboard players set #chosen cbs 1");
        check(get("chosen")==1,"no theme, pick "+get("pick")+" ties "+get("ties"));
        System.out.println("SPAWN "+p.position()+" "+q.position());
        var a=score("Birch","cbslot")==1?"Birch":"Oak";
        var b=a.equals("Birch")?"Oak":"Birch";
        check(Math.abs(p.getX()-q.getX())==160&&p.isCreative()&&q.isCreative(),"plots");
        click(a,30);
        check(server.overworld().getBlockState(new net.minecraft.core.BlockPos(160,120,0)).is(net.minecraft.world.level.block.Blocks.GRASS_BLOCK),"floor");
        click(a,40);click(b,40);waitFor("phase",3);
        check(p.isSpectator() && q.isSpectator(),"tour");
        click(a,51);check(score(a,"cbvote")==0,"self vote");
        click(b,52);click(b,55);waitFor("show",2);
        click(a,53);waitFor("phase",4);
        check(get("pts1")==5 && get("pts2")==3 && get("rank1")==1 && get("rank2")==2,"scores "+get("pts1")+" "+get("pts2"));
        click("Birch",63);check(p.getX()==320.5,"gallery");
        click("Birch",64);check(get("phase")==0,"reset");
        click("Oak",3);click("Birch",13);click("Birch",2);
        check(get("n")==1&&get("duration")==0,"solo");
        click("Birch",22);waitFor("phase",2);
        click("Birch",40);waitFor("phase",4);
        click("Birch",64);check(get("phase")==0,"solo reset");
        click("Birch",10);click("Birch",2);
        click("Birch",21);click("Oak",23);waitFor("phase",2);
        check(get("ties")==2,"topic tie");
        run("scoreboard players set #time cbs 1");
        waitFor("phase",3);
        run("scoreboard players set #time cbs 1");waitFor("show",2);
        run("scoreboard players set #time cbs 1");waitFor("phase",4);
        check(get("pts1")==3&&get("pts2")==3&&get("rank1")==1&&get("rank2")==1,"neutral tie");
        click("Birch",64);
        for(int j=2;j<8;j++)player("Guest"+j);
        step();step();click("Birch",2);check(get("n")==8,"8 players");
        run("scoreboard players set #time cbs 1");waitFor("phase",2);
        for(int j=1;j<=8;j++) {
            check(server.overworld().getBlockState(new net.minecraft.core.BlockPos(160*j,120,0)).toString().contains("white_concrete"),"plot"+j);
        }
        run("execute as @a at @s run trigger cb set 40");waitFor("phase",3);
        for(int j=1;j<=8;j++){
            run("scoreboard players set #time cbs 1");
            if(j<8) waitFor("show",j+1);else waitFor("phase",4);
            check(get("pts"+j)==21,"points "+j);
        }
        click("Birch",64);check(get("phase")==0,"8 players reset");
        run("tp Birch 0.5 121 0.5");step();
        check(get("phase")==1,"green pad");
        click("Birch",70);click("Birch",71);check(get("phase")==0,"host stop");
    }
    static ServerPlayer player(String name) {
        var gp=new GameProfile(UUID.randomUUID(),name);
        var p=new ServerPlayer(server,server.overworld(),gp,ClientInformation.createDefault());
        var con=new Connection(PacketFlow.SERVERBOUND) {
            @Override public <T extends PacketListener> void setupInboundProtocol(ProtocolInfo<T> info,T listener) {}
            @Override public void setupOutboundProtocol(ProtocolInfo<?> info) {}
        };
        server.getPlayerList().placeNewPlayer(con,p,CommonListenerCookie.createInitial(gp,false));
        return p;
    }
    public static void main(String[] args) {
        try { verify(args[0]); System.exit(0); }
        catch(Throwable ex) {ex.printStackTrace(); System.exit(1);}
    }
    static void verify(String mode) throws Exception {
        SharedConstants.tryDetectVersion();
        Bootstrap.bootStrap();
        var storage=LevelStorageSource.createDefault(Path.of(".")).createAccess("CloudBuild");
        var repo=ServerPacksSource.createPackRepository(storage);
        boolean lobby=mode.equals("lobby");
        server=lobby?LobbyTest.create(storage,repo):GameTestServer.create(Thread.currentThread(),storage,repo,Optional.empty(),false,1);
        var init=GameTestServer.class.getDeclaredMethod("initServer");
        init.setAccessible(true);
        init.invoke(server);
        if(lobby){LobbyTest.exercise();server.close();System.out.println("LOBBY VERIFY OK");return;}
        var data=(PrimaryLevelData)server.getWorldData();
        var field=PrimaryLevelData.class.getDeclaredField("settings"); field.setAccessible(true);
        var packs=new DataPackConfig(List.of("vanilla","file/CloudBuild-26.4.zip"),List.of("minecart_improvements","redstone_experiments","trade_rebalance"));
        var config=new WorldDataConfiguration(packs,net.minecraft.world.flag.FeatureFlags.DEFAULT_FLAGS);
        field.set(data,new LevelSettings("云端建筑赛  |  1–8 人",GameType.ADVENTURE,
            LevelSettings.DifficultySettings.DEFAULT,true,config).withDifficulty(net.minecraft.world.Difficulty.PEACEFUL));
        System.out.println("PACKS "+repo.getSelectedIds()+" FLAGS "+data.getDataConfiguration());
        server.getFunctions().tick();
        if (mode.equals("reload")) {
            check(get("on")==2 && get("phase")==0,"lobby state");
            for (int n=0;n<180;n++){
                server.overworld().tick(()->true);
                long end=System.nanoTime()+3_000_000;
                server.managedBlock(()->System.nanoTime()>=end);
                step();
            }
            run("execute store result score #labels cbs if entity @e[type=text_display,tag=cb.label]");
            check(get("labels")==5,"labels "+get("labels"));
        } else run("function cloud:setup");
        run("forceload query");
        waitFor("on",2);
        check(server.overworld().getBlockState(new net.minecraft.core.BlockPos(0,120,0)).toString().contains("lime_concrete"),"hub");
        if(!mode.equals("release")) test();
        server.overworld().tick(()->true);
        server.saveEverything(true,true,true);
        server.close();
        System.out.println("VERIFY OK");
    }
}
