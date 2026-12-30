'use strict';

/* ------------------------------------------------------------------ *
 * MANNA — isometric journey
 * A 2D isometric adaptation of the v1 Three.js game. The canonical
 * stations, survival actions and forty-year loop are preserved.
 * ------------------------------------------------------------------ */

/* The world is a 9x9 supergrid of 48-tile regions. Only a 3x3 window of
   grids is materialised around the camp and Moses (window-local coordinates,
   N = 144 tiles); the rest of the wilderness is generated on demand from the
   world seed as the journey reaches it. Grid (4,4) is the starting camp. */
const GRID_N = 9, GSIZE = 48, WINDOW_GRIDS = 3;
const WIN = WINDOW_GRIDS*GSIZE;
const N_MAX = WIN;
const N0 = 48;
const CAMP_GRID = 4;
let N = WIN;
let windowGX = CAMP_GRID-1, windowGZ = CAMP_GRID-1;   // window origin grid
const absTileX = x => x + windowGX*GSIZE, absTileY = y => y + windowGZ*GSIZE;
const CAMP = { x: 72, y: 72 };   // window-local: the camp grid is centred
const FIREP = { x: CAMP.x+3.2, y: CAMP.y+3.6 };  // the campfire, clear of the tabernacle fence
const QUOTA = 22;            // manna the camp eats each day
const DAY_LENGTH = 60;       // real seconds per day/night cycle at ×1
const DAYS_PER_MONTH = 7;    // a "month" is one week of day/night cycles
const MONTHS_PER_YEAR = 12;
const TOTAL_YEARS = 40;
const TOTAL_MONTHS = TOTAL_YEARS * MONTHS_PER_YEAR;
const TOTAL_DAYS = TOTAL_MONTHS * DAYS_PER_MONTH;
const MONTH_NAMES = ['Nisan','Iyar','Sivan','Tammuz','Av','Elul','Tishrei','Cheshvan','Kislev','Tevet','Shevat','Adar'];
const SAVE_KEY = 'manna-iso-save-v2';
const SAVE_BACKUP_KEY = 'manna-iso-save-backup-v1';
const LEGACY_SAVE_KEY = 'manna-iso-save-v1';
const SETTINGS_KEY = 'manna-iso-settings-v1';
// App-wide illustrative map hypothesis; deliberately separate from journey saves.
let mapRouteMode = 'midian';
/* Performance & animation settings (keep the save from line-weighting the
   governor): motionMode 'full' | 'quiet' | 'off'; perfMode 'auto' | 'on' | 'off';
   perfActive is the auto/forced engage state read by every frame. */
let motionPreference = 'system', motionMode = 'full', perfMode = 'auto', perfActive = false, perfFpsTimer = 0, perfFpsFrames = 0, perfFpsAcc = 0, perfFpsShown = 0, perfLowStreak = 0, perfHighStreak = 0;
const DEFAULT_WORLD_SEED = 20261115;
const CORE = window.MannaCore;

// state.day is the absolute day number. Seven days make a month, and twelve
// months make a year — the calendar treats one week as one month.
function yearOfMonth(d = state.day){ return Math.min(TOTAL_YEARS, Math.floor((d-1)/(MONTHS_PER_YEAR*DAYS_PER_MONTH))+1); }
function monthOfYear(d = state.day){ return Math.floor((d-1)/DAYS_PER_MONTH) % MONTHS_PER_YEAR + 1; }
function dayOfMonth(d = state.day){ return ((d-1) % DAYS_PER_MONTH) + 1; }
function monthName(d = state.day){ return MONTH_NAMES[monthOfYear(d)-1]; }
function currentQuota(day=state.day){
  // The week's (month's) quota. Dusk consumes a daily portion of it.
  return QUOTA + Math.floor((yearOfMonth(day)-1)/4)*2;
}
function dailyQuota(day=state.day){
  return Math.max(3, Math.round(currentQuota(day)/DAYS_PER_MONTH));
}
function dailyWaterNeed(day=state.day){
  const weekly = 30 + Math.floor((yearOfMonth(day)-1)/5)*2;
  return Math.max(4, Math.round(weekly/DAYS_PER_MONTH));
}

/* Stations are placed in absolute grid coordinates (ax/ay); x/y is the
   window-local copy, retranslated whenever the loaded window shifts. */
