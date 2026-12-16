(function(root){'use strict';
const shapes={
blade:'<path d="M12 51 40 13 55 6 51 22 23 48Z" fill="#bacbd0"/><path d="m15 36 16 13-5 6-16-13z" fill="#ad8749"/><path d="m14 43 8 7-9 12-8-7z" fill="#49382a"/>',
spear:'<path d="M9 58 44 14" stroke="#94714d" stroke-width="6"/><path d="m39 20 8-16 10 2-4 17-10 6z" fill="#c1d1d5"/>',
axe:'<path d="M16 59 43 10" stroke="#94714d" stroke-width="7"/><path d="M35 9Q49 2 59 14L48 32 31 23z" fill="#aabdc2"/>',
club:'<path d="m12 57 9-12 20-34q7-8 14 0l-3 12-22 28-9 11z" fill="#94714d"/><path d="m12 57 9 5 9-11-9-6z" fill="#39433e"/>',
bow:'<path d="M16 5Q58 30 16 59" fill="none" stroke="#bd965e" stroke-width="6"/><path d="M16 5 16 59M8 32h48" stroke="#c5cfcb" stroke-width="2"/><path d="m54 26 7 6-7 6z" fill="#e1ddd0"/>',
crossbow:'<path d="M32 58V12" stroke="#97714f" stroke-width="10"/><path d="M7 11Q32 35 57 11" fill="none" stroke="#b0c3c9" stroke-width="5"/><path d="m7 11 25 20 25-20M32 35V3" stroke="#d7d8ca" stroke-width="2"/>',
staff:'<path d="M14 60 43 13" stroke="#87603f" stroke-width="6"/><path d="m37 14 7-11 11 10-6 14-12-2z" fill="#85c6dc" stroke="#cbeef5" stroke-width="2"/>',
water:'<path d="M26 8h12v12l9 8v25q0 5-5 5H22q-5 0-5-5V28l9-8z" fill="#7ca9bb"/><path d="M24 8h16v8H24z" fill="#c8d2d1"/><path d="M19 34h26v19H19z" fill="#3d719c"/>',
food:'<path d="M11 34q2-18 22-18t20 18l-3 17H14z" fill="#c28e52"/><path d="M22 21l-5 14m17-16-5 16m17-12-5 12" stroke="#f6d49a" stroke-width="3"/>',
ration:'<rect x="13" y="9" width="38" height="46" rx="4" fill="#8d9164"/><path d="M15 17h34v5H15zm0 28h34v5H15z" fill="#b8b996"/><path d="M23 29h18v10H23z" fill="#d1cbb0"/>',
medical:'<rect x="10" y="17" width="44" height="35" rx="5" fill="#c3cac1"/><path d="M24 17v-7h16v7" fill="none" stroke="#b8c3c2" stroke-width="4"/><path d="M28 23h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#a84440"/>',
bandage:'<rect x="10" y="25" width="44" height="15" rx="7" transform="rotate(-34 32 32)" fill="#e2d9bb"/><rect x="24" y="25" width="16" height="15" rx="2" transform="rotate(-34 32 32)" fill="#bb9a7b"/>',
potion:'<path d="M26 9h12v15l13 21q4 13-19 13T13 45l13-21z" fill="#9ec5cb"/><path d="M18 43q14-8 28 0l4 7q0 7-18 7t-18-7z" fill="#9f5d92"/><path d="M25 8h14v8H25z" fill="#9e7750"/>',
wood:'<path d="m9 17 43 15-4 12L5 29zm6 18 40 13-4 12-40-13z" fill="#92704e"/><ellipse cx="50" cy="38" rx="7" ry="6" fill="#c4a473"/><ellipse cx="52" cy="54" rx="6" ry="5" fill="#c4a473"/>',
stone:'<path d="M6 45 15 20 35 12 55 27 59 48 36 57 14 55z" fill="#839090"/><path d="m15 20 20-8 9 18-22 5z" fill="#afbbb8"/><path d="m22 35 22-5 15 18-23 9z" fill="#657274"/>',
cloth:'<path d="M10 17 45 10 56 47 19 56z" fill="#d1b990"/><path d="m15 28 34-7m-31 18 34-7m-31 18 34-7" stroke="#9f8a6c" stroke-width="2"/>',
iron:'<path d="M8 24 43 14 57 22 22 34zM8 24v14l14 10V34zM22 34l35-12v14L22 48z" fill="#8d9eaa"/><path d="m8 24 35-10 14 8-35 12z" fill="#bdcdd2"/>',
crystal:'<path d="m32 5 17 20-9 33H24L15 25z" fill="#7fb3d9"/><path d="m32 5 5 23-13 30-9-33z" fill="#c5eaf6"/><path d="m37 28 12-3-9 33H24z" fill="#586ba2"/>',
herb:'<path d="M30 57 34 9" stroke="#92a765" stroke-width="3"/><path d="M33 19Q8 6 10 29l22 7M34 34Q59 11 55 38L33 49" fill="#82a65f"/>',
fish:'<path d="M10 32Q29 10 47 32 29 54 10 32L3 20v24z" fill="#94b9c7"/><circle cx="40" cy="29" r="2" fill="#293b41"/>',
pack:'<rect x="14" y="13" width="36" height="43" rx="9" fill="#7f8962"/><path d="M24 13V7h16v6" fill="none" stroke="#b5b99a" stroke-width="4"/><rect x="21" y="34" width="22" height="15" rx="4" fill="#a2a782"/><path d="M19 20h26" stroke="#474f42" stroke-width="3"/>',
armor:'<path d="m15 10 11-4h12l11 4 9 13-12 9v25H18V32L6 23z" fill="#8d9e9f"/><path d="m26 6 6 15 6-15M18 32h28M18 43h28" fill="none" stroke="#d0d8d1" stroke-width="3"/>',
shirt:'<path d="m15 10 11-4h12l11 4 9 13-12 9v25H18V32L6 23z" fill="#8d9f83"/><path d="m26 6 6 11 6-11M18 53h28" fill="none" stroke="#bec8ad" stroke-width="3"/>',
helmet:'<path d="M8 38q0-29 24-29t24 29v8H8z" fill="#80918f"/><path d="M6 39h52v8H6z" fill="#bac7c3"/><path d="M29 11h6v28h-6z" fill="#a9b5ad"/>',
boots:'<path d="M12 10h15v30l9 7v10H8V47l4-7zM39 10h14v30l8 7v10H35V47l4-7z" fill="#795e46"/><path d="M8 53h28m-1 0h26" stroke="#b4a087" stroke-width="4"/>',
binoculars:'<path d="M11 15h15v10h12V15h15l5 36H36l-4-15-4 15H6z" fill="#657670"/><circle cx="17" cy="44" r="8" fill="#52718a"/><circle cx="47" cy="44" r="8" fill="#52718a"/>',
map:'<path d="m7 15 16-6 18 8 16-6v40l-16 6-18-8-16 6z" fill="#d4ba87"/><path d="M23 9v40m18-32v40M14 34l15-10 20 17" fill="none" stroke="#967447" stroke-width="2"/><path d="m43 34 8 8m-8 0 8-8" stroke="#a84b40" stroke-width="3"/>',
key:'<circle cx="21" cy="19" r="11" fill="none" stroke="#c6ad70" stroke-width="6"/><path d="m28 28 23 25m-10-10 8-8m-2 14 8-8" stroke="#c6ad70" stroke-width="6"/>',
toolkit:'<rect x="8" y="21" width="48" height="34" rx="4" fill="#687d79"/><path d="M24 21v-9h16v9M8 36h48" stroke="#adbcb3" stroke-width="4" fill="none"/><rect x="27" y="33" width="10" height="7" fill="#d2b47d"/>',
tent:'<path d="m32 9 28 47H4z" fill="#9d9f71"/><path d="m32 9 1 47H18z" fill="#5d7358"/><path d="m32 9 28 47" stroke="#d8ccae" stroke-width="2"/>',
journal:'<rect x="13" y="8" width="38" height="48" rx="3" fill="#816648"/><path d="M20 8v48m8-35h16m-16 8h16m-16 8h12" stroke="#d4c198" stroke-width="2"/>',
relic:'<path d="M32 7 54 22 47 49 32 57 17 49 10 22z" fill="#bda567"/><path d="m32 15 13 12-5 17-8 6-8-6-5-17z" fill="#739bad"/>',
ammo:'<path d="M13 53 49 15M23 57 59 19M5 43 41 5" stroke="#bba477" stroke-width="3"/><path d="m45 12 9-2-2 9m-33 34 8-2-2 8m12-55 9-2-2 9" fill="none" stroke="#d8e2df" stroke-width="3"/>',
misc:'<path d="M9 16 32 7 55 16v34L32 59 9 50z" fill="#859b92"/><path d="m9 16 23 10 23-10M32 26v33" stroke="#d5dfce" stroke-width="2" fill="none"/>'
};
function kind(a){const id=a.id||'';if(/ammo/i.test(id))return 'ammo';if(/water|tea/i.test(id))return 'water';if(id==='ration')return 'ration';if(/food|meat|bread|berry|meal/i.test(id))return 'food';if(/medkit|medicine/i.test(id))return 'medical';if(/bandage/i.test(id))return 'bandage';if(/potion/i.test(id))return 'potion';if(id==='fish')return 'fish';if(/wood/i.test(id)&&a.type==='Material')return 'wood';if(/stone/i.test(id))return 'stone';if(/cloth|leather/i.test(id)&&a.type==='Material')return 'cloth';if(/iron|wire/i.test(id)&&a.type==='Material')return 'iron';if(/crystal/i.test(id))return 'crystal';if(/herb|seed|flower/i.test(id))return 'herb';if(/backpack/i.test(id))return 'pack';if(/helmet/i.test(id))return 'helmet';if(/boots/i.test(id))return 'boots';if(a.type==='Equipment')return /armor|chainmail|hazmat/i.test(id)?'armor':'shirt';if(a.type==='Weapon'){if(/crossbow|lastLight/i.test(id))return 'crossbow';if(/bow/i.test(id))return 'bow';if(/axe|warden/i.test(id))return 'axe';if(/spear/i.test(id))return 'spear';if(/staff/i.test(id))return 'staff';if(/club|bat|guardian|hammer/i.test(id))return 'club';return 'blade';}if(/binocular/i.test(id))return 'binoculars';if(/map|blueprint/i.test(id))return 'map';if(/key/i.test(id))return 'key';if(/toolkit/i.test(id))return 'toolkit';if(/tent/i.test(id))return 'tent';if(/journal/i.test(id))return 'journal';if(/relic|pendant/i.test(id))return 'relic';return 'misc';}
function uri(a){return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+shapes[kind(a)]+'</svg>');}
const api={kind,uri};if(typeof module!=='undefined')module.exports=api;else root.WorldItemArt=api;
})(globalThis);