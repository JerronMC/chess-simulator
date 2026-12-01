export const RANKS=['Bronze I','Bronze II','Bronze III','Silver I','Silver II','Silver III','Gold I','Gold II','Gold III','Platinum I','Platinum II','Platinum III','Diamond I','Diamond II','Diamond III','Master I','Master II','Master III','Grandmaster','Chess Champion'];
export const rankOf=p=>{const i=Math.max(0,Math.floor(p/100));return i<20?RANKS[i]:'Chess Champion '+(i-18);};
export const levelOf=xp=>{let l=1,need=100;while(xp>=need){xp-=need;l++;need=100+Math.min(l,100)*20;}return{level:l,into:xp,need};};
export const levelTitle=l=>l>=100?'Immortal':l>=75?'Legend':l>=50?'Virtuoso':l>=25?'Tactician':l>=10?'Challenger':'Novice';
const I=(id,type,name,coin,gem,val)=>({id,type,name,coin,gem,val});

const hx=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round(255*(l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))))).toString(16).padStart(2,'0');return'#'+f(0)+f(8)+f(4);};
const MORE=[
 ...[['Sunset Dunes',28],['Midnight Violet',270],['Mint Garden',150],['Coral Reef',10],['Arctic Glass',195],['Lava Stone',5],['Jade Temple',160],['Royal Plum',300],['Golden Hour',45],['Storm Slate',215]].map(([n,h],i)=>I('board_s2_'+i,'board',n,700+i*150,0,[hx(h,45,88),hx(h,40,38)])),
 ...[['Obsidian & Pearl',['#f4f1ea','#15131a']],['Jade & Amber',['#9be8c4','#9a5a12']],['Sky & Steel',['#cfe8ff','#3b4660']],['Rose & Wine',['#ffd6e0','#6b1830']],['Neon Duel',['#6dffea','#ff4fd8']],['Sand & Ink',['#f1dfb6','#1d2a3a']],['Frost & Ember',['#e7f6ff','#ff6a1f']],['Mythic Gold',['#ffe082','#2b1a05']]].map(([n,v],i)=>I('piece_s2_'+i,'piece',n,i%2?0:900+i*100,i%2?14+i:0,v)),
 ...[['Emerald Ring','#2ecc71'],['Sapphire Ring','#3b82f6'],['Amethyst Aura','#a855f7'],['Sunfire Ring','#ff7a18'],['Frost Halo','#9be7ff'],['Rose Quartz','#ff8fb1'],['Void Ring','#4b3b7a'],['Rainbow Edge','#ffd166']].map(([n,v],i)=>I('frame_s2_'+i,'frame',n,i<4?600+i*150:0,i<4?0:15+i*2,v)),
 ...[['Sakura Fall',['#ffb7d5','#fff','#ff8fb1']],['Ocean Spray',['#9be7ff','#fff','#3b82f6']],['Emerald Sparks',['#2ecc71','#b8ffd6','#0b6b3a']],['Ember Rain',['#ff7a18','#ffd166','#c0392b']],['Violet Nova',['#c8b6ff','#fff','#7b5cff']],['Snowfall',['#fff','#d9f6ff','#a9d6ff']]].map(([n,v],i)=>I('fx_s2_'+i,'fx',n,0,12+i*3,v)),
 ...['Endgame Wizard','Tactics Machine','Blunder Slayer','Opening Scholar','Pawn Storm','Rook Lord','Bishop Duelist','Queen Hunter','Time Warrior','Grandmaster Vibes'].map((n,i)=>I('title_s2_'+i,'title',n,i<5?500+i*120:0,i<5?0:10+i*2,n)),
 ...[['Sentinel','r'],['Strategist','b'],['Tactician','n'],['Rookie','p'],['Regent','q'],['Monarch','k'],['Scout','p'],['Warden','r']].map(([n,v],i)=>I('av_s2_'+i,'avatar',n,i<5?250+i*80:0,i<5?0:8+i,v)),
 ...[['Taunt Pack',['Is that your best?','Checkmate soon.','Too easy.']],['Friendly Pack',['GG!','Great game!','Have fun!']]].map(([n,v],i)=>I('emote_s2_'+i,'emote',n,300+i*200,0,v)),
];
export const ITEMS=[
 I('board_classic','board','Classic Wood',0,0,['#f0d9b5','#b58863']),I('board_emerald','board','Emerald Hall',400,0,['#eeeed2','#769656']),I('board_ocean','board','Deep Ocean',600,0,['#dbe7f3','#4b76a8']),I('board_rose','board','Rose Court',800,0,['#f6dfe2','#b4657a']),I('board_royal','board','Royal Gold',0,15,['#f7e7a8','#8a6a1f']),I('board_void','board','Midnight Void',0,25,['#8e8aa8','#2b2844']),
 I('piece_classic','piece','Classic',0,0,['#fbf7ee','#25222c']),I('piece_ivory','piece','Ivory & Cocoa',500,0,['#fff1cf','#5b3524']),I('piece_ice','piece','Fire & Ice',900,0,['#d9f6ff','#8e1f2f']),I('piece_gold','piece','Champion Gold',0,20,['#ffd84a','#1c1a22']),I('piece_neon','piece','Neon Duel',0,30,['#6dffcf','#6a2bd9']),
 I('frame_none','frame','Plain',0,0,'#6b6485'),I('frame_bronze','frame','Bronze Ring',300,0,'#c9834a'),I('frame_silver','frame','Silver Ring',700,0,'#d8dde8'),I('frame_gold','frame','Golden Laurel',0,12,'#ffc933'),I('frame_ruby','frame','Ruby Aura',0,22,'#ff4d6d'),
 I('fx_none','fx','Simple',0,0,[]),I('fx_confetti','fx','Confetti Rain',500,0,['#ffc933','#ff5d8f','#4cc9f0','#80ed99']),I('fx_gold','fx','Gold Burst',0,10,['#ffd84a','#fff3b0','#e0a100']),I('fx_stars','fx','Starfall',0,18,['#fff','#a9d6ff','#c8b6ff']),
 I('title_none','title','No Title',0,0,''),I('title_knight','title','Night Rider',350,0,'Night Rider'),I('title_gambit','title','Gambit Master',900,0,'Gambit Master'),I('title_king','title','Uncrowned King',0,15,'Uncrowned King'),
 I('emote_basic','emote','Basic Pack',0,0,['Good luck!','Well played!','Thanks!']),I('emote_spicy','emote','Banter Pack',450,0,['Nice try!','Did you see that?','Rematch me!']),I('emote_pro','emote','Pro Pack',0,8,['Brilliant move!','I calculated that.','What a game!']),
 I('av_pawn','avatar','Pawn',0,0,'p'),I('av_knight','avatar','Knight',200,0,'n'),I('av_bishop','avatar','Bishop',300,0,'b'),I('av_rook','avatar','Rook',400,0,'r'),I('av_queen','avatar','Queen',0,10,'q'),I('av_king','avatar','King',0,20,'k'),...MORE];