const STATIONS = [
  {
    id:'sinai', canonicalOrder:12, name:'Mount Sinai', ax:215, ay:229, x:71, y:85, color:'#8a72b0',
    scripture:'Exodus 19:16-20', title:'The mountain trembles',
    text:'Thunder and lightning, a thick cloud upon the mountain, and the sound of a trumpet growing louder. Moses goes up, and the Lord descends in fire.',
    trial:'Choose faithfulness. The covenant shapes the people you lead.',
    blessing:{ faith:14, health:10, manna:8 }
  },
  {
    id:'rephidim', canonicalOrder:11, name:'Rephidim', ax:202, ay:242, x:58, y:98, color:'#b08a68',
    scripture:'Exodus 17:1-7', title:'Water from the rock',
    text:'The people ran short of water and quarrelled with Moses. The Lord told him to strike the rock at Horeb, and water came out for the people to drink.',
    trial:'Strike the rock. Bring water to a dry and grumbling camp.',
    blessing:{ hydration:100, campWater:70, faith:7, health:12 }
  },
  {
    id:'marah', canonicalOrder:5, name:'Waters of Marah', ax:174, ay:220, x:30, y:76, color:'#4f9a86',
    scripture:'Exodus 15:23-25', title:'The bitter water is made sweet',
    text:'Three days without water. At Marah the spring is bitter, and the people murmur. Moses cries to the Lord, and a tree is shown him; he casts it into the waters, and they become sweet.',
    trial:'Fill your waterskin at the spring and carry water to the thirsty.',
    blessing:{ hydration:100, campWater:55, faith:6, health:10 }
  },
  {
    id:'elim', canonicalOrder:6, name:'Elim', ax:178, ay:202, x:34, y:58, color:'#6fae4f',
    scripture:'Exodus 15:27', title:'Twelve springs and seventy palms',
    text:'They came to Elim, where there were twelve springs of water and seventy palm trees, and they encamped there beside the waters.',
    trial:'Rest in the shade. Let the camp recover its strength.',
    blessing:{ health:22, faith:5, warmth:30, manna:6 }
  },
  {
    id:'sin', canonicalOrder:8, name:'Wilderness of Sin', ax:184, ay:238, x:40, y:94, color:'#c9b46c',
    scripture:'Exodus 16:4-30', title:'Bread from heaven',
    text:'In the morning, a fine substance covered the ground. Moses explained that it was food provided by the Lord. Each household gathered what it needed. The sixth day brought a double portion for the Sabbath.',
    trial:'Gather manna for the household. Do not hoard what will spoil.',
    blessing:{ manna:12, faith:6, health:8 }
  },
  {
    id:'shore', name:'The Red Sea Shore', ax:242, ay:236, x:98, y:92, color:'#3f8fb0',
    scripture:'Exodus 14:21-31', title:'The sea is behind you',
    text:'The waters closed over the Egyptian army. When the Israelites saw that they had been rescued, they feared the Lord and believed in him and in Moses, his servant.',
    trial:'Follow the pillar into the wilderness. Gather manna, find water, and keep the camp alive.',
    blessing:{ faith:8, health:8 }
  },
  {
    id:'kadesh', canonicalOrder:33, name:'Kadesh-Barnea', ax:210, ay:178, x:66, y:34, color:'#c98a4a',
    scripture:'Numbers 13:25-33; 14; 20:1-13; 33:36-37', title:'Kadesh (Wilderness of Zin)',
    text:"Kadesh is associated with the scouts' report and, later, the water crisis at Meribah.",
    trial:'Hold the camp together. Faith is harder than fear.',
    blessing:{ faith:10, health:8, manna:6 },
    standalone:{scripture:'Numbers 13-14',title:'The report of the spies',text:'The spies brought back fruit from the land. Ten gave a discouraging report, but Joshua and Caleb urged the people to trust the Lord. The people refused to enter and were sentenced to years of wandering.'}
  },
  {
    id:'moab', canonicalOrder:42, name:'Plains of Moab', ax:252, ay:172, x:108, y:28, color:'#e0b24a',
    scripture:'Deuteronomy 34:1-4', title:'The Promised Land in sight',
    text:'Moses climbs Mount Nebo, where the Lord shows him the land promised to Abraham, Isaac and Jacob. Moses sees it but is not permitted to cross into it.',
    trial:'Lead the people home.',
    blessing:{ faith:20, health:20 }
  },
  {"id": "rameses","canonicalOrder": 1,"name": "Rameses","ax": 227,"ay": 211,"x": 83,"y": 67,"color": "#b9a17d","scripture": "Exodus 1:11; 12:31-39; Numbers 33:3-5","title": "Rameses","text": "Israel left Rameses on the day after Passover and travelled to Succoth.","trial": "Reach the landmark","blessing": {},"prologue": true},
  {"id": "succoth","canonicalOrder": 2,"name": "Succoth","ax": 216,"ay": 249,"x": 72,"y": 105,"color": "#b9a17d","scripture": "Exodus 12:37-39; 13:20; Numbers 33:5-6","title": "Succoth","text": "Succoth was the first named stop after leaving Rameses.","trial": "Reach the landmark","blessing": {},"prologue": true},
  {"id": "etham","canonicalOrder": 3,"name": "Etham","ax": 222,"ay": 215,"x": 78,"y": 71,"color": "#b9a17d","scripture": "Exodus 13:17-22; Numbers 33:6-7","title": "Etham","text": "Israel camped at Etham on the edge of the wilderness.","trial": "Reach the landmark","blessing": {},"prologue": true},
  {"id": "pihahirot","canonicalOrder": 4,"name": "Pi-hahirot","ax": 242,"ay": 236,"x": 98,"y": 92,"color": "#3f8fb0","scripture": "Exodus 14:1-31; Numbers 33:7-8","title": "Pi-hahirot","text": "The Israelites camped near the sea and were pursued by Pharaoh's army.","trial": "Reach the landmark","blessing": {},"prologue": true},
  {"id": "by-red-sea","canonicalOrder": 7,"name": "By the Red Sea","ax": 246,"ay": 230,"x": 102,"y": 86,"color": "#b9a17d","scripture": "Numbers 33:10-11","title": "By the Red Sea","text": "A coastal stop listed after Elim and before the Wilderness of Sin.","trial": "Reach the landmark","blessing": {}},
  {"id": "dophkah","canonicalOrder": 9,"name": "Dophkah","ax": 174,"ay": 246,"x": 30,"y": 102,"color": "#b9a17d","scripture": "Numbers 33:12-13","title": "Dophkah","text": "Dophkah was a camp between the Wilderness of Sin and Alush.","trial": "Reach the landmark","blessing": {}},
  {"id": "alush","canonicalOrder": 10,"name": "Alush","ax": 178,"ay": 249,"x": 34,"y": 105,"color": "#b9a17d","scripture": "Numbers 33:13-14","title": "Alush","text": "Alush was the last named camp before Rephidim.","trial": "Reach the landmark","blessing": {}},
  {"id": "kibroth","canonicalOrder": 13,"name": "Kibroth-hattaavah","ax": 207,"ay": 238,"x": 63,"y": 94,"color": "#b9a17d","scripture": "Numbers 11:4-35; 33:16-17","title": "Kibroth-hattaavah","text": "The people demanded meat, received quail and suffered a severe plague.","trial": "Reach the landmark","blessing": {}},
  {"id": "hazeroth","canonicalOrder": 14,"name": "Hazeroth","ax": 219,"ay": 222,"x": 75,"y": 78,"color": "#b9a17d","scripture": "Numbers 12:1-16; 33:17-18","title": "Hazeroth","text": "Miriam and Aaron spoke against Moses, and the camp waited seven days for Miriam to return.","trial": "Reach the landmark","blessing": {}},
  {"id": "rithmah","canonicalOrder": 15,"name": "Rithmah","ax": 210,"ay": 167,"x": 66,"y": 23,"color": "#c98a4a","scripture": "Numbers 13-14; 33:18-19","title": "Rithmah","text": "Rithmah is named after Hazeroth in the itinerary; some interpretations associate it with the scouting of Canaan.","trial": "Reach the landmark","blessing": {"faith": 5,"health": 4}},
  {"id": "rimmon","canonicalOrder": 16,"name": "Rimmon-parek","ax": 204,"ay": 183,"x": 60,"y": 39,"color": "#c98a4a","scripture": "Numbers 33:19-20","title": "Rimmon-parek","text": "Israel moved from Rithmah to Rimmon-parek before continuing to Libnah.","trial": "Reach the landmark","blessing": {}},
  {"id": "libnah","canonicalOrder": 17,"name": "Libnah","ax": 215,"ay": 166,"x": 71,"y": 22,"color": "#c98a4a","scripture": "Numbers 33:20-21; Joshua 10:29-32","title": "Libnah","text": "Libnah was a wilderness stop between Rimmon-parek and Rissah.","trial": "Reach the landmark","blessing": {}},
  {"id": "rissah","canonicalOrder": 18,"name": "Rissah","ax": 230,"ay": 142,"x": 86,"y": -2,"color": "#b9a17d","scripture": "Numbers 33:21-22","title": "Rissah","text": "The encampment between Libnah and Kehelathah.","trial": "Reach the landmark","blessing": {}},
  {"id": "kehelathah","canonicalOrder": 19,"name": "Kehelathah","ax": 222,"ay": 162,"x": 78,"y": 18,"color": "#c98a4a","scripture": "Numbers 33:22-23","title": "Kehelathah","text": "A wilderness waypoint between Rissah and Mount Shapher.","trial": "Reach the landmark","blessing": {}},
  {"id": "mount-shapher","canonicalOrder": 20,"name": "Mount Shapher","ax": 250,"ay": 150,"x": 106,"y": 6,"color": "#8a72b0","scripture": "Numbers 33:23-24","title": "Mount Shapher","text": "A mountain encampment on the itinerary after Kehelathah.","trial": "Reach the landmark","blessing": {}},
  {"id": "haradah","canonicalOrder": 21,"name": "Haradah","ax": 234,"ay": 146,"x": 90,"y": 2,"color": "#b9a17d","scripture": "Numbers 33:24-25","title": "Haradah","text": "A named stop between Mount Shapher and Makheloth.","trial": "Reach the landmark","blessing": {}},
  {"id": "makheloth","canonicalOrder": 22,"name": "Makheloth","ax": 212,"ay": 169,"x": 68,"y": 25,"color": "#c98a4a","scripture": "Numbers 33:25-26","title": "Makheloth","text": "Makheloth followed Haradah and preceded Tahath.","trial": "Reach the landmark","blessing": {}},
  {"id": "tahath","canonicalOrder": 23,"name": "Tahath","ax": 222,"ay": 172,"x": 78,"y": 28,"color": "#c98a4a","scripture": "Numbers 33:26-27","title": "Tahath","text": "Tahath was a camp between Makheloth and Terah.","trial": "Reach the landmark","blessing": {}},
  {"id": "terah","canonicalOrder": 24,"name": "Terah","ax": 215,"ay": 166,"x": 71,"y": 22,"color": "#c98a4a","scripture": "Numbers 33:27-28","title": "Terah","text": "Terah, also spelled Tarah in the King James Version, was the next stop after Tahath.","trial": "Reach the landmark","blessing": {}},
  {"id": "mithcah","canonicalOrder": 25,"name": "Mithcah","ax": 217,"ay": 167,"x": 73,"y": 23,"color": "#c98a4a","scripture": "Numbers 33:28-29","title": "Mithcah","text": "Mithcah was a camp between Terah and Hashmonah.","trial": "Reach the landmark","blessing": {}},
  {"id": "hoshel","canonicalOrder": 26,"name": "Hashmonah","ax": 202,"ay": 207,"x": 58,"y": 63,"color": "#b9a17d","scripture": "Numbers 33:29-30","title": "Hashmonah","text": "Hashmonah was the stop after Mithcah and before Moseroth.","trial": "Reach the landmark","blessing": {}},
  {"id": "moseroth","canonicalOrder": 27,"name": "Moseroth","ax": 231,"ay": 176,"x": 87,"y": 32,"color": "#c98a4a","scripture": "Numbers 33:30-31; Deuteronomy 10:6-7; Numbers 20:22-29","title": "Moseroth","text": "Moseroth appears in Israel's itinerary and in a related account in Deuteronomy.","trial": "Reach the landmark","blessing": {}},
  {"id": "benejaakan","canonicalOrder": 28,"name": "Bene-jaakan","ax": 231,"ay": 162,"x": 87,"y": 18,"color": "#c98a4a","scripture": "Numbers 33:31-32; Deuteronomy 10:6","title": "Bene-jaakan","text": "Bene-jaakan was the stop after Moseroth in the Numbers itinerary.","trial": "Reach the landmark","blessing": {}},
  {"id": "hor-haggidgad","canonicalOrder": 29,"name": "Hor-Haggidgad","ax": 238,"ay": 146,"x": 94,"y": 2,"color": "#b9a17d","scripture": "Numbers 33:32-33; Deuteronomy 10:7","title": "Hor-Haggidgad","text": "A wilderness stop after Bene-jaakan on the approach to Jotbathah.","trial": "Reach the landmark","blessing": {}},
  {"id": "jotbathah","canonicalOrder": 30,"name": "Jotbathah","ax": 242,"ay": 214,"x": 98,"y": 70,"color": "#6fae4f","scripture": "Numbers 33:33-34; Deuteronomy 10:7","title": "Jotbathah","text": "An encampment associated in Deuteronomy with streams of water.","trial": "Reach the landmark","blessing": {}},
  {"id": "abronah","canonicalOrder": 31,"name": "Abronah","ax": 258,"ay": 194,"x": 114,"y": 50,"color": "#6fae4f","scripture": "Numbers 33:34-35","title": "Abronah","text": "The waypoint after Jotbathah and before Ezion-Geber.","trial": "Reach the landmark","blessing": {}},
  {"id": "ezion-geber","canonicalOrder": 32,"name": "Ezion-Geber","ax": 258,"ay": 210,"x": 114,"y": 66,"color": "#b9a17d","scripture": "Numbers 33:35-36; Deuteronomy 2:8; 1 Kings 9:26","title": "Ezion-Geber","text": "A southern waypoint near the head of the Gulf of Aqaba, before Kadesh.","trial": "Reach the landmark","blessing": {}},
  {"id": "hor","canonicalOrder": 34,"name": "Mount Hor","ax": 232,"ay": 177,"x": 88,"y": 33,"color": "#8a72b0","scripture": "Numbers 20:22-29; 33:37-40","title": "Mount Hor","text": "Mount Hor was where Aaron died and Eleazar became high priest.","trial": "Reach the landmark","blessing": {}},
  {"id": "zalmona","canonicalOrder": 35,"name": "Zalmona","ax": 236,"ay": 179,"x": 92,"y": 35,"color": "#6fae4f","scripture": "Numbers 33:41-42","title": "Zalmona","text": "Zalmona was the camp after Mount Hor and before Punon.","trial": "Reach the landmark","blessing": {}},
  {"id": "punon","canonicalOrder": 36,"name": "Punon","ax": 256,"ay": 199,"x": 112,"y": 55,"color": "#6fae4f","scripture": "Numbers 33:42-43","title": "Punon","text": "Punon lay on Israel's recorded itinerary between Zalmona and Oboth.","trial": "Reach the landmark","blessing": {}},
  {"id": "oboth","canonicalOrder": 37,"name": "Oboth","ax": 272,"ay": 155,"x": 128,"y": 11,"color": "#b9a17d","scripture": "Numbers 21:10-11, 16-18; 33:43-44","title": "Oboth","text": "Israel camped at Oboth before travelling towards the border of Moab.","trial": "Reach the landmark","blessing": {}},
  {"id": "ieabarim","canonicalOrder": 38,"name": "Iye-abarim","ax": 249,"ay": 192,"x": 105,"y": 48,"color": "#6fae4f","scripture": "Numbers 21:11-13, 21-24; 33:44-45","title": "Iye-abarim","text": "Iye-abarim was a camp in the wilderness on the border of Moab.","trial": "Reach the landmark","blessing": {}},
  {"id": "dibongad","canonicalOrder": 39,"name": "Dibon-gad","ax": 239,"ay": 182,"x": 95,"y": 38,"color": "#6fae4f","scripture": "Numbers 33:45-46; 32:1-5, 34","title": "Dibon-gad","text": "Dibon-gad was the next recorded camp after Iye-abarim.","trial": "Reach the landmark","blessing": {}},
  {"id": "almon","canonicalOrder": 40,"name": "Almon-diblathaim","ax": 254,"ay": 151,"x": 110,"y": 7,"color": "#8a72b0","scripture": "Numbers 33:46-47","title": "Almon-diblathaim","text": "Almon-diblathaim was the camp before Israel reached the mountains of Abarim.","trial": "Reach the landmark","blessing": {}},
  {"id": "nebo","canonicalOrder": 41,"name": "The mountains of Abarim / Nebo / Pisgah","ax": 247,"ay": 178,"x": 103,"y": 34,"color": "#6fae4f","scripture": "Numbers 27:12-14; 33:47-48; Deuteronomy 32:48-52; 34:1-12","title": "The mountains of Abarim / Nebo / Pisgah","text": "From Mount Nebo, Moses saw the Promised Land but did not enter it.","trial": "Reach the landmark","blessing": {}},
];
// Generated editor exports are authoritative for canonical camp coordinates.
if(typeof window!=='undefined')for(const st of STATIONS){
  if(!st.canonicalOrder)continue;
  const author=window.MANNA_ROUTE?.halts?.find(h=>h.id===st.id);
  const scene=window.MANNA_STATION_CATALOG?.stations?.find(h=>h.id===st.id);
  const anchor=scene?.anchor||author;
  if(!anchor)continue;
  st.ax=anchor.ax;st.ay=anchor.ay;st.x=anchor.ax-144;st.y=anchor.ay-144;
  if(author){author.ax=anchor.ax;author.ay=anchor.ay;}
}

