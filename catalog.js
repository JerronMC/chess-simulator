export const RANKS=['Bronze I','Bronze II','Bronze III','Silver I','Silver II','Silver III','Gold I','Gold II','Gold III','Platinum I','Platinum II','Platinum III','Diamond I','Diamond II','Diamond III','Master I','Master II','Master III','Grandmaster','Chess Champion'];
export const rankOf=p=>RANKS[Math.min(19,Math.floor(p/100))];
export const levelOf=xp=>{let l=1,need=100;while(xp>=need){xp-=need;l++;need=100+Math.min(l,100)*20;}return{level:l,into:xp,need};};
export const levelTitle=l=>l>=100?'Immortal':l>=75?'Legend':l>=50?'Virtuoso':l>=25?'Tactician':l>=10?'Challenger':'Novice';
const I=(id,type,name,coin,gem,val)=>({id,type,name,coin,gem,val});
export const ITEMS=[
 I('board_classic','board','Classic Wood',0,0,['#f0d9b5','#b58863']),I('board_emerald','board','Emerald Hall',400,0,['#eeeed2','#769656']),I('board_ocean','board','Deep Ocean',600,0,['#dbe7f3','#4b76a8']),I('board_rose','board','Rose Court',800,0,['#f6dfe2','#b4657a']),I('board_royal','board','Royal Gold',0,15,['#f7e7a8','#8a6a1f']),I('board_void','board','Midnight Void',0,25,['#8e8aa8','#2b2844']),
 I('piece_classic','piece','Classic',0,0,['#fbf7ee','#25222c']),I('piece_ivory','piece','Ivory & Cocoa',500,0,['#fff1cf','#5b3524']),I('piece_ice','piece','Fire & Ice',900,0,['#d9f6ff','#8e1f2f']),I('piece_gold','piece','Champion Gold',0,20,['#ffd84a','#1c1a22']),I('piece_neon','piece','Neon Duel',0,30,['#6dffcf','#6a2bd9']),
 I('frame_none','frame','Plain',0,0,'#6b6485'),I('frame_bronze','frame','Bronze Ring',300,0,'#c9834a'),I('frame_silver','frame','Silver Ring',700,0,'#d8dde8'),I('frame_gold','frame','Golden Laurel',0,12,'#ffc933'),I('frame_ruby','frame','Ruby Aura',0,22,'#ff4d6d'),
 I('fx_none','fx','Simple',0,0,[]),I('fx_confetti','fx','Confetti Rain',500,0,['#ffc933','#ff5d8f','#4cc9f0','#80ed99']),I('fx_gold','fx','Gold Burst',0,10,['#ffd84a','#fff3b0','#e0a100']),I('fx_stars','fx','Starfall',0,18,['#fff','#a9d6ff','#c8b6ff']),
 I('title_none','title','No Title',0,0,''),I('title_knight','title','Night Rider',350,0,'Night Rider'),I('title_gambit','title','Gambit Master',900,0,'Gambit Master'),I('title_king','title','Uncrowned King',0,15,'Uncrowned King'),
 I('emote_basic','emote','Basic Pack',0,0,['Good luck!','Well played!','Thanks!']),I('emote_spicy','emote','Banter Pack',450,0,['Nice try!','Did you see that?','Rematch me!']),I('emote_pro','emote','Pro Pack',0,8,['Brilliant move!','I calculated that.','What a game!']),
 I('av_pawn','avatar','Pawn',0,0,'p'),I('av_knight','avatar','Knight',200,0,'n'),I('av_bishop','avatar','Bishop',300,0,'b'),I('av_rook','avatar','Rook',400,0,'r'),I('av_queen','avatar','Queen',0,10,'q'),I('av_king','avatar','King',0,20,'k')];
export const item=id=>ITEMS.find(i=>i.id===id);
export const FREE=ITEMS.filter(i=>!i.coin&&!i.gem).map(i=>i.id);
export const DAILY_M=[['play','Play 3 matches',3,60,50],['win','Win 2 matches',2,80,60],['mate','Checkmate an opponent',1,60,40],['bot','Play against a bot',1,40,30],['cap','Capture 20 pieces',20,70,50]];
export const WEEKLY_M=[['rwin','Win 5 ranked matches',5,500,300,3],['games','Complete 15 matches',15,400,300,2],['mates','Deliver 7 checkmates',7,450,250,2]];
export const ACH=[['first','First Victory',u=>u.stats.wins>=1,100,2],['ten','10 Wins',u=>u.stats.wins>=10,300,5],['hundred','100 Wins',u=>u.stats.wins>=100,2000,30],['mate25','25 Checkmates',u=>u.stats.mates>=25,500,10],['lvl10','Reach Level 10',u=>levelOf(u.xp).level>=10,500,5],['lvl50','Reach Level 50',u=>levelOf(u.xp).level>=50,3000,40],['social','Make 3 Friends',u=>u.friends.length>=3,150,1]];