export const item=id=>ITEMS.find(i=>i.id===id);
export const FREE=ITEMS.filter(i=>!i.coin&&!i.gem).map(i=>i.id);
export const DAILY_M=[['play','Play 3 matches',3,60,50],['win','Win 2 matches',2,80,60],['mate','Checkmate an opponent',1,60,40],['bot','Play against a bot',1,40,30],['cap','Capture 20 pieces',20,70,50],['ranked','Play 1 ranked match',1,80,60],['online','Play an online match',1,60,40],['win3','Win 3 matches',3,150,100],['cap2','Capture 40 pieces',40,120,80]];
export const WEEKLY_M=[['rwin','Win 5 ranked matches',5,500,300,3],['games','Complete 15 matches',15,400,300,2],['mates','Deliver 7 checkmates',7,450,250,2],['wins','Win 10 matches',10,600,400,3],['botwins','Beat bots 5 times',5,350,250,2]];
export const ACH=[['fifty','50 Wins',u=>u.stats.wins>=50,1000,15],['mate100','100 Checkmates',u=>u.stats.mates>=100,2500,40],['games250','Play 250 Matches',u=>u.stats.games>=250,1500,20],['lvl100','Reach Level 100',u=>levelOf(u.xp).level>=100,3000,50],['first','First Victory',u=>u.stats.wins>=1,100,2],['ten','10 Wins',u=>u.stats.wins>=10,300,5],['hundred','100 Wins',u=>u.stats.wins>=100,2000,30],['mate25','25 Checkmates',u=>u.stats.mates>=25,500,10],['lvl10','Reach Level 10',u=>levelOf(u.xp).level>=10,500,5],['lvl50','Reach Level 50',u=>levelOf(u.xp).level>=50,3000,40],['social','Make 3 Friends',u=>u.friends.length>=3,150,1]];