const TRIBES = [
  { name:'Reuben',   epithet:'Unstable as Water', color:'#C0392B', population:46500, silver:58, camp:'South',
    note:'Firstborn of Jacob, unsteady as water: quick to move, quicker to change. His camp pitches south of the tabernacle.',
    verse:'Unstable as water, thou shalt not excel; because thou wentest up to thy father’s bed; then defiledst thou it: he went up to my couch.', verseRef:'Genesis 49:4' },
  { name:'Simeon',   epithet:'Swift & Fierce',    color:'#8E44AD', population:59300, silver:66, camp:'South',
    note:'Fierce and swift, zealous without patience. He shares the southern camp with Reuben and Gad.',
    verse:'Simeon and Levi are brethren; instruments of cruelty are in their habitations.', verseRef:'Genesis 49:5' },
  { name:'Levi',     epithet:'The Priests',       color:'#2980B9', population:22000, silver:24, camp:'Around the tabernacle',
    note:'Set apart for service — keepers of the tabernacle, teachers of the law, and the smallest of the twelve.',
    verse:'They shall teach Jacob thy judgments, and Israel thy law: they shall put incense before thee, and whole burnt sacrifice upon thine altar.', verseRef:'Deuteronomy 33:10' },
  { name:'Judah',    epithet:'Lion of Praise',    color:'#F1C40F', population:74600, silver:92, camp:'East',
    note:'The lion\u2019s brood and the largest host in Israel. Leadership and praise go before the camp on the east.',
    verse:'The sceptre shall not depart from Judah, nor a lawgiver from between his feet, until Shiloh come; and unto him shall the gathering of the people be.', verseRef:'Genesis 49:10' },
  { name:'Dan',      epithet:'The Serpent',       color:'#16A085', population:62700, silver:74, camp:'North',
    note:'Judge of his people, cunning as a serpent by the way. His standard leads the northern camp.',
    verse:'Dan shall be a serpent by the way, an adder in the path, that biteth the horse heels, so that his rider shall fall backward.', verseRef:'Genesis 49:17' },
  { name:'Naphtali', epithet:'Hind Let Loose',    color:'#27AE60', population:53400, silver:68, camp:'North',
    note:'A hind let loose: fleet and free upon the heights, giving goodly words.',
    verse:'Naphtali is a hind let loose: he giveth goodly words.', verseRef:'Genesis 49:21' },
  { name:'Gad',      epithet:'A Troop',           color:'#D35400', population:45650, silver:52, camp:'South',
    note:'A troop pressed by raiders, yet overcoming at the last. He camps in the south with Reuben and Simeon.',
    verse:'Gad, a troop shall overcome him: but he shall overcome at the last.', verseRef:'Genesis 49:19' },
  { name:'Asher',    epithet:'Rich Bread',        color:'#B8860B', population:41500, silver:44, camp:'North',
    note:'Rich in bread: his table yields royal dainties and supplies the camp in lean months.',
    verse:'Out of Asher his bread shall be fat, and he shall yield royal dainties.', verseRef:'Genesis 49:20' },
  { name:'Issachar', epithet:'Bearing Burdens',   color:'#7F8C8D', population:54400, silver:62, camp:'East',
    note:'A strong ass couching between two burdens: steadfast endurance and patient labour.',
    verse:'Issachar is a strong ass couching down between two burdens:', verseRef:'Genesis 49:14' },
  { name:'Zebulun',  epithet:'Haven of Ships',    color:'#2E86C1', population:57400, silver:70, camp:'East',
    note:'Dweller by the haven of the sea: trade, coin, and the increase of the shore.',
    verse:'Zebulun shall dwell at the haven of the sea; and he shall be for an haven of ships; and his border shall be unto Zidon.', verseRef:'Genesis 49:13' },
  { name:'Joseph',   epithet:'Fruitful Bough',    color:'#A04000', population:72700, silver:88, camp:'West',
    note:'A fruitful bough by a well, blessed above his brothers; his camp keeps the west.',
    verse:'Joseph is a fruitful bough, even a fruitful bough by a well; whose branches run over the wall:', verseRef:'Genesis 49:22' },
  { name:'Benjamin', epithet:'A Ravenous Wolf',   color:'#6C3483', population:35400, silver:40, camp:'West',
    note:'A ravenous wolf: in the morning he devours the prey, and at night divides the spoil.',
    verse:'Benjamin shall ravin as a wolf: in the morning he shall devour the prey, and at night he shall divide the spoil.', verseRef:'Genesis 49:27' }
];

const TRIBE_MARTIAL = {
  Judah:1.20, Benjamin:1.15, Gad:1.10, Joseph:1.05, Dan:1.00,
  Reuben:0.95, Simeon:0.95, Naphtali:0.90, Asher:0.86, Issachar:0.84,
  Zebulun:0.84, Levi:0.80
};

const SVG = (inner, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const IK = '#2b1a0c', IC = '#f7e8bf', IG = '#f2cc6b', IW = '#7fc4e8', IO = '#c99a5a', IR = '#e0584a';

/* Traditional tribe motifs, drawn as simple geometric SVG. */
const TRIBE_EMBLEMS = {
  Reuben: { motif:'Rising sun / mandrake', svg:
    `<circle cx="12" cy="14" r="5" fill="${IG}"/>` +
    `<path d="M12 4v3M4.5 8.5l2 2M19.5 8.5l-2 2M2.5 14h3M18.5 14h3" stroke="${IC}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M2 17h20v3H2z" fill="${IO}"/>` },
  Simeon: { motif:'Walls of Shechem', svg:
    `<path d="M5 21V8h3V5h2.5v3h3V5H16v3h3v13z" fill="${IC}"/>` +
    `<path d="M10 21v-5h4v5z" fill="${IK}"/>` +
    `<path d="M7 11h2v2H7zM15 11h2v2h-2z" fill="${IG}"/>` },
  Levi: { motif:'Priestly breastplate', svg:
    `<rect x="4" y="4" width="16" height="16" rx="2.5" fill="${IC}" stroke="${IK}" stroke-width="1.4"/>` +
    `<path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" stroke="${IK}" stroke-width="1"/>` +
    `<rect x="10" y="6.1" width="4" height="4.2" fill="${IG}"/><rect x="5" y="11.4" width="4.3" height="4.2" fill="${IR}"/><rect x="15" y="11.4" width="4" height="4.2" fill="${IW}"/>` },
  Judah: { motif:'Lion', svg:
    `<path d="M12 2l1.8 3.2L17.5 4l-.6 3.6L21 9l-2.6 2.7L21 15l-3.9 1.2.4 3.7-3.7-1L12 22l-1.8-3.1-3.7 1 .4-3.7L3 15l2.6-3.3L3 9l3.9-1.4L6.3 4l3.9 1.2z" fill="${IG}"/>` +
    `<circle cx="12" cy="12.5" r="5.6" fill="${IC}"/>` +
    `<circle cx="10" cy="11" r="1" fill="${IK}"/><circle cx="14" cy="11" r="1" fill="${IK}"/>` +
    `<path d="M12 13.5l1.4 2.2h-2.8z" fill="${IK}"/>` },
  Dan: { motif:'Scales of justice', svg:
    `<path d="M12 3v15M8 21h8" stroke="${IC}" stroke-width="1.7" stroke-linecap="round"/>` +
    `<path d="M4 6.5h16" stroke="${IC}" stroke-width="1.7" stroke-linecap="round"/>` +
    `<path d="M4 6.5L1.6 12a3 3 0 0 0 5.8 0zM20 6.5L17.6 12a3 3 0 0 0 5.8 0z" fill="${IG}"/>` +
    `<rect x="10.6" y="18" width="2.8" height="2.2" fill="${IC}"/>` },
  Naphtali: { motif:'Hind let loose', svg:
    `<path d="M4 20c1-5 3.5-7.5 7.5-8l2-4.5" stroke="${IC}" stroke-width="1.9" stroke-linecap="round" fill="none"/>` +
    `<path d="M13.5 7.5L12 3.5M13.5 7.5L16 4M13.5 7.5l2.8 1.2" stroke="${IG}" stroke-width="1.4" stroke-linecap="round"/>` +
    `<ellipse cx="8" cy="19.5" rx="5.5" ry="2" fill="${IC}"/>` +
    `<path d="M17.5 12.5l3 4-1.4.8-3-3.6z" fill="${IC}"/>` +
    `<path d="M5 21.5v-2M9 21.5v-2M13 21.5v-2" stroke="${IC}" stroke-width="1.4"/>` },
  Gad: { motif:'Military camp', svg:
    `<path d="M12 4L3 20h18z" fill="${IC}"/>` +
    `<path d="M12 9.5L7.6 20h8.8z" fill="${IK}"/>` +
    `<path d="M12 4V1.6h4.4l-1.2 1.2 1.2 1.2H12z" fill="${IR}"/>` },
  Asher: { motif:'Olive tree', svg:
    `<path d="M12 21v-5c-3-.8-5.4-3-5.4-6" stroke="${IO}" stroke-width="2" stroke-linecap="round" fill="none"/>` +
    `<circle cx="7" cy="9" r="3.4" fill="#4f7a3a"/><circle cx="13.5" cy="6.5" r="4" fill="#6b9a4a"/><circle cx="17" cy="10.5" r="2.8" fill="#4f7a3a"/>` +
    `<circle cx="9" cy="12.5" r="1" fill="${IK}"/><circle cx="14" cy="10" r="1" fill="${IK}"/><circle cx="16.5" cy="12.5" r="1" fill="${IK}"/>` +
    `<path d="M10.5 21h3" stroke="${IO}" stroke-width="2" stroke-linecap="round"/>` },
  Issachar: { motif:'Bearing burdens', svg:
    `<path d="M6 21v-7c0-3.5 1.8-6 4.5-7l.8-4.5 2.2 3 2.2-3 .8 4.5C19 8 21 10.5 21 14v7z" fill="${IC}"/>` +
    `<circle cx="10.2" cy="9.5" r="1" fill="${IK}"/><circle cx="14.8" cy="9.5" r="1" fill="${IK}"/>` +
    `<path d="M9.5 13h5" stroke="${IK}" stroke-width="1.2"/>` +
    `<path d="M6 14.5h12" stroke="${IO}" stroke-width="1.6"/>` },
  Zebulun: { motif:'Haven of ships', svg:
    `<path d="M3.5 14.5h17l-3 5h-11z" fill="${IC}"/>` +
    `<path d="M12 14V3.5" stroke="${IC}" stroke-width="1.5"/>` +
    `<path d="M12.5 4h5.5L12.5 10z" fill="${IG}"/>` +
    `<path d="M12.5 6.5h4" stroke="${IK}" stroke-width=".8"/>` +
    `<path d="M2 21c1.6 0 1.6-1.2 3.2-1.2S7 21 8.6 21s1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2S19.8 21 21.4 21" stroke="${IW}" stroke-width="1.3" fill="none" stroke-linecap="round"/>` },
  Joseph: { motif:'Fruitful bough / wheat', svg:
    `<path d="M12 21V4" stroke="${IO}" stroke-width="1.7" stroke-linecap="round"/>` +
    `<g fill="${IG}">` +
    `<ellipse cx="10" cy="7" rx="1.5" ry="2.6" transform="rotate(-28 10 7)"/><ellipse cx="14" cy="7" rx="1.5" ry="2.6" transform="rotate(28 14 7)"/>` +
    `<ellipse cx="9.4" cy="10.5" rx="1.5" ry="2.6" transform="rotate(-28 9.4 10.5)"/><ellipse cx="14.6" cy="10.5" rx="1.5" ry="2.6" transform="rotate(28 14.6 10.5)"/>` +
    `<ellipse cx="9.4" cy="14" rx="1.5" ry="2.6" transform="rotate(-28 9.4 14)"/><ellipse cx="14.6" cy="14" rx="1.5" ry="2.6" transform="rotate(28 14.6 14)"/>` +
    `</g>` +
    `<ellipse cx="12" cy="3.6" rx="1" ry="1.8" fill="${IC}"/>` },
  Benjamin: { motif:'Ravenous wolf', svg:
    `<path d="M5.5 3.5l3.2 2.8L12 5.5l3.3.8 3.2-2.8v7.4c0 5-2.9 8.6-6.5 10.6C8.4 19.5 5.5 15.9 5.5 10.9z" fill="${IC}"/>` +
    `<path d="M5.5 3.5L8.7 6.3 7 8z" fill="${IG}"/><path d="M18.5 3.5L15.3 6.3 17 8z" fill="${IG}"/>` +
    `<circle cx="9.5" cy="10" r="1" fill="${IK}"/><circle cx="14.5" cy="10" r="1" fill="${IK}"/>` +
    `<path d="M12 12.5l1.5 2.5h-3z" fill="${IK}"/>` }
};
function tribeBadge(name, size){
  const tribe = TRIBES.find(tr => tr.name === name);
  const e = TRIBE_EMBLEMS[name];
  const svg = e ? SVG(e.svg) : SVG(`<circle cx="12" cy="12" r="8" fill="${IG}"/>`);
  const style = size ? ` style="--tc:${tribe?.color || '#c9a45e'};width:${size}px;height:${Math.round(size*1.12)}px"` : ` style="--tc:${tribe?.color || '#c9a45e'}"`;
  return `<span class="tribe-badge"${style} title="${t(e?.motif || 'Israel')}">${svg}</span>`;
}

/* Role icons drawn by hand: wobbly brush outlines, hatching and two-tone
   fills, in the manner of an illustrated field guide rather than glyphs. */
/* Duotone role icons: a soft base silhouette in the role colour, a solid
   foreground in the same hue, and a cream accent for the detail. No dark
   outlines — the two tones carry the shape at 15px and at 34px alike. */
const ROLE_ICONS = {
  manna: SVG(`
    <path d="M12 3.4c.7 2.2 1.2 3.6 1.8 4.3 1 1.2 2.8 1.4 5 1.7-2 1-3.5 1.6-4.3 2.5-.8 1-1.1 2.7-1.4 5.2-1-2.3-1.7-3.8-2.8-4.6-1.1-.9-3-1.2-5.7-1.5 2.2-1 3.7-1.7 4.5-2.6.8-.9 1.2-2.5 1.9-5z" fill="#ffe27a" fill-opacity=".32"/>
    <path d="M12 2.9c.8 2.5 1.3 4 2 4.8 1.2 1.4 3.1 1.5 5.5 1.9-2.3 1.1-3.9 1.8-4.8 2.8-.9 1.1-1.2 3.1-1.5 5.9-1.2-2.7-2-4.3-3.2-5.3-1.3-1-3.4-1.4-6.5-1.7 2.5-1.1 4.2-1.9 5.1-2.9.9-1.1 1.4-2.9 2.1-5.5z" fill="#ffe27a"/>
    <path d="M5.3 16.8l1.3 1.4M17.9 16.2l1.4 1.5M11.2 18.6l.1 2" stroke="#f7e8bf" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M9.9 8.2l1 .9M14.6 8.9l-.9.8" stroke="#fff4d0" stroke-width="1.1" fill="none" stroke-linecap="round"/>`),
  water: SVG(`
    <path d="M12 4.6c3 4 4.8 6.4 5.2 8.8.5 3.2-1.6 6.2-5.2 6.6-3.6-.4-5.7-3.4-5.2-6.6.4-2.4 2.2-4.8 5.2-8.8z" fill="#7fc4e8" fill-opacity=".32"/>
    <path d="M12 2.8c3.7 4.9 5.9 7.9 6.4 10.8.6 3.7-1.8 7.2-6.4 7.7-4.6-.5-7-4-6.4-7.7.5-2.9 2.7-5.9 6.4-10.8z" fill="#7fc4e8"/>
    <path d="M8.7 13.4c-.7 2-.2 3.6 1.1 4.8" stroke="#eaf6ff" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    <path d="M15.6 13.9c.4 1.4.3 2.7-.4 4" stroke="#bfe4f6" stroke-width="1.1" fill="none" stroke-linecap="round"/>`),
  wood: SVG(`
    <path d="M4.7 8.8c0-1.9 3.1-3.3 7.1-3.3 4.3 0 7.7 1.6 7.6 3.5l-.4 6.3c-.2 1.8-3.4 3.2-7.3 3.2-4.2 0-7.5-1.5-7.4-3.4z" fill="#c99a5a" fill-opacity=".34"/>
    <path d="M6.6 9.4c0-1.6 2.6-2.8 5.9-2.8 3.6 0 6.4 1.3 6.3 2.9l-.3 5.4c-.1 1.5-2.8 2.7-6.1 2.7-3.5 0-6.2-1.2-6.1-2.9z" fill="#c99a5a"/>
    <ellipse cx="4.9" cy="12.3" rx="2.3" ry="3.7" fill="#f7e8bf"/>
    <ellipse cx="4.9" cy="12.3" rx="1.1" ry="2" fill="none" stroke="#d8b06a" stroke-width="1.2"/>
    <path d="M10 9.8l.1 4.9M13.2 9.5l.1 5.2M16.3 10v4.5" stroke="#9a6a34" stroke-width="1.2" fill="none" stroke-linecap="round"/>`),
  stone: SVG('<path d="m3 17 3-7 6-5 6 3 3 8-4 4H7z" fill="#9aacc1"/>'),
  camp: SVG(`
    <path d="M12.4 4.4L3.2 19.9c3.1.5 6.1.7 9.1.6 3 .1 6.1-.1 8.6-.8z" fill="#9dbb74" fill-opacity=".3"/>
    <path d="M12.4 4.4L3.2 19.9c3.1.5 6.1.7 9.1.6 3 .1 6.1-.1 8.6-.8z" fill="#f7e8bf" fill-opacity=".92"/>
    <path d="M12.3 10.2l-4.1 10.2c1.4.2 2.8.2 4.2.2 1.4 0 2.7 0 4.1-.3z" fill="#9dbb74"/>
    <path d="M12.4 4.4l-.3 5.6M6 17.2l1.4-.2M17.6 16.9l1.4.2" stroke="#7d9c58" stroke-width="1.1" fill="none" stroke-linecap="round"/>`),
  watch: SVG(`
    <path d="M12 2.7l7.7 2.9c.2 3.4 0 6.1-.7 8.3-1 3.2-3.3 5.8-7 7.5-3.6-1.7-6-4.3-7-7.5-.7-2.2-.9-4.9-.7-8.3z" fill="#e0b24a" fill-opacity=".3"/>
    <path d="M12 2.7l7.7 2.9c.2 3.4 0 6.1-.7 8.3-1 3.2-3.3 5.8-7 7.5-3.6-1.7-6-4.3-7-7.5-.7-2.2-.9-4.9-.7-8.3z" fill="#e0b24a"/>
    <path d="M12 6.2v10.9M12 6.2l3.1 3M12 6.2l-3.1 3" stroke="#f7e8bf" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M8.4 12.6h7.2" stroke="#f7e8bf" stroke-width="1.3" fill="none" stroke-linecap="round"/>`)
};
/* Duotone dossier icons for the tribe pages (Camp · El Viaje): the same soft
   base + solid accent language as ROLE_ICONS, one per stat, receipt and
   condition category so the cards scan at a glance. */
const DOSSIER_ICONS = {
  souls: SVG(`
    <path d="M4.6 20.6c.7-4.5 3.8-7.2 7.4-7.2s6.7 2.7 7.4 7.2z" fill="#f2cc6b" fill-opacity=".32"/>
    <circle cx="12" cy="7.6" r="4.3" fill="#f2cc6b"/>
    <path d="M9.4 6.9a2.7 2.7 0 0 1 3.9-1.6" stroke="#fff4d0" stroke-width="1.1" fill="none" stroke-linecap="round"/>`),
  flocks: SVG(`
    <ellipse cx="10.4" cy="13.8" rx="6.6" ry="4.4" fill="#f7e8bf" fill-opacity=".34"/>
    <circle cx="17.3" cy="11.2" r="2.6" fill="#f7e8bf"/>
    <path d="M6.6 17.4v2.4M13.6 17.4v2.4" stroke="#f7e8bf" stroke-width="1.7" stroke-linecap="round" fill="none"/>
    <circle cx="18.1" cy="10.6" r=".7" fill="#2b1a0c"/>`),
  share: SVG(`
    <circle cx="12" cy="12" r="8.5" fill="#f2cc6b" fill-opacity=".32"/>
    <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5H12z" fill="#f2cc6b"/>
    <circle cx="12" cy="12" r="1.2" fill="#fff4d0"/>`),
  perFlock: SVG(`
    <ellipse cx="10.8" cy="15.4" rx="6.4" ry="4" fill="#f7e8bf" fill-opacity=".34"/>
    <circle cx="12" cy="6" r="2.7" fill="#f2cc6b"/>
    <path d="M6.4 12.9c.5-2.5 2.7-4 5.6-4s5.1 1.5 5.6 4z" fill="#f2cc6b"/>`),
  unrest: SVG(`
    <circle cx="12" cy="12" r="8.5" fill="#e0584a" fill-opacity=".3"/>
    <path d="M13.4 4.8l-4.6 6.3h3.1l-2 6.9 5.9-7.7h-3.3z" fill="#e0584a"/>
    <path d="M10.4 7.5l-1.6 2.1" stroke="#ffc5a3" stroke-width="1" fill="none" stroke-linecap="round"/>`),
  goodwill: SVG(`
    <path d="M12 20.2C6.7 16.5 3.7 13.4 3.7 9.9a4.5 4.5 0 0 1 8.3-2.5 4.5 4.5 0 0 1 8.3 2.5c0 3.5-3 6.6-8.3 10.3z" fill="#9dbb74" fill-opacity=".32"/>
    <path d="M12 17.6c-3.5-2.6-5.7-4.9-5.7-7.2a2.6 2.6 0 0 1 5.7-1.4 2.6 2.6 0 0 1 5.7 1.4c0 2.3-2.2 4.6-5.7 7.2z" fill="#9dbb74"/>`),
  silver: SVG(`
    <path d="M4.2 15.6v2.9c0 1.5 2.6 2.7 5.8 2.7 3.2 0 5.8-1.2 5.8-2.7v-2.9z" fill="#c8d2e0" fill-opacity=".34"/>
    <ellipse cx="10" cy="15.6" rx="5.8" ry="2.7" fill="#c8d2e0" fill-opacity=".7"/>
    <circle cx="16.9" cy="8.5" r="4.5" fill="#c8d2e0"/>
    <circle cx="16.9" cy="8.5" r="2.3" fill="none" stroke="#8fa0b6" stroke-width="1.2"/>`),
  silverGained: SVG(`
    <path d="M3.4 16.2v2.3c0 1.3 2.3 2.4 5.2 2.4 2.9 0 5.2-1.1 5.2-2.4v-2.3z" fill="#c8d2e0" fill-opacity=".34"/>
    <ellipse cx="8.6" cy="16.2" rx="5.2" ry="2.4" fill="#c8d2e0" fill-opacity=".7"/>
    <circle cx="15.7" cy="10.4" r="3.9" fill="#c8d2e0"/>
    <path d="M19 2.9v5.2M16.4 5.5h5.2" stroke="#f2cc6b" stroke-width="1.9" stroke-linecap="round" fill="none"/>`),
  flocksGained: SVG(`
    <ellipse cx="9.6" cy="15" rx="6" ry="4" fill="#f7e8bf" fill-opacity=".34"/>
    <circle cx="15.5" cy="12.6" r="2.4" fill="#f7e8bf"/>
    <path d="M6 18.2v2.2M12.4 18.2v2.2" stroke="#f7e8bf" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M19 2.9v5.2M16.4 5.5h5.2" stroke="#f2cc6b" stroke-width="1.9" stroke-linecap="round" fill="none"/>`),
  flocksRecovered: SVG(`
    <ellipse cx="11.6" cy="15" rx="6" ry="4" fill="#f7e8bf" fill-opacity=".34"/>
    <circle cx="17.5" cy="12.6" r="2.4" fill="#f7e8bf"/>
    <path d="M8 18.2v2.2M14.4 18.2v2.2" stroke="#f7e8bf" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M4.6 4.6h5.8a3.4 3.4 0 0 1 0 6.8H8.2" fill="none" stroke="#f2cc6b" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M6.6 2.8 4.4 4.7l2.3 1.9" fill="none" stroke="#f2cc6b" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`),
  encampment: SVG(`
    <path d="M12 3.6 21.2 20.6H2.8z" fill="#c99a5a" fill-opacity=".32"/>
    <path d="M12 10.4l4.6 10.2H7.4z" fill="#c99a5a"/>
    <path d="M12 3.6v3M5.4 17.4l1.6-.2M18.6 17.4l-1.6-.2" stroke="#f7e8bf" stroke-width="1.1" stroke-linecap="round" fill="none"/>`),
  work: SVG(`
    <path d="M4.9 19.1 13.6 10.4" stroke="#f2cc6b" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".38"/>
    <path d="M11.2 7.1l5.7 5.7c1-1 2.3-1.5 3.2-1.3-1.7-2.4-3.9-4.6-6.3-6.3.2.9-.6 1.4-1.3 1.9z" fill="#f2cc6b"/>
    <circle cx="4.4" cy="19.6" r="1.3" fill="#f2cc6b"/>`),
  fed: SVG(`
    <path d="M3.6 13c0-2.6 3.8-4.9 8.4-4.9s8.4 2.3 8.4 4.9c0 1.3-.9 2.2-2.1 2.8v2.1c0 .9-.8 1.6-1.7 1.6H7.4c-.9 0-1.7-.7-1.7-1.6v-2.1C4.5 15.2 3.6 14.3 3.6 13z" fill="#f2cc6b" fill-opacity=".34"/>
    <path d="M8.8 10.4v6.6M12 10v7M15.2 10.4v6.6" stroke="#f2cc6b" stroke-width="1.5" stroke-linecap="round" fill="none"/>`),
  water: SVG(`
    <path d="M12 3.6c3 4 4.8 6.4 5.2 8.8.5 3.2-1.6 6.2-5.2 6.6-3.6-.4-5.7-3.4-5.2-6.6.4-2.4 2.2-4.8 5.2-8.8z" fill="#7fc4e8" fill-opacity=".34"/>
    <path d="M12 10.6c1.5 2.2 2.5 3.8 2.5 5.3a2.5 2.5 0 0 1-5 0c0-1.5 1-3.1 2.5-5.3z" fill="#7fc4e8"/>
    <path d="M9.2 13.8c-.5 1.5-.2 2.8.8 3.8" stroke="#d9f1fc" stroke-width="1.1" fill="none" stroke-linecap="round"/>`),
  faith: SVG(`
    <path d="M12 2.8c3.7 3.5 6.1 7 6.1 10.7a6.1 6.1 0 0 1-12.2 0C5.9 9.8 8.3 6.3 12 2.8z" fill="#c99a5a" fill-opacity=".34"/>
    <path d="M12 9.6c1.8 2.1 2.8 3.8 2.8 5.4a2.8 2.8 0 0 1-5.6 0c0-1.6 1-3.3 2.8-5.4z" fill="#f2cc6b"/>
    <path d="M12 15v3.4" stroke="#fff4d0" stroke-width="1.2" stroke-linecap="round" fill="none"/>`),
  wellbeing: SVG(`
    <path d="M12 20.2C6.7 16.5 3.7 13.4 3.7 9.9a4.5 4.5 0 0 1 8.3-2.5 4.5 4.5 0 0 1 8.3 2.5c0 3.5-3 6.6-8.3 10.3z" fill="#9dbb74" fill-opacity=".32"/>
    <path d="M4.9 11.9h3.2l1.5-2.9 2.7 6.1 1.7-3.2h5.1" fill="none" stroke="#9dbb74" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`)
};
const dsIcon = id => DOSSIER_ICONS[id] || '';
const LABOR_ROLES = [
  { id:'manna', label:'Manna', short:'Manna', icon: ROLE_ICONS.manna, color:'#ffe27a', hint:'Gather flakes at dawn' },
  { id:'water', label:'Water',  short:'Water', icon: ROLE_ICONS.water, color:'#7fc4e8', hint:'Draw from springs' },
  { id:'wood',  label:'Wood',   short:'Wood',  icon: ROLE_ICONS.wood, color:'#c99a5a', hint:'Cut acacia at midday' },
  { id:'stone', label:'Stone', short:'Stone', icon:ROLE_ICONS.stone, color:'#9aacc1', hint:'Gather stone for building' },
  { id:'camp',  label:'Camp',   short:'Camp',  icon: ROLE_ICONS.camp, color:'#9dbb74', hint:'Keep order and rest' },
  { id:'watch', label:'Watch / military',  short:'Watch', icon: ROLE_ICONS.watch, color:'#e0b24a', hint:'Guard the perimeter and provide the attack host' }
];

const HEBREW_NAMES = [
  'Aaron','Joshua','Caleb','Eleazar','Hur','Bezalel','Oholiab','Phinehas',
  'Gershom','Eliezer','Nadab','Abihu','Ithamar','Nahshon','Salmon','Korah',
  'Dathan','Abiram','Jethro','Hobab','Othniel','Kenaz','Sethur','Palti',
  'Gaddiel','Ammiel','Pagiel','Eliasaph'
];

const TUTORIAL_STEPS = [
  { title:'Your first day', text:'You lead Moses and the twelve tribes. Each morning, assign crews; at dusk, everyone needs food and water. Start with a prepared plan and confirm it.', action:'Open assignments' },
  { title:'Move Moses', text:'Click or tap dry ground to walk. On a keyboard, use WASD or the arrow keys. Approach a person or landmark and press E or tap the labelled action button.', action:'Next tip' },
  { title:'Look after the camp', text:'Open Camp to see the tribes, supplies and jobs. Camp crews keep order and repair damage; gatherers bring food, water and building materials.', action:'Open camp' },
  { title:'Follow the pillar', text:'Open the map to see the route. Follow the pillar and visit each unlocked station. Before taking the camp onward, check its food, water and faith.', action:'Open map' },
  { title:'Prepare the watch', text:'Night raiders threaten the camp. Assign Watch crews, then open Defend to prepare the camp. A warning pauses play so you can choose what to do.', action:'Open Defend' },
  { title:'Review and adapt', text:'Every seven days, the report shows what went well and what needs attention. Your first month is guided; afterwards choose your own work priorities.', action:'Finish' }
];

/* Self-contained lessons. Each trial snapshots the real journey, applies a
   fixed camp, and restores the snapshot on completion or exit. */
const TRIALS = [
  {
    id:'first-dusk', title:'The First Dusk', tag:'Gather · water · shelter',
    text:'The people have just left the sea. Before nightfall, gather manna, draw water and raise one tent.',
    setup:{
      day:1, hour:14.5, stationIndex:0, manna:0, campWater:16, wood:6, silver:8,
      faith:60, health:100, hunger:82, hydration:72, warmth:80, stamina:92, structures:[]
    },
    steps:[
      { text:'Gather at least 4 manna from the camp.', check:() => state.manna >= 4 },
      { text:'Draw water until the camp store reaches 24.', check:() => state.campWater >= 24 },
      { text:'Build one tent (Camp → Build → Tent).', check:() => structures.filter(s => s.kind === 'tent').length >= 1 },
      { text:'Let the camp reach dusk (18:00).', check:() => state.hour >= 18 }
    ]
  },
  {
    id:'hold-the-line', title:'Hold the Line', tag:'Defense · coverage · resolve',
    text:'Night has fallen and raiders are at the perimeter. A watchtower covers the south-west approach. Break the raid.',
    setup:{
      day:3, hour:21, stationIndex:0, manna:8, campWater:26, wood:4, silver:10,
      faith:58, health:92, hunger:75, hydration:80, warmth:65, stamina:88,
      structures:[{ kind:'tower', x:21, y:26 }, { kind:'sentry', x:27, y:21 }]
    },
    steps:[
      { text:'Wait for the raiders to close on the camp, then press E or tap Defend near them, or open the raid defense panel.', check:(t) => !raiders.length && state.raidLog.length > t.base.raidLog },
      { text:'Defeat at least one raider with the watchtower, sentry or a defender.', check:() => (state.monthTracking?.raidersDefeated || 0) > 0 },
      { text:'Break the raid and keep at least half the camp manna.', check:(t) => state.raidLog.length > t.base.raidLog && state.manna >= Math.max(1, Math.floor(t.base.manna / 2)) }
    ],
    spawnRaid:true
  },
  {
    id:'still-waters', title:'Still Waters', tag:'Faith · order · patience',
    text:'The camp is restless. Restore faith and order without letting a murmurer become the story.',
    setup:{
      day:9, hour:8, stationIndex:2, manna:5, campWater:30, wood:2, silver:18,
      faith:31, health:86, hunger:70, hydration:74, warmth:82, stamina:78, structures:[]
    },
    steps:[
      { text:'Raise faith to 45 with counsel, tithe or the campfire.', check:() => state.faith >= 45 },
      { text:'Reach 60% order by reducing murmuring or hoarding.', check:() => ['optimal','unrest'].includes(orderInfo().id) },
      { text:'Speak with a murmurer. Walk close and press E or tap Offer counsel.', check:(t) => t.base.counsels < (state.trial?.counsels || 0) }
    ]
  }
];


function seedTribeStats(){
  const out = {};
  for (const t of TRIBES){
    out[t.name] = {
      population: t.population,
      livestock: Math.max(8, Math.round(t.population / 2000)),
      silver: t.silver || 0,
      unrest: 0,
      health: 100,
      lastRebellion: 0
    };
  }
  return out;
}
/* Crew capacity follows the tribe's living numbers: the larger the tribe,
   the more crews it may field — one crew per ~18,000 souls, 1..8. The
   current population (state.tribeStats) is used so a tribe that grows
   through the year earns more hands, and one wasted by sickness or unrest
   loses them. Levi is excluded from watch crews only (canAssignRole). */
function tribeCrewCap(name){
  const tribe = TRIBES.find(t => t.name === name);
  if (!tribe) return 1;
  const pop = (typeof state !== 'undefined' && state?.tribeStats?.[name]?.population) ?? tribe.population;
  return Math.max(1, Math.min(8, Math.round(pop / 18000)));
}

// Levi is set apart for service at the tabernacle and was excluded from the
// military census (Numbers 1:47-49); its crews can never stand guard.
function canAssignRole(tribeName, roleId){
  if (tribeName === 'Levi' && roleId === 'watch') return false;
  return true;
}

function musterDayInfo(snapshot=state){
  const day = snapshot.day % 7;
  return { day, sabbath: sabbathMannaEnabled(snapshot) && day === 0, sixth: sabbathMannaEnabled(snapshot) && day === 6 };
}

// A voluntary relocation spends one entire game day travelling. A move after
// the day's crews delivered uses tomorrow instead, so a late move cannot bypass
// the lost collection day or retrospectively duplicate/remove already-used food.
function campTravelDay(snapshot=state){return !snapshot.trial&&Number.isInteger(snapshot.travelDay)&&snapshot.travelDay===snapshot.day;}
function campTravelPending(snapshot=state){return !snapshot.trial&&Number.isInteger(snapshot.travelDay)&&snapshot.travelDay>=snapshot.day;}
function dailyMealQuota(snapshot=state){
  const {sabbath,sixth}=musterDayInfo(snapshot),quota=dailyQuota(snapshot.day);
  // Standalone trials retain their historical scoring. In the campaign the
  // extra sixth-day gathering is for tomorrow, not a double evening meal.
  return sabbath?Math.max(2,Math.round(quota*.6)):snapshot.trial&&sixth?quota*2:quota;
}
function dailyGatherFoodTarget(snapshot=state){
  return musterDayInfo(snapshot).sixth?dailyQuota(snapshot.day)*2:dailyMealQuota(snapshot);
}
function consumeCampFood(amount){
  const food=Math.min(Math.max(0,amount),state.manna||0);
  const provisions=Math.min(state.manna||0,state.departureProvisions||0);
  const fresh=Math.max(0,(state.manna||0)-provisions);
  state.manna-=food;
  // Eat perishable manna first; keep ordinary provisions that can travel.
  if(!state.trial)state.departureProvisions=Math.min(state.manna,Math.max(0,provisions-Math.max(0,food-fresh)));
  return food;
}

// Only finite survival resources justify a resource-driven camp move.
function campRelocationReason(supply = localCampSupply()){
  if (!supply||campTravelPending()||state.lastCampMoveDay===state.day) return null;
  if (supply.water === 0) return 'water';
  if (!mannaEnabled()&&supply.food===0) return 'food';
  // Wood is optional: do not uproot a well-stocked camp just because nearby
  // trees have been harvested. Stone is for construction, not survival.
  if (supply.wood === 0 && !(state.wood > 0)) return 'wood';
  return null;
}

// What the camp needs this day, translated into crews. Food dominates: on the
// sixth day the Sabbath table is set from a double gather; on the Sabbath no
// manna falls at all.
// Camp duty represents rest, care, teaching and maintaining order. The
// minimum scales with the workforce, not the number of rendered people.
function campCareRequirement(snapshot=state){
  if(snapshot.trial||campTravelDay(snapshot)||musterDayInfo(snapshot).sabbath)return 0;
  return Math.ceil(TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0)/4);
}
function normalizeCampCare(raw,day){
  const lastDay=Number.isInteger(raw?.lastDay)&&raw.lastDay>=0&&raw.lastDay<=day?raw.lastDay:0;
  return {lastDay,streak:lastDay?Math.max(0,Math.min(lastDay,Math.floor(Number(raw?.streak)||0))):0,
    judgement:!!lastDay&&raw?.judgement===true,healthLost:lastDay?Math.max(0,Math.min(100,Number(raw?.healthLost)||0)):0};
}
function musterNeeds(){
  const { sabbath, sixth } = musterDayInfo();
  const quota = dailyGatherFoodTarget(),travelling=campTravelDay();
  const totals = laborTotals();
  const yields = laborYields(totals);
  const needs = [];
  const contributions = campMaterialPlan();
  const foodShort = Math.max(0, Math.ceil(quota - state.manna - contributions.manna - Math.min(dailyMealQuota(),contributions.householdManna)));
  // Match laborYields' rounding so the assignment adds only the crews needed.
  const needed = (target, divisor, multiplier, assigned) =>
    Math.max(0, Math.ceil((Math.ceil(target) - .5)*divisor/multiplier) - assigned);
  // The crew count must use the same rounded, blessing-adjusted yield as dusk.
  const mannaCap = TRIBES.reduce((sum,tribe) => sum + (canAssignRole(tribe.name,'manna') ? tribeCrewCap(tribe.name) : 0),0);
  let mannaCrews = 0;
  const delivered = state.crewHarvest?.day === state.day && !state.trial;
  if (foodShort > 0 && !sabbath && !delivered && !travelling){
    const limit=mannaEnabled()?mannaCap:Math.min(mannaCap,provisionsForageLimit()*provisionsForageCrewCost());
    while (totals.manna + mannaCrews < limit && state.manna + foodCrewHarvest(totals.manna + mannaCrews) < quota) mannaCrews++;
  }
  const foodNote = t('{assigned} manna crews · {gathered} expected + {stored} stored = {total}/{target} manna by dusk', {
    assigned:totals.manna, gathered:contributions.manna + contributions.householdManna, stored:state.manna,
    total:state.manna + contributions.manna + contributions.householdManna, target:quota
  });
  needs.push({
    id:'manna', label: sabbath ? t('Sabbath') : (sixth ? t('Sabbath table ×2') : t('Food')),
    text: foodShort > 0 ? (sixth?t('{n} manna short of the two-day supply',{n:foodShort}):foodSentence('{n} manna short of tonight’s table','{n} provisions short of tonight’s table', { n: foodShort }))
      : t('the table is set'),
    note: travelling ? t('Travelling — no collection') : !mannaEnabled() ? t('Foraging needs {c} crews per ration, up to {n} rations today. More food means fewer crews for other duties.',{c:provisionsForageCrewCost(),n:provisionsForageLimit()})+(Number.isFinite(availableCampResource('food'))?' · '+t('Forage remaining here: {n} rations.',{n:availableCampResource('food')}):'')
      : sabbath ? (foodShort > 0 ? foodNote+' · ' : '')+t('no manna falls today')
      : (foodShort > 0 ? foodNote+' · ' : '')+t('Manna is renewed each gathering day; assign crews to collect it.'),
    crews: mannaCrews,
    met: foodShort === 0 && (mannaEnabled()||availableCampResource('food')!==0),
    urgent: foodShort > 0,
    relocate:!mannaEnabled()&&availableCampResource('food')===0
  });
  const waterTarget = dailyWaterNeed() - state.campWater;
  const source = availableCampResource('water');
  const dry = source === 0;
  const waterShort = Math.max(0, Math.ceil(dailyWaterNeed() - Math.min(100,state.campWater + contributions.water) - contributions.householdWater));
  needs.push({
    id:'water', label:t('Water'),
    text: waterShort > 0 ? t('{n} water short', { n: waterShort }) : dry ? t('Water source exhausted') : t('enough water for today'),
    note: Number.isFinite(source) ? t('{n} water remaining at this site',{n:source}) + (dry ? ' · '+t('Choose fresh ground or ask God for water.') : '') : '',
    crews: waterShort > 0 && !dry && !delivered && !travelling ? needed(Math.min(waterTarget,source), 1, 1, totals.water) : 0,
    met: waterShort === 0 && !dry,
    urgent: waterShort > 0,
    dry, relocate: dry
  });
  for (const material of BUILD_MATERIALS){
    const stock = state[material] || 0;
    const target = Math.max(...CAMP_BUILDINGS.map(kind => costOf(kind)[material]), nextDefenseMaterialNeed(material));
    const projected = stock + contributions[material];
    const short = Math.max(0, target - projected);
    const uncommitted = yields[material] - contributions[material];
    const remaining = availableCampResource(material);
    const depleted = remaining === 0;
    const relocate = material === 'wood' && campRelocationReason() === 'wood';
    const crews = Math.max(0, Math.min(short - uncommitted, remaining - yields[material]));
    needs.push({
      id:material, label:material === 'wood' ? t('Wood') : t('Stone'),
      text:t(material==='stone' ? '{stock} gathered in camp · {proj} after collection{short}' : '{stock} in store · {proj} by dusk{short}', { stock, proj: projected, short: short ? t(' · {n} short of {target}', { n: short, target }) : '' }),
      note: (Number.isFinite(remaining) ? t(material==='stone'?'{n} uncollected stone at this site':'{n} remaining at this site',{n:remaining}) : '') +
        (short ? ' · '+(uncommitted ? t('{target} to build · review tribal contributions', { target }) : t('{target} needed to build', { target })) : '') +
        (material === 'stone' ? ' · '+t('Stone is for defense upgrades and repairs. Holding spare stone is optional.') : '') +
        (depleted && material === 'stone' ? ' · '+t('No local stone. This limits construction, not the camp’s ability to stay.') : '') +
        (relocate ? ' · '+t('Wood supplies are exhausted. Moving is optional if more wood is needed.') : ''),
      crews:delivered||travelling ? 0 : crews, met:short === 0, urgent:false, depleted, relocate, optionalRelocate:material==='wood'&&depleted&&short>0&&!campTravelPending(), target, short
    });
  }
  const raidRecent = (state.raidLog || []).some(r => state.day - (r.day || 0) <= 10);
  needs.push({
    id:'watch', label:t('Watch'),
    text: raidRecent ? (yields.watch >= 2 ? t('watch crews assigned') : t('recent raids call for more guards')) : t('no recent raids'),
    crews: raidRecent ? Math.max(0, 2-yields.watch) : 0,
    met: !raidRecent || yields.watch >= 2,
    urgent: raidRecent
  });
  const storeT = state.defenseStore?.tower || 0, storeS = state.defenseStore?.sentry || 0;
  const storedDefenses = storeT + storeS;
  const storePlan=musterStoredDefensePlan();
  const readyNow = defenseBuildAvailability(state);
  const readyAfter = defenseBuildAvailability({wood:(state.wood||0)+contributions.wood,stone:(state.stone||0)+contributions.stone},typeof projectedWatchDuty==='function'?projectedWatchDuty():state.watchDuty);
  const names = list => list.map(k=>t(BUILD_LABELS[k])).join(' · ');
  needs.push({
    id:'defend', label:t('Camp defenses'),
    text: storedDefenses ? t('{t} and {s} in storage. Set them out from Defend after the muster.', { t: t('{n} watchtowers', { n: storeT }), s: t('{n} sentry posts', { n: storeS }) })
      : readyNow.length ? t('Gathered materials ready: {list}',{list:names(readyNow)})
      : readyAfter.length ? t('Ready after crew delivery: {list}',{list:names(readyAfter)})
      : t('Gather wood and stone for camp defenses.'),
    note: t('Use Defend to select a tool, then place it on the scene. New structures spend materials only when placed; stored defenses are already paid for.')+
      (storePlan.watchShort?' '+t('Assign {n} more Watch crews to redeploy all stored sentry posts.',{n:storePlan.watchShort}):''),
    place: storedDefenses?storePlan.ready>0:readyAfter.length>0, stored:storedDefenses,watchShort:storePlan.watchShort, crews: 0,
    met: !storedDefenses,
    urgent: !!storedDefenses
  });
  const avgUnrest = TRIBES.reduce((s,t) => s + Math.round(state.tribeStats?.[t.name]?.unrest || 0), 0) / TRIBES.length;
  const careTarget=campCareRequirement(typeof musterAssignmentSnapshot==='function'?musterAssignmentSnapshot():state);
  const campCrews = Math.max(careTarget,avgUnrest >= 35 ? Math.ceil(avgUnrest/18) : 0);
  needs.push({
    id:'camp', label:t('Order'),
    text: totals.camp<careTarget?t('{n} more Camp crews needed',{n:careTarget-totals.camp}):avgUnrest >= 35 ? (totals.camp >= campCrews ? t('camp crews assigned') : t('{n}% unrest in camp', { n: Math.round(avgUnrest) })) : t('the camp is calm'),
    note:careTarget?t('{assigned}/{target} Camp crews · prolonged neglect can lead to unrest, loss of faith and a simulated plague.',{assigned:totals.camp,target:careTarget}):'',
    crews: Math.max(0, campCrews-totals.camp),
    met: totals.camp >= campCrews,
    urgent: avgUnrest >= 35 || (totals.camp<careTarget&&(state.campCare?.streak||0)>=2)
  });
  return needs;
}