export const BOOK=[
['1. The board and setup','The board has 64 squares. Each player starts with 16 pieces. Place a white square at each player\'s bottom-right corner. Queens go on their own color (white queen on white, black queen on black). Pawns fill the second row, with rooks, knights, bishops, queen and king behind them.'],
['2. How pieces move','Rook: straight lines. Bishop: diagonals. Queen: straight lines and diagonals. King: one square any direction. Knight: an L-shape (two squares then one to the side) and it can jump over pieces. Pawn: forward one square (two on its first move) and captures diagonally.'],
['3. Check and checkmate','Check means your king is attacked. You must escape: move the king, block, or capture the attacker. Checkmate means there is no escape and the game is over. Stalemate (no legal move but not in check) is a draw.'],
['4. Special moves','Castling: king moves two squares toward a rook and the rook hops over (only if neither moved, nothing is between them, and the king is not in or crossing check). En passant: a pawn can capture a pawn that just moved two squares, as if it moved one. Promotion: a pawn reaching the last row becomes a queen, rook, bishop or knight.'],
['5. Piece values','Pawn 1, knight 3, bishop 3, rook 5, queen 9. Use these to judge trades. Trading a rook (5) for a knight (3) loses material unless you get something else.'],
['6. Opening principles','Control the center with pawns (e4, d4). Develop knights and bishops early. Castle to protect your king. Do not move the same piece twice or bring the queen out too early.'],
['7. Basic tactics','Fork: one piece attacks two targets at once (knights are great at this). Pin: a piece cannot move without exposing a more valuable piece behind it. Skewer: a valuable piece must move and exposes the piece behind it. Discovered attack: moving one piece unleashes another.'],
['8. Common beginner mistakes','Hanging pieces (leaving them undefended), ignoring your opponent\'s threats, grabbing pawns while behind in development, and moving too fast. Before every move ask: what does their last move threaten?'],
['9. Basic checkmates','King + queen vs king: push the enemy king to the edge with the queen, bring your king close, then mate. King + rook vs king: use the "ladder" with rook and king. Learn the back-rank mate: a rook or queen mates a king trapped behind its own pawns.'],
['10. Reading notation','Squares are named a1 to h8. "Nf3" means a knight to f3. "x" is a capture, "+" is check, "#" is checkmate, "O-O" is castling kingside, "O-O-O" is queenside.'],
['11. How to improve','Play longer games, review your losses, solve a few puzzles daily, and learn one opening as white and one as black. Play bots at your level, then step up one level when you win steadily.'],
];
export const PUZZLES=[
['Back-rank mate','6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1','White to move. Deliver checkmate in one.'],
['Scholar\'s mate','r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4','White to move. Finish the game.'],
['Smothered mate','6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1','White to move. The king is trapped by its own pieces.'],
['Queen and king','7k/5Q2/6K1/8/8/8/8/8 w - - 0 1','White to move. Mate in one.'],
['Fool\'s mate','rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2','Black to move. The fastest mate possible.'],
['Rook and king','6k1/8/6K1/8/8/8/8/R7 w - - 0 1','White to move. Use the rook on the back rank.'],
];
export const COACHES=[
['Coach Rook','Openings','Fight for the center, develop every piece once, castle by move 10. Pick one opening and learn its ideas, not just moves.'],
['Coach Bishop','Tactics','Before each move, look for checks, captures and threats for both sides. Forks, pins and skewers win most beginner games.'],
['Coach Knight','Endgames','Activate your king in the endgame. Push passed pawns. Rooks belong behind passed pawns and on open files.'],
['Coach Queen','Strategy','Make a plan: improve your worst piece, create weaknesses, trade when ahead. Do not attack without enough pieces.'],
];