function emptyTribeRoles(){
  const out = {};
  for (const t of TRIBES) out[t.name] = { manna:0, water:0, wood:0, stone:0, camp:0, watch:0 };
  return out;
}

function seedTribeRoles(){
  return emptyTribeRoles();
}

function normalizeTribeRoles(roles){
  if (!roles || typeof roles !== 'object' || !Object.keys(roles).length) return seedTribeRoles();
  const out = emptyTribeRoles();
  for (const t of TRIBES){
    const src = roles[t.name] || {};
    const cap = tribeCrewCap(t.name);
    let used = 0;
    for (const role of LABOR_ROLES){
      if (!canAssignRole(t.name, role.id)){ out[t.name][role.id] = 0; continue; }
      const n = Math.max(0, Math.min(cap - used, Math.floor(Number(src[role.id]) || 0)));
      out[t.name][role.id] = n;
      used += n;
    }
    if (!used) out[t.name].camp = Math.min(cap, 1);
  }
  return out;
}

function roleAllocationTotal(alloc){
  return LABOR_ROLES.reduce((sum, role) => sum + (Number(alloc?.[role.id]) || 0), 0);
}

function roleSummaryForTribe(name){
  const alloc = state.tribeRoles?.[name] || {};
  const parts = LABOR_ROLES.filter(role => (alloc[role.id] || 0) > 0)
    .map(role => `${t(role.short)} ${alloc[role.id]}`);
  return parts.length ? parts.join(' · ') : t('No crews assigned');
}

function laborTotals(roles = state.tribeRoles || {}){
  const out = { manna:0, water:0, wood:0, stone:0, camp:0, watch:0 };
  for (const t of TRIBES){
    const alloc = roles[t.name] || {};
    for (const role of LABOR_ROLES) out[role.id] += Number(alloc[role.id]) || 0;
  }
  return out;
}

// The current site has a finite usable supply; it is persisted independently
// of decorative terrain regeneration. Trial scenarios retain their manual rules.
function localCampSupply(){
  if (state.trial || typeof waterNearCamp !== 'function') return null;
  if (!state.campSupply){
    const near = n => Math.hypot(n.x-CAMP.x,n.y-CAMP.y) <= 18;
    state.campSupply = {
      water:waterNearCamp(CAMP) ? Math.max(24,dailyWaterNeed()*8) : 0,
      food:18,
      wood:woodNodes.filter(near).reduce((sum,n)=>sum+Math.max(0,n.wood),0),
      stone:rockNodes.filter(near).reduce((sum,n)=>sum+Math.max(0,n.stone),0),
      prayed:false
    };
    // The halt's own scene (examples/locations/<id>.json) tops the ground up:
    // a rated oasis adds water, wooded ground wood, rocky ground stone.
    const q = state.haltScene?.qualities;
    if (q){
      if (q.water) state.campSupply.water += q.water*8;
      if (q.wood) state.campSupply.wood += q.wood*10;
      if (q.stone) state.campSupply.stone += q.stone*6;
    }
  }
  if(!Number.isFinite(state.campSupply.food))state.campSupply.food=18;
  return state.campSupply;
}
/* The halt of the Numbers 33 march nearest the camp's tents, within r cells. */
function haltNearCamp(r = 12){
  const halts = (window.MANNA_ROUTE && MANNA_ROUTE.halts) || [];
  if (!halts.length) return null;
  const ax = CAMP.x + windowGX*GSIZE, ay = CAMP.y + windowGZ*GSIZE;
  let best = null, bd = 1e9;
  for (const h of halts){
    if (!state.trial && h.order<=4) continue; // Opening cities/crossing are prologue only
    if (!haltChronologyAllows(h)) continue;
    const d = Math.hypot(h.ax-ax, h.ay-ay);
    if (d < bd){ bd = d; best = h; }
  }
  return bd <= r ? best : null;
}
function availableCampResource(kind){
  const supply = localCampSupply();
  return supply&&Number.isFinite(supply[kind]) ? supply[kind] : Infinity;
}
function mannaCrewHarvest(crews,snapshot=state){
  if (!mannaEnabled(snapshot)||campTravelDay(snapshot)) return 0;
  const { sabbath, sixth } = musterDayInfo(snapshot);
  // A crew provides one unit at normal yield; Sabbath rules and court modifiers remain.
  const base = sabbath ? 0 : Math.round(crews * (sixth ? 2 : 1));
  return base ? Math.max(1,Math.round(base * (state.harvestMod || 1))) : 0;
}

// Scarce ordinary food is a gameplay abstraction, not manna. The same
// per-day receipt bounds it across relocation, reload and revising plans.
function provisionsForageLimit(snapshot=state){
  return mannaEnabled(snapshot)||campTravelDay(snapshot)?0:Math.min(snapshot.day<=3?5:4,availableCampResource("food"));
}
function provisionsForageCrewCost(snapshot=state){return snapshot.day<=3?3:5;}
function foodCrewHarvest(crews,snapshot=state){
  return mannaEnabled(snapshot)?mannaCrewHarvest(crews,snapshot):Math.min(provisionsForageLimit(snapshot),Math.max(0,Math.floor((crews||0)/provisionsForageCrewCost(snapshot))));
}
function laborYields(totals = laborTotals(),snapshot=state){
  const travelling=campTravelDay(snapshot);
  return {
    manna:foodCrewHarvest(totals.manna,snapshot),
    water: travelling?0:Math.min(availableCampResource("water"),Math.round(totals.water)),
    wood: travelling?0:Math.min(availableCampResource("wood"),totals.wood || 0),
    stone: travelling?0:Math.min(availableCampResource("stone"),totals.stone || 0),
    faith: Math.min(3, totals.camp / 8),
    watch: totals.watch
  };
}

function totalPopulation(){
  return Object.values(state.tribeStats || {}).reduce((sum, t) => sum + (t.population || 0), 0);
}
// Compare losses with supplies available over the turn, not unlike units
// added together. Unknown legacy baselines use the weekly resolver fallback.
function weeklyRaidLossShare(tracking){
  function share(loss, available){
    if (!(loss > 0)) return 0;
    return Number.isFinite(available) && available > 0 ? Math.min(1, loss / available) : 0.1;
  }
  const food = Number.isFinite(tracking.manna) ? tracking.manna + (tracking.mannaGathered || 0) : NaN;
  return Math.max(share(tracking.stolen, tracking.raidFoodBase ? Math.max(food || 0, tracking.raidFoodBase) : food),
    share(tracking.flocksLost, tracking.raidFlockBase ? Math.max(tracking.livestock || 0, tracking.raidFlockBase) : tracking.livestock));
}

function tribeGrowthRates(tribe, row, healthy, struggling){
  if (struggling) return { population:-.003, livestock:-.03 };
  if (tribeGrowthStrained(row)) return { population:0, livestock:0 };
  const planned = structures.filter(st => !st.tribalAuto && st.tribe === tribe.name);
  const tents = (row.familyProjects?.tent || 0) + planned.filter(st => st.kind === 'tent').length;
  const pens = (row.familyProjects?.pen || 0) + planned.filter(st => st.kind === 'pen').length;
  const goodwill = Math.max(0, Math.min(10, row.goodwill || 0));
  // Pens raise the supportable flock-to-population ratio; births taper as
  // the herd approaches it. Existing (including imported) flocks stay intact.
  const capacity = Math.max(8, row.population * (.015 + Math.min(6, pens) * .003));
  const headroom = Math.max(0, 1 - row.livestock / capacity);
  return {
    population:(healthy ? .0015 : .0004) + Math.min(.0005, tents * .0001) + goodwill * .00004,
    livestock:((healthy ? .02 : .005) + Math.min(.006, pens * .001) + goodwill * .0002) * headroom
  };
}

function beginMonthTracking(){
  state.monthTracking = {
    population: totalPopulation(),
    livestock: totalLivestock(),
    faith: state.faith,
    health: state.health,
    manna: state.manna,
    campWater: state.campWater,
    stations: (state.trial ? state.stationIndex : journeyReachedCount()),
    mannaGathered: 0,
    waterDrawn: 0,
    woodGathered: 0,
    stoneGathered: 0,
    migrations: 0,
    battles: 0, battlesWon: 0, battlesLost: 0, spoils: 0,
    raids: 0,
    raidersDefeated: 0,
    stolen: 0,
    attacks: 0,
    defenseWins: 0,
    defenseLosses: 0,
    flocksLost: 0,
    daysFed: 0,
    daysShort: 0,
    tribeRebellions: 0,
    gateGood: 0,
    gatePoor: 0,
    fatigued: []
  };
}
function beginYearTracking(){
  state.yearTracking = {
    mannaGathered: 0,
    waterDrawn: 0,
    woodGathered: 0,
    raids: 0,
    raidersDefeated: 0,
    stolen: 0,
    flocksLost: 0,
    stations: 0,
    monthsFed: 0,
    months: 0,
    tribeRebellions: 0
  };
}

function totalLivestock(){
  return Object.values(state.tribeStats || {}).reduce((sum, t) => sum + (t.livestock || 0), 0);
}

const TRAITS = {
  greedy:   { label:'Greedy',   color:'#e0a24a' },
  lazy:     { label:'Lazy',     color:'#8fb0c0' },
  murmurer: { label:'Murmurer', color:'#e0584c' },
  faithful: { label:'Devout',   color:'#7fc4e8' },
  ordinary: { label:'Ordinary', color:'#d8c9a8' }
};

function pickTribe(){
  const total = TRIBES.reduce((sum, t) => sum + t.population, 0);
  let r = rnd() * total;
  for (const t of TRIBES){ r -= t.population; if (r <= 0) return t.name; }
  return TRIBES[0].name;
}

const BUILD_COSTS = { tent:{ wood:5, wool:2 }, pen:{ wood:4 }, granary:{ wood:6 }, sentry:{}, tower:{ wood:6 }, fell:{ wood:0, stone:0 }, rock:{ wood:0, stone:0 } };
const BUILD_LABELS = { tent:'Tent', pen:'Flock pen', granary:'Grain store', sentry:'Sentry post', tower:'Watchtower', fell:'Fell tree', rock:'Collect rocks' };
const CAMP_RADIUS = 11;
function campPopulationRatio(){
  if(typeof state==='undefined'||state.trial||!state.tribeStats)return 1;
  const initial=TRIBES.reduce((n,tr)=>n+tr.population,0);
  const now=TRIBES.reduce((n,tr)=>n+(Number(state.tribeStats[tr.name]?.population)||0),0);
  return Math.max(1,now/Math.max(1,initial));
}
function campRaidPerimeter(){return Math.min(19,Math.round(8*Math.sqrt(campPopulationRatio())));}


/* Tribal quarters: where each tribe pitches its tents around the Tabernacle,
   following Numbers 2 — Judah's host east, Reuben's south, Ephraim/Joseph's
   west, Dan's north, and Levi in the midst, around the sanctuary. */
const QUARTER_DIRS = { South:[0,1], East:[1,0], North:[0,-1], West:[-1,0], 'Around the tabernacle':[0,0] };
const TABERNACLE_RADIUS = 3.0;   // the sanctuary court is sacred ground — no building

/* The foes Israel meets as the camp moves through the wilderness. Each has a
   scripture anchor, a strength that scales raid pressure, the number of
   fighting men needed to face it in open battle, and the spoils of victory. */
const FOES = {
  amalek: { id:'amalek', name:'the Amalekites', scripture:'Exodus 17:8-13', strength:0.9, required:5000,
    text:'Amalek attacked Israel at Rephidim. Joshua led the Israelites in battle while Moses stood on the hill with the staff of God. Aaron and Hur helped hold up his hands until the battle was won.',
    spoils:{ faith:6, score:220, livestock:6, silver:10 }, raiders:{ count:3, hp:130 } },
  'hormah-first': { id:'hormah-first', name:'the Amalekites and Canaanites at Hormah', scripture:'Numbers 14:39-45', strength:0.9, required:5000,
    text:'After the people refused to enter Canaan, some Israelites tried to enter without the Lord’s approval. They were defeated and driven back to Hormah. The optional game encounter does not change the biblical outcome.',
    spoils:{ faith:6, score:220, livestock:6, silver:10 }, raiders:{ count:3, hp:130 } },
  sihon: { id:'sihon', name:'Sihon king of the Amorites', scripture:'Numbers 21:21-31', strength:1.25, required:9000,
    text:'Israel asked permission to pass through the land of Sihon. He refused and went to Jahaz to fight Israel. Israel defeated him and took possession of his territory.',
    spoils:{ faith:8, score:420, livestock:18, silver:60 }, raiders:{ count:4, hp:160 } },
  og: { id:'og', name:'Og king of Bashan', scripture:'Numbers 21:33-35', strength:1.5, required:9000,
    text:'Og, king of Bashan, went to battle against Israel at Edrei. The Lord reassured Moses that Israel would defeat him, and Israel took possession of his land.',
    spoils:{ faith:9, score:520, livestock:22, silver:85 }, raiders:{ count:5, hp:190 } },
  midian: { id:'midian', name:'the Midianites', scripture:'Numbers 31:1-12', strength:1.15, required:12000,
    text:'The Lord instructed Moses to act against Midian. Israel sent men from the tribes, accompanied by Phinehas, who carried sacred articles and trumpets. Numbers records the conflict and its aftermath.',
    spoils:{ faith:10, score:850, livestock:60, silver:130 }, raiders:{ count:5, hp:170 } },
  arad: { id:'arad', name:'the Canaanite king of Arad', scripture:'Numbers 21:1-3', strength:1.05, required:7000,
    text:'The Canaanite king of Arad attacked Israel and took some prisoners. Israel made a vow to the Lord, and the Lord granted them victory. The place was named Hormah, meaning destruction.' ,
    spoils:{ faith:7, score:360, livestock:14, silver:45 }, raiders:{ count:4, hp:150 } }
};

const PRACTICE_RAIDER_SITES = ['Outpost', 'Supply Camp'];
function practiceRaiderId(station, index){
  return `practice-${station.id}-${index + 1}`;
}
for (const station of STATIONS){
  if(station.prologue)continue;
  PRACTICE_RAIDER_SITES.forEach((site,index) => {
    const id = practiceRaiderId(station, index);
    FOES[id] = {
      id, name:`${station.name} · Raider ${site}`, stationName:station.name, siteName:site, scripture:'Practice encounter', practice:true,
      strength:.35, required:1200 + index*400,
      text:'A small hostile raider camp lies off the trail. Use this encounter to try inquiry, muster and the assault.',
      spoils:{faith:0, score:15, livestock:1, silver:2}
    };
  });
}

const TUNE = {
  walk: 3.2, sprint: 1.5,
  hunger: 0.30, hungerMove: 0.10,
  hydration: 0.36, hydrationDay: 0.10,
  staminaDrain: 24, staminaRegen: 16,
  warmthNight: 1.35, warmthGain: 38, warmthDay: 0.55,
  fireRadius: 3.6,
  healthStarve: 3.0, healthThirst: 3.4, healthCold: 2.4,
  faithCritical: 0.55,
  pickupRadius: 0.9,
  stationRadius: 3.1
};

const SFX = {
  pickup:'assets/audio/sfx/original/pickup.wav',
  water:'assets/audio/sfx/original/water.wav',
  click:'assets/audio/sfx/original/click.wav',
  coins:'assets/audio/sfx/original/coins.wav',
  hurt:'assets/audio/sfx/original/hurt.wav',
  day:'assets/audio/sfx/original/day_end.wav',
  over:'assets/audio/sfx/original/game_over.wav'
};

const $ = id => document.getElementById(id);
const clamp = (v,a,b) => v < a ? a : v > b ? b : v;
const lerp = (a,b,t) => a + (b-a)*t;
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const hash = (x,y) => { const h = Math.sin(x*127.1 + y*311.7) * 43758.5453; return h - Math.floor(h); };

/* Inline Scripture reader. Actual public-domain Bible API text is mirrored
   locally for the six books used by MANNA, so the game works without a
   third-party connection. No API key, pop-up, or silent English substitution. */
const SCRIPTURE_TEXT_CACHE=new Map();
const SCRIPTURE_BOOKS={Genesis:'GEN',Exodus:'EXO',Leviticus:'LEV',Numbers:'NUM',Deuteronomy:'DEU',Joshua:'JOS'};
const SCRIPTURE_EDITION={en:'eng_kjv',es:'spa_r09',he:'hbo_wlc',ar:'arb_vdv',web:'eng_webpb',asv:'eng_asv'};
const SCRIPTURE_VERSION_KEY='manna-scripture-version-v1';
const SCRIPTURE_ONLINE={niv:'NIV',nivuk:'NIVUK'};
const SCRIPTURE_OPTIONS={auto:'Match game language',en:'King James Version (KJV)',web:'World English Bible (WEB, British)',asv:'American Standard Version (ASV)',niv:'New International Version (NIV) · online',nivuk:'New International Version (NIV UK) · online',es:'Reina-Valera 1909 (RVA)',he:'Westminster Leningrad Codex (Hebrew)',ar:'Van Dyck (Arabic)'};
let scriptureVersion='auto';
try{const saved=localStorage.getItem(SCRIPTURE_VERSION_KEY);if(Object.hasOwn(SCRIPTURE_OPTIONS,saved))scriptureVersion=saved;}catch{}
function effectiveScriptureVersion(locale){
  if(scriptureVersion!=='auto')return scriptureVersion;
  return ['en','es','he','ar'].includes(locale)?locale:'en';
}
function scriptureSourceUrl(reference,locale){
  const version=effectiveScriptureVersion(locale);
  if(version==='he')return 'https://www.sefaria.org/'+encodeURIComponent(reference.replace(' ','.').replaceAll(':','.'))+'?lang=he';
  if(version==='web'){
    const range=parseScriptureReference(reference);
    if(range)return 'https://ebible.org/engwebpb/'+range.book+String(range.chapter).padStart(2,'0')+'.htm#V'+range.first;
  }
  const bibleGatewayVersion=SCRIPTURE_ONLINE[version]||({es:'RVA',ar:'AVD',asv:'ASV',web:'WEB'}[version]||'KJV');
  return 'https://www.biblegateway.com/passage/?search='+encodeURIComponent(reference)+'&version='+bibleGatewayVersion;
}
function setScriptureVersion(version){
  if(!Object.hasOwn(SCRIPTURE_OPTIONS,version))return false;
  scriptureVersion=version;
  try{localStorage.setItem(SCRIPTURE_VERSION_KEY,version);}catch{}
  if(typeof document!=='undefined'){
    const select=document.getElementById('setBibleVersion');if(select)select.value=version;
    // An open passage must never retain text from the former edition.
    for(const a of document.querySelectorAll('a[data-scripture]')){
      a.href=scriptureSourceUrl(a.dataset.scripture,a.dataset.scriptureLocale||'en');
      if(a.nextElementSibling?.classList.contains('scripture-inline')){a.nextElementSibling.remove();a.setAttribute('aria-expanded','false');}
    }
  }
  return true;
}
function parseScriptureReference(reference){
 const m=String(reference).trim().match(/^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua)\s+(\d+)(?::(\d+))?(?:[-–](\d+)(?::(\d+))?)?$/);
 if(!m)return null;
 const chapter=Number(m[2]),first=m[3]?Number(m[3]):1;
 const lastChapter=m[5]?Number(m[4]):m[3]?chapter:m[4]?Number(m[4]):chapter;
 const lastVerse=m[5]?Number(m[5]):m[3]?Number(m[4]||m[3]):Infinity;
 if(chapter<1||first<1||lastChapter<chapter||lastVerse<1||lastChapter===chapter&&lastVerse<first)return null;
 return {book:SCRIPTURE_BOOKS[m[1]],chapter,first,lastChapter,lastVerse};
}
async function scriptureCorpus(locale){
 const lang=Object.hasOwn(SCRIPTURE_EDITION,locale)?locale:'en';
 if(!SCRIPTURE_TEXT_CACHE.has(lang)){
  const pending=fetch('assets/scripture/'+lang+'.json').then(async r=>{if(!r.ok)throw Error('Scripture HTTP '+r.status);const d=await r.json();if(d.edition!==SCRIPTURE_EDITION[lang]||!d.books)throw Error('Unexpected edition');return d;});
  SCRIPTURE_TEXT_CACHE.set(lang,pending);
  pending.catch(()=>SCRIPTURE_TEXT_CACHE.delete(lang));
 }
 return SCRIPTURE_TEXT_CACHE.get(lang);
}
function scriptureFromCorpus(corpus,reference){
 const range=parseScriptureReference(reference);
 if(!range||!corpus.books[range.book])throw Error('Unknown passage');
 const book=corpus.books[range.book],rows=[],seen=new Set();
 for(let ch=range.chapter;ch<=range.lastChapter;ch++){
  const verses=book[String(ch)];if(!Array.isArray(verses))throw Error('Missing chapter');
  const start=ch===range.chapter?range.first:1,end=ch===range.lastChapter?range.lastVerse:Infinity;
  const found=verses.filter(([v])=>v>=start&&v<=end);
  if(!found.length||found[0][0]!==start||(Number.isFinite(end)&&found.at(-1)[0]!==end))throw Error('Missing verses');
  for(const [,texts] of found)for(const [label,text] of texts){if(!seen.has(label)){seen.add(label);rows.push({label,text});}}
 }
 return {title:corpus.title,source:corpus.source,rows};
}
async function fetchScriptureText(reference,locale){
 const version=effectiveScriptureVersion(locale);
 if(!Object.hasOwn(SCRIPTURE_EDITION,version))throw Error('Online edition is not bundled');
 const corpus=await scriptureCorpus(version);
 return scriptureFromCorpus(corpus,reference);
}
function scriptureToggle(a){
 const existing=a.nextElementSibling;
 if(existing?.classList.contains('scripture-inline')){existing.remove();a.setAttribute('aria-expanded','false');return;}
 const reference=a.dataset.scripture,locale=a.dataset.scriptureLocale||'en';
 const version=effectiveScriptureVersion(locale);
 const box=document.createElement('div');box.className='scripture-inline';
 box.dir=['he','ar'].includes(version)?'rtl':'ltr';box.lang=({he:'he',ar:'ar',es:'es'}[version]||'en');box.setAttribute('aria-live','polite');
 a.href=scriptureSourceUrl(reference,locale);
 if(Object.hasOwn(SCRIPTURE_ONLINE,version)){
   const title=document.createElement('div');title.className='scripture-inline-note';title.textContent=t(SCRIPTURE_OPTIONS[version]);box.append(title);
   const note=document.createElement('p');note.textContent=t('This edition is available on Bible Gateway. Internet access is required.');box.append(note);
   const link=document.createElement('a');link.href=a.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=t('Read on Bible Gateway');box.append(link);
   box.dir=document.documentElement.dir||'ltr';box.lang=locale;
   a.setAttribute('aria-expanded','true');a.after(box);return;
 }
 box.textContent=t('Loading the passage…');a.setAttribute('aria-expanded','true');a.after(box);
 fetchScriptureText(reference,locale).then(result=>{
  if(!box.isConnected)return;
  box.replaceChildren();
  const title=document.createElement('div');title.className='scripture-inline-note';title.textContent=result.title;box.append(title);
  const list=document.createElement('div');list.className='scripture-verses';box.append(list);
  const more=document.createElement('button');more.type='button';more.className='scripture-more ghost';
  let shown=0;
  const render=()=>{
   for(const v of result.rows.slice(shown,shown+40)){
    const p=document.createElement('p'),number=document.createElement('bdi');number.className='scripture-verse-number';number.dir='ltr';number.textContent=v.label;
    p.append(number,document.createTextNode(' '+v.text));list.append(p);
   }
   shown=Math.min(shown+40,result.rows.length);
   more.hidden=shown>=result.rows.length;more.textContent=t('Show more verses')+' ('+shown+'/'+result.rows.length+')';
  };
  more.addEventListener('click',render);box.append(more);render();
  const note=document.createElement('div');note.className='scripture-inline-note';note.textContent='Free Use Bible API';box.append(note);
 }).catch(()=>{
  if(!box.isConnected)return;
  box.textContent=t('The passage is temporarily unavailable.');
  const retry=document.createElement('button');retry.type='button';retry.className='ghost';retry.textContent=t('Retry');retry.addEventListener('click',()=>{box.remove();scriptureToggle(a);});box.append(retry);
  const link=document.createElement('a');link.href=a.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=t('Open source website');box.append(link);
 });
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
 const selector=document.getElementById('setBibleVersion');
 if(selector){
   selector.value=scriptureVersion;
   selector.addEventListener('change',()=>setScriptureVersion(selector.value));
 }
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('click', e => {
  const a = e.target.closest('a[data-scripture]');
  if (!a || !a.href) return;
  e.preventDefault();
  scriptureToggle(a);
});

