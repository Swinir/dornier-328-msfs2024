// Written by avionics/tools/build.mjs. Do not edit by hand.
//
// This file holds parts of the Microsoft Flight Simulator Avionics Framework (npm: @microsoft/msfs-sdk).
//     This source code, software, and/or graphics, sounds, and other assets are licensed
//     under the MIT license as follows below, with the following addendum:
//
//     This source code, software, and/or graphics, sounds, and other assets (collectively,
//     the "Software") and any derivative works thereof are licensed only for usage in
//     Microsoft Flight Simulator. Licensing is strictly prohibited otherwise.
//
//     MIT License
//
//     Copyright (c) Microsoft Corporation.
//
//     Permission is hereby granted, free of charge, to any person obtaining a copy
//     of this software and associated documentation files (the "Software"), to deal
//     in the Software without restriction, including without limitation the rights
//     to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//     copies of the Software, and to permit persons to whom the Software is
//     furnished to do so, subject to the following conditions:
//
//     The above copyright notice and this permission notice shall be included in all
//     copies or substantial portions of the Software.
//
//     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//     IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//     FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//     AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//     LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//     OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//     SOFTWARE
(()=>{var __defProp=Object.defineProperty,__defProps=Object.defineProperties;var __getOwnPropDescs=Object.getOwnPropertyDescriptors;var __getOwnPropSymbols=Object.getOwnPropertySymbols;var __hasOwnProp=Object.prototype.hasOwnProperty,__propIsEnum=Object.prototype.propertyIsEnumerable;var __defNormalProp=(obj,key,value3)=>key in obj?__defProp(obj,key,{enumerable:!0,configurable:!0,writable:!0,value:value3}):obj[key]=value3,__spreadValues=(a,b)=>{
for(var prop in b||(b={}))__hasOwnProp.call(b,prop)&&__defNormalProp(a,prop,b[prop]);if(__getOwnPropSymbols)for(var prop of __getOwnPropSymbols(b))__propIsEnum.
call(b,prop)&&__defNormalProp(a,prop,b[prop]);return a},__spreadProps=(a,b)=>__defProps(a,__getOwnPropDescs(b));var __objRest=(source,exclude)=>{var target={};for(var prop in source)__hasOwnProp.call(source,prop)&&exclude.indexOf(prop)<0&&(target[prop]=source[prop]);if(source!=
null&&__getOwnPropSymbols)for(var prop of __getOwnPropSymbols(source))exclude.indexOf(prop)<0&&__propIsEnum.call(source,prop)&&(target[prop]=source[prop]);return target};var Press=class{constructor(){this.down=!1}pressed(value3){let now=value3>.5,fresh=now&&!this.down;return this.down=now,fresh}};var clamp=(value3,low,high)=>Math.min(high,Math.max(low,value3)),circle=angle=>(angle%360+360)%360,between=(from,to)=>circle(to-from+180)-180,heading=angle=>String(
circle(Math.round(angle))||360).padStart(3,"0");var keyOf=icao2=>[icao2==null?void 0:icao2.type,(icao2==null?void 0:icao2.type)==="A"?"":icao2==null?void 0:icao2.region,icao2==null?void 0:icao2.airport,icao2==
null?void 0:icao2.ident].map(one=>String(one!=null?one:"").trim()).join("|"),Facilities2=class{constructor(made,unit=1e3){this.kept=new Map;this.awaited=new Map;
this.made=made,this.unit=unit}load(icao2){let key=keyOf(icao2);if(!(icao2!=null&&icao2.ident))return Promise.resolve(void 0);let asked=this.kept.get(key);return asked||
(asked=this.ask(icao2,key).then(place3=>place3,()=>{}).then(place3=>(this.awaited.delete(key),place3||this.kept.delete(key),place3)),this.kept.set(key,asked)),asked}async ask(icao2,key){
var _a;let listener2=await((_a=this.ready)!=null?_a:this.ready=this.start());return new Promise((done,failed2)=>{this.awaited.set(key,done),setTimeout(()=>done(
void 0),6*this.unit),(icao2.type==="A"?listener2.call("LOAD_AIRPORT_FROM_STRUCT",icao2,7):listener2.call("LOAD_INTERSECTION_FROM_STRUCT",icao2)).then(there2=>{there2||
done(void 0)},failed2)})}async start(){try{let listener2=await this.made(),heard=place3=>{var _a;return(_a=this.awaited.get(keyOf(place3==null?void 0:place3.icaoStruct)))==
null?void 0:_a(place3)};return listener2.on("SendAirport",heard),listener2.on("SendIntersection",heard),await new Promise(done=>setTimeout(done,2*this.unit)),listener2}catch(wrong){
throw this.ready=void 0,wrong}}};var PARTS=["origin","departure","enroute","arrival","approach","destination","missed"],EMPTY={legs:[],active:1},Left=class extends Error{},Refused=class extends Error{constructor(words){
super(words),this.words=words}};function same(one,other){return one.gap||other.gap||!one.at||!other.at?!1:one.icao&&other.icao&&keyOf(one.icao)===keyOf(other.icao)?
!0:one.ident===other.ident&&Math.abs(one.at.lat-other.at.lat)<.01&&Math.abs(one.at.lon-other.at.lon)<.01}var COLOURS={black:"#000000",white:"#f2f2f2",grey:"#9a9a9a",dark:"#3a3a3e",tape:"#4a4658",green:"#22e03a",cyan:"#25d9f0",magenta:"#f03cf0",amber:"#ffb000",red:"\
#ff2a1e",yellow:"#fff04a",blue:"#2a6be0",orange:"#ff8a1f",tube:"#26452f",sky:"#1f66cf",ground:"#7a4a1c"};var STROKES={A:"0004264440 0242",B:"00063645443303 3342413000",C:"4536160501103041",D:"00062644422000",E:"46060040 0333",F:"460600 0333",G:"45361605011030414323",
H:"0006 4640 0343",I:"1030 1636 2026",J:"4641301001",K:"0006 4602 1340",L:"060040",M:"0006234640",N:"00064046",O:"010516364541301001",P:"00063645443303",Q:"0105\
16364541301001 2240",R:"00063645443303 2340",S:"453616050413334241301001",T:"0646 2620",U:"060110304146",V:"062046",W:"0610243046",X:"0046 0640",Y:"062346 2320",
Z:"06460040",0:"010516364541301001",1:"152620 1030",2:"05163645440040",3:"05163645443313 334241301001",4:"30360242",5:"460603334241301001",6:"453616050110304142\
3303",7:"064610",8:"133342413010010213 1304051636454433",9:"0110304145361605041343",".":"2021",",":"2110",":":"2122 2425","-":"0343","+":"0343 2125","/":"0046",
"=":"0242 0444","(":"36252130",")":"16252110","%":"0046 0616150506 3031414030","'":"2625","<":"450341",">":"054301","?":"05163645442322 2120","*":"0145 0541 212\
5",_:"0040","&":"400516262501103042","#":"1016 3036 0242 0444","\xB0":"1626251516","\u2191":"2026 042644","\u2193":"2620 022042","\u2190":"4303 250321","\u2192":"\
0343 254321","\u25A1":"0006464000"," ":""};function read(text4){return text4.split(" ").filter(part=>part.length>=4).map(part=>{let points=[];for(let i=0;i+1<part.
length;i+=2)points.push([Number(part[i]),Number(part[i+1])]);return points})}var LETTERS=new Map(Object.keys(STROKES).map(letter2=>[letter2,read(STROKES[letter2])]));var strokes=letter2=>{var _a;return(_a=LETTERS.get(letter2))!=null?_a:LETTERS.get("\u25A1")},ADVANCE=5.6,HIGH=6;var TURN=Math.PI/180,Pen=class _Pen{constructor(on){this.on=on,on.lineCap="round",on.lineJoin="round"}ink({colour:colour2="white",width=3,dash=[]}){this.on.strokeStyle=
COLOURS[colour2],this.on.lineWidth=width,this.on.setLineDash(dash)}path(places,closed2){this.on.beginPath(),places.forEach(([x,y],i)=>i?this.on.lineTo(x,y):this.
on.moveTo(x,y)),closed2&&this.on.closePath()}line(places,how={}){this.ink(how),this.path(places,!1),this.on.stroke()}shape(places,how={}){this.path(places,!0),how.
fill&&(this.on.fillStyle=COLOURS[how.fill],this.on.fill()),!how.bare&&(this.ink(how),this.on.stroke())}box(x,y,wide,high,how={}){this.shape([[x,y],[x+wide,y],[x+
wide,y+high],[x,y+high]],how)}arc(x,y,radius,from=0,to=360,how={}){this.on.beginPath(),this.on.arc(x,y,radius,(from-90)*TURN,(to-90)*TURN),how.fill&&(this.on.fillStyle=
COLOURS[how.fill],this.on.fill()),!how.bare&&(this.ink(how),this.on.stroke())}text(words,x,y,how={}){let{size=24,align="middle",narrow=1}=how,high=size/HIGH,wide=high*
.86*narrow;this.ink(__spreadValues({width:Math.max(1.5,size/9)},how)),String(words).split(`
`).forEach((row,down2)=>{let long=_Pen.long(row,size,narrow),foot=y+size/2+down2*size*1.5,left=align==="left"?x:align==="right"?x-long:x-long/2;this.on.beginPath();
for(let letter2 of row){for(let stroke of strokes(letter2))stroke.forEach(([u,v],i)=>i?this.on.lineTo(left+u*wide,foot-v*high):this.on.moveTo(left+u*wide,foot-v*
high));left+=ADVANCE*wide}this.on.stroke()})}static long(row,size,narrow=1){return row.length?(row.length*ADVANCE-(ADVANCE-4))*size/HIGH*.86*narrow:0}inside(places,draw){
this.on.save(),this.path(places,!0),this.on.clip(),draw(),this.on.restore()}cut(x,y,radius,open2){this.on.save(),this.on.beginPath(),this.on.moveTo(x,y),this.on.
arc(x,y,radius,(-open2-90)*TURN,(open2-90)*TURN),this.on.closePath(),this.on.clip(),this.on.clearRect(x-radius,y-radius,radius*2,radius*2),this.on.restore()}window(x,y,wide,high,draw){
this.inside([[x,y],[x+wide,y],[x+wide,y+high],[x,y+high]],draw)}at(x,y,turn,draw){this.on.save(),this.on.translate(x,y),this.on.rotate(turn*TURN),draw(),this.on.
restore()}cover(wide,high,colour2="black",share=1){this.on.globalAlpha=share,this.on.fillStyle=COLOURS[colour2],this.on.fillRect(0,0,wide,high),this.on.globalAlpha=
1}};var TURN2=Math.PI/180,MILES=60;function course(from,to){let[a,b,turn]=[from.lat*TURN2,to.lat*TURN2,(to.lon-from.lon)*TURN2],east=Math.sin(turn)*Math.cos(b),north=Math.
cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(turn),ahead=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(turn);return{bearing:circle(Math.atan2(
east,north)/TURN2),distance:Math.atan2(Math.hypot(east,north),ahead)/TURN2*MILES}}function beyond(from,bearing,distance){let[a,way2,far]=[from.lat*TURN2,bearing*
TURN2,distance/MILES*TURN2],up=clamp(Math.sin(a)*Math.cos(far)+Math.cos(a)*Math.sin(far)*Math.cos(way2),-1,1),turn=Math.atan2(Math.sin(way2)*Math.sin(far)*Math.
cos(a),Math.cos(far)-Math.sin(a)*up);return{lat:Math.asin(up)/TURN2,lon:circle(from.lon+turn/TURN2+180)-180}}function meeting(one,bearing,other,across){let{bearing:there2,
distance}=course(one,other),back=course(other,one).bearing,[a,b]=[circle(there2-bearing+180)-180,circle(across-back+180)-180];if(!(distance>.01)||a*b<=0||Math.abs(
a)<.1||Math.abs(b)<.1)return;let[first,second,side]=[Math.abs(a)*TURN2,Math.abs(b)*TURN2,distance/MILES*TURN2],far=Math.atan2(Math.sin(side)*Math.sin(second),Math.
cos(second)*Math.sin(first)+Math.sin(second)*Math.cos(first)*Math.cos(side))/TURN2*MILES;return far>0&&far<MILES*90?beyond(one,bearing,far):void 0}var TOGETHER=1,degrees=words=>{let value3=/^\d{1,3}(\.\d)?$/.test(words)?Number(words):NaN;return value3<=360?value3:void 0},PLACE=/^\*?[A-Z0-9]{1,5}$/;function parse(entry){
if(PLACE.test(entry))return{kind:"place",ident:entry};let way2=/^([A-Z0-9]{2,6})\.([A-Z0-9]{1,5})$/.exec(entry);if(way2)return{kind:"airway",name:way2[1],end:way2[2]};
let spot2=/^([NS])(\d\d)(\d\d(?:\.\d)?)([EW])(\d{3})(\d\d(?:\.\d)?)$/.exec(entry);if(spot2){let lat=(Number(spot2[2])+Number(spot2[3])/60)*(spot2[1]==="S"?-1:1),
lon=(Number(spot2[5])+Number(spot2[6])/60)*(spot2[4]==="W"?-1:1);return Number(spot2[3])<60&&Number(spot2[6])<60&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{kind:"s\
pot",spot:{lat,lon}}:void 0}let[one,first,other,second,...more]=entry.split("/"),bearing=degrees(first!=null?first:"");if(more.length||!PLACE.test(one)||bearing===
void 0||other===void 0)return;if(second===void 0){let miles=/^\d{1,3}(\.\d)?$/.test(other)?Number(other):0;return miles>0?{kind:"bearing",ident:one,bearing,miles}:
void 0}let across=degrees(second);return across!==void 0&&PLACE.test(other)?{kind:"cross",idents:[one,other],bearings:[bearing,across]}:void 0}function written({
lat,lon}){let part=(value3,long)=>{let tenths=Math.round(Math.abs(value3)*600),minutes=tenths%600;return String(Math.floor(tenths/600)).padStart(long,"0")+(minutes/
10).toFixed(1).padStart(4,"0")};return`${lat<0?"S":"N"}${part(lat,2)}${lon<0?"W":"E"}${part(lon,3)}`}function limits(entry){let parts=/^(?:(\d{2,3})?\/)?(?:(FL)?(\d{2,5})([AB])?)?$/.
exec(entry);if(!parts||!parts[1]&&!parts[3])return;let[,speed,level,figures,letter2]=parts,feet=Number(figures)*(level?100:1);return figures&&(level?figures.length!==
3:figures.length<3)||feet>45e3||Number(speed)>340?void 0:__spreadValues(__spreadValues({},figures&&{feet,limit:letter2==="A"?"above":letter2==="B"?"below":"at"}),
speed&&{speed:Number(speed)})}var legOf=({icaoStruct,lat,lon})=>({part:"enroute",ident:icaoStruct.ident.trim(),at:{lat,lon},icao:icaoStruct}),Finder=class{constructor(base,choose2=async([
nearest2])=>nearest2){this.mine=new Map;this.base=base,this.choose=choose2}async place(ident,near){let own3=this.mine.get(ident);if(own3)return __spreadValues({
icaoStruct:own3.icao},own3.at);let found=await this.base.find(ident,near);if(!found.length)throw new Refused("NOT IN DATA BASE");let others=found.filter((one,i)=>found.
slice(0,i).every(other=>course(one,other).distance>TOGETHER));return others.length>1?this.choose(others):found[0]}own(from,spot2){let start="*"+from.replace("*",
"").slice(-2).padStart(2,"W"),n=1;for(;this.mine.has(start+String(n).padStart(2,"0"))&&n<99;)n++;let ident=start+String(n).padStart(2,"0"),leg2={part:"enroute",
ident,at:spot2,icao:this.base.own(ident,spot2)};return this.mine.set(ident,leg2),leg2}async airport(entry,near){let parts=/^([A-Z0-9]{2,5})(?:\.(?:RW)?(\d\d?[LRC]?))?$/.
exec(entry);if(!parts)throw new Refused("INVALID ENTRY");let found=(await this.base.find(parts[1],near)).find(one=>one.icaoStruct.type==="A"),facility=found&&await this.
base.load(found.icaoStruct);if(!facility)throw new Refused("NOT IN DATA BASE");if(!parts[2])return{leg:legOf(facility),facility};let name="RW"+(/^\d\D?$/.test(parts[2])?
"0":"")+parts[2],runway=this.base.runways(facility).find(one=>one.name===name);if(!runway)throw new Refused("RUNWAY NOT FOUND");return{leg:legOf(facility),facility,
runway}}async airway(name,from,end){let all=from!=null&&from.icao&&from.icao.type!=="A"?await this.base.airway(name,from.icao):void 0,start=all?all.findIndex(one=>one.
icaoStruct.ident.trim()===from.ident):-1;if(!all||start<0)throw new Refused("WAYPOINT NOT FOUND");let goal=all.findIndex((one,i)=>i!==start&&one.icaoStruct.ident.
trim()===end);if(goal<0)throw new Refused("ENDING WPT NOT FOUND");return(goal>start?all.slice(start+1,goal+1):all.slice(goal,start).reverse()).map(one=>__spreadProps(
__spreadValues({},legOf(one)),{via:name}))}async legs(words,from){let entry=parse(words),near=from==null?void 0:from.at;if(!entry)throw new Refused("INVALID ENT\
RY");switch(entry.kind){case"place":return[legOf(await this.place(entry.ident,near))];case"airway":return this.airway(entry.name,from,entry.end);case"spot":return[
this.own("",entry.spot)];case"bearing":{let place3=await this.place(entry.ident,near),bearing=entry.bearing+this.base.variation(place3);return[this.own(entry.ident,
beyond(place3,bearing,entry.miles))]}case"cross":{let[one,other]=await Promise.all(entry.idents.map(ident=>this.place(ident,near))),[first,second]=entry.bearings,
spot2=meeting(one,first+this.base.variation(one),other,second+this.base.variation(other));if(!spot2)throw new Refused("INVALID ENTRY");return[this.own(entry.idents[0],
spot2)]}}}};var Page=class{constructor(title,sheet=1,sheets=1){this.pieces=[];this.keys={};this.index=!1;this.title=title,this.sheet=sheet,this.sheets=sheets;let count=`${sheet}\
/${sheets}`;this.put(1,Math.max(0,Math.floor((20-title.length)/2)),title),this.put(1,24-count.length,count,{small:!0})}put(row,at,words,{colour:colour2="white",
small=!1,inverse=!1}={}){return this.pieces.push({row,at,words,colour:colour2,small,inverse}),this}right(row,words,how={}){return this.put(row,24-words.length,words,
how)}label(row,left,right=""){return this.put(row,1,left,{small:!0}),this.right(row,right,{small:!0})}prompt(row,key,words,action){return this.keys[key]=action,
key[5]==="L"?this.put(row,0,"\u25C0"+words):this.right(row,words+"\u25B6")}};function nearest(route,here,track){let found={index:1,aside:0},least=1/0;for(let index=1;index<route.length;index++){let leg2=course(route[index-1],route[index]),
away=course(route[index-1],here),angle=(away.bearing-leg2.bearing)*Math.PI/180,along=away.distance*Math.cos(angle),aside=away.distance*Math.sin(angle),far=along<
0?away.distance:along>leg2.distance?course(route[index],here).distance:Math.abs(aside);track!==void 0&&Math.abs(between(track,leg2.bearing))>90&&(far+=5),far<least&&
([found,least]=[{index,aside},far])}return found}var number=value3=>typeof value3=="number"?value3:NaN;function read2(plan){var _a,_b,_c;let found=[];for(let one of Array.
isArray(plan==null?void 0:plan.waypoints)?plan.waypoints:[]){let place3=(_a=one==null?void 0:one.lla)!=null?_a:one,lat=number(place3==null?void 0:place3.lat),lon=number(
(_b=place3==null?void 0:place3.long)!=null?_b:place3==null?void 0:place3.lon),ident=String((one==null?void 0:one.ident)||String((_c=one==null?void 0:one.icao)!=
null?_c:"").slice(7).trim());Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat||lon)&&found.push({ident,lat,lon})}return found}var EVERY=5,PATIENCE=60,Route=class{constructor(sources,patience=PATIENCE){
this.fixes=[];this.source=0;this.name="none";this.wait=0;this.busy=!1;this.sources=sources,this.patience=patience}update(seconds){return this.wait-=seconds,this.
wait<=0&&!this.busy&&(this.wait=EVERY,this.busy=!0,this.first().then(()=>{this.busy=!1})),this.fixes}async first(){for(let{number:number3,name,ask:ask2}of this.
sources){let fixes=await this.answer(ask2);if(fixes.length>1){Object.assign(this,{fixes,source:number3,name});return}}Object.assign(this,{fixes:[],source:0,name:"\
none"})}answer(ask2){return new Promise(done=>{let late=setTimeout(()=>done([]),this.patience*1e3),end=fixes=>{clearTimeout(late),done(fixes)};Promise.resolve().
then(ask2).then(fixes=>end(Array.isArray(fixes)?fixes:[]),()=>end([]))})}};var TURN3=Math.PI/180,MOVES=40;function leg(from,to){let[a,b,over]=[from.lat*TURN3,to.lat*TURN3,(to.lon-from.lon)*TURN3],across=Math.sin(over)*Math.cos(b),along=Math.
cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(over),straight=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(over);return{course:circle(Math.atan2(
across,along)/TURN3),miles:Math.atan2(Math.hypot(across,along),straight)/TURN3*60}}function activeOf(now){let{route}=now;if(now.plan>.5)return now;if(route.length<
2)return;let here={ident:"",lat:now.lat,lon:now.lon},moves=now.speed>MOVES,{index,aside}=nearest(route,here,moves?now.course+now.magvar:void 0);return{index,aside,
next:route[index].ident,previous:route[index-1].ident,height:0,distance:leg(here,route[index]).miles,track:circle(leg(route[index-1],route[index]).course-now.magvar)}}
function placesOf(now){let flown2=activeOf(now);if(!flown2||!(now.route.length>1||flown2.next))return[];let{route}=now,distance=clamp(flown2.distance,0,9999),index=clamp(
Math.round(flown2.index),1,Math.max(1,route.length-1)),known=route.length>1&&(!flown2.next||route[index].ident===flown2.next),found=[__spreadProps(__spreadValues(
{},known&&limited(route[index-1])),{ident:(known?route[index-1].ident:flown2.previous)||"-----"})],far=distance,wait2=()=>now.speed>MOVES?far/now.speed*3600:void 0;
found.push(__spreadValues(__spreadValues({ident:(known?route[index].ident:flown2.next)||"-----",course:circle(flown2.track),miles:distance,far,wait:wait2()},known&&
limited(route[index])),!(known&&route[index].feet)&&flown2.height>0&&flown2.height<6e4&&{height:flown2.height}));for(let i=index+1;known&&i<route.length;i++){let{
course:course2,miles}=leg(route[i-1],route[i]);far+=miles,found.push(__spreadValues({ident:route[i].ident,course:circle(course2-now.magvar),miles,far,wait:wait2()},
limited(route[i])))}return found}var limited=({feet,limit:limit2,speed,gap,leg:leg2})=>__spreadValues(__spreadValues(__spreadValues({height:feet,limit:limit2},speed&&
{speed}),gap&&{gap}),leg2!==void 0&&{leg:leg2}),letterOf=limit2=>limit2==="above"?"A":limit2==="below"?"B":"";function clockOf(seconds){if(seconds===void 0||!(Math.
abs(seconds)<1e7))return"----";let minutes=Math.floor((seconds%86400+86400)%86400/60);return`${String(Math.floor(minutes/60)).padStart(2,"0")}${String(minutes%60).
padStart(2,"0")}`}function spanOf(seconds){if(seconds===void 0||!(seconds>=0&&seconds<36e4))return"--+--";let minutes=Math.round(seconds/60);return`${String(Math.
floor(minutes/60)).padStart(2,"0")}+${String(minutes%60).padStart(2,"0")}`}var levelOf=(feet,transition=18e3)=>feet===void 0?"-----":feet>=transition-50?`FL${String(
Math.round(feet/100)).padStart(3,"0")}`:String(Math.round(feet/10)*10),milesOf=miles=>miles===void 0?"---":miles<99.95?miles.toFixed(1):String(Math.round(Math.min(
miles,9999)));var HIGH2=14e3,LOW_LEG={minutes:1,knots:250},HIGH_LEG={minutes:1.5,knots:350},legAt=feet=>feet>=HIGH2?HIGH_LEG:LOW_LEG;var packHold=hold=>hold?(Math.round(hold.miles*10)*1e3+Math.round((hold.course%360+360)%360))*(hold.turn==="R"?1:-1):0;function unpackHold(value3){let size=Math.
abs(Math.round(value3)),miles=Math.floor(size/1e3)/10;return miles>0?{course:size%1e3,turn:value3>0?"R":"L",miles}:void 0}var HOLD="*HOLD*",SPEED=200,SOON=60,QUADRANTS=["N","NE","E","SE","S","SW","W","NW"],Holds=class{constructor(){this.on=!1;this.leaving=!1;this.before=0}open(plan,leg2,now){
var _a,_b;let to=plan.legs[leg2],from=plan.legs.slice(0,leg2).filter(one=>one.at).pop();if(!(to!=null&&to.at)||!(from!=null&&from.at)||leg2<plan.active)return!1;
let{minutes,knots}=legAt((_a=to.feet)!=null?_a:now.altitude);return this.draft={leg:leg2,there:!!to.hold,hold:(_b=to.hold)!=null?_b:{course:circle(course(to.at,
from.at).bearing+180),turn:"R",miles:minutes*knots/60}},!0}passes(plan,found){var _a;let crossed=this.before>0&&found.along<=0,{hold}=(_a=plan.legs[plan.active])!=
null?_a:{};if(this.before=found.along,!hold)return this.on=this.leaving=!1,found.passed;if(!this.on)this.on=found.passed;else if(this.leaving&&crossed)return this.
on=this.leaving=!1,!0;return!1}exit(plan,found){var _a;return!found||!((_a=plan.legs[plan.active])!=null&&_a.hold)?"":this.on?this.leaving?"RESUME HOLD":"EXIT":
found.seconds>0&&found.seconds<SOON?"EXIT":""}press(){if(!this.on)return"drop";this.leaving=!this.leaving}};function patternsPage(brain){let page=new Page("PATT\
ERNS").prompt(3,"LINE_L1","HOLD",{copy:HOLD,go:void 0});page.prompt(5,"LINE_L2","PCDR TURN",{}).prompt(7,"LINE_L3","FLYOVER",{});let leg2=brain.plan.legs.findIndex(
(one,i)=>one.hold&&i>=brain.plan.active);return leg2>=0&&page.prompt(8,"LINE_L4","REVIEW",{run:()=>brain.hold(leg2),go:"hold"}),page.prompt(8,"LINE_R4","FPL",{go:"\
plan"})}function holdPage(now,brain){var _a,_b;let page=new Page("HOLDING PATTERN"),{draft}=brain.holds,to=draft&&brain.plan.legs[draft.leg];if(!draft||!to)return page.
put(4,7,"UNDEFINED",{colour:"amber"}).prompt(8,"LINE_L4","PATTERNS",{go:"patterns"});let{hold}=draft,east=now.magvar,{knots}=legAt((_a=to.feet)!=null?_a:now.altitude),
set=more=>{draft.hold=__spreadValues(__spreadValues({},hold),more)},refuse=()=>Promise.resolve("INVALID ENTRY"),inbound=heading(hold.course-east),quadrant=QUADRANTS[Math.
round(circle(hold.course-east+180)/45)%8];page.label(2,"HOLD FIX","SPD").put(3,0,to.ident,{colour:"green"}),page.right(3,String((_b=to.speed)!=null?_b:SPEED),{colour:"\
blue"}),page.label(4,"QUADRANT","LEG TIME").put(5,0,quadrant,{colour:"green"}),page.right(5,`${(hold.miles/knots*60).toFixed(1)}MIN`,{colour:"green"}),page.label(
6,"INBD CRS/DIR","LEG DIST").put(7,0,`${inbound}\xB0/${hold.turn} TURN`,{colour:"green"}),page.right(7,`${hold.miles.toFixed(1)}NM`,{colour:"green"}),page.keys.
LINE_L1={copy:to.ident},page.keys.LINE_L2={copy:quadrant,enter:entry=>{let at=QUADRANTS.indexOf(entry);if(at<0)return refuse();set({course:circle(at*45+180+east)})}},
page.keys.LINE_L3={copy:`${inbound}/${hold.turn}`,enter:entry=>{var _a2;let parts=/^(\d{1,3})?(?:\/([LR]))?$/.exec(entry);if(!entry||!parts||Number((_a2=parts[1])!=
null?_a2:0)>360)return refuse();set(__spreadValues(__spreadValues({},parts[1]&&{course:circle(Number(parts[1])+east)}),parts[2]&&{turn:parts[2]}))}};let long=each2=>entry=>{
let miles=/^\d{1,2}(\.\d)?$|^\.\d$/.test(entry)?Number(entry)*each2:0;if(miles<1||miles>50)return refuse();set({miles})};page.keys.LINE_R2={enter:long(knots/60)},
page.keys.LINE_R3={enter:long(1)};let end=(words,key,kept)=>page.prompt(8,key,words,{run:()=>brain.held(draft.leg,kept),go:"plan"});return draft.there?end("DELE\
TE","LINE_L4"):page.prompt(8,"LINE_L4","CLEAR",{run:()=>{brain.holds.draft=void 0},go:"patterns"}),end("ACTIVATE","LINE_R4",hold)}var cold=feet=>1-687559e-11*feet,thin=feet=>cold(feet)**5.25588,machOf=(cas,feet)=>Math.sqrt(5*((((1+.2*(cas/661.479)**2)**3.5-1)/thin(feet)+1)**.2857142857142857-
1)),casOf=(mach,feet)=>661.479*Math.sqrt(5*((((1+.2*mach**2)**3.5-1)*thin(feet)+1)**.2857142857142857-1)),trueOf=(mach,feet,warmer=0)=>mach*661.479*Math.sqrt(Math.
max(.5,cold(feet)+warmer/288.15));var vref=(kilos2,flaps)=>Math.round(Math.max(101,109+(kilos2-13200)*8/2200)+(flaps===20?8:0));var POUND=.45359237,LEVELS=[{feet:17e3,minutes:[103,283],light:[2380,6250],heavy:[2430,6370]},{feet:25e3,minutes:[105,285],light:[2040,5120],heavy:[2140,5340]},
{feet:31e3,minutes:[107,287],light:[1900,4590],heavy:[2040,4910]}],SHORT=500,LONG=1400,LIGHT=24e3,HEAVY=28e3,CRUISE=(LONG-SHORT)/(LEVELS[0].minutes[1]-LEVELS[0].
minutes[0])*60,MOST={cas:270,mach:.59,feet:31e3},EMPTY_WEIGHT=9160,CLIMBING=2.4,RESERVE=45,NEAR={cas:200,up:2500,out:4,home:15};function table(feet,kilos2){let row=one2=>{
let share2=(kilos2/POUND-LIGHT)/(HEAVY-LIGHT),[short,long]=[0,1].map(i=>one2.light[i]+(one2.heavy[i]-one2.light[i])*share2),mile=(long-short)/(LONG-SHORT);return{
flow:mile*CRUISE*POUND,surplus:(short-mile*SHORT)*POUND,minutes:one2.minutes[0]-SHORT/CRUISE*60}},at=feet<=LEVELS[1].feet?0:1,[low,high]=[LEVELS[at],LEVELS[at+1]],
share=(feet-low.feet)/(high.feet-low.feet),[one,other]=[row(low),row(high)],mid=what=>one[what]+(other[what]-one[what])*share,part=clamp(feet/LEVELS[0].feet,0,1);
return feet>=LEVELS[0].feet?{flow:mid("flow"),surplus:mid("surplus"),minutes:mid("minutes")}:{flow:mid("flow"),surplus:one.surplus*part,minutes:one.minutes*part}}
var indicated=({cas,mach},feet)=>Math.min(cas!=null?cas:1/0,mach===void 0?1/0:casOf(mach,feet)),FIRST={climb:{cas:200,mach:.4},cruise:void 0,descent:{cas:265,mach:.57},
angle:3,flow:void 0,transition:18e3,limit:{cas:250,feet:1e4},level:void 0,warmer:0,wind:void 0,empty:EMPTY_WEIGHT,people:void 0,cargo:void 0,fuel:void 0},settings=()=>__spreadValues(
{},FIRST),Perf=class{constructor(){this.set=settings();this.current=!1;this.ready=!1;this.phase="departure"}restore(...names){for(let name of names)this.set[name]=
FIRST[name];this.set.level===void 0&&(this.ready=!1)}weights(now){var _a;let{empty,people,cargo}=this.set,fuel=now.ground>.5&&(_a=this.set.fuel)!=null?_a:now.fuel;
return!people&&cargo===void 0?{fuel,gross:now.weight-now.fuel+fuel}:{fuel,gross:empty+(people?people.count*people.each:0)+(cargo!=null?cargo:0)+fuel}}follow(now,left){
var _a;if((now.ground>.5||!this.field)&&(this.field={feet:now.altitude,lat:now.lat,lon:now.lon}),now.ground>.5){this.phase!=="departure"&&(this.typed=void 0),this.
phase="departure";return}let{set,field}=this,level=(_a=set.level)!=null?_a:1/0,before=this.phase;this.ready&&now.wanted>level&&now.wanted<=MOST.feet&&(set.level=
now.wanted);let down2=now.wanted<now.altitude-300&&now.climb<-300;left!==void 0&&left<NEAR.home&&now.altitude<field.feet+1e4&&before!=="departure"&&before!=="cl\
imb"||now.flaps>.5&&(before==="descent"||before==="cruise")?this.phase="approach":before==="departure"?(now.altitude>field.feet+NEAR.up||course(field,now).distance>
NEAR.out)&&(this.phase="climb"):before==="climb"||before==="cruise"?down2?this.phase="descent":now.altitude>=level-200?this.phase="cruise":now.climb>300&&(this.
phase="climb"):now.climb>300&&now.wanted>now.altitude+300&&(this.phase="climb",this.typed=void 0)}asks(now,places){var _a,_b;if(this.typed!==void 0)return this.
typed;if(!this.ready)return;if(now.flaps>1.5)return this.phase==="approach"?vref(this.weights(now).gross,now.flaps>2.5?32:20):void 0;let{set,phase}=this,feet=now.
altitude,own3=phase==="departure"||phase==="approach"?NEAR.cas:phase==="climb"?indicated(set.climb,feet):phase==="cruise"?this.cruising(feet).cas:indicated(set.
descent,feet),place3=phase==="departure"||phase==="climb"?(_a=places.slice(1).find(one=>one.speed))==null?void 0:_a.speed:(_b=places[0])==null?void 0:_b.speed,low=set.
limit&&feet<set.limit.feet?set.limit.cas:1/0;return Math.round(Math.min(own3,low,phase==="cruise"?1/0:place3!=null?place3:1/0))}cruising(feet){let{cruise,warmer}=this.
set;if(!cruise)return{cas:casOf(CRUISE/trueOf(1,feet),feet),true:CRUISE};let cas=indicated(cruise,feet);return{cas,true:trueOf(machOf(cas,feet),feet,warmer)}}flow(now){
let{flow,level=now.altitude}=this.set;return flow!=null?flow:table(level,this.weights(now).gross).flow}ahead(now,places){let{level}=this.set,burn2=now.flow1+now.
flow2;if(this.current||!this.ready||level===void 0)return places.map(({far})=>far===void 0||now.speed<40?void 0:{seconds:far/now.speed*3600,fuel:burn2*far/now.speed});
let flies=!(now.ground>.5),{gross}=this.weights(now),speed=this.cruising(level).true,flow=this.flow(now),whole2=table(level,gross),done=table(flies?now.altitude:
0,gross),climbs=this.phase==="departure"||this.phase==="climb",[surplus,minutes]=climbs?[Math.max(0,whole2.surplus-done.surplus),Math.max(0,whole2.minutes-done.
minutes)]:[0,0],top=Math.max(1,(level-(flies?now.altitude:0))/1e3*CLIMBING),wind=this.phase==="cruise"||flies&&!this.set.wind?{from:now.wind-now.magvar,knots:now.
windSpeed}:this.set.wind,hours=0;return places.map(({course:course2,miles,far},i)=>{if(i===0||far===void 0||miles===void 0||course2===void 0)return;let against=wind?
wind.knots*Math.cos((wind.from-course2)*Math.PI/180):0;hours+=miles/Math.max(80,speed-against);let part=Math.min(1,far/top);return{seconds:hours*3600+minutes*part*
60,fuel:hours*flow+surplus*part}})}diversion(now,miles,gross){let level=this.set.level,{surplus}=table(level,gross);return miles/this.cruising(level).true*this.
flow(now)+surplus*Math.min(1,miles/(level/1e3*CLIMBING))}get slope(){return 6076.1*Math.tan(this.set.angle*Math.PI/180)}profile(now,places,ends){var _a,_b,_c,_d;
let{level}=this.set,last2=places[places.length-1];if(now.ground>.5||!this.ready||level===void 0||places.length<2||last2.far===void 0)return;let ahead=places.slice(
1).filter(one=>one.height&&one.limit!=="above"&&one.leg!==void 0),down2=ahead.filter(one=>ends(one.leg)),climb=(_a=ahead.find(one=>!ends(one.leg)&&one.height<level&&
one.height>now.altitude-100))==null?void 0:_a.height;return{climb:climb!=null?climb:level,fall:(_c=(_b=down2[0])==null?void 0:_b.height)!=null?_c:now.landing,path:Math.
min(now.landing+this.slope*last2.far,...down2.map(one=>one.height+this.slope*one.far)),sink:now.speed/60*this.slope,speed:(_d=this.asks(now,places))!=null?_d:0}}descent(now,places,ends){
var _a;let last2=places[places.length-1],high=Math.max(this.ready&&(_a=this.set.level)!=null?_a:0,now.altitude,now.climb>200&&now.wanted<6e4?now.wanted:0);if(places.
length<2||last2.far===void 0)return;let tops=places.slice(1).filter(one=>one.height&&one.limit!=="above"&&one.leg!==void 0&&ends(one.leg)&&one.height<high).map(
one=>one.far-(high-one.height)/this.slope);return Math.min(last2.far-(high-now.landing)/this.slope,...tops)}};var SQUARES="\u25A1\u25A1\u25A1\u25A1",DASHES="-----",after=(seconds,now)=>seconds===void 0?void 0:now.time+seconds;function linesOf(places,{plan,openEnd}){let lines=[];
return places.forEach((place3,n)=>{if(place3.gap&&n>0&&place3.leg!==void 0){let gap=place3.leg;for(;gap>0&&!plan.legs[gap].gap;)gap--;lines.push({gap})}lines.push(
{place:place3,n})}),plan.legs.length&&lines.push(openEnd===void 0?{alternate:!0}:{open:openEnd}),lines}var limitsOf=({speed,height:height3,limit:limit2},transition)=>`${speed!=
null?speed:"---"}/${levelOf(height3,transition)}${height3===void 0?"":letterOf(limit2)}`;function placeLine(page,i,place3,colour2,time,transition){let row=3+i*2;
page.put(row,0,place3.ident,{colour:colour2}),place3.course!==void 0&&(place3.gap||(page.put(row-1,1,heading(place3.course)+"\xB0",{small:!0,colour:"green"}),page.
put(row-1,8,`${milesOf(place3.miles)} NM`,{small:!0,colour:"green"})),page.right(row,limitsOf(place3,transition),{colour:"blue"})),time!==null&&page.put(row,9,clockOf(
time)+"Z",{small:!0,colour:"green"})}function planPage(now,brain,chooser,asked,direct2,passed){var _a,_b;let{plan,perf}=brain,{transition}=perf.set,flown2=placesOf(
now),first=plan.legs[0],places=flown2.length||!(first!=null&&first.at)?flown2:[{ident:first.ident,leg:0}],ahead=perf.ahead(now,places),lines=linesOf(places,brain),
sheets=Math.max(1,Math.ceil(lines.length/3)),sheet=clamp(asked,1,sheets),page=new Page(direct2?"ACTIVE FLIGHT PLAN":"ACTIVE FLT PLAN",sheet,sheets);if(!places.length)
return emptyPlan(page,brain);if(lines.slice(sheet*3-3,sheet*3).forEach((line2,i)=>{var _a2,_b2;let row=3+i*2,[left,right]=[`LINE_L${i+1}`,`LINE_R${i+1}`];if("op\
en"in line2)openLine(page,row,left,right,line2.open,brain);else if("alternate"in line2)alternateLine(page,row,left,right,brain);else if("gap"in line2)page.put(row-
1,1,"DISCONTINUITY",{small:!0}).put(row,0,DASHES,{colour:"amber"}),page.keys[left]=entries(brain,line2.gap);else{let{place:place3,n}=line2,{leg:leg2}=place3,start=n===
0&&leg2===0&&plan.takeoff,colour2=n===0?"yellow":n===1?"magenta":"green";placeLine(page,i,start?__spreadProps(__spreadValues({},place3),{ident:`${start.name} ${place3.
ident}`}):place3,colour2,start?null:n===0?passed:after(now.ground>.5?place3.wait:(_a2=ahead[n])==null?void 0:_a2.seconds,now),transition),n===0&&leg2===0&&page.
put(row-1,1,"ORIGIN",{small:!0}),page.keys[left]=leg2===void 0?{copy:place3.ident}:__spreadValues(__spreadProps(__spreadValues({},entries(brain,leg2)),{copy:place3.
ident}),leg2===0&&{enter:entry=>brain.origin(entry)}),direct2&&n>0&&leg2!==void 0&&(page.keys[left].bare=()=>brain.direct(leg2)),leg2!==void 0&&((_b2=plan.legs[leg2])!=
null&&_b2.hold)&&page.put(row,7,"H",{inverse:!0}),n>0&&leg2!==void 0&&(page.keys[right]=__spreadProps(__spreadValues({},place3.speed||place3.height?{copy:limitsOf(
place3,transition).replace("---/","")}:{}),{enter:entry=>brain.limits(leg2,entry),erase:()=>brain.limits(leg2,void 0)}))}}),direct2){page.put(2,8,"DIRECT",{inverse:!0}).
right(2,"DEST ",{small:!0});let end=(_b=(_a=plan.destination)==null?void 0:_a.ident)!=null?_b:places[places.length-1].ident;return page.right(3,end,{colour:"gre\
en"}),page.keys.LINE_R1={copy:end,enter:entry=>brain.destination(entry)},page.prompt(8,"LINE_L4","PATTERN",{go:"patterns"}).prompt(8,"LINE_R4","INTERCEPT",{})}if(sheet===
1){let asked2=perf.asks(now,places),typed=perf.typed!==void 0;page.right(2,typed?"SPD INTV":"SPD CMD",{small:!0}),page.right(3,asked2===void 0?"---":String(asked2),
{colour:"blue"}),page.keys.LINE_R1={copy:asked2===void 0?"---":String(asked2),erase:()=>{perf.typed=void 0},enter:entry=>{let speed=/^\d{2,3}$/.test(entry)?Number(
entry):0;if(speed<80||speed>MOST.cas)return Promise.resolve("INVALID ENTRY");perf.typed=speed}}}let way2=sheet===sheets&&sheets>1?"arrival":"departure";page.prompt(
8,"LINE_L4",way2.toUpperCase(),chooser.prompt(way2));let exit=brain.holds.exit(plan,brain.found);return exit?page.prompt(8,"LINE_R4",exit,{run:()=>brain.holds.press()?
brain.held(plan.active,void 0):void 0}):page.prompt(8,"LINE_R4","PERF INIT",{go:"weights"})}var entries=(brain,leg2)=>({enter:entry=>entry===HOLD?brain.hold(leg2):
brain.enter(leg2,entry),erase:()=>brain.plan.legs[leg2].hold?brain.held(leg2,void 0):brain.erase(leg2)});function openLine(page,row,left,right,index,brain){var _a;
let goal=(_a=brain.plan.destination)==null?void 0:_a.ident;page.label(row-1,"VIA.TO","DEST").put(row,0,DASHES,{colour:"amber"}),page.right(row,goal!=null?goal:SQUARES,
{colour:"green"}),page.keys[left]={enter:entry=>brain.enter(index,entry)},page.keys[right]=__spreadProps(__spreadValues({},goal&&{copy:goal}),{enter:entry=>brain.
destination(entry)})}function alternateLine(page,row,left,right,brain){var _a;let goal=(_a=brain.plan.alternate)==null?void 0:_a.ident;page.label(row-1,"ALTERNA\
TE").put(row,0,goal!=null?goal:DASHES,{colour:goal?"green":"amber"}),page.keys[left]=__spreadValues(__spreadProps(__spreadValues({},goal&&{copy:goal}),{enter:entry=>brain.
alternate(entry)}),goal&&{erase:()=>brain.alternate(void 0)}),brain.diverts?page.prompt(row,right,"ALTERNATE",{run:()=>brain.toAlternate(),go:"plan"}):brain.stores&&
(page.right(row-1,"SAVE FPL AS",{small:!0}).right(row,"----------",{colour:"orange"}),page.keys[right]={enter:entry=>brain.store(entry)})}function emptyPlan(page,brain){
var _a,_b;return page.label(2,"ORIGIN/ETD","DEST").put(3,0,SQUARES,{colour:"green"}),page.right(3,(_b=(_a=brain.plan.destination)==null?void 0:_a.ident)!=null?_b:
SQUARES,{colour:"green"}),page.label(4,"RECALL OR CREATE").label(5,"FPL NAMED").put(6,0,"----------",{colour:"amber"}),page.keys.LINE_L1={enter:entry=>brain.origin(
entry)},page.keys.LINE_R1={enter:entry=>brain.destination(entry)},page.keys.LINE_L2=page.keys.LINE_L3={enter:entry=>brain.recall(entry)},page.prompt(8,"LINE_L4",
"FPL LIST",{go:"list"}).prompt(8,"LINE_R4","PERF INIT",{go:"weights"})}function choicePage(brain,near){let{found,answer}=brain.choice,page=new Page("WAYPOINT SE\
LECT"),kinds={A:"AIRPORT",V:"VOR",N:"NDB",W:"INTERSECTION",U:"PILOT"};return found.slice(0,3).forEach((one,i)=>{var _a;let{type,region,ident}=one.icaoStruct,{bearing,
distance}=course(near,one);page.label(2+i*2,`${(_a=kinds[type])!=null?_a:""} ${region}`.trim(),`${Math.round(distance)}NM ${heading(bearing)}T`),page.put(3+i*2,
0,ident.trim(),{colour:"green"}).right(3+i*2,written(one),{colour:"green"}),page.keys[`LINE_L${i+1}`]={run:()=>answer(one)}}),page.prompt(8,"LINE_R4","RETURN",{
run:()=>answer()})}function changePage(brain){let answer=yes=>({run:()=>brain.confirm(yes),go:"plan"});return new Page("ACTIVE FLT PLAN").put(4,24-brain.question.
length>>1,brain.question,{colour:"amber"}).prompt(8,"LINE_L4","NO",answer(!1)).prompt(8,"LINE_R4","YES",answer(!0))}var AIRWAY=120,FEET=3.28084,KINDS=["","GPS","VOR","NDB","ILS","LOC","SDF","LDA","VORDME","NDBDME","RNAV","BLOC"],list=value3=>Array.isArray(value3)?value3:[],text=value3=>String(
value3!=null?value3:"").trim(),named=(all,name)=>text(name)?list(all).find(one=>text(one==null?void 0:one.name)===text(name)):void 0,placed=one=>Number.isFinite(
one==null?void 0:one.lat)&&Number.isFinite(one==null?void 0:one.lon)&&Math.abs(one.lat)<=90&&Math.abs(one.lon)<=180&&(one.lat!==0||one.lon!==0),LETTERS2=["","L",
"R","C","W","A","B"],letter=value3=>{var _a;return(_a=LETTERS2[Number(text(value3)||0)])!=null?_a:text(value3).toUpperCase().replace("NONE","").charAt(0)};function runs(one,runway){
var _a;return Number(one==null?void 0:one.runwayNumber)===Number(runway==null?void 0:runway.number)&&letter((_a=one==null?void 0:one.runwayDesignation)!=null?_a:
one==null?void 0:one.runwayDesignator)===letter(runway==null?void 0:runway.designator)}var LIMITS={1:"at",2:"above",3:"below",4:"above"},Found=class{constructor(from){
this.fixes=[];this.whole=!0;this.from=from}add(place3,ident,icao2,more={}){if(this.last=icao2,!placed(place3))return;let before=this.fixes[this.fixes.length-1],
{lat,lon}=place3;before&&before.ident===ident&&course(before,{lat,lon}).distance<.5?this.fixes[this.fixes.length-1]=__spreadValues(__spreadValues({},before),more):
this.fixes.push(__spreadValues({ident,lat,lon},more))}async look(icao2,more){let place3=await this.from.load(icao2);return this.last=icao2,placed(place3)?this.add(
place3,text(icao2==null?void 0:icao2.ident),icao2,more):this.whole=!1,place3}async legs(legs2){for(let leg2 of list(legs2)){let icao2=leg2==null?void 0:leg2.fixIcaoStruct,
limit2=LIMITS[leg2==null?void 0:leg2.altDesc],feet=Math.round((leg2==null?void 0:leg2.altitude1)*FEET);!text(icao2==null?void 0:icao2.ident)||icao2.type==="R"||
icao2.type==="A"||await this.look(icao2,limit2&&feet>0?{feet,limit:limit2}:{})}}async airway(via2,to){var _a;let from=this.last,goal=keyOf(to);if(!(!via2||!from))
for(let way2 of["nextIcaoStruct","prevIcaoStruct"]){let passed=[],seen=new Set([keyOf(from)]),at=await this.from.load(from);for(let i=0;i<AIRWAY&&at;i++){let next=(_a=
named(at.routes,via2))==null?void 0:_a[way2],key=keyOf(next);if(key===goal){for(let one of passed)this.add(one,text(one.icaoStruct.ident),one.icaoStruct);return}
if(!text(next==null?void 0:next.ident)||seen.has(key))break;seen.add(key),at=await this.from.load(next),at&&passed.push(at)}}}};async function enroute(found,leg2,from){
var _a,_b;let icao2=leg2==null?void 0:leg2.fixIcao,{altitude:height3,isFlightLevel}=(_a=leg2==null?void 0:leg2.altitude)!=null?_a:{},feet=Number(height3)*(isFlightLevel&&
height3<1e3?100:1),more=feet>0?{feet,limit:"at"}:{},ident=text(icao2==null?void 0:icao2.ident)||text(leg2==null?void 0:leg2.name);if(leg2!=null&&leg2.hasLatLon)
return found.add(leg2,ident||"WPT",void 0,more);if(leg2!=null&&leg2.hasPointBearingDistance){let at=await from.load(leg2.referenceIcao);if(!placed(at)){found.whole=
!1;return}return found.add(beyond(at,Number(leg2.bearing),Number(leg2.distance)),ident||text((_b=leg2.referenceIcao)==null?void 0:_b.ident),void 0,more)}text(icao2==
null?void 0:icao2.ident)&&(await found.airway(text(leg2.via),icao2),await found.look(icao2,more))}async function resolve(route,from){var _a,_b,_c,_d,_e,_f,_g;let found=new Found(
from),{departureRunway,destinationRunway,approach}=route!=null?route:{};if(text((_a=route==null?void 0:route.departureAirport)==null?void 0:_a.ident)){let airport=await found.
look(route.departureAirport),out=named(airport==null?void 0:airport.departures,route.departure);await found.legs((_b=list(out==null?void 0:out.runwayTransitions).
find(one=>runs(one,departureRunway)))==null?void 0:_b.legs),await found.legs(out==null?void 0:out.commonLegs),await found.legs((_c=named(out==null?void 0:out.enRouteTransitions,
route.departureTransition))==null?void 0:_c.legs)}for(let leg2 of list(route==null?void 0:route.enroute))await enroute(found,leg2,from);if(text((_d=route==null?
void 0:route.destinationAirport)==null?void 0:_d.ident)){let airport=await from.load(route.destinationAirport),arrival=named(airport==null?void 0:airport.arrivals,
route.arrival);await found.legs((_e=named(arrival==null?void 0:arrival.enRouteTransitions,route.arrivalTransition))==null?void 0:_e.legs),await found.legs(arrival==
null?void 0:arrival.commonLegs),await found.legs((_f=list(arrival==null?void 0:arrival.runwayTransitions).find(one=>runs(one,destinationRunway)))==null?void 0:_f.
legs);let kind=text(approach==null?void 0:approach.type).toUpperCase(),last2=kind&&list(airport==null?void 0:airport.approaches).find(one=>KINDS[Number(one==null?
void 0:one.approachType)]===kind&&runs(one,approach.runway)&&text(one==null?void 0:one.approachSuffix)===text(approach.suffix));last2&&(await found.legs((_g=named(
last2.transitions,route.approachTransition))==null?void 0:_g.legs),await found.legs(last2.finalLegs)),await found.look(route.destinationAirport)}return found}function planned(ask2,from){
let known="",fixes=[];return async()=>{var _a;let route=await ask2(),now=(_a=JSON.stringify(route))!=null?_a:"";if(now!==known){let found=await resolve(route,from);
fixes=found.fixes,known=found.whole?now:""}return fixes}}var list2=value3=>Array.isArray(value3)?value3:[],text2=value3=>String(value3!=null?value3:"").trim(),runwayName=(number3,mark)=>`RW${text2(number3).padStart(2,
"0")}${letter(mark)}`,serves=(one,runway)=>{var _a;return!runway||runwayName(one==null?void 0:one.runwayNumber,(_a=one==null?void 0:one.runwayDesignation)!=null?
_a:one==null?void 0:one.runwayDesignator)===runway.name},items=(all,name,fits=()=>!0)=>list2(all).map((one,index)=>({one,index})).filter(({one})=>fits(one)).map(
({one,index})=>({name:name(one),index})).filter(one=>one.name),ways=(one,runway)=>!list2(one==null?void 0:one.runwayTransitions).length||list2(one.runwayTransitions).
some(way2=>serves(way2,runway)),departures=(airport,runway)=>items(airport.departures,one=>text2(one==null?void 0:one.name),one=>ways(one,runway)),arrivals=(airport,runway)=>items(
airport.arrivals,one=>text2(one==null?void 0:one.name),one=>ways(one,runway)),WORDS={VORDME:"VOR/DME",NDBDME:"NDB/DME"};function approachName(one){var _a,_b;let kind=(_a=
KINDS[Number(one==null?void 0:one.approachType)])!=null?_a:"";if(!kind)return text2(one==null?void 0:one.name).slice(0,12);let runway=Number(one==null?void 0:one.
runwayNumber)>0?runwayName(one.runwayNumber,one.runwayDesignator).slice(2):"";return[(_b=WORDS[kind])!=null?_b:kind,runway,text2(one==null?void 0:one.approachSuffix)].
filter(Boolean).join(" ")}var approaches=(airport,runway)=>items(airport.approaches,approachName,one=>serves(one,runway)||!(Number(one==null?void 0:one.runwayNumber)>
0)),transitions=procedure=>{var _a;return items((_a=procedure==null?void 0:procedure.enRouteTransitions)!=null?_a:procedure==null?void 0:procedure.transitions,one=>text2(
one==null?void 0:one.name))};function chosen(all,name,index,transition,runway){var _a;let one=list2(all)[index],way2=list2((_a=one==null?void 0:one.enRouteTransitions)!=
null?_a:one==null?void 0:one.transitions)[transition];return{name,index,transition:text2(way2==null?void 0:way2.name),transitionIndex:way2?transition:-1,runwayIndex:list2(
one==null?void 0:one.runwayTransitions).findIndex(way3=>serves(way3,runway))}}var LEAVE=[8,9,10,11,16],HOLDS=[12,13,14];async function legsOf(raws,part,base,airport){
let found=[],places=await Promise.all(raws.map(raw=>place(raw,base,airport)));return raws.forEach((raw,i)=>{let feet=Math.round(Number(raw==null?void 0:raw.altitude1)*
FEET),limit2=LIMITS[raw==null?void 0:raw.altDesc],speed=Math.round(Number(raw==null?void 0:raw.speedRestriction)),at=places[i],before=found.filter(leg2=>leg2.at).
pop(),more=__spreadValues(__spreadValues({},limit2&&feet>0&&{feet,limit:limit2}),speed>0&&raw.speedRestrictionDesc!==0&&{speed}),again=!!at&&!!before&&keyOf(at.
icao)===keyOf(before.icao)&&(LEAVE.includes(raw==null?void 0:raw.type)||HOLDS.includes(raw==null?void 0:raw.type)||i>0&&found[found.length-1]===before);again&&(found[found.
indexOf(before)]=__spreadValues(__spreadValues({},before),more)),!at||again?found.push({part,ident:"",raw}):found.push(__spreadValues(__spreadProps(__spreadValues(
{},at),{part,raw}),more))}),found}async function place(raw,base,airport){let icao2=raw==null?void 0:raw.fixIcaoStruct;if(!text2(icao2==null?void 0:icao2.ident)||
icao2.type==="A")return;if(icao2.type!=="R"){let one=await base.load(icao2);return one&&__spreadProps(__spreadValues({},legOf(one)),{icao:icao2})}let runway=base.
runways(airport).find(one=>one.name===text2(icao2.ident));return runway&&{part:"approach",ident:runway.name,at:{lat:runway.lat,lon:runway.lon},icao:icao2}}async function departureLegs(airport,way2,base){
var _a,_b;let one=list2(airport.departures)[way2.index];return(await legsOf([...list2((_a=list2(one==null?void 0:one.runwayTransitions)[way2.runwayIndex])==null?
void 0:_a.legs),...list2(one==null?void 0:one.commonLegs),...list2((_b=list2(one==null?void 0:one.enRouteTransitions)[way2.transitionIndex])==null?void 0:_b.legs)],
"departure",base,airport)).map(leg2=>{var _a2;return((_a2=leg2.icao)==null?void 0:_a2.type)==="R"?{part:leg2.part,ident:"",raw:leg2.raw}:leg2})}function arrivalLegs(airport,way2,base){
var _a,_b;let one=list2(airport.arrivals)[way2.index];return legsOf([...list2((_a=list2(one==null?void 0:one.enRouteTransitions)[way2.transitionIndex])==null?void 0:
_a.legs),...list2(one==null?void 0:one.commonLegs),...list2((_b=list2(one==null?void 0:one.runwayTransitions)[way2.runwayIndex])==null?void 0:_b.legs)],"arrival",
base,airport)}async function approachLegs(airport,way2,base){var _a;let one=list2(airport.approaches)[way2.index],[down2,missed]=await Promise.all([legsOf([...list2(
(_a=list2(one==null?void 0:one.transitions)[way2.transitionIndex])==null?void 0:_a.legs),...list2(one==null?void 0:one.finalLegs)],"approach",base,airport),legsOf(
list2(one==null?void 0:one.missedLegs),"missed",base,airport)]);return{down:down2,missed}}var MOST2=100,order=leg2=>leg2?PARTS.indexOf(leg2.part):0,flown=leg2=>!!(leg2!=null&&leg2.at)&&leg2.part!=="missed";function renew(plan,legs2,more={}){if(legs2.
filter(leg2=>leg2.at).length>MOST2)throw new Refused("FLIGHT PLAN FULL");let from=-1;for(let i=Math.min(plan.active,plan.legs.length)-1;i>=0&&from<0;i--)flown(plan.
legs[i])&&(from=legs2.indexOf(plan.legs[i]));let active2=from+1;for(from<0&&(active2=Math.max(1,legs2.findIndex(leg2=>plan.legs.indexOf(leg2)>=plan.active)));active2<
legs2.length&&!flown(legs2[active2]);)active2++;return __spreadProps(__spreadValues(__spreadValues({},plan),more),{legs:legs2,active:Math.max(1,Math.min(active2,
Math.max(1,last(legs2))))})}function last(legs2){let found=legs2.length-1;for(;found>0&&!flown(legs2[found]);)found--;return found}var only=(plan,...parts)=>plan.
legs.filter(leg2=>parts.includes(leg2.part)),closed=plan=>only(plan,"arrival","approach","destination").length>0;function join(parts,gaps){let whole2=[];for(let part of parts){
let first=part.findIndex(leg2=>leg2.at),before=whole2[last(whole2)];if(first<0||!before){whole2.push(...part);continue}if(part[0].gap){whole2.push(...part);continue}
let later=part.reduce((found,leg2,i)=>same(before,leg2)?i:found,-1),earlier=whole2.findIndex(leg2=>same(leg2,part[first]));if(later>=0)whole2.push(...part.slice(
later+1));else if(earlier>0)whole2=[...whole2.slice(0,earlier),...part];else{let loose=gaps&&order(before)>0&&part[first].part!=="destination";whole2.push(...loose?
[{part:part[first].part,ident:"",gap:!0}]:[],...part)}}return whole2}function setOrigin(plan,leg2,takeoff){var _a;let rest=plan.legs.filter(one=>order(one)>1);(_a=
rest[0])!=null&&_a.gap&&rest.shift();let _b=plan,{departure:_}=_b,kept=__objRest(_b,["departure"]);return __spreadProps(__spreadValues({},kept),{origin:leg2.icao,
takeoff,legs:[__spreadProps(__spreadValues({},leg2),{part:"origin"}),...rest],active:1})}function setDestination(plan,leg2,landing){let _a=plan,{arrival:_,approach:__}=_a,
kept=__objRest(_a,["arrival","approach"]),rest=plan.legs.filter(one=>order(one)<=2),legs2=closed(plan)?[...rest,__spreadProps(__spreadValues({},leg2),{part:"des\
tination"})]:rest;return renew(kept,legs2,{destination:leg2.icao,landing})}function partAt(legs2,index){var _a;let[before,after2]=[order(legs2[index-1]),order((_a=
legs2[index])!=null?_a:{part:"destination"})];return before<=2&&after2>=2?"enroute":PARTS[after2]==="destination"?PARTS[before]:PARTS[after2]}var open=plan=>plan.
legs.filter(leg2=>order(leg2)<=2).length;function insert(plan,index,added){var _a,_b;if(index<1||!added.length)throw new Refused("INVALID ENTRY");let{legs:legs2,
destination}=plan,end=added[added.length-1],gap=(_a=legs2[index])==null?void 0:_a.gap,before=legs2.slice(0,index),rest=legs2.slice(gap?index+1:index),again=rest.
findIndex(leg2=>same(leg2,end));if(again>=0)return renew(plan,[...before,...added.slice(0,-1).map(leg2=>__spreadProps(__spreadValues({},leg2),{part:partAt(legs2,
index)})),...rest.slice(again)]);if(destination&&((_b=end.icao)==null?void 0:_b.type)==="A"&&end.icao.ident===destination.ident&&!closed(plan))return renew(plan,
[...before,...added.slice(0,-1),__spreadProps(__spreadValues({},end),{part:"destination"})]);let part=partAt(legs2,index),after2=rest[0]&&__spreadProps(__spreadValues(
{},rest[0]),{via:void 0});if(before.length&&same(before[before.length-1],added[0]))throw new Refused("INVALID ENTRY");return renew(plan,[...before,...added.map(
leg2=>__spreadProps(__spreadValues({},leg2),{part})),...after2&&rest[0].via?[after2,...rest.slice(1)]:rest])}var HERE="PPOS";function direct(plan,index,here){let to=plan.
legs[index];if(index<1||!flown(to))throw new Refused("INVALID ENTRY");let behind=plan.legs.slice(0,Math.max(1,Math.min(plan.active,index))).filter(leg2=>leg2.ident!==
HERE);return __spreadProps(__spreadValues({},plan),{active:behind.length+1,legs:[...behind,__spreadProps(__spreadValues({},here),{part:to.part}),__spreadProps(__spreadValues(
{},to),{via:void 0}),...plan.legs.slice(index+1)]})}function remove(plan,index){if(!plan.legs[index])throw new Refused("INVALID DELETE");if(index===0)return EMPTY;
let legs2=plan.legs.filter((_,i)=>i!==index),next=legs2[index];return next!=null&&next.via&&(legs2[index]=__spreadProps(__spreadValues({},next),{via:void 0})),renew(
plan,legs2)}function limit(plan,index,more){return __spreadProps(__spreadValues({},plan),{legs:plan.legs.map((leg2,i)=>i===index?__spreadValues(__spreadValues({},
leg2),more):leg2)})}function setDeparture(plan,takeoff,departure,legs2,gaps=!0){var _a;let rest=plan.legs.filter(one=>order(one)>1);(_a=rest[0])!=null&&_a.gap&&
rest.shift();let way2=departure?legs2:[];return renew(plan,join([only(plan,"origin"),way2,rest],gaps),{takeoff,departure})}function setLanding(plan,end,_a,gaps=!0){
var _b=_a,{landing,arrival,approach}=_b,ways2=__objRest(_b,["landing","arrival","approach"]);let{arrivalLegs:arrivalLegs2,approachLegs:approachLegs2,missedLegs}=ways2,
start=plan.legs.filter(one=>order(one)<=2),down2=approachLegs2.some(leg2=>{var _a2;return((_a2=leg2.icao)==null?void 0:_a2.type)==="R"}),way2=join([start,arrivalLegs2,
approachLegs2,down2?[]:[__spreadProps(__spreadValues({},end),{part:"destination"})]],gaps);return renew(plan,[...way2,...missedLegs],{landing,arrival,approach})}
function divert(plan,airport){let _a=plan,{arrival:_,approach:__,landing:___,alternate:____,alternateAt:_____}=_a,kept=__objRest(_a,["arrival","approach","landi\
ng","alternate","alternateAt"]),start=plan.legs.map((leg2,i)=>({leg:leg2,i})).filter(({leg:leg2})=>leg2.part!=="missed"&&!leg2.gap),legs2=start.map(({leg:leg2})=>order(
leg2)>2?__spreadProps(__spreadValues({},leg2),{part:"enroute"}):leg2),active2=start.findIndex(({i})=>i>=plan.active);return __spreadProps(__spreadValues({},kept),
{destination:airport.icao,active:active2<1?legs2.length:active2,legs:[...legs2,__spreadProps(__spreadValues({},airport),{part:"destination"})]})}function shown(plan){
let found=[],gap=!1;return plan.legs.forEach((leg2,i)=>{if(leg2.gap&&(gap=!0),!leg2.at||!flown(leg2))return;let{ident,feet,limit:limit2,speed,hold}=leg2;found.push(
__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({ident},leg2.at),{leg:i}),feet?{feet,limit:limit2}:{}),speed?{speed}:{}),
hold&&{hold}),gap&&found.length?{gap}:{})),gap=!1}),found}function caught(plan,here,track){let places=shown(plan);return places.length<2?plan:__spreadProps(__spreadValues(
{},plan),{active:places[nearest(places,here,track).index].leg})}var LINES=6,Chooser=class{constructor(brain){this.kind="departure";this.brain=brain}prompt(kind){return{go:"procedure",run:()=>this.open(kind)}}async open(kind){
let{plan,base}=this.brain,icao2=kind==="departure"?plan.origin:plan.destination;if(!icao2||this.brain.busy)return"NOT AVAILABLE";let airport=await base.load(icao2).
catch(()=>{});if(!airport)return"NOT IN DATA BASE";let start=kind==="departure";Object.assign(this,{kind,airport,review:void 0,runway:start?plan.takeoff:plan.landing,
main:start?plan.departure:plan.arrival,approach:start?void 0:plan.approach}),this.list=start&&!this.runway?"RUNWAYS":void 0}get all(){var _a,_b;return this.kind===
"departure"?(_a=this.airport)==null?void 0:_a.departures:(_b=this.airport)==null?void 0:_b.arrivals}offers(list4){let airport=this.airport,{runway}=this,next=after2=>{
this.list=after2},none=(mine,choose2)=>({name:"NONE",mine,choose:choose2}),ways2=(one,all,keep)=>[none(one.transitionIndex<0,()=>keep(chosen(all,one.name,one.index,
-1,runway))),...transitions(all==null?void 0:all[one.index]).map(({name,index})=>({name,mine:index===one.transitionIndex,choose:()=>keep(chosen(all,one.name,one.
index,index,runway))}))],main=(found,after2)=>[none(!this.main,()=>{this.main=void 0,next()}),...found.map(({name,index})=>{var _a;return{name,mine:index===((_a=
this.main)==null?void 0:_a.index),choose:()=>{this.main=chosen(this.all,name,index,-1,runway),next(transitions(this.all[index]).length?after2:void 0)}}})];switch(list4){case"\
RUNWAYS":return this.brain.base.runways(airport).map(one=>({name:one.name,mine:one.name===(runway==null?void 0:runway.name),choose:()=>{this.land(one),next(this.
kind==="departure"?"SIDS":void 0)}}));case"SIDS":return main(departures(airport,runway),"DEPARTURE TRANS");case"STARS":return main(arrivals(airport,runway),"ARR\
IVAL TRANS");case"APPROACHES":return[none(!this.approach,()=>{this.approach=void 0,next()}),...approaches(airport,runway).map(({name,index})=>{var _a;return{name,
mine:index===((_a=this.approach)==null?void 0:_a.index),choose:()=>{let one=airport.approaches[index],called=runwayName(one.runwayNumber,one.runwayDesignator),to=this.
brain.base.runways(airport).find(({name:name2})=>name2===called);to&&this.land(to),this.approach=chosen(airport.approaches,name,index,-1),next(transitions(one).
length?"APPROACH TRANS":void 0)}}})];case"APPROACH TRANS":return this.approach?ways2(this.approach,airport.approaches,way2=>{this.approach=way2,next()}):[];default:
return this.main?ways2(this.main,this.all,way2=>{this.main=way2,next()}):[]}}land(runway){let airport=this.airport,{main,approach,kind}=this;this.runway=runway;
let offered=kind==="departure"?departures(airport,runway):arrivals(airport,runway);this.main=main&&offered.some(one=>one.index===main.index)?chosen(this.all,main.
name,main.index,main.transitionIndex,runway):void 0,approach&&!approaches(airport,runway).some(one=>one.index===approach.index)&&(this.approach=void 0)}async made(){
let{airport,runway,main,approach,brain:{base,plan}}=this;if(!airport)throw new Refused("NOT IN DATA BASE");if(this.kind==="departure")return setDeparture(plan,runway,
main,main?await departureLegs(airport,main,base):[]);let{down:down2,missed}=approach?await approachLegs(airport,approach,base):{down:[],missed:[]};return setLanding(
plan,legOf(airport),{landing:runway,arrival:main,approach,arrivalLegs:main?await arrivalLegs(airport,main,base):[],approachLegs:down2,missedLegs:missed})}activate(){
return{go:"plan",run:()=>this.brain.attempt(()=>this.made())}}async look(){try{this.review=await this.made();return}catch(wrong){return wrong instanceof Refused?
wrong.words:"NOT IN DATA BASE"}}page(now,asked){let name=this.kind.toUpperCase();return this.airport?this.review?this.reviewed(this.review,now,asked):this.list?
this.listed(this.list,asked):this.summary(`${this.airport.icaoStruct.ident} ${name}`):new Page(name)}back(page){return page.prompt(8,"LINE_L4",this.kind.toUpperCase(),
{go:"procedure",run:()=>{this.list=this.review=void 0}})}listed(list4,asked){let offers=this.offers(list4),sheets=Math.max(1,Math.ceil(offers.length/LINES)),sheet=clamp(
asked,1,sheets),page=new Page(list4,sheet,sheets);return offers.slice(sheet*LINES-LINES,sheet*LINES).forEach(({name,mine,choose:choose2},i)=>{let row=3+i%3*2,key=`\
LINE_${i<3?"L":"R"}${i%3+1}`,words=name.slice(0,11),how={colour:"green",inverse:mine};i<3?page.put(row,0,words,how):page.right(row,words,how),page.keys[key]={go:"\
procedure",run:choose2}}),offers.length||page.put(4,5,"NOT IN DATA BASE",{colour:"amber"}),this.back(page)}summary(title){let page=new Page(title),start=this.kind===
"departure",{main,approach,runway}=this,line2=(n,side,label,value3,list4)=>{let row=1+n*2,key=`LINE_${side}${n}`;side==="L"?page.put(row-1,1,label,{small:!0}):page.
right(row-1,label+" ",{small:!0}),page.prompt(row,key,"",{go:"procedure",run:()=>{this.list=list4}});let words=(value3||"-----").slice(0,10),how={colour:value3?
"green":"white"};page.put(row,side==="L"?1:23-words.length,words,how)};return line2(1,"L","RUNWAY",runway==null?void 0:runway.name,"RUNWAYS"),line2(2,"L",start?
"SID":"STAR",main==null?void 0:main.name,start?"SIDS":"STARS"),main&&line2(3,"L","TRANSITION",main.transition,start?"DEPARTURE TRANS":"ARRIVAL TRANS"),start||line2(
1,"R","APPROACH",approach==null?void 0:approach.name,"APPROACHES"),approach&&line2(2,"R","APPR TRANS",approach.transition,"APPROACH TRANS"),page.prompt(8,"LINE_\
L4","REVIEW",{go:"procedure",run:()=>this.look()}).prompt(8,"LINE_R4","ACTIVATE",this.activate())}reviewed(plan,now,asked){let places=shown(plan),mine=this.kind===
"departure"?["departure"]:["arrival","approach","destination"],rows=places.map((to,i)=>{let from=places[i-1],flown2=from&&leg(from,to);return __spreadValues({ident:to.
ident,height:to.feet,limit:to.limit,speed:to.speed,mine:mine.includes(plan.legs[to.leg].part)},flown2&&{course:flown2.course-now.magvar,miles:flown2.miles})}).filter(
one=>one.mine),sheets=Math.max(1,Math.ceil(rows.length/3)),sheet=clamp(asked,1,sheets),page=new Page("PROCEDURE",sheet,sheets);return rows.slice(sheet*3-3,sheet*
3).forEach((place3,i)=>placeLine(page,i,place3,"green",null)),rows.length||page.put(4,6,"NO WAYPOINTS"),this.back(page).prompt(8,"LINE_R4","ACTIVATE",this.activate())}};var LEFT=34,WIDE=(800-2*LEFT)/24,TOP=40,HIGH3=56,middle=column=>LEFT+(column+.5)*WIDE,height=row=>TOP+(row-1)*HIGH3;function drawFms(pen,{page,pad,alert}){for(let piece of page.
pieces)write(pen,piece);let y=height(9);pen.line([[LEFT+14,y-18],[LEFT+6,y-18],[LEFT+6,y+18],[LEFT+14,y+18]]),pen.line([[786-LEFT,y-18],[794-LEFT,y-18],[794-LEFT,
y+18],[786-LEFT,y+18]]),write(pen,{row:9,at:1,words:pad,colour:alert?"amber":"white",small:!1,inverse:!1})}function write(pen,{row,at,words,colour:colour2,small,
inverse}){let y=height(row)+(small?4:0),size=small?24:32;inverse&&pen.box(LEFT+at*WIDE-2,y-22,words.length*WIDE+4,44,{fill:colour2,bare:!0});let ink=inverse?"bl\
ack":colour2,width=small?3.4:4.4,narrow=small?1.3:1.25;[...words].forEach((letter2,i)=>{let x=middle(at+i);if(letter2==="\u25C0"||letter2==="\u25B6"){let way2=letter2===
"\u25C0"?-1:1;pen.shape([[x+way2*9,y],[x-way2*7,y-12],[x-way2*7,y+12]],{fill:ink,bare:!0})}else if(letter2!==" "){pen.text(letter2,x,y,{size,narrow,width,colour:ink});
let[aside,up]=[size*.15,size*.2];letter2==="0"&&pen.line([[x-aside,y+up],[x+aside,y-up]],{colour:ink,width:width*.8})}})}var CDU="ws://localhost:8320/winwing/cdu-captain",ROWS=14,PAGE=[1,2,3,4,5,6,7,9],INDEX=[1,3,4,5,6,7,8,9],INKS={white:"w",green:"g",amber:"a",orange:"a",cyan:"c",
magenta:"m",red:"r",yellow:"y",blue:"o",grey:"e"},GLYPHS={"\u25C0":"\u2190","\u25B6":"\u2192","\u25A1":"\u2610"};function screen(page,pad,alert){let cells=Array.
from({length:ROWS*24},()=>[]),write2=(row,{at,words,colour:colour2,small,inverse})=>{[...words].forEach((letter2,i)=>{var _a,_b;let column=at+i;column<0||column>=
24||letter2===" "&&!inverse||(cells[(row-1)*24+column]=[(_a=GLYPHS[letter2])!=null?_a:letter2,(_b=INKS[colour2])!=null?_b:"w",small?1:0,inverse?1:0])})};if(page){
let down2=page.index?INDEX:PAGE;for(let piece of page.pieces)write2(down2[piece.row-1],piece);let plain={small:!1,inverse:!1};write2(ROWS,__spreadProps(__spreadValues(
{},plain),{at:0,words:"[",colour:"white"})),write2(ROWS,__spreadProps(__spreadValues({},plain),{at:23,words:"]",colour:"white"})),write2(ROWS,__spreadProps(__spreadValues(
{},plain),{at:1,words:pad,colour:alert?"amber":"white"}))}return JSON.stringify({Target:"Display",Data:cells})}var DARK=screen(void 0,"",!1);var Flight=class{constructor(){this.gone=0;this.burnt=0;this.air=0;this.ground=0}follow(now,seconds){let flying=!(now.ground>.5);if(this.flying===!1&&flying&&now.
cas>50&&((this.on===void 0||now.time-this.on>60||now.time<this.on)&&(this.off=now.time,this.gone=this.burnt=this.air=this.ground=0),this.on=void 0),this.flying&&
!flying&&this.off!==void 0&&(this.on=now.time),(this.flying===void 0||flying===!1||now.cas>50)&&(this.flying=flying),this.off===void 0||this.on!==void 0)return;
let hours=seconds/3600;this.gone+=seconds,this.burnt+=Math.max(0,now.flow1+now.flow2)*hours,this.air+=Math.max(0,now.tas)*hours,this.ground+=Math.max(0,now.speed)*
hours}};var failed=value3=>value3>.5&&value3<2.5;var own=name=>[`L:DO328_${name}`,"number"],LIMITER={rudderFree:own("RUDDER_LIMIT"),rudderFed:["ESS:B12 BUS_1:B05","supply"],rudderTest:own("TEST_TAB_LOCK_ACTR"),
rudderStuck:own("FAIL_RUDDER_LIMIT_STUCK"),rudderBroken:own("FAIL_RUDDER_LIMIT")},LIMITING={rudderFree:0,rudderFed:1,rudderTest:0,rudderStuck:0,rudderBroken:0};var FEEDS={adc:["ESS:A15","BUS_2:B28"],ahrsMain:["NON_ESS_1:WALL_L_F1","BUS_2:C28"],ahrsAux:["ESS:A25","NON_ESS_1:WALL_L_F2"],iac:["ESS:A14","BUS_2:B27"],dauA:[
"ESS:A09","ESS:A10"],dauB:["BUS_1:A08","BUS_2:C27"],control:["ESS:A16","NON_ESS_2:WALL_R_N3"],radar:["ESS:B18 NON_ESS_1:WALL_L_G9","NON_ESS_2:WALL_R_P5"],nav:["\
ESS:B20","NON_ESS_2:WALL_R_P1"],dme:["ESS:B21","NON_ESS_2:WALL_R_P2"],adf:["BUS_1:B02","NON_ESS_2:WALL_R_P3"],atc:["ESS:B22","NON_ESS_2:WALL_R_O2"],com:["ESS:B2\
3 COM1_HOT","BUS_1:B01"],tone:["ESS:A17","NON_ESS_2:WALL_R_N2"],rmu:["BUS_1:A07 ESS:A23","BUS_2:REAR_U1 ESS:A24"],vane:["ESS:A19","NON_ESS_2:WALL_R_N5"]},FAULTS={
adc:["ADC_1","ADC_2"],ahrs:["AHRS_1","AHRS_2"],iac:["IAC_1","IAC_2"],sg:["SG_1","SG_2"],fwc:["FWC_1","FWC_2"],dauA:["DAU_1A","DAU_2A"],dauB:["DAU_1B","DAU_2B"],
control:["DISP_CTRL_1","DISP_CTRL_2"],radar:["RAD_ALT_1","RAD_ALT_2"],vane:["AOA_LH","AOA_RH"],shaker:["SHAKER_LH","SHAKER_RH"],com:["COM_1","COM_2"],nav:["NAV_\
1","NAV_2"],dme:["DME_1","DME_2"],adf:["ADF_1","ADF_2"],atc:["ATC_1","ATC_2"],rmu:["RMU_1","RMU_2"],adcWrong:["ADC_WRONG_1","ADC_WRONG_2"],ahrsWrong:["AHRS_WRON\
G_1","AHRS_WRONG_2"],radarWrong:["RAD_ALT_WRONG_1","RAD_ALT_WRONG_2"],navWrong:["NAV_WRONG_1","NAV_WRONG_2"],probe:["TAT_PROBE_1","TAT_PROBE_2"],engineApart:["D\
AU_DIFF_ENG_LH","DAU_DIFF_ENG_RH"],fuelApart:["DAU_DIFF_FUEL_LH","DAU_DIFF_FUEL_RH"]};function units(...names){let found={};for(let name of names)for(let i of[0,
1])name in FEEDS&&(found[`${name}Fed${i+1}`]=[FEEDS[name][i],"supply"]),name in FAULTS&&(found[`${name}Fail${i+1}`]=[`L:DO328_FAIL_${FAULTS[name][i]}`,"number"]);
return found}function working(...names){let found={};for(let key of Object.keys(units(...names)))found[key]=key.includes("Fed")?1:0;return found}var REVERSION={
sourceAtt:["L:DO328_SOURCE_ATT_HDG","number"],sourceAdc:["L:DO328_SOURCE_ADC","number"],sourceSg:["L:DO328_SOURCE_SG","number"],sourceDau:["L:DO328_SOURCE_DAU",
"number"],reversionFail:["L:DO328_FAIL_REV_CTRL","number"]},NORMAL={sourceAtt:1,sourceAdc:1,sourceSg:1,sourceDau:1,reversionFail:0},value=(now,key)=>{var _a;return Number(
(_a=now[key])!=null?_a:NaN)},works=(now,unit,n)=>!(value(now,`${unit}Fed${n}`)<.5)&&!failed(value(now,`${unit}Fail${n}`));var tempered=now=>works(now,"probe",1)||works(now,"probe",2);var MOST3=30,START=10,END=25,TURN4=90;function check(plan,found,now){var _a;if(!found||now.ground>.5)return!1;let{places,index}=found,[from,to,next]=[places[index-
1],places[index],places[index+1]];return!["enroute","destination"].includes((_a=plan.legs[to.leg])==null?void 0:_a.part)||to.gap||course(places[0],now).distance<
START||found.rest<END?!1:!next||found.distance>2||Math.abs(between(course(from,to).bearing,course(to,next).bearing))<=TURN4}var offsetOf=miles=>miles?`${miles<0?
"L":"R"}${Math.abs(miles).toFixed(1)}`:"",Offset=class{constructor(){this.miles=0}enter(entry,plan,found,now){let parts=/^([LR])(\d{1,2}(?:\.\d)?)$/.exec(entry),
miles=Number(parts==null?void 0:parts[2]);return!parts||!(miles>0)||miles>MOST3?Promise.resolve("INVALID ENTRY"):check(plan,found,now)?(this.miles=parts[1]==="L"?
-miles:miles,Promise.resolve(void 0)):Promise.resolve("UNABLE OFFSET")}};var kilos=value3=>String(Math.round(clamp(value3,0,99999)));function progress1(now,{perf},tuned2){let page=new Page("PROGRESS",1,3),places=placesOf(now),ahead=perf.
ahead(now,places);page.put(2,1,"TO",{small:!0}).put(2,7,"DIST",{small:!0}).put(2,13,"ETE",{small:!0}).right(2,"FUEL",{small:!0}).put(4,1,"DEST",{small:!0});let line2=(row,n,colour2)=>{
var _a;let place3=places[n],then=ahead[n];page.put(row,0,(_a=place3==null?void 0:place3.ident)!=null?_a:"-----",{colour:colour2}),page.put(row,7,milesOf(place3==
null?void 0:place3.far),{colour:"green"}).put(row,13,spanOf(then==null?void 0:then.seconds),{colour:"green"});let left=then&&perf.weights(now).fuel-then.fuel,short=left!==
void 0&&left<0;page.right(row,left===void 0?"----":kilos(left),{colour:short?"amber":"green"})};line2(3,1,"magenta"),line2(5,Math.max(1,places.length-1),"green"),
page.put(6,1,"GPS",{small:!0,colour:"green"}).right(6,"1 LRN USED",{small:!0,colour:"green"});let radio=(there2,ident,mhz,mine)=>{if(!(there2>.5&&mhz>100&&mhz<1e3))
return"---.--";let name=ident.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4);return`${name&&name.length<4?name+" ":name}${mhz.toFixed(2)}${mine===void 0||Math.
abs(mine-mhz)>.005?"R":"M"}`};return page.put(7,0,radio(now.navThere1,now.ident1,now.nav1,tuned2[0]),{colour:"green"}),page.right(7,radio(now.navThere2,now.ident2,
now.nav2,tuned2[1]),{colour:"green"}),page.put(8,7,"<-SELECT->",{small:!0}),page.prompt(8,"LINE_L4","NAV 1",{go:"tune"}).prompt(8,"LINE_R4","NAV 2",{go:"tune"})}
function progress2(now,brain){let page=new Page("PROGRESS",2,3),{speed,wanted,wantedSpeed}=now,{perf}=brain,both=miles=>miles===void 0||!(miles>=0)||speed<40?"-\
--NM/--+--":`${milesOf(miles)}NM/${spanOf(miles/speed*3600)}`,{top,start}=brain.ends(now),order2=(value3,most)=>value3>0&&value3<most?String(Math.round(value3)):
"---";page.label(2,"SPD/ALT CMD","VS AT TOD"),page.put(3,0,`${order2(wantedSpeed,1e3)}/${order2(wanted,6e4)}`,{colour:"blue"});let sink=start===void 0||speed<40?
"----":`${Math.round(speed/60*perf.slope/100)*100}\u2193`;return page.right(3,sink,{colour:"blue"}),page.label(4,"TOC","FUEL QTY").put(5,0,both(top),{colour:"gr\
een"}),page.right(5,kilos(now.fuel),{colour:"green"}),page.label(6,"TOD","GROSS WT").put(7,0,both(start),{colour:"green"}),page.right(7,kilos(now.weight),{colour:"\
green"}),page.prompt(8,"LINE_L4","AIR DATA",{go:"air"}).prompt(8,"LINE_R4","FLT SUM",{go:"summary"})}function progress3(now,brain){var _a;let page=new Page("PRO\
GRESS",3,3),aside=(_a=activeOf(now))==null?void 0:_a.aside;page.label(2,"CROSS TRACK","LAT OFFSET");let side=aside===void 0||Math.abs(aside)<.05?"":aside>0?"R":
"L";page.put(3,0,aside===void 0?"---":`${side}${Math.abs(clamp(aside,-99,99)).toFixed(1)}NM`,{colour:"green"});let beside2=offsetOf(brain.offset.miles);return page.
right(3,beside2||"---",{colour:"green"}),page.keys.LINE_R1=__spreadProps(__spreadValues({},beside2&&{copy:beside2,erase:()=>{brain.offset.miles=0}}),{enter:entry=>brain.
offset.enter(entry,brain.plan,brain.found,now)}),page.prompt(8,"LINE_L4","POS SENSORS",{go:"sensors"}).prompt(8,"LINE_R4","FLT SUM",{go:"summary"})}var windOf=now=>`${heading(
now.wind-now.magvar)}\xB0/${Math.round(clamp(now.windSpeed,0,999))}`;function placeOf(now){let write2=(value3,wide,letters)=>{let tenths=Math.round(Math.abs(clamp(
value3,-180,180))*600),whole2=Math.floor(tenths/600);return letters[value3<0?1:0]+String(whole2).padStart(wide,"0")+"\xB0"+((tenths-whole2*600)/10).toFixed(1).padStart(
4,"0")};return`${write2(now.lat,2,"NS")} ${write2(now.lon,3,"EW")}`}var progressPage=(now,sheet,brain,tuned2=[])=>sheet<=1?progress1(now,brain,tuned2):sheet===2?
progress2(now,brain):progress3(now,brain);function summaryPage(flight){let page=new Page("FLIGHT SUMMARY"),hours=flight.gone/3600,started=flight.off!==void 0,mean=miles=>hours>
.02?String(Math.round(miles/hours)):"---";return page.label(2,"T/O","LAND ").put(2,8,"ENROUTE",{small:!0}),page.put(3,0,clockOf(flight.off)+"Z",{colour:"green"}),
page.right(3,clockOf(flight.on)+"Z",{colour:"green"}),page.put(3,9,spanOf(started?flight.gone:void 0),{colour:"green"}),page.put(4,0,"FUEL USED",{small:!0}).right(
4,"AVG TAS/GS",{small:!0}),page.put(5,0,kilos(flight.burnt),{colour:"blue"}),page.right(5,`${mean(flight.air)}/${mean(flight.ground)}`,{colour:"blue"}),page.put(
6,1,"AIR",{small:!0}).put(6,6,"<--DIST-->",{small:!0}).right(6,"GROUND",{small:!0}),page.put(7,0,`${Math.round(flight.air)}NM`,{colour:"green"}),page.right(7,`${Math.
round(flight.ground)}NM`,{colour:"green"}),page.prompt(8,"LINE_R4","PROGRESS 3",{go:"progress",sheet:3})}var each=n=>({[`hold${n}`]:[`L:DO328_DME_HOLD_${n}`,"number"],[`heldThere${n}`]:[`NAV HAS DME:${n+2}`,"bool"],[`heldDme${n}`]:[`NAV DME:${n+2}`,"nautical miles"]}),
HOLD2=__spreadValues(__spreadValues({},each(1)),each(2)),FREE={hold1:0,hold2:0,heldThere1:0,heldThere2:0,heldDme1:0,heldDme2:0};var own2=name=>[`L:DO328_${name}`,"number"],PAIRS={bleedLeak:"BLEED_#_LEAK",bleedHot:"BLEED_#_OVHT",bleedPressed:"BLEED_#_OVPRSS",highValve:"BLEED_#_HP",mainValve:"\
BLEED_#_MAIN",packOpen:"PACK_#_OPEN",packHot:"PACK_#_OVHT",packFan:"PACK_#_FAN_FAIL",packStarved:"PACK_#_NO_APU",intakeBoot:"ICE_BOOT_INTAKE_#",iceLow:"ICE_AIR_\
#_LOW",iceBlind:"ICE_AIR_#_SENS_FAIL",propFail:"ICE_PROP_#_FAIL",hornFail:"ICE_HORNS_#_FAIL",pitotFail:"ICE_PITOT_#_FAIL",screenFail:"ICE_WINDSHIELD_#_FAIL",frontPane:"\
ICE_PANE_FRONT_#",sidePane:"ICE_PANE_SIDE_#"},PAIR_KEYS=Object.keys(PAIRS),of=key=>n=>own2(PAIRS[key].replace("#",n===1?"LH":"RH"));function filled(keys,make){let found={};
for(let key of keys)found[key]=make(key);return found}var AIR_EACH=filled(PAIR_KEYS,of);function twice(make){let found={};for(let key of PAIR_KEYS)for(let n of[
1,2])found[key+n]=make(key,n);return found}var AIR_PAIRS=twice((key,n)=>of(key)(n)),CABIN={systems:own2("SYSTEMS_STEPS"),cabinAltitude:["PRESSURIZATION CABIN AL\
TITUDE","feet"],ownAltitude:own2("CABIN_ALT"),cabinRate:["PRESSURIZATION CABIN ALTITUDE RATE","feet per minute"],ownRate:own2("CABIN_RATE"),cabinPressure:["PRES\
SURIZATION PRESSURE DIFFERENTIAL","psi"],ownPressure:own2("CABIN_PSI")},AIR_ONE=__spreadProps(__spreadValues({},CABIN),{crossValve:own2("BLEED_CROSS"),mixingFail:own2(
"REC_FAN_FAIL"),efisFanFail:own2("AIR_EFIS_FAN_FAIL"),avionicFanFail:own2("AIR_AVIONIC_FAN_FAIL"),cabinHeat:own2("CABIN_TEMP"),cockpitHeat:own2("COCKPIT_TEMP"),
cpcsFail:own2("CPCS_AUTO_FAIL"),cpcsDiffers:own2("CPCS_MISCOMPARE"),elevation:own2("LAND_ELEV"),elevationSet:own2("LAND_ELEV_SET"),boot1:own2("ICE_BOOT_1"),boot2:own2(
"ICE_BOOT_2"),boot3:own2("ICE_BOOT_3"),boot4:own2("ICE_BOOT_4"),boot5:own2("ICE_BOOT_5"),airfoilFail:own2("ICE_AIRFOIL_FAIL"),standbyPitotFail:own2("ICE_PITOT_S\
TBY_FAIL"),thermometerFail:own2("ICE_TAT_FAIL"),detected:own2("ICE_DETECTOR_TEST_ICE"),detectorFail:own2("ICE_DETECTOR_TEST_FAIL"),oxygen:own2("OXY_PERCENT"),oxygenFlows:own2(
"OXY_PAX_FLOW"),oxygenLittle:own2("OXY_QTY_LOW"),oxygenBlind:own2("OXY_QTY_FAIL"),crewLow:own2("OXY_CREW_LOW"),paxLow:own2("OXY_PAX_LOW")});var SILENT_EACH=filled(PAIR_KEYS,()=>0),SILENT_ONE=__spreadProps(__spreadValues({},filled(Object.keys(AIR_ONE),()=>0)),{elevation:1500,elevationSet:1}),HEALTHY_EACH=__spreadProps(
__spreadValues({},SILENT_EACH),{mainValve:1,packOpen:1,frontPane:1,sidePane:1}),SILENT_PAIRS=twice(()=>0),HEALTHY_PAIRS=twice(key=>HEALTHY_EACH[key]),HEALTHY_ONE=__spreadProps(
__spreadValues({},SILENT_ONE),{systems:100,ownAltitude:5300,ownPressure:6.6,cabinHeat:22,cockpitHeat:21,oxygen:100});var RUNNING="L:DO328_SYSTEMS_STEPS",OTHERWISE="CIRCUIT GENERAL PANEL ON",running=ask2=>ask2(RUNNING,"number")>0;var GUIDES="L:DO328_FGC_RUNS";function fed(supply,ask2){return running(ask2)?supply.split(" ").some(feed=>{let[bus,breaker]=feed.split(":");return ask2(`L:DO328_${bus.startsWith("INV_")?bus:
"DC_"+bus}_VOLTS`,"number")>=12&&!(breaker&&ask2(`L:DO328_BREAKER_${breaker}`,"number")>.5)})?1:0:ask2(OTHERWISE,"bool")>.5?1:0}var HAND=["LH","RH"];var result=(name,n,...instead)=>[`L:DO328_FUEL_${name.replace("#",HAND[n-1])}`,"number",instead];var burn=(n,unit)=>result(`BURN_#_${unit==="pounds per hour"?"PPH":"KGH"}`,n,[`ENG FUEL FLOW PPH:${n}`,unit]);var number2=name=>[name,"number"];var UNITS=["ahrsMain","ahrsAux","ahrs","ahrsWrong","iac","sg","dauA","dauB","nav","navWrong","dme","adf","com","atc"],ONCE=__spreadProps(__spreadValues(__spreadProps(
__spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({code:["TRANSPONDER CODE:1","number"],state:["TRANSPONDER STATE:1","enum"],ident:["TRA\
NSPONDER IDENT:1","bool"],flight:["ATC ID","string"],altitude:["PRESSURE ALTITUDE","feet"],ground:["SIM ON GROUND","bool"],heading:["HEADING INDICATOR","degrees"],
marker:["MARKER BEACON STATE","enum"]},CABIN),{cabinManual:number2("L:DO328_PRESS_AUTO_MAN"),cabinFail:number2("L:DO328_CPCS_AUTO_FAIL"),standbyPitot:["PITOT HE\
AT SWITCH:3","enum"],standbyPitotFail:number2("L:DO328_ICE_PITOT_STBY_FAIL")}),units(...UNITS)),REVERSION),HOLD2),{failHeading:["PARTIAL PANEL HEADING","enum"],
ias:["AIRSPEED INDICATED","knots"]}),LIMITER),{eicasFed:["ESS:A13 DISPLAY:A13","supply"],standIn1:number2("L:DO328_SOURCE_MFD1"),standIn2:number2("L:DO328_SOURC\
E_MFD2"),emergency:["L:DO328_CLEARANCE_EMRG","number"],tcas:["L:DO328_TCAS_MODE","number"],view:["L:DO328_TCAS_VIEW_1","number"],absolute:["L:DO328_TCAS_ABSOLUT\
E_1","number"],broken:["L:DO328_FAIL_RMU_1","number"]}),KEYS=["L1","L2","L3","L4","L5","L6","R1","R2","R3","R4","R5","R6","SQ","DIM","1_2","STO","PGE","TST","DM\
E"];var of2=(now,key,n)=>now[`${key}${n}`],there=(now,kind,n)=>of2(now,`${kind}There`,n)>.5&&works(now,kind,n);function sample(changed={}){let both=(key,first,second=first)=>({
[`${key}1`]:first,[`${key}2`]:second}),quiet={TUNE_OUTER:0,TUNE:0};for(let key of KEYS)quiet[key]=0;return __spreadValues(__spreadProps(__spreadValues(__spreadValues(
__spreadValues(__spreadValues(__spreadProps(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(
__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(
__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(
__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({},quiet),both("com",121.7,119.1)),both("comNext",126.35,135.725)),both(
"comThere",1)),both("spacing",0)),both("squelch",0)),both("nav",110.4,114.3)),both("navNext",109.6,113.5)),both("navThere",1)),both("hasNav",1)),both("hasDme",1)),
both("localizer",0)),both("slope",0)),both("dme",57.2)),both("radial",191)),both("course",5)),both("toFrom",1)),both("cdi",25)),both("gsi",0)),both("adf",278,429.5)),
both("adfThere",1)),both("adfSignal",60)),both("beacon",330)),both("tq",85.2,84.7)),both("np",99.8)),both("itt",745,740)),both("nh",98,97.8)),both("fuel",1450,1440)),
both("fuelShown",0)),both("igniting",0)),both("flow",600,610)),both("oilHeat",85,84)),both("oilPress",61)),both("batteryFail",0)),both("vaneFed",1)),both("vaneF\
ail",0)),{failHeading:0,ias:210}),LIMITING),working(...UNITS)),NORMAL),FREE),{eicasFed:1,standIn1:1,standIn2:1,code:1200,state:4,ident:0,flight:"DO 328",altitude:1730,
ground:0,heading:358,marker:0,systems:0,cabinAltitude:5e3,cabinRate:0,cabinPressure:5.5,ownAltitude:0,ownRate:0,ownPressure:0,cabinManual:0,cabinFail:0,standbyPitot:1,
standbyPitotFail:0,emergency:0,tcas:2,view:0,absolute:0,broken:0}),changed)}var SAMPLES={flight:sample(),narrow:sample({spacing1:1,spacing2:1,com1:132.205,comNext1:121.785,
comNext2:124.055,squelch1:1,ident:1,state:4,tcas:1}),alone:sample({comThere2:0,navThere2:0,adfThere2:0,state:1,tcas:0}),held:sample({hold1:113.7,heldThere1:1,heldDme1:21.4}),
dead:sample({comFail1:1,navFed1:0,adfFail1:1,atcFed1:0}),menu:sample({PGE:1}),memory:sample({PGE:1,L2:1,R5:1}),traffic:sample({PGE:1,L4:1}),navigation:sample({PGE:1,
R2:1}),approach:sample({PGE:1,R2:1,localizer1:1,slope1:1,nav1:110.3,course1:2,gsi1:30,marker:2,dme1:5.2}),astray:sample({PGE:1,R2:1,failHeading:1}),units:sample(
{PGE:1,R2:1,ahrsFail1:1,navFed1:0,adfFed1:0}),silent:sample({PGE:1,R3:1,dauAFail1:1,dauBFed1:0}),engine:sample({PGE:1,R3:1,igniting1:1}),engine2:sample({PGE:1,R4:1,
batteryFail1:1,standbyPitot:0,vaneFed2:0,tq1:104,oilPress2:38,itt1:810}),setup:sample({PGE:1,R6:1,ground:1})};var every=step=>Array.from({length:1e3/step},(_,i)=>i*step),COM={low:118,high:136,parts:every(25)},COM_NARROW={low:118,high:136,parts:every(5).filter(part=>part%
25!==20)},NAV={low:108,high:117,parts:every(50)};var round=(place3,count)=>(place3%count+count)%count;function tuned(band,mhz,outer,inner){let khz=Math.round(mhz*1e3),whole2=Math.floor(khz/1e3),rest=khz-whole2*
1e3,place3=0;band.parts.forEach((part,i)=>{Math.abs(part-rest)<Math.abs(band.parts[place3]-rest)&&(place3=i)});let count=band.high-band.low+1,start=Math.min(band.
high,Math.max(band.low,whole2));return band.low+round(start-band.low+outer,count)+band.parts[round(place3+inner,band.parts.length)]/1e3}var hertz=mhz=>Math.round(mhz*1e6);function free(now,kind,n){return there(now,kind,n)&&!(kind!=="adf"&&n===1&&now.emergency>.5)}function preset(now,kind,n,mhz){return free(now,kind,n)?[[`K:${kind===
"nav"?`NAV${n}_STBY_SET_HZ`:n===1?"COM_STBY_RADIO_SET_HZ":"COM2_STBY_RADIO_SET_HZ"}`,"Hz",hertz(mhz)]]:[]}function active(now,kind,n,mhz){return free(now,kind,n)?
[[`K:${kind==="nav"?`NAV${n}_RADIO_SET_HZ`:n===1?"COM_RADIO_SET_HZ":"COM2_RADIO_SET_HZ"}`,"Hz",hertz(mhz)]]:[]}var PERF=[[[["PERF INIT","weights"],["PERF DATA","cruise"]],[["PERF PLAN"],["TAKEOFF"]],[["CLIMB"],["CRUISE"]],[["DESCENT"],["LANDING"]]],[[["INIT"],["DATA"]],[
["INIT"],["DATA"]],[["FUEL MGT","fuel"],["S.E. RANGE"]],[["THRUST MGT"],[""]]]],INDEX2=[[[["FPL LIST","list"],["FPL SEL","select"]],[["WPT LIST"],["DATA BASE"]],
[["DEPARTURE"],["ARRIVAL"]],[["POS SENSORS","sensors"],["TUNE","tune"]]],[[["NOTAM"],["PATTERNS","patterns"]],[["IDENT","ident"],["MAINTENANCE"]],[["POS INIT","\
sensors"],["CROSS PTS"]],[["DATA LOAD"],["FLT SUM","summary"]]]];function indexPage(kind,asked,chooser){let sheet=clamp(asked,1,2),page=new Page(kind==="perf"?"\
PERF INDEX":"NAV INDEX",sheet,2);return page.index=!0,(kind==="perf"?PERF:INDEX2)[sheet-1].forEach(([left,right],i)=>{let row=2+i*2,n=i+1,action=([words,go])=>words===
"DEPARTURE"?chooser.prompt("departure"):words==="ARRIVAL"?chooser.prompt("arrival"):{go};page.prompt(row,`LINE_L${n}`,left[0],action(left)),right[0]&&page.prompt(
row,`LINE_R${n}`,right[0],action(right))}),kind==="perf"&&sheet===2&&page.put(2,6,"<-WHAT-IF->",{small:!0}).put(4,5,"<-STORED FPL->",{small:!0}),page}function fuelPage(now){
let page=new Page("FUEL MGT"),burn2=Math.max(0,now.flow1+now.flow2),hours=burn2>20?now.fuel/burn2:void 0;page.label(2,"FUEL QTY","FUEL FLOW").put(3,0,kilos(now.
fuel),{colour:"green"}),page.right(3,kilos(burn2),{colour:"green"}).label(4,"ENDURANCE","RANGE"),page.put(5,0,spanOf(hours===void 0?void 0:hours*3600),{colour:"\
green"});let range=hours===void 0||now.speed<40?void 0:hours*now.speed;return page.right(5,`${milesOf(range)}NM`,{colour:"green"}),page.label(6,"KG/NM","GS"),page.
put(7,0,burn2>20&&now.speed>40?clamp(burn2/now.speed,0,99).toFixed(2):"-.--",{colour:"green"}),page.right(7,String(Math.round(clamp(now.speed,0,999))),{colour:"\
green"}),page.prompt(8,"LINE_L4","PERF INDEX",{go:"perf"}).prompt(8,"LINE_R4","PROGRESS",{go:"progress"})}function airPage(now){let page=new Page("AIR DATA"),off=Math.
round(clamp(now.sat-now.standard,-99,99)),sign=value3=>value3<0?`-${-value3}`:`+${value3}`,warm=tempered(now),mach=warm?clamp(now.mach,0,9).toFixed(2):"-.--",speeds2=`${Math.
round(clamp(now.cas,0,999))}/${mach}M`;page.label(2,"CAS/MACH","ALT").put(3,0,speeds2,{colour:"blue"}),page.right(3,String(Math.round(clamp(now.altitude,-9990,99990)/
10)*10),{colour:"blue"}),page.label(4,"SAT/ISA DEV","TAS");let heat=warm?`${sign(Math.round(clamp(now.sat,-99,99)))}\xB0/${sign(off)}\xB0`:"---\xB0/---\xB0";return page.
put(5,0,heat,{colour:"blue"}),page.right(5,warm?String(Math.round(clamp(now.tas,0,999))):"---",{colour:"blue"}),page.label(6,"WIND").put(7,0,windOf(now),{colour:"\
blue"}),page.prompt(8,"LINE_L4","PROGRESS",{go:"progress",sheet:2}).prompt(8,"LINE_R4","FLT SUM",{go:"summary"})}function sensorsPage(now){let page=new Page("PO\
S SENSORS").label(2,"GPS","USED").put(3,0,placeOf(now),{colour:"green"});return page.label(4,"VOR/DME","NOT USED"),page.keys.LINE_L1={copy:placeOf(now)},page.prompt(
8,"LINE_L4","NAV INDEX",{go:"index"}).prompt(8,"LINE_R4","PROGRESS",{go:"progress",sheet:3})}function identPage(){let page=new Page("NAV IDENT").label(2,"AIRCRA\
FT","UNITS").put(3,0,"DO 328-110",{colour:"green"});return page.right(3,"KG NM FT",{colour:"green"}).label(4,"NAV DATA BASE").put(5,0,"SIMULATOR",{colour:"green"}),
page.prompt(8,"LINE_L4","NAV INDEX",{go:"index"}).prompt(8,"LINE_R4","POS SENSORS",{go:"sensors"})}function navEntry(entry){if(!/^1[01][0-9](\.[0-9]{0,2})?$/.test(
entry))return;let mhz=Number(entry);return mhz>=NAV.low&&Math.abs(tuned(NAV,mhz,0,0)-mhz)<5e-4?mhz:void 0}function tunePage(now){let page=new Page("TUNE").label(
2,"NAV 1","PRESET").label(4,"NAV 2","PRESET"),radios=now;for(let n of[1,2]){let there2=now[`navThere${n}`]>.5,[mhz,next]=[now[`nav${n}`],now[`navNext${n}`]],write2=value3=>there2&&
value3>=100&&value3<1e3?value3.toFixed(2):"---.--";if(page.put(1+n*2,0,write2(mhz),{colour:"green"}).right(1+n*2,write2(next),{colour:"green"}),!there2)continue;
let take=set=>entry=>{let wanted=navEntry(entry);return wanted===void 0||!free(radios,"nav",n)?void 0:set(radios,"nav",n,wanted)};page.keys[`LINE_L${n}`]={copy:write2(
mhz),take:take(active)},page.keys[`LINE_R${n}`]={copy:write2(next),take:take(preset)}}return page.prompt(8,"LINE_L4","NAV INDEX",{go:"index"}).prompt(8,"LINE_R4",
"PROGRESS",{go:"progress"})}var DELETE="*DELETE*";var Pad=class{constructor(){this.entry="";this.messages=[];this.held=0}get message(){var _a;return(_a=this.messages[this.messages.length-1])!=null?_a:""}say(words){
words!==this.message&&this.messages.push(words)}write(letter2){this.messages.length=0,/^\*.*\*$/.test(this.entry)&&(this.entry=""),letter2==="-"&&this.entry.endsWith(
"-")?this.entry=this.entry.slice(0,-1)+"+":letter2==="-"&&this.entry.endsWith("+")?this.entry=this.entry.slice(0,-1)+"-":this.entry.length<22&&(this.entry+=letter2)}delete(){
this.message||(this.entry=DELETE)}clear(){this.message?this.messages.pop():/^[*#]/.test(this.entry)?this.entry="":this.entry=this.entry.slice(0,-1)}hold(down2,seconds){
for(this.held=down2?this.held+seconds:0;this.held>.5+.1;)this.held-=.1,this.clear()}};var text3=value3=>String(value3!=null?value3:"").trim(),list3=value3=>Array.isArray(value3)?value3:[],useful=route=>{var _a,_b;return(text3((_a=route==null?void 0:
route.departureAirport)==null?void 0:_a.ident)?1:0)+(text3((_b=route==null?void 0:route.destinationAirport)==null?void 0:_b.ident)?1:0)+list3(route==null?void 0:
route.enroute).length>1};async function enroute2(route,start,base,finder){var _a,_b,_c,_d,_e,_f;let legs2=[],whole2=!0;for(let one of list3(route==null?void 0:route.
enroute)){let{altitude:height3,isFlightLevel}=(_a=one==null?void 0:one.altitude)!=null?_a:{},name=text3(one==null?void 0:one.name),feet=Number(height3)*(isFlightLevel&&
height3<1e3?100:1),more=feet>0?{feet,limit:"at"}:{},before=(_b=legs2[legs2.length-1])!=null?_b:start,own3=(ident,lat,lon)=>{let called=ident.toUpperCase().replace(
/[^A-Z0-9]/g,"").slice(0,5)||"WPT";legs2.push(__spreadValues({part:"enroute",ident:called,at:{lat,lon},icao:base.own(called,{lat,lon})},more))};if(one!=null&&one.
hasLatLon){own3(name||text3((_c=one.fixIcao)==null?void 0:_c.ident),one.lat,one.lon);continue}if(one!=null&&one.hasPointBearingDistance){let from=await base.load(
one.referenceIcao);if(!from){whole2=!1;continue}let{lat,lon}=beyond(from,Number(one.bearing),Number(one.distance));own3(name||text3((_d=one.fixIcao)==null?void 0:
_d.ident)||text3((_e=one.referenceIcao)==null?void 0:_e.ident),lat,lon);continue}if(!text3((_f=one==null?void 0:one.fixIcao)==null?void 0:_f.ident))continue;let via2=text3(
one.via),found=await base.load(one.fixIcao);if(!found){whole2=!1;continue}let way2=via2&&before?await finder.airway(via2,before,text3(one.fixIcao.ident)).catch(
()=>[]):[];via2&&before&&!way2.length&&(whole2=!1),legs2.push(...way2.slice(0,-1),__spreadValues(__spreadValues(__spreadValues({},legOf(found)),way2.length&&{via:via2}),
more))}return{legs:legs2,whole:whole2}}var byName=(all,name)=>name?all.find(one=>one.name===name):void 0,runwayOf=(base,airport,one)=>{let name=text3(one==null?
void 0:one.number)?runwayName(one.number,one.designator):"";return airport&&base.runways(airport).find(runway=>runway.name===name)};function pick(all,items2,name,way2,runway){
var _a,_b;let found=byName(items2,name);if(!found)return;let index=(_b=(_a=byName(transitions(list3(all)[found.index]),way2))==null?void 0:_a.index)!=null?_b:-1;
return chosen(all,found.name,found.index,index,runway)}async function fromRoute(route,base,finder){var _a,_b,_c;let[start,end]=await Promise.all([route==null?void 0:
route.departureAirport,route==null?void 0:route.destinationAirport].map(icao2=>text3(icao2==null?void 0:icao2.ident)?base.load(icao2):void 0)),whole2=!!start==!!text3(
(_a=route==null?void 0:route.departureAirport)==null?void 0:_a.ident)&&!!end==!!text3((_b=route==null?void 0:route.destinationAirport)==null?void 0:_b.ident),plan=start?
__spreadProps(__spreadValues({},EMPTY),{origin:start.icaoStruct,legs:[__spreadProps(__spreadValues({},legOf(start)),{part:"origin"})]}):EMPTY;if(start){let runway=runwayOf(
base,start,route.departureRunway),out=pick(start.departures,departures(start,runway),text3(route.departure),text3(route.departureTransition),runway);plan=setDeparture(
plan,runway,out,out?await departureLegs(start,out,base):[],!1)}let way2=await enroute2(route,plan.legs.filter(leg2=>leg2.at).pop(),base,finder);if(whole2&&(whole2=
way2.whole),plan=__spreadProps(__spreadValues({},plan),{legs:join([plan.legs,way2.legs],!1)}),end){let{approach}=route,landing=(_c=runwayOf(base,end,route.destinationRunway))!=
null?_c:runwayOf(base,end,approach==null?void 0:approach.runway),arrival=pick(end.arrivals,arrivals(end,landing),text3(route.arrival),text3(route.arrivalTransition),
landing),kind=text3(approach==null?void 0:approach.type).toUpperCase(),all=list3(end.approaches),index=kind?all.findIndex(one=>{var _a2,_b2;return KINDS[Number(
one==null?void 0:one.approachType)]===kind&&runwayName(one==null?void 0:one.runwayNumber,one==null?void 0:one.runwayDesignator)===runwayName((_a2=approach.runway)==
null?void 0:_a2.number,(_b2=approach.runway)==null?void 0:_b2.designator)&&text3(one==null?void 0:one.approachSuffix)===text3(approach.suffix)}):-1,into=index<0?
void 0:pick(all,[{name:"it",index}],"it",text3(route.approachTransition),landing),last2=into&&__spreadProps(__spreadValues({},into),{name:approachName(all[index])}),
{down:down2,missed}=last2?await approachLegs(end,last2,base):{down:[],missed:[]};plan=setLanding(__spreadProps(__spreadValues({},plan),{destination:end.icaoStruct}),
legOf(end),{landing,arrival,approach:last2,arrivalLegs:arrival?await arrivalLegs(end,arrival,base):[],approachLegs:down2,missedLegs:missed},!1)}return{plan,whole:whole2}}
function fromFixes(fixes,base){let airport=ident=>/^[A-Z][A-Z0-9]{3}$/.test(ident),legs2=fixes.map(({ident,lat,lon,feet,limit:limit2},i)=>{let end=airport(ident)&&
(i===0||i===fixes.length-1),icao2=end?{type:"A",region:"",airport:"",ident}:base.own(ident,{lat,lon});return __spreadValues({part:i===0?"origin":end?"destinatio\
n":"enroute",ident,at:{lat,lon},icao:icao2},feet&&{feet,limit:limit2})}),[first,last2]=[legs2[0],legs2[legs2.length-1]];return __spreadValues(__spreadProps(__spreadValues(
{},EMPTY),{origin:first==null?void 0:first.icao,legs:legs2}),(last2==null?void 0:last2.part)==="destination"&&{destination:last2.icao})}var NONE={__Type:"JS_ICA\
O",type:"",region:"",airport:"",ident:""},FIELD={__Type:"JS_VfrPatternProcedure",type:0,isLeftTraffic:!0,distance:0,altitude:0};function toRoute(plan){var _a,_b,
_c,_d,_e,_f,_g,_h,_i,_j,_k,_l,_m;let runway=one=>{var _a2,_b2;let[,figures="",mark=""]=(_b2=/^RW(\d\d)(\D?)$/.exec((_a2=one==null?void 0:one.name)!=null?_a2:""))!=
null?_b2:[];return{__Type:"JS_RunwayIdentifier",number:figures&&String(Number(figures)),designator:mark}},[,kind="",suffix=""]=(_c=/^(\S+)(?: \d\d\D?)?(?: (\S+))?$/.
exec((_b=(_a=plan.approach)==null?void 0:_a.name)!=null?_b:""))!=null?_c:[],legs2=only(plan,"enroute").filter(leg2=>leg2.at),icao2=one=>__spreadValues(__spreadValues(
{},NONE),one);return{__Type:"JS_FlightPlanRoute",departureAirport:icao2(plan.origin),destinationAirport:icao2(plan.destination),departureRunway:runway(plan.takeoff),
departure:(_e=(_d=plan.departure)==null?void 0:_d.name)!=null?_e:"",departureTransition:(_g=(_f=plan.departure)==null?void 0:_f.transition)!=null?_g:"",departureVfrPattern:FIELD,
destinationRunway:runway(plan.landing),arrival:(_i=(_h=plan.arrival)==null?void 0:_h.name)!=null?_i:"",arrivalTransition:(_k=(_j=plan.arrival)==null?void 0:_j.transition)!=
null?_k:"",approach:{__Type:"JS_ApproachIdentifier",type:kind.replace("/",""),runway:runway(plan.approach&&plan.landing),suffix},approachTransition:(_m=(_l=plan.
approach)==null?void 0:_l.transition)!=null?_m:"",approachVfrPattern:FIELD,cruiseAltitude:null,isVfr:!1,enroute:legs2.filter((leg2,i)=>{var _a2;return!leg2.via||
((_a2=legs2[i+1])==null?void 0:_a2.via)!==leg2.via}).map(leg2=>{var _a2,_b2;let own3=((_a2=leg2.icao)==null?void 0:_a2.type)==="U";return{__Type:"JS_EnrouteLeg",
fixIcao:own3?NONE:icao2(leg2.icao),via:(_b2=leg2.via)!=null?_b2:"",isPpos:!1,hasLatLon:own3,lat:own3?leg2.at.lat:0,lon:own3?leg2.at.lon:0,hasPointBearingDistance:!1,
referenceIcao:NONE,bearing:0,distance:0,name:own3?leg2.ident:"",altitude:leg2.feet?{__Type:"JS_FlightAltitude",altitude:leg2.feet,isFlightLevel:!1}:null}})}}var PLAN="L:DO328_FMS_PLAN",LEADS="L:DO328_FMS_LEADS",COUNT="L:DO328_FMS_COUNT",ACTIVE="L:DO328_FMS_ACTIVE",TOP2="L:DO328_FMS_TOC",START2="L:DO328_FMS_TOD",CURSOR={
count:"L:DO328_FMS_CURSOR",lat:"L:DO328_FMS_CURSOR_LAT",lon:"L:DO328_FMS_CURSOR_LON"},STEER="L:DO328_FMS_STEER",COURSE="L:DO328_FMS_STEER_TRK",ASIDE="L:DO328_FM\
S_STEER_XTK",VNAV={on:"L:DO328_FMS_VNAV",climb:"L:DO328_FMS_VNAV_CLIMB",fall:"L:DO328_FMS_VNAV_FALL",path:"L:DO328_FMS_VNAV_PATH",sink:"L:DO328_FMS_VNAV_SINK",speed:"\
L:DO328_FMS_VNAV_SPEED"},PLACES=16,LIMITS2=[void 0,"at","above","below"],placeName=(what,n)=>`L:DO328_FMS_${what}_${n}`,LED={"GPS IS ACTIVE FLIGHT PLAN":LEADS,"\
GPS FLIGHT PLAN WP INDEX":ACTIVE,"GPS WP NEXT ID":"L:DO328_FMS_NEXT","GPS WP PREV ID":"L:DO328_FMS_PREV","GPS WP NEXT LAT":"L:DO328_FMS_NEXT_LAT","GPS WP NEXT L\
ON":"L:DO328_FMS_NEXT_LON","GPS WP NEXT ALT":"L:DO328_FMS_NEXT_FEET","GPS WP DISTANCE":"L:DO328_FMS_DIST","GPS WP ETE":"L:DO328_FMS_ETE","GPS WP DESIRED TRACK":"\
L:DO328_FMS_DTK","GPS WP BEARING":"L:DO328_FMS_BRG","GPS WP CROSS TRK":"L:DO328_FMS_XTK","GPS CDI NEEDLE":"L:DO328_FMS_CDI","GPS IS APPROACH ACTIVE":"L:DO328_FM\
S_GLIDES","GPS GSI NEEDLE":"L:DO328_FMS_GSI"},LETTERS3=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789*-.",LONGEST=9;function pack(name){return[...name.toUpperCase().slice(
0,LONGEST)].reduce((sum,one)=>sum*LETTERS3.length+Math.max(0,LETTERS3.indexOf(one)),0)}function unpack(value3){let name="",rest=Number.isFinite(value3)?Math.max(
0,Math.round(value3)):0;for(;rest>0&&name.length<LONGEST;rest=Math.floor(rest/LETTERS3.length))name=LETTERS3[rest%LETTERS3.length]+name;return name.trim()}var leads=ask2=>ask2(
LEADS,"number")>.5,Flown=class{constructor(){this.serial=0;this.fixes=[]}read(ask2){let serial=ask2(PLAN,"number");if(!(serial>0)){this.serial=0;return}if(serial!==
this.serial){let fixes=[],count=Math.min(PLACES,ask2(COUNT,"number"));for(let n=0;n<count;n++){let[name,lat,lon,feet,limit2,gap,round2]=["NAME","LAT","LON","FEE\
T","LIMIT","GAP","HOLD"].map(what=>ask2(placeName(what,n),"number")),kind=LIMITS2[limit2],hold=unpackHold(round2);fixes.push(__spreadValues(__spreadValues(__spreadValues(
{ident:unpack(name),lat,lon},kind&&{feet,limit:kind}),gap>.5&&{gap:!0}),hold&&{hold}))}ask2(PLAN,"number")===serial&&([this.serial,this.fixes]=[serial,fixes])}return this.
fixes}};var LAMP="L:DO328_LAMP_FMS1_MSG",BESIDE="L:DO328_LAMP_FMS1_OFFSET",Sender=class{constructor(){this.sent=new Map;this.serial=0;this.told=""}orders(found,leads2,messages,offset=0,[
top,start]=[0,0],holds=!1,profile){let values=[[LAMP,messages?1:0],[BESIDE,offset?1:0],[TOP2,top],[START2,start]],steers=!!found&&!holds;if(values.push([STEER,steers?
1:0]),steers&&values.push([COURSE,Math.round(found.track*10)/10],[ASIDE,Math.round((found.aside-offset)*1e4)/1e4]),values.push([VNAV.on,profile?1:0]),profile){let round2=(value3,one)=>Math.
round(value3/one)*one;values.push([VNAV.climb,round2(profile.climb,10)],[VNAV.fall,round2(profile.fall,10)],[VNAV.path,round2(profile.path,10)],[VNAV.sink,round2(
profile.sink,10)],[VNAV.speed,profile.speed])}found?this.plan(found,leads2,values):values.push([PLAN,0],[LEADS,0]);let fresh=values.filter(([name,value3])=>this.
sent.get(name)!==value3);for(let[name,value3]of fresh)this.sent.set(name,value3);return fresh.map(([name,value3])=>[name,"number",value3])}plan(_a,leads2,values){
var _b=_a,{places,index}=_b,now=__objRest(_b,["places","index"]);var _a2;let first=index-1,seen=places.slice(first,first+PLACES),whole2=JSON.stringify(seen);seen.
forEach(({ident,lat,lon,feet=0,limit:limit2,gap,hold},n)=>{values.push([placeName("NAME",n),pack(ident)],[placeName("LAT",n),lat],[placeName("LON",n),lon],[placeName(
"FEET",n),feet],[placeName("LIMIT",n),LIMITS2.indexOf(limit2)],[placeName("GAP",n),gap?1:0],[placeName("HOLD",n),packHold(hold)])}),(whole2!==this.told||!this.serial)&&
this.serial++,this.told=whole2;let to=places[index],round2=(value3,one)=>Math.round(value3*one)/one,say=(name,value3)=>values.push([LED[name],value3]);say("GPS \
WP NEXT ID",pack(to.ident)),say("GPS WP PREV ID",pack(places[index-1].ident)),say("GPS WP NEXT LAT",to.lat),say("GPS WP NEXT LON",to.lon),say("GPS WP NEXT ALT",
(_a2=to.feet)!=null?_a2:0),say("GPS WP DISTANCE",round2(now.distance,100)),say("GPS WP ETE",Math.round(now.seconds)),say("GPS WP DESIRED TRACK",round2(now.track,
10)),say("GPS WP BEARING",round2(now.bearing,10)),say("GPS WP CROSS TRK",round2(now.aside,1e3)),say("GPS CDI NEEDLE",round2(now.needle,10)),values.push([COUNT,seen.
length],[ACTIVE,1],[LEADS,leads2?1:0],[PLAN,this.serial])}};var MOVES2=40,TURN5=11.26*Math.tan(23*Math.PI/180)*6076,WIDEST=120,fullScale=(left,start)=>left<=10?.3:left<=30||start<=30?1:2;function beside(from,bearing,here){
let out=course(from,here),far=Math.sin(out.distance/60*Math.PI/180);return Math.asin(far*Math.sin(between(bearing,out.bearing)*Math.PI/180))*180/Math.PI*60}function steer(plan,now,offset=0,holds=!1){
let places=shown(plan);if(places.length<2)return;let found=places.findIndex(one=>one.leg>=plan.active),index=clamp(found<0?places.length:found,1,places.length-1),
[from,to,next]=[places[index-1],places[index],places[index+1]],here={lat:now.lat,lon:now.lon},leg2=course(from,to),left=course(here,to),inbound=holds&&to.hold?to.
hold.course:circle(course(to,from).bearing+180),off=between(inbound,left.bearing)*Math.PI/180,along=left.distance*Math.cos(off),aside=holds&&to.hold?left.distance*
Math.sin(off)*-1:beside(from,leg2.bearing,here),turn=next&&!next.gap&&!to.hold?Math.min(WIDEST,Math.abs(between(inbound,course(to,next).bearing))):0,lead=Math.min(
now.speed**2/TURN5*Math.tan(turn/2*Math.PI/180),leg2.distance/2),air=!(now.ground>.5),moves=now.speed>MOVES2,rest=left.distance;for(let i=index+1;i<places.length;i++)
rest+=course(places[i-1],places[i]).distance;let abeam=beyond(from,leg2.bearing,clamp(leg2.distance-along,0,leg2.distance)),track=along>.5&&!holds?course(abeam,
to).bearing:inbound,scale=fullScale(rest,course(places[0],here).distance);return{places,index,distance:left.distance,along,rest,aside,bearing:circle(left.bearing-
now.magvar),track:circle(track-now.magvar),seconds:moves?left.distance/now.speed*3600:0,needle:clamp((offset-aside)/scale*127,-127,127),passed:air&&moves&&(!!next||
!!to.hold)&&along<=(Math.abs(aside-offset)<5?Math.max(0,lead):0)}}var simShelf=key=>({read:()=>typeof GetStoredData=="function"&&GetStoredData(key)||null,write:words=>{typeof SetStoredData=="function"&&SetStoredData(key,words)}}),
paperShelf=(words=null)=>({read:()=>words,write:more=>{words=more}});var MOST4=255,NAME=/^[A-Z0-9-]{6,10}$/,ROWS2=6;function parse2(words){try{let all=JSON.parse(words||"[]");return Array.isArray(all)?all.filter(one=>{var _a;return NAME.
test(one==null?void 0:one.name)&&((_a=one.legs)==null?void 0:_a.length)>1&&one.legs.every(leg2=>{var _a2,_b;return leg2.ident&&leg2.icao&&Number.isFinite((_a2=leg2.
at)==null?void 0:_a2.lat)&&Number.isFinite((_b=leg2.at)==null?void 0:_b.lon)})}):[]}catch(e){return[]}}var Library=class{constructor(shelf){this.shelf=shelf}get plans(){
var _a;return(_a=this.all)!=null?_a:this.all=parse2(this.shelf.read())}get names(){return this.plans.map(one=>one.name).sort()}keep(all){this.all=all,this.shelf.
write(JSON.stringify(all))}store(name,plan){var _a;if(!NAME.test(name)||!plan.origin||!plan.destination)throw new Refused("INVALID ENTRY");if(this.names.includes(
name))throw new Refused("DUPLICATE FLT PLN NAME");if(this.plans.length>=MOST4)throw new Refused("NOT AVAILABLE");let kept=plan.legs.filter(({part,at,icao:icao2})=>at&&
icao2&&icao2.type!=="U"&&["origin","enroute","destination"].includes(part)).map(({part,ident,at,icao:icao2,via:via2})=>__spreadValues({part,ident,at,icao:icao2},
via2&&{via:via2}));if(((_a=kept[0])==null?void 0:_a.part)!=="origin")throw new Refused("INVALID ENTRY");if(kept[kept.length-1].part!=="destination"){let end=[...plan.
legs].reverse().find(leg2=>leg2.at&&leg2.part!=="missed");kept.push({part:"destination",ident:plan.destination.ident,at:end.at,icao:plan.destination})}this.keep(
[...this.plans,{name,legs:kept}])}drop(name){if(!this.names.includes(name))throw new Refused("NOT IN DATA BASE");this.keep(this.plans.filter(one=>one.name!==name))}plan(name,back=!1){
let found=this.plans.find(one=>one.name===name);if(!found)return;let{length}=found.legs,legs2=back?[...found.legs].reverse().map((leg2,i,all)=>{var _a;let _b=leg2,
{via:_}=_b,rest=__objRest(_b,["via"]),via2=(_a=all[i-1])==null?void 0:_a.via;return __spreadValues(__spreadProps(__spreadValues({},rest),{part:i===0?"origin":i===
length-1?"destination":"enroute"}),via2&&{via:via2})}):found.legs;return __spreadProps(__spreadValues({},EMPTY),{origin:legs2[0].icao,destination:legs2[length-1].
icao,legs:legs2,active:1})}miles(name){var _a,_b;let legs2=(_b=(_a=this.plan(name))==null?void 0:_a.legs)!=null?_b:[];return legs2.slice(1).reduce((sum,leg2,i)=>sum+
course(legs2[i].at,leg2.at).distance,0)}};function listPage(brain,asked){let{names}=brain.stored,sheets=Math.max(1,Math.ceil(names.length/ROWS2)),sheet=Math.min(
Math.max(asked,1),sheets),page=new Page("FLIGHT PLAN LIST",sheet,sheets);return names.slice((sheet-1)*ROWS2,sheet*ROWS2).forEach((name,i)=>{let row=3+(i>>1)*2,key=`\
LINE_${i%2?"R":"L"}${(i>>1)+1}`;i%2?page.right(row,name,{colour:"orange"}):page.put(row,0,name,{colour:"orange"}),page.keys[key]={copy:name,erase:()=>brain.forget(
name)}}),page.prompt(8,"LINE_L4","NAV INDEX",{go:"index"}).prompt(8,"LINE_R4","FPL SEL",{go:"select"})}function selectPage(brain){let{stored,wanted}=brain,page=new Page(
"FLT PLAN SELECT");return page.label(2,"FLT PLAN").put(3,0,wanted||"----------",{colour:"orange"}),page.keys.LINE_L1=__spreadProps(__spreadValues({},wanted&&{copy:wanted}),
{erase:()=>{brain.wanted=""},enter:name=>{if(!stored.names.includes(name))return Promise.resolve("NOT IN DATA BASE");brain.wanted=name}}),wanted&&(page.label(4,
"DIST").put(5,0,`${Math.round(stored.miles(wanted))}NM`,{colour:"green"}),page.prompt(3,"LINE_R1","ACTIVATE",{run:()=>brain.recall(wanted),go:"plan"}),page.prompt(
5,"LINE_R2","INVERT/ACTIVATE",{run:()=>brain.recall(wanted,!0),go:"plan"})),page.prompt(8,"LINE_L4","FPL LIST",{go:"list"}).prompt(8,"LINE_R4","NAV INDEX",{go:"\
index"})}var HERE2=3,TRIES=3,PATIENCE2=20,NEAR2=25,placesOf2=plan=>shown(plan).map(one=>{var _a;return`${one.ident} ${(_a=one.gap)!=null?_a:""}`}).join(),Brain=class{constructor(base,keeper,tablet,shelf=paperShelf()){
this.question="";this.told=[];this.wanted="";this.offset=new Offset;this.holds=new Holds;this.marked=[0,0];this.since=1;this.busy=!1;this.touched=!1;this.plan=EMPTY;
this.perf=new Perf;this.leads=!1;this.sender=new Sender;this.known="";this.taken="";this.tries=0;this.loading=!1;this.looked="";this.arrives=leg2=>{var _a;return[
"arrival","approach"].includes((_a=this.plan.legs[leg2])==null?void 0:_a.part)};this.base=base,this.keeper=keeper,this.tablet=tablet,this.stored=new Library(shelf),
this.finder=new Finder(base,found=>new Promise((take,leave)=>{if(this.loading)return take(found[0]);this.choice={found,answer:one=>{this.choice=void 0,one?take(
one):leave(new Left)}}}))}get flying(){return!!this.now&&!(this.now.ground>.5)}adopt(plan){this.keep(plan),this.taken=placesOf2(plan)}keep(plan){this.keeper.write(
plan),this.plan=this.keeper.read()}change(plan,question=""){let to=one=>shown(one).find(({leg:leg2})=>leg2>=one.active),[before,after2]=[to(this.plan),to(plan)],
other=(before==null?void 0:before.ident)!==(after2==null?void 0:after2.ident)||(before==null?void 0:before.lat)!==(after2==null?void 0:after2.lat);if(shown(this.
plan).length>1&&(question||this.flying&&before&&other))return this.pending=plan,this.question=question||"CHANGE ACTIVE LEG?","asks";this.keep(plan),this.touched=
plan.legs.length>0}confirm(yes){let{pending}=this;this.pending=void 0,!(!yes||!pending)&&(this.touched=!0,this.keep(pending))}async attempt(work,question=""){if(this.
busy)return;this.busy=!0;let late;try{let plan=await Promise.race([work(),new Promise((_,failed2)=>{let wait2=()=>{late=setTimeout(()=>this.choice?wait2():failed2(
new Refused("NOT IN DATA BASE")),PATIENCE2*1e3)};wait2()})]);return this.change(plan,question)}catch(wrong){return wrong instanceof Left?"left":(wrong instanceof
Refused||console.error("DO328 FMS:",wrong),wrong instanceof Refused?wrong.words:"NOT IN DATA BASE")}finally{clearTimeout(late),this.busy=!1}}get here(){return this.
now&&{lat:this.now.lat,lon:this.now.lon}}origin(entry){return this.attempt(async()=>{if(this.flying&&shown(this.plan).length>1)throw new Refused("INVALID ENTRY");
let{leg:leg2,runway}=await this.finder.airport(entry,this.here);return setOrigin(this.plan,leg2,runway)})}destination(entry){return this.attempt(async()=>{let{leg:leg2,
runway}=await this.finder.airport(entry,this.here);return setDestination(this.plan,leg2,runway)})}alternate(entry){return this.attempt(async()=>{let leg2=entry===
void 0?void 0:(await this.finder.airport(entry,this.here)).leg;return __spreadProps(__spreadValues({},this.plan),{alternate:leg2==null?void 0:leg2.icao,alternateAt:leg2==
null?void 0:leg2.at})})}toAlternate(){return this.attempt(async()=>{let airport=this.plan.alternate&&await this.base.load(this.plan.alternate);if(!airport)throw new Refused(
"NOT IN DATA BASE");return divert(this.plan,legOf(airport))})}enter(index,entry){return this.attempt(async()=>{let{plan}=this,before=plan.legs.slice(0,index).filter(
leg2=>leg2.at).pop();if(index<plan.active&&this.flying)throw new Refused("INVALID ENTRY");return insert(plan,index,await this.finder.legs(entry,before))})}erase(index){
return this.attempt(async()=>{if(this.flying&&index<this.plan.active)throw new Refused("INVALID DELETE");return remove(this.plan,index)})}async direct(index){let{
now}=this;if(!now||this.busy)return"NOT AVAILABLE";let at={lat:now.lat,lon:now.lon};return this.keeping(()=>{let plan=direct(this.plan,index,{ident:HERE,at,icao:this.
base.own(HERE,at)});[this.holds.on,this.holds.draft,this.pending]=[!1,void 0,void 0],this.keep(plan),this.touched=!0})}limits(index,entry){return this.attempt(async()=>{
if(entry===void 0)return limit(this.plan,index,{feet:void 0,limit:void 0,speed:void 0});let found=limits(entry);if(!found)throw new Refused("INVALID ENTRY");return limit(
this.plan,index,found)})}recall(name,back=!1){return this.attempt(async()=>{let plan=this.stored.plan(name,back),{now}=this;if(!plan)throw new Refused("NOT IN D\
ATA BASE");return this.flying&&now?caught(plan,now,this.track(now)):plan},"REPLACE ACTIVE PLAN?")}async store(name){return this.keeping(()=>{if(this.flying)throw new Refused(
"NOT AVAILABLE");this.stored.store(name,this.plan)})}async forget(name){return this.keeping(()=>{this.stored.drop(name),this.wanted===name&&(this.wanted="")})}keeping(work){
try{work();return}catch(wrong){return wrong instanceof Refused||console.error("DO328 FMS:",wrong),wrong instanceof Refused?wrong.words:"NOT AVAILABLE"}}async hold(leg2){
return this.now&&this.holds.open(this.plan,leg2,this.now)?"hold":"INVALID ENTRY"}held(leg2,hold){return this.holds.draft=void 0,hold||(this.holds.on=!1),this.attempt(
async()=>limit(this.plan,leg2,{hold}))}get openEnd(){return closed(this.plan)?void 0:open(this.plan)}get stores(){return!this.flying&&!!this.plan.origin&&closed(
this.plan)}get diverts(){if(!this.plan.alternate||!this.found||!this.flying)return!1;let{places,index}=this.found;return index===places.length-1&&this.found.distance<
NEAR2}seen(now){if(!this.plan.legs.length)return now;let{found}=this;if(!found)return __spreadProps(__spreadValues({},now),{route:[],plan:0,next:"",previous:""});
let{places,index,distance,track,aside}=found,[previous,next]=[places[index-1],places[index]];return this.leads?__spreadProps(__spreadValues({},now),{route:places,
plan:1,index,next:next.ident,previous:previous.ident,distance,track,aside,height:0}):__spreadProps(__spreadValues({},now),{route:places,index})}ends(now){let{altitude,
climb,speed,wanted}=now,start=this.perf.descent(now,placesOf(now),this.arrives);return __spreadValues({start},climb>200&&wanted>altitude+100&&{top:(wanted-altitude)/
climb/60*speed})}marks(now,seconds){if(this.since+=seconds,this.since<1)return this.marked;this.since=0;let{top=0,start=0}=this.found&&this.flying?this.ends(this.
seen(now)):{},told=miles=>miles>0&&miles<this.found.rest?Math.round(miles*10)/10:0;return this.marked=[top&&told(top),start&&told(start)]}follow(now,seconds,messages){
var _a,_b;this.now=now,this.tablet.update(seconds),this.take(now),this.tablet.answer(()=>shown(this.plan).length>1?toRoute(this.plan):void 0);let beside2=this.offset.
miles!==0||this.plan.legs.some((leg2,i)=>leg2.hold&&i>=this.plan.active);this.leads=beside2||placesOf2(this.plan)!==this.taken||!(now.plan>.5)||!this.agrees(now),
this.found=this.steered(now),this.offset.miles&&!check(this.plan,this.found,now)&&(this.offset.miles=0,this.told.push("OFFSET CANCEL"));let next=(_a=this.found)==
null?void 0:_a.places[this.found.index+1];this.leads&&this.found&&!this.busy&&!this.pending&&this.holds.passes(this.plan,this.found)&&next&&(this.keep(__spreadProps(
__spreadValues({},this.plan),{active:next.leg})),this.found=this.steered(now)),this.perf.follow(now,(_b=this.found)==null?void 0:_b.rest);let seen=this.found&&this.
flying?this.seen(now):void 0;return this.sender.orders(this.found,this.leads,messages,this.offset.miles,this.marks(now,seconds),this.holds.on,seen&&this.perf.profile(
seen,placesOf(seen),this.arrives))}steered(now){return steer(this.plan,now,this.offset.miles,this.holds.on)}agrees(now){let places=shown(this.plan),at=places.map(
(one,i)=>one.ident===now.next?i:-1).filter(i=>i>0).sort((a,b)=>Math.abs(a-now.index)-Math.abs(b-now.index))[0];if(at===void 0)return!1;let{leg:leg2}=places[at];
return leg2!==this.plan.active&&!this.busy&&!this.pending&&this.keep(__spreadProps(__spreadValues({},this.plan),{active:leg2})),!0}take(now){if(this.loading||this.
busy||this.pending)return;let sent=this.tablet.sent();if(useful(sent))return this.load(sent,now,!0);if(this.touched)return;let{route}=this.tablet,found=useful(route)?
route:now.route;if(found===this.last)return this.nearby(now);if(this.last=found,useful(route)){let said=JSON.stringify(route);said!==this.known&&(this.tries=0),
(said!==this.known||this.tries>0&&this.tries<TRIES)&&this.load(route,now,!1);return}if(route===void 0&&now.route.length<2)return this.nearby(now);let told=JSON.
stringify(now.route);now.route.length>1&&told!==this.known?(this.known=told,this.adopt(caught(fromFixes(now.route,this.base),now,this.track(now)))):now.route.length<
2&&this.nearby(now)}track(now){return now.speed>40?now.course+now.magvar:void 0}load(route,now,sent){this.known=JSON.stringify(route),this.loading=!0,fromRoute(
route,this.base,this.finder).then(({plan,whole:whole2})=>{if(this.busy||this.pending||this.touched&&!sent){this.touched||([this.known,this.last]=["",void 0]);return}
this.touched=!1,this.tries=whole2?0:this.tries+1;let{alternate,alternateAt}=this.plan;if(shown(plan).length>1){let mine=__spreadValues(__spreadValues({},plan),alternate&&
{alternate,alternateAt});this.adopt(now.ground>.5?mine:caught(mine,now,this.track(now)))}}).catch(wrong=>{console.error("DO328 FMS:",wrong)}).then(()=>{this.loading=
!1})}nearby(now){let place3=`${now.lat.toFixed(2)} ${now.lon.toFixed(2)}`;place3===this.looked||!(now.ground>.5)||this.plan.legs.length||now.lat===0&&now.lon===
0||(this.looked=place3,this.base.airport({lat:now.lat,lon:now.lon},HERE2).then(found=>{if(!found||this.plan.legs.length||this.touched)return;let leg2=__spreadProps(
__spreadValues({},legOf(found)),{part:"origin"});this.keep(__spreadProps(__spreadValues({},EMPTY),{origin:leg2.icao,legs:[leg2]}))},()=>{this.looked=""}))}};var SILENT={route:void 0,update:()=>{},sent:()=>{},answer:()=>{}},Planned=class{constructor(made){this.asked=[];this.wait=0;this.busy=!1;this.heard=!1;this.made=
made}update(seconds){this.wait-=seconds,!(this.wait>0||this.busy)&&(this.wait=5,this.busy=!0,this.look().catch(()=>{var _a;(_a=this.route)!=null||(this.route=null)}).
then(()=>{this.busy=!1}))}async look(){var _a;let listener2=await this.made();this.heard||(this.heard=!0,listener2.on("AvionicsRouteSync",route=>{this.pushed=route}),
listener2.on("AvionicsRouteRequested",question=>{this.asked.push(question)})),this.route=(_a=await listener2.call("GET_EFB_ROUTE"))!=null?_a:null}sent(){let{pushed}=this;
return this.pushed=void 0,pushed}answer(route){for(let question of this.asked.splice(0)){let mine=route();mine&&this.made().then(listener2=>listener2.call("REPL\
Y_TO_AVIONICS_ROUTE_REQUEST",mine,question)).catch(()=>{})}}};var icao=(type,ident,airport="")=>({type,region:type==="A"?"":"LS",airport,ident}),spot=(type,ident,lat,lon,more={})=>__spreadValues({icaoStruct:icao(type,ident),
lat,lon},more),legs=(...words)=>words.map(one=>{let[ident,altDesc=0,altitude1=0,speedRestriction=0]=typeof one=="string"?[one]:one;if(ident.startsWith("<"))return{
type:2,fixIcaoStruct:icao("",""),altDesc:2,altitude1:Number(ident.slice(1))};let runway=/^RW(.*)@(.*)$/.exec(ident);return{type:18,altDesc,altitude1,speedRestriction,
fixIcaoStruct:runway?icao("R","RW"+runway[1],runway[2]):icao(ident.length===3?"V":"W",ident)}}),way=(runwayNumber,...words)=>({runwayNumber,runwayDesignation:0,
legs:legs(...words)}),via=(name,...words)=>({name,legs:legs(...words)}),AIRPORTS=[spot("A","LSZB",46.91,7.5,{length:1,course:140,runways:["RW14","RW32"],arrivals:[],
approaches:[],departures:[{name:"BERN1A",runwayTransitions:[way(14,"<1200","SIDRW")],commonLegs:legs(["BEXIT",2,2133.6]),enRouteTransitions:[via("FRI","FRI"),via(
"WIL","WIL")]},{name:"WEST2B",runwayTransitions:[way(32,"TURN1")],commonLegs:legs("BWEST"),enRouteTransitions:[]}]}),spot("A","LSGG",46.24,6.11,{length:2.1,course:224,
runways:["RW04","RW22"],departures:[],arrivals:[{name:"SPR1R",runwayTransitions:[],commonLegs:legs("SPR",["LAKE1",3,3048,220]),enRouteTransitions:[via("FRI","FR\
I"),via("MILPA","MILPA")]},{name:"SOUTH3",runwayTransitions:[way(4,"PASSY")],commonLegs:legs("LAKE1"),enRouteTransitions:[]}],approaches:[{approachType:4,approachSuffix:"",
runwayNumber:22,runwayDesignator:0,transitions:[via("LAKE1","LAKE1",["GG512",1,2133.6])],finalLegs:legs(["GG512",1,2133.6],["GG505",1,1219.2],"RW22@LSGG"),missedLegs:legs(
"<1800","PASSY")},{approachType:10,approachSuffix:"Y",runwayNumber:22,runwayDesignator:0,transitions:[],finalLegs:legs("GG510","RW22@LSGG"),missedLegs:[]},{approachType:2,
approachSuffix:"A",runwayNumber:0,runwayDesignator:0,transitions:[],finalLegs:legs("PASSY"),missedLegs:[]}]}),spot("A","LFLL",45.72,5.08,{length:2.2,course:355,
runways:["RW17","RW35"],departures:[],arrivals:[],approaches:[]})],PLACES2=[spot("V","FRI",46.78,7.22),spot("V","WIL",47.18,7.91),spot("V","SPR",46.47,6.45),spot(
"V","TRA",47.69,8.44),spot("V","TRA",40,9),spot("V","KPT",47.75,10.35),spot("V","GVA",46.25,6.13),spot("W","SIDRW",46.85,7.6),spot("W","BEXIT",46.8,7.45),spot("\
W","TURN1",47,7.4),spot("W","BWEST",46.95,7.1),spot("W","ROMOM",46.7,7),spot("W","MILPA",46.6,6.8),spot("W","LAUSA",46.55,6.65),spot("W","LAKE1",46.42,6.35),spot(
"W","PASSY",46.1,5.9),spot("W","GG512",46.37,6.27),spot("W","GG505",46.3,6.18),spot("W","GG510",46.35,6.23)],AIRWAYS={Z55:["TRA","WIL","FRI","ROMOM","MILPA","LA\
USA","SPR"],V9:["FRI","GVA"]},PaperBase=class{constructor(east=3){this.mine=[];this.east=east}get all(){return[...AIRPORTS,...PLACES2,...this.mine]}async find(ident,near){
let far=one=>near?course(near,one).distance:0;return this.all.filter(one=>one.icaoStruct.ident===ident).sort((a,b)=>far(a)-far(b))}async load(one){return this.all.
find(({icaoStruct})=>keyOf(icaoStruct)===keyOf(one))}async airway(name,from){let all=AIRWAYS[name];return all!=null&&all.includes(from.ident)?all.map(ident=>PLACES2.
find(one=>one.icaoStruct.ident===ident)):void 0}async airport(here,miles){return AIRPORTS.find(one=>course(here,one).distance<=miles)}runways({lat,lon,length,course:along,
runways}){return(runways!=null?runways:[]).map((name,i)=>{let way2=(along+i*180)%360;return __spreadValues({name,course:way2},beyond({lat,lon},way2+180,length/2))})}variation(){
return this.east}own(ident,{lat,lon}){return this.mine.push(spot("U",ident,lat,lon)),icao("U",ident)}},PaperKeeper=class{constructor(){this.plan=EMPTY}read(){return this.
plan}write(plan){this.plan=plan}},paperBrain=(tablet=SILENT)=>new Brain(new PaperBase,new PaperKeeper,tablet);var OPEN="\u25A1\u25A1\u25A1\u25A1\u25A1",BLUE={colour:"blue"},GREEN={colour:"green"},whole=(words,least,most)=>{let value3=/^\d{1,5}$/.test(words)?Number(words):
NaN;return value3>=least&&value3<=most?value3:void 0};function speeds(entry,angled=!1){let found={};for(let part of entry.replace(/^\/(?=\.)/,"").split("/")){let value3=Number(
part);if(/^\d{2,3}$/.test(part)&&value3>=80&&value3<=MOST.cas&&found.cas===void 0)found.cas=value3;else if(/^\.\d{1,3}$/.test(part)&&value3>=.1&&value3<=MOST.mach&&
found.mach===void 0)found.mach=value3;else if(angled&&/^\d(\.\d)?$/.test(part)&&value3>=1&&value3<=6&&found.angle===void 0)found.angle=value3;else return}return found}
function height2(entry){let parts=/^(FL)?(\d{3,5})$/.exec(entry),feet=parts?Number(parts[2])*(parts[1]?100:1):NaN;return feet>=1e3&&feet<=MOST.feet&&!(parts[1]&&
parts[2].length>3)?feet:void 0}var speedOf=({cas,mach})=>[cas,mach==null?void 0:mach.toFixed(2).replace(/^0/,"")].filter(one=>one!==void 0).join("/");function line(perf,names,set,copy){
return{copy,erase:()=>perf.restore(...names),enter:entry=>{let said=set(entry);return said===!0?void 0:Promise.resolve(said||"INVALID ENTRY")}}}function initPage(now,{
perf},asked){let sheet=Math.min(Math.max(asked,1),4),page=new Page("PERF INIT",sheet,4),{set}=perf;page.prompt(8,"LINE_L4",sheet<4?"PERF INDEX":"INDEX",{go:"per\
f"}),sheet<4&&page.prompt(8,"LINE_R4","NEXT PAGE",{go:"weights",sheet:sheet+1});let keep=(name,value3)=>(value3!==void 0&&(set[name]=value3),value3!==void 0);if(sheet===
1)return page.label(2,"ACFT TYPE","TAIL #").put(3,0,"DO328-110",GREEN).right(3,now.tail.slice(0,8)||"-----",GREEN),page.label(4,"PERF MODE").put(5,0,perf.current?
"CURRENT GS/FF":"PILOT SPD/FF",GREEN),page.keys.LINE_L1=page.keys.LINE_R1={copy:now.tail},page.prompt(5,"LINE_R2","OR",{run:()=>{perf.current=!perf.current}});if(sheet===
2){let down2=`${speedOf(set.descent)}/${set.angle.toFixed(1)}`,flow=kilos(perf.flow(now)),[climb,cruise]=[speedOf(set.climb),set.cruise?speedOf(set.cruise):"300\
 TAS"];return page.label(2,"CLIMB").put(3,0,climb,BLUE).label(4,"CRUISE","CRZ FF").put(5,0,cruise,BLUE),page.right(5,flow,__spreadProps(__spreadValues({},GREEN),
{small:set.flow===void 0})).label(6,"DESCENT").put(7,0,down2,BLUE),page.keys.LINE_L1=line(perf,["climb"],entry=>keep("climb",speeds(entry)),climb),page.keys.LINE_L2=
line(perf,["cruise"],entry=>keep("cruise",speeds(entry)),set.cruise&&cruise),page.keys.LINE_R2=line(perf,["flow"],entry=>keep("flow",whole(entry,100,2e3)),flow),
page.keys.LINE_L3=line(perf,["descent","angle"],entry=>{let found=speeds(entry,!0);if(!found)return!1;let _a=found,{angle}=_a,speed=__objRest(_a,["angle"]);return angle!==
void 0&&(set.angle=angle),speedOf(speed)&&(set.descent=speed),!0},down2),page}if(sheet===3){let{limit:limit2,level,warmer,wind}=set,bound=limit2?`${limit2.cas}/${limit2.
feet}`:"---/-----",blows=wind?`${heading(wind.from)}/${wind.knots}`:"---/---";return page.label(2,"TRANS ALT","SPD/ALT LIM").put(3,0,String(set.transition),BLUE).
right(3,bound,BLUE),page.label(4,"INIT CRZ ALT","ISA DEV").put(5,0,level===void 0?OPEN:levelOf(level,set.transition),BLUE),page.right(5,`${warmer<0?"-":"+"}${Math.
abs(warmer)}\xB0`,BLUE).label(6,"CRZ WIND").put(7,0,blows,BLUE),page.keys.LINE_L1=line(perf,["transition"],entry=>keep("transition",whole(entry,3e3,2e4)),String(
set.transition)),page.keys.LINE_R1=line(perf,["limit"],entry=>{let[cas,feet,more]=entry.split("/"),[slow,low]=[whole(cas,100,MOST.cas),height2(feet!=null?feet:"")];
return more===void 0&&slow!==void 0&&low!==void 0&&keep("limit",{cas:slow,feet:low})},bound),page.keys.LINE_L2=line(perf,["level"],entry=>{let feet=height2(entry);
return feet!==void 0&&now.wanted>feet&&now.wanted<6e4?"RESET ALT SEL?":keep("level",feet)},level===void 0?void 0:levelOf(level,set.transition)),page.keys.LINE_R2=
line(perf,["warmer"],entry=>keep("warmer",/^[+-]?\d{1,2}$/.test(entry)&&Math.abs(Number(entry))<=50?Number(entry):void 0)),page.keys.LINE_L3=line(perf,["wind"],
entry=>{let parts=/^(\d{1,3})\/(\d{1,3})$/.exec(entry);return!!parts&&Number(parts[1])<=360&&Number(parts[2])<=250&&keep("wind",{from:Number(parts[1]),knots:Number(
parts[2])})},blows),page}let{fuel,gross}=perf.weights(now),{people,cargo}=set,seats=people?`${people.count}/${people.each}`:"--/--",hold=cargo===void 0?"----":kilos(
cargo);return page.label(2,"BOW","PASS/WT").put(3,0,kilos(set.empty),GREEN).right(3,seats,GREEN),page.label(4,"FUEL","CARGO").put(5,0,kilos(fuel),__spreadProps(
__spreadValues({},GREEN),{small:set.fuel===void 0})).right(5,hold,GREEN),page.label(6,"WEIGHTS IN KG","GROSS WT").right(7,kilos(gross),GREEN),page.keys.LINE_L1=
line(perf,["empty"],entry=>keep("empty",whole(entry,8e3,12e3)),kilos(set.empty)),page.keys.LINE_R1=line(perf,["people"],entry=>{var _a;let[count,each2=String((_a=
people==null?void 0:people.each)!=null?_a:84),more]=entry.split("/"),[heads,one]=[whole(count,0,40),whole(each2,30,150)];return more===void 0&&heads!==void 0&&one!==
void 0&&keep("people",{count:heads,each:one})},people&&seats),page.keys.LINE_L2=line(perf,["fuel"],entry=>keep("fuel",whole(entry,0,4e3)),kilos(fuel)),page.keys.
LINE_R2=line(perf,["cargo"],entry=>keep("cargo",whole(entry,0,4e3)),cargo===void 0?void 0:hold),perf.ready||set.level===void 0?page.prompt(8,"LINE_R4","PERF DAT\
A",{go:"cruise"}):page.prompt(8,"LINE_R4","CONFIRM INIT",{run:()=>{perf.ready=!0},go:"cruise"})}function dataPage(now,brain,chooser,asked){var _a,_b;let{perf}=brain,
sheet=Math.min(Math.max(asked,1),2),page=new Page("PERF DATA",sheet,2);if(page.prompt(8,"LINE_L4","PERF INIT",{go:"weights"}).prompt(8,"LINE_R4","DEPARTURE",chooser.
prompt("departure")),!perf.ready||perf.current)return page.put(4,3,"PERF INIT REQUIRED",{colour:"amber"});let places=placesOf(now),last2=perf.ahead(now,places)[places.
length-1],{set}=perf,{fuel,gross}=perf.weights(now),spare=perf.flow(now)*RESERVE/60,{alternateAt,legs:legs2}=brain.plan,goal=(_a=[...legs2].reverse().find(leg2=>leg2.
at&&leg2.part!=="missed"))==null?void 0:_a.at,miles=alternateAt&&goal&&course(goal,alternateAt).distance,away=last2&&miles!==void 0?perf.diversion(now,miles,gross-
last2.fuel):0;if(sheet===1){page.label(2,"CRZ ALT","DIST TO GO").put(3,0,levelOf(set.level,set.transition),BLUE),page.right(3,`${milesOf((_b=places[places.length-
1])==null?void 0:_b.far)}NM`,GREEN),page.label(4,"ETE","FUEL REQ").put(5,0,spanOf(last2==null?void 0:last2.seconds),GREEN),page.right(5,last2?kilos(last2.fuel+away+
spare):"----",GREEN);let left2=last2&&fuel-last2.fuel;return page.label(6,"RESERVE","FUEL AT DEST").put(7,0,kilos(spare),GREEN),page.right(7,left2===void 0?"---\
-":left2<0?`-${kilos(-left2)}`:kilos(left2),{colour:left2!==void 0&&left2<spare+away?"amber":"green"})}let air=!(now.ground>.5),cruise=perf.cruising(set.level);
if(page.label(2,"CRZ CAS/TAS","CRZ FF").put(3,0,`${Math.round(cruise.cas)}/${Math.round(cruise.true)}`,BLUE),page.right(3,kilos(perf.flow(now)),GREEN).label(4,"\
ETA","WT AT DEST"),page.put(5,0,`${clockOf(air&&last2?now.time+last2.seconds:void 0)}Z`,GREEN),page.right(5,last2?kilos(gross-last2.fuel):"-----",GREEN),!last2||
miles===void 0)return page;let left=fuel-last2.fuel-away;return page.label(6,"ALTN DIST","FUEL AT ALTN").put(7,0,`${milesOf(miles)}NM`,GREEN),page.right(7,left<
0?`-${kilos(-left)}`:kilos(left),{colour:left<spare?"amber":"green"})}var MORE=["PERF","NAV","PREV","NEXT","FPL","PROG","DIR","DEL","CLR"],LINES2=["LINE_L1","LINE_L2","LINE_L3","LINE_L4","LINE_R1","LINE_R2","LINE_R3","LINE_R4"],LETTERS4=[
..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("").map(one=>[one,one]),["POINT","."],["SLASH","/"],["PLUS_MINUS","-"]],ALL=[...LINES2,...MORE,...LETTERS4.map(one=>one[0])],
VALUES=__spreadValues({route:["FLIGHT PLAN","route"],plan:["GPS IS ACTIVE FLIGHT PLAN","bool"],index:["GPS FLIGHT PLAN WP INDEX","number"],next:["GPS WP NEXT ID",
"string"],previous:["GPS WP PREV ID","string"],distance:["GPS WP DISTANCE","nautical miles"],track:["GPS WP DESIRED TRACK","degrees"],height:["GPS WP NEXT ALT",
"feet"],aside:["GPS WP CROSS TRK","nautical miles"],ete:["GPS ETE","seconds"],speed:["GPS GROUND SPEED","knots"],course:["GPS GROUND MAGNETIC TRACK","degrees"],
lat:["GPS POSITION LAT","degrees"],lon:["GPS POSITION LON","degrees"],magvar:["MAGVAR","degrees"],time:["E:ZULU TIME","seconds"],ground:["SIM ON GROUND","bool"],
fuel:["FUEL TOTAL QUANTITY WEIGHT","kilograms"],weight:["TOTAL WEIGHT","kilograms"],flow1:burn(1,"kilograms per hour"),flow2:burn(2,"kilograms per hour"),cas:["\
AIRSPEED INDICATED","knots"],mach:["AIRSPEED MACH","mach"],tas:["AIRSPEED TRUE","knots"],altitude:["INDICATED ALTITUDE","feet"],climb:["VERTICAL SPEED","feet pe\
r minute"],wanted:["AUTOPILOT ALTITUDE LOCK VAR:1","feet"],wantedSpeed:["AUTOPILOT AIRSPEED HOLD VAR","knots"],landing:["L:DO328_LAND_ELEV","number"],flaps:["FL\
APS HANDLE INDEX","number"],cursor:[CURSOR.count,"number"],cursorLat:[CURSOR.lat,"number"],cursorLon:[CURSOR.lon,"number"],tail:["ATC ID","string"],sat:["AMBIEN\
T TEMPERATURE","celsius"],standard:["STANDARD ATM TEMPERATURE","celsius"],wind:["AMBIENT WIND DIRECTION","degrees"],windSpeed:["AMBIENT WIND VELOCITY","knots"],
nav1:["NAV ACTIVE FREQUENCY:1","MHz"],navNext1:["NAV STANDBY FREQUENCY:1","MHz"],nav2:["NAV ACTIVE FREQUENCY:2","MHz"],navNext2:["NAV STANDBY FREQUENCY:2","MHz"],
navThere1:["NAV AVAILABLE:1","bool"],navThere2:["NAV AVAILABLE:2","bool"],ident1:["NAV IDENT:1","string"],ident2:["NAV IDENT:2","string"],emergency:["L:DO328_CL\
EARANCE_EMRG","number"]},units("probe")),SIGNS={".":"POINT","/":"SLASH","-":"PLUS_MINUS"},keysOf=words=>words.split(" ").filter(Boolean).reduce((keys,word)=>[...keys,
...ALL.includes(word)?[word]:[...word].map(one=>{var _a;return(_a=SIGNS[one])!=null?_a:one})],[]);function fmsSources(){let found=__spreadValues({},VALUES);for(let key of ALL)
found[key]=[`L:DO328_FMS1_${key}`,"number"];return found}var down=(now,key)=>now[key],ROUTE=[{ident:"EDMO",lat:48.08,lon:11.28},{ident:"KPT",lat:47.75,lon:10.35},
{ident:"TRA",lat:47.69,lon:8.44},{ident:"WIL",lat:47.18,lon:7.91,feet:12e3,limit:"above"},{ident:"FRI",lat:46.78,lon:7.22},{ident:"SPR",lat:46.47,lon:6.45,feet:7e3,
limit:"at"},{ident:"LSGG",lat:46.24,lon:6.11}];function sample2(changed={}){let quiet={};for(let key of ALL)quiet[key]=0;return __spreadValues(__spreadValues(__spreadProps(
__spreadValues({},quiet),{route:ROUTE,plan:1,index:2,next:"TRA",previous:"KPT",distance:39,track:266,height:14e3,aside:.1,ete:2310,speed:286,course:266,lat:47.722,
lon:9.4,magvar:3,time:51753,ground:0,fuel:1840,weight:12650,flow1:290,flow2:292,cas:230,mach:.46,tas:291,altitude:14e3,climb:0,wanted:14e3,wantedSpeed:230,landing:1400,
flaps:0,cursor:0,cursorLat:0,cursorLon:0,tail:"HB-AEE",sat:-12,standard:-12.7,wind:250,windSpeed:14,nav1:109.6,navNext1:110.9,nav2:114.3,navNext2:113.9,navThere1:1,
navThere2:1,ident1:"KPT",ident2:"TRA",emergency:0}),working("probe")),changed)}var SAMPLES2={plan:sample2(),empty:sample2({route:[],plan:0,next:"",previous:"",ground:1,
speed:0}),bag:sample2({plan:0,index:0,next:"",previous:"",distance:0,track:0,height:0,aside:0}),progress:sample2({PROG:1}),direct:sample2({DIR:1}),index:sample2(
{NAV:1}),perf:sample2({PERF:1}),progress2:sample2({PROG:1,NEXT:1,altitude:9e3,climb:1200}),progress3:sample2({PROG:1,PREV:1}),index2:sample2({NAV:1,NEXT:1}),perf2:sample2(
{PERF:1,NEXT:1}),tune:sample2({NAV:1,LINE_R4:1}),sensors:sample2({NAV:1,LINE_L4:1}),ident:sample2({NAV:1,NEXT:1,LINE_L2:1}),summary:sample2({NAV:1,NEXT:1,LINE_R4:1}),
weights:sample2({PERF:1,LINE_L1:1}),cruise:sample2({PERF:1,LINE_R1:1}),fuel:sample2({PERF:1,NEXT:1,LINE_L3:1}),air:sample2({PROG:1,NEXT:1,LINE_L4:1}),refused:sample2(
{NAV:1,LINE_L1:1}),last:sample2({NEXT:1})};var OPENS={PERF:"perf",NAV:"index",FPL:"plan",PROG:"progress",DIR:"direct"},WRITES=new Map(LETTERS4),Memory=class{constructor(brain,script){this.name="plan";this.
sheet=1;this.pad=new Pad;this.flight=new Flight;this.waits=!1;this.next="";this.tuned=[];this.keys=new Map;this.chooser=new Chooser(brain),this.script=script}pressed(now,key){
let press=this.keys.get(key);return press||this.keys.set(key,press=new Press),press.pressed(down(now,key))}open(name,sheet=1){this.name=name,this.sheet=sheet}};
function pageOf(now,memory,brain){let{name,sheet,passed,flight,chooser}=memory;if(brain.choice)return choicePage(brain,now);switch(name){case"plan":case"direct":
return planPage(now,brain,chooser,sheet,name==="direct",passed);case"procedure":return chooser.page(now,sheet);case"change":return changePage(brain);case"progre\
ss":return progressPage(now,sheet,brain,memory.tuned);case"perf":case"index":return indexPage(name,sheet,chooser);case"summary":return summaryPage(flight);case"\
air":return airPage(now);case"sensors":return sensorsPage(now);case"tune":return tunePage(now);case"ident":return identPage();case"weights":return initPage(now,
brain,sheet);case"cruise":return dataPage(now,brain,chooser,sheet);case"fuel":return fuelPage(now);case"list":return listPage(brain,sheet);case"select":return selectPage(
brain);case"patterns":return patternsPage(brain);case"hold":return holdPage(now,brain)}}function wait(said,memory,done){let end=words=>{if(memory.waits=!1,words!==
"left"){if(words&&words!=="asks"&&words!=="hold")return memory.pad.say(words);done(),words&&memory.open(words==="asks"?"change":"hold")}};if(!said)return end();
memory.waits=!0,said.then(end,()=>end("NOT AVAILABLE"))}function choose(action,memory){var _a,_b,_c;let{pad}=memory,{go}=action,open2=()=>{go&&memory.open(go,action.
sheet)};if(action.bare&&!pad.entry&&!pad.message)return wait(action.bare(),memory,()=>memory.open("plan")),[];if(action.run)return wait(action.run(),memory,open2),
[];if(go)return open2(),[];if(pad.message)return[];let{entry}=pad,looks=(_a=action.enter)!=null?_a:action.erase;if(!entry)return action.copy&&!action.copy.includes(
"--")?pad.entry=action.copy:!action.copy&&!looks&&pad.say("NOT AVAILABLE"),[];if(looks)return entry===DELETE&&!action.erase?pad.say("INVALID DELETE"):wait(entry===
DELETE?action.erase():(_b=action.enter)==null?void 0:_b.call(action,entry),memory,()=>{pad.entry=""}),[];let orders=entry===DELETE||(_c=action.take)==null?void 0:
_c.call(action,entry);return orders?pad.entry="":pad.say(action.take?"INVALID ENTRY":"NOT AVAILABLE"),orders!=null?orders:[]}function push(key,now,memory,brain){
var _a,_b,_c;let{pad}=memory,letter2=WRITES.get(key),name=OPENS[key];if(letter2)pad.write(letter2);else if(key==="DEL")pad.delete();else if(key==="CLR")pad.clear();else if(name)
memory.open(name);else if(key==="NEXT"||key==="PREV"){let{sheet,sheets}=pageOf(now,memory,brain);memory.sheet=key==="NEXT"?sheet%sheets+1:(sheet+sheets-2)%sheets+
1}else if(brain.choice)(_b=(_a=pageOf(now,memory,brain).keys[key])==null?void 0:_a.run)==null||_b.call(_a);else if(!memory.waits){let action=pageOf(now,memory,brain).
keys[key];if(action)return choose(action,memory)}return name&&((_c=brain.choice)==null||_c.answer()),name&&brain.pending&&brain.confirm(!1),[]}function fms(_side,made=""){
let brain=typeof made=="string"?paperBrain():made();return{width:800,height:528,rate:10,sources:fmsSources(),samples:SAMPLES2,dimmer:"L:DO328_FMS1_BRT",power:["\
BUS_1:B04","supply"],start:()=>new Memory(brain,typeof made=="string"?keysOf(made):[]),dark:(now,seconds)=>brain.follow(now,seconds,!1),step(simulated,memory,seconds){
let{pad}=memory,send=[...brain.follow(simulated,seconds,pad.message!=="")],now=brain.seen(simulated);memory.flight.follow(now,seconds),now.next!==memory.next&&(memory.
passed=memory.next&&now.next&&!(now.ground>.5)?now.time:void 0,memory.next=now.next);for(let words2 of brain.told.splice(0))pad.say(words2);memory.cursor!==void 0&&
now.cursor>memory.cursor&&!pad.entry&&(pad.entry=written({lat:now.cursorLat,lon:now.cursorLon})),memory.cursor=now.cursor;let pushed=ALL.filter(key=>memory.pressed(
now,key)),rank=key=>LINES2.includes(key)?2:key==="NEXT"||key==="PREV"?1:0;pushed.sort((a,b)=>rank(a)-rank(b)),memory.script.length&&!memory.waits&&pushed.push(memory.
script.shift());for(let key of pushed)send.push(...push(key,now,memory,brain));pad.hold(down(now,"CLR")>.5,seconds);for(let[name,,hertz2]of send){let radio=/^K:NAV([12])_RADIO_SET_HZ$/.
exec(name);radio&&(memory.tuned[Number(radio[1])-1]=Number(hertz2)/1e6)}let page=pageOf(now,memory,brain);memory.sheet=page.sheet;let words=pad.message||pad.entry,
alert=pad.message!=="",mirror={url:CDU,words:screen(page,words,alert),dark:DARK};return{page,pad:words,alert,send,mirror}},draw:drawFms}}var BasicConsumer=class _BasicConsumer{constructor(subscribe,state={},currentHandler){this.subscribe=subscribe,this.state=state,this.currentHandler=currentHandler,
this.isConsumer=!0}handle(handler,paused=!1){let activeHandler;return this.currentHandler!==void 0?activeHandler=data=>{this.currentHandler(data,this.state,handler)}:
activeHandler=handler,new ConsumerSubscription(this.subscribe(activeHandler,paused))}atFrequency(frequency,immediateFirstPublish=!0){let initialState={previousTime:Date.
now(),firstRun:immediateFirstPublish};return new _BasicConsumer(this.subscribe,initialState,this.getAtFrequencyHandler(frequency))}getAtFrequencyHandler(frequency){
let deltaTimeTrigger=1e3/frequency;return(data,state,next)=>{let currentTime=Date.now(),deltaTime=currentTime-state.previousTime;if(deltaTimeTrigger<=deltaTime||
state.firstRun){for(;state.previousTime+deltaTimeTrigger<currentTime;)state.previousTime+=deltaTimeTrigger;state.firstRun&&(state.firstRun=!1),this.with(data,next)}}}withPrecision(precision){
return new _BasicConsumer(this.subscribe,{lastValue:0,hasLastValue:!1},this.getWithPrecisionHandler(precision))}getWithPrecisionHandler(precision){return(data,state,next)=>{
let dataValue=data,multiplier=Math.pow(10,precision),currentValueAtPrecision=Math.round(dataValue*multiplier)/multiplier;(!state.hasLastValue||currentValueAtPrecision!==
state.lastValue)&&(state.hasLastValue=!0,state.lastValue=currentValueAtPrecision,this.with(currentValueAtPrecision,next))}}whenChangedBy(amount){return new _BasicConsumer(
this.subscribe,{lastValue:0,hasLastValue:!1},this.getWhenChangedByHandler(amount))}getWhenChangedByHandler(amount){return(data,state,next)=>{let dataValue=data,
diff=Math.abs(dataValue-state.lastValue);(!state.hasLastValue||diff>=amount)&&(state.hasLastValue=!0,state.lastValue=dataValue,this.with(data,next))}}whenChanged(){
return new _BasicConsumer(this.subscribe,{lastValue:"",hasLastValue:!1},this.getWhenChangedHandler())}getWhenChangedHandler(){return(data,state,next)=>{(!state.
hasLastValue||state.lastValue!==data)&&(state.hasLastValue=!0,state.lastValue=data,this.with(data,next))}}onlyAfter(deltaTime){return new _BasicConsumer(this.subscribe,
{previousTime:Date.now()},this.getOnlyAfterHandler(deltaTime))}getOnlyAfterHandler(deltaTime){return(data,state,next)=>{Date.now()-state.previousTime>deltaTime&&
(state.previousTime+=deltaTime,this.with(data,next))}}with(data,handler){this.currentHandler!==void 0?this.currentHandler(data,this.state,handler):handler(data)}},
ConsumerSubscription=class{get isAlive(){return this.sub.isAlive}get isPaused(){return this.sub.isPaused}get canInitialNotify(){return this.sub.canInitialNotify}constructor(sub){
this.sub=sub}pause(){return this.sub.pause(),this}resume(initialNotify=!1){return this.sub.resume(initialNotify),this}destroy(){this.sub.destroy()}withLifecycle(lifecycle){
return lifecycle.register(this),this}},HandlerSubscription=class{constructor(handler,initialNotifyFunc,onDestroy){this.handler=handler,this.initialNotifyFunc=initialNotifyFunc,
this.onDestroy=onDestroy,this.isAlive=!0,this.isPaused=!1,this.canInitialNotify=initialNotifyFunc!==void 0}initialNotify(){if(!this.isAlive)throw new Error("Han\
dlerSubscription: cannot notify a dead Subscription.");this.initialNotifyFunc&&this.initialNotifyFunc(this)}pause(){if(!this.isAlive)throw new Error("Subscripti\
on: cannot pause a dead Subscription.");return this.isPaused=!0,this}resume(initialNotify=!1){if(!this.isAlive)throw new Error("Subscription: cannot resume a de\
ad Subscription.");return this.isPaused?(this.isPaused=!1,initialNotify&&this.initialNotify(),this):this}destroy(){this.isAlive&&(this.isAlive=!1,this.isPaused=
!0,this.onDestroy&&this.onDestroy(this))}withLifecycle(lifecycle){return lifecycle.register(this),this}},SubscribablePipe=class extends HandlerSubscription{constructor(from,to,arg3,arg4){
let handler,onDestroy;typeof arg4=="function"?(handler=fromVal=>{to.set(arg3(fromVal,to.get()))},onDestroy=arg4):(handler=fromVal=>{to.set(fromVal)},onDestroy=arg3),
super(handler,sub=>{sub.handler(from.get())},onDestroy)}},AbstractSubscribable=class _AbstractSubscribable{constructor(){this.isSubscribable=!0,this.notifyDepth=
0,this.initialNotifyFunc=this.notifySubscription.bind(this),this.onSubDestroyedFunc=this.onSubDestroyed.bind(this)}addSubscription(sub){this.subs?this.subs.push(
sub):this.singletonSub?(this.subs=[this.singletonSub,sub],delete this.singletonSub):this.singletonSub=sub}sub(handler,initialNotify=!1,paused=!1){let sub=new HandlerSubscription(
handler,this.initialNotifyFunc,this.onSubDestroyedFunc);return this.addSubscription(sub),paused?sub.pause():initialNotify&&sub.initialNotify(),sub}notify(){let canCleanUpSubs=this.
notifyDepth===0,needCleanUpSubs=!1;if(this.notifyDepth++,this.singletonSub){try{this.singletonSub.isPaused||this.notifySubscription(this.singletonSub)}catch(error){
console.error(`AbstractSubscribable: error in handler: ${error}`),error instanceof Error&&console.error(error.stack)}if(canCleanUpSubs){if(this.singletonSub)needCleanUpSubs=
!this.singletonSub.isAlive;else if(this.subs){for(let i=0;i<this.subs.length;i++)if(!this.subs[i].isAlive){needCleanUpSubs=!0;break}}}}else if(this.subs){let subLen=this.
subs.length;for(let i=0;i<subLen;i++)try{let sub=this.subs[i];sub.isPaused||this.notifySubscription(sub),needCleanUpSubs||(needCleanUpSubs=!sub.isAlive)}catch(error){
console.error(`AbstractSubscribable: error in handler: ${error}`),error instanceof Error&&console.error(error.stack)}if(canCleanUpSubs&&!needCleanUpSubs){for(let i=subLen;i<
this.subs.length;i++)if(!this.subs[i].isAlive){needCleanUpSubs=!0;break}}}this.notifyDepth--,needCleanUpSubs&&(this.singletonSub?delete this.singletonSub:this.subs&&
(this.subs=this.subs.filter(sub=>sub.isAlive)))}notifySubscription(sub){sub.handler(this.get())}onSubDestroyed(sub){if(this.notifyDepth===0){if(this.singletonSub===
sub)delete this.singletonSub;else if(this.subs){let index=this.subs.indexOf(sub);index>=0&&this.subs.splice(index,1)}}}map(fn,equalityFunc,mutateFunc,initialVal){
return new MappedSubscribableClass(this,fn,equalityFunc!=null?equalityFunc:_AbstractSubscribable.DEFAULT_EQUALITY_FUNC,mutateFunc,initialVal)}pipe(to,arg2,arg3){
let sub,paused;return typeof arg2=="function"?(sub=new SubscribablePipe(this,to,arg2,this.onSubDestroyedFunc),paused=arg3!=null?arg3:!1):(sub=new SubscribablePipe(
this,to,this.onSubDestroyedFunc),paused=arg2!=null?arg2:!1),this.addSubscription(sub),paused?sub.pause():sub.initialNotify(),sub}};AbstractSubscribable.DEFAULT_EQUALITY_FUNC=
(a,b)=>a===b;var MappedSubscribableClass=class extends AbstractSubscribable{get isAlive(){return this._isAlive}get isPaused(){return this._isPaused}constructor(input,mapFunc,equalityFunc,mutateFunc,initialVal){
super(),this.input=input,this.mapFunc=mapFunc,this.equalityFunc=equalityFunc,this.canInitialNotify=!0,this._isAlive=!0,this._isPaused=!1,initialVal&&mutateFunc?
(this.value=initialVal,mutateFunc(this.value,this.mapFunc(this.input.get())),this.mutateFunc=newVal=>{mutateFunc(this.value,newVal)}):(this.value=this.mapFunc(this.
input.get()),this.mutateFunc=newVal=>{this.value=newVal}),this.inputSub=this.input.sub(inputValue=>{this.updateValue(inputValue)},!0)}updateValue(inputValue){let value3=this.
mapFunc(inputValue,this.value);this.equalityFunc(this.value,value3)||(this.mutateFunc(value3),this.notify())}get(){return this.value}pause(){if(!this._isAlive)throw new Error(
"MappedSubscribable: cannot pause a dead subscribable");return this._isPaused?this:(this.inputSub.pause(),this._isPaused=!0,this)}resume(){if(!this._isAlive)throw new Error(
"MappedSubscribable: cannot resume a dead subscribable");return this._isPaused?(this._isPaused=!1,this.inputSub.resume(!0),this):this}destroy(){this._isAlive=!1,
this.inputSub.destroy()}withLifecycle(lifecycle){return lifecycle.register(this),this}},SimVarValueType;(function(SimVarValueType2){SimVarValueType2.Amps="Amper\
es",SimVarValueType2.Bool="bool",SimVarValueType2.Celsius="celsius",SimVarValueType2.CubicInches="cubic inches",SimVarValueType2.Degree="degrees",SimVarValueType2.
DegreesPerSecond="degrees per second",SimVarValueType2.DegreesPerSecondSquared="degrees per second squared",SimVarValueType2.Enum="enum",SimVarValueType2.Farenheit=
"farenheit",SimVarValueType2.Feet="feet",SimVarValueType2.FPM="feet per minute",SimVarValueType2.FtLb="Foot pounds",SimVarValueType2.GAL="gallons",SimVarValueType2.
GPH="gph",SimVarValueType2.Hertz="hertz",SimVarValueType2.Hours="Hours",SimVarValueType2.HPA="hectopascals",SimVarValueType2.Inches="inches",SimVarValueType2.InHG=
"inches of mercury",SimVarValueType2.KHz="KHz",SimVarValueType2.Kilograms="kilograms",SimVarValueType2.Knots="knots",SimVarValueType2.KgPerCubicMeter="kilogram \
per cubic meter",SimVarValueType2.LBS="pounds",SimVarValueType2.Liters="liters",SimVarValueType2.LLA="latlonalt",SimVarValueType2.LLA_PBH="latlonaltpbh",SimVarValueType2.
Mach="mach",SimVarValueType2.MB="Millibars",SimVarValueType2.Meters="meters",SimVarValueType2.MetersPerSecond="meters per second",SimVarValueType2.MetersPerSecondSquared=
"meters per second squared",SimVarValueType2.MillimetersWater="millimeters of water",SimVarValueType2.MHz="MHz",SimVarValueType2.NM="nautical mile",SimVarValueType2.
Number="number",SimVarValueType2.PBH="pbh",SimVarValueType2.Percent="percent",SimVarValueType2.PercentOver100="percent over 100",SimVarValueType2.PerSecond="per\
 second",SimVarValueType2.PIDStruct="pid_struct",SimVarValueType2.Position="position",SimVarValueType2.Position16k="position 16k",SimVarValueType2.Position32k="\
position 32k",SimVarValueType2.Pounds="pounds",SimVarValueType2.PoundsPerSquareFoot="pounds per square foot",SimVarValueType2.PPH="Pounds per hour",SimVarValueType2.
PSI="psi",SimVarValueType2.Radians="radians",SimVarValueType2.RadiansPerSecond="radians per second",SimVarValueType2.RadiansPerSecondSquared="radians per second\
 squared",SimVarValueType2.Rankine="rankine",SimVarValueType2.RPM="Rpm",SimVarValueType2.Seconds="seconds",SimVarValueType2.SlugsPerCubicFoot="slug per cubic fo\
ot",SimVarValueType2.String="string",SimVarValueType2.Volts="Volts",SimVarValueType2.XYZ="xyz"})(SimVarValueType||(SimVarValueType={}));var EventSubscriber=class{constructor(bus){
this.bus=bus}on(topic){return new BasicConsumer((handler,paused)=>this.bus.on(topic,handler,paused))}},EventBus=class{constructor(syncHandlerArg=!1,shouldResync=!0){
this._topicSubsMap=new Map,this._wildcardSubs=new Array,this._wildcardNotifyDepth=0,this._eventCache=new Map,this.onWildcardSubDestroyedFunc=this.onWildcardSubDestroyed.
bind(this),this._busId=Math.floor(Math.random()*Number.MAX_SAFE_INTEGER);let syncHandlerFactory;typeof syncHandlerArg=="function"?syncHandlerFactory=syncHandlerArg:
syncHandlerArg?syncHandlerFactory=(busId,onSyncedEventReceived)=>new EventBusFlowEventSync(busId,onSyncedEventReceived):syncHandlerFactory=(busId,onSyncedEventReceived)=>new EventBusListenerSync(
busId,onSyncedEventReceived),this._busSync=syncHandlerFactory(this._busId,this.onSyncedEventReceived.bind(this)),shouldResync===!0&&(this.syncEvent("event_bus",
"resync_request",!1),this.on("event_bus",data=>{data=="resync_request"&&this.resyncEvents()}))}on(topic,handler,paused=!1){let subs=this._topicSubsMap.get(topic);
subs===void 0&&(subs={handlerSubscriptions:[],notifyDepth:0},this._topicSubsMap.set(topic,subs),this.pub("event_bus_topic_first_sub",topic,!1,!1));let initialNotifyFunc=sub2=>{
let lastState=this._eventCache.get(topic);lastState!==void 0&&sub2.handler(lastState.data)},onDestroyFunc=sub2=>{subs&&!subs.notifyDepth&&subs.handlerSubscriptions.
splice(subs.handlerSubscriptions.indexOf(sub2),1)},sub=new HandlerSubscription(handler,initialNotifyFunc,onDestroyFunc);return subs.handlerSubscriptions.push(sub),
paused?sub.pause():sub.initialNotify(),sub}onAll(handler){let sub=new HandlerSubscription(handler,void 0,this.onWildcardSubDestroyedFunc);return this._wildcardSubs.
push(sub),sub}pub(topic,data,sync=!1,isCached=!0){isCached&&this._eventCache.set(topic,{data,synced:sync});let subs=this._topicSubsMap.get(topic);if(subs!==void 0){
let needCleanUpSubs2=!1,notifyDepth=subs.notifyDepth;subs.notifyDepth=notifyDepth+1;let subsArray=subs.handlerSubscriptions,len=subsArray.length;for(let i=0;i<len;i++)
try{let sub=subsArray[i];sub.isPaused||sub.handler(data),needCleanUpSubs2||(needCleanUpSubs2=!sub.isAlive)}catch(error){console.error(`EventBus: error in handle\
r: ${error}. topic: ${topic}. data: ${data}. sync: ${sync}. isCached: ${isCached}`,{error,topic,data,sync,isCached,subs}),error instanceof Error&&console.error(
error.stack)}if(subs.notifyDepth=notifyDepth,needCleanUpSubs2&&notifyDepth===0){let filteredSubs=subsArray.filter(sub=>sub.isAlive);subs.handlerSubscriptions=filteredSubs}}
sync&&this.syncEvent(topic,data,isCached);let needCleanUpSubs=!1;this._wildcardNotifyDepth++;let wcLen=this._wildcardSubs.length;for(let i=0;i<wcLen;i++){let sub=this.
_wildcardSubs[i];sub.isPaused||sub.handler(topic,data),needCleanUpSubs||(needCleanUpSubs=!sub.isAlive)}this._wildcardNotifyDepth--,needCleanUpSubs&&this._wildcardNotifyDepth===
0&&(this._wildcardSubs=this._wildcardSubs.filter(sub=>sub.isAlive))}onWildcardSubDestroyed(sub){this._wildcardNotifyDepth===0&&this._wildcardSubs.splice(this._wildcardSubs.
indexOf(sub),1)}resyncEvents(){for(let _arr_1 of this._eventCache){let topic=_arr_1[0],event=_arr_1[1];event.synced&&this.syncEvent(topic,event.data,!0)}}syncEvent(topic,data,isCached){
this._busSync.sendSyncedEvent(topic,data,isCached)}onSyncedEventReceived(topic,data,isCached){this.pub(topic,data,!1,isCached)}getPublisher(){return this}getSubscriber(){
return new EventSubscriber(this)}getTopicSubscriberCount(topic){var _a,_b;return(_b=(_a=this._topicSubsMap.get(topic))===null||_a===void 0?void 0:_a.handlerSubscriptions.
length)!==null&&_b!==void 0?_b:0}forEachSubscribedTopic(fn){this._topicSubsMap.forEach((subs,topic)=>{subs.handlerSubscriptions.length>0&&fn(topic,subs.handlerSubscriptions.
length)})}},EventBusSyncBase=class{constructor(busId,onSyncedEventReceived){this.busId=busId,this.onSyncedEventReceived=onSyncedEventReceived,this.isPaused=!1,this.
dataPackageQueue=[],this.lastEventSynced=-1,this.hookReceiveEvent();let sendFn=()=>{if(!this.isPaused&&this.dataPackageQueue.length>0){let syncDataPackage={busId:this.
busId,packagedId:Math.floor(Math.random()*1e9),data:this.dataPackageQueue};this.executeSync(syncDataPackage)?this.dataPackageQueue.length=0:console.warn("Failed\
 to send sync data package")}requestAnimationFrame(sendFn)};requestAnimationFrame(sendFn)}processEventsReceived(syncData){this.busId!==syncData.busId&&this.lastEventSynced!==
syncData.packagedId&&(this.lastEventSynced=syncData.packagedId,syncData.data.forEach(data=>{try{this.onSyncedEventReceived(data.topic,data.data,data.isCached)}catch(e){
console.error(e),e instanceof Error&&console.error(e.stack)}}))}sendSyncedEvent(topic,data,isCached){let dataPackage={topic,data,isCached};this.dataPackageQueue.
push(dataPackage)}},EventBusFlowEventSync=class _EventBusFlowEventSync extends EventBusSyncBase{executeSync(syncDataPackage){try{return LaunchFlowEvent("ON_MOUS\
ERECT_HTMLEVENT",_EventBusFlowEventSync.EB_LISTENER_KEY,this.busId.toString(),JSON.stringify(syncDataPackage)),!0}catch(error){return!1}}hookReceiveEvent(){Coherent.
on("OnInteractionEvent",(target,args)=>{args.length===0||args[0]!==_EventBusFlowEventSync.EB_LISTENER_KEY||!args[2]||this.processEventsReceived(JSON.parse(args[2]))})}};
EventBusFlowEventSync.EB_LISTENER_KEY="EB_EVENTS";var EventBusListenerSync=class _EventBusListenerSync extends EventBusSyncBase{executeSync(syncDataPackage){try{
return this.listener.send(_EventBusListenerSync.EB_KEY,syncDataPackage),!0}catch(error){return!1}}hookReceiveEvent(){this.isPaused=!0,this.listener=RegisterGenericDataListener(
()=>{this.listener.onDataReceived(_EventBusListenerSync.EB_KEY,data=>{try{this.processEventsReceived(data)}catch(error){console.error(error)}}),this.isPaused=!1})}};
EventBusListenerSync.EB_KEY="wt.eb.evt";var Subject=class _Subject extends AbstractSubscribable{constructor(value3,equalityFunc,mutateFunc){super(),this.value=value3,
this.equalityFunc=equalityFunc,this.mutateFunc=mutateFunc,this.isMutableSubscribable=!0}static create(v,equalityFunc,mutateFunc){return new _Subject(v,equalityFunc!=
null?equalityFunc:_Subject.DEFAULT_EQUALITY_FUNC,mutateFunc)}notifySub(sub){sub(this.value)}set(value3){this.equalityFunc(value3,this.value)||(this.mutateFunc?this.
mutateFunc(this.value,value3):this.value=value3,this.notify())}apply(value3){if(typeof this.value!="object"||this.value===null)return;let changed=!1;for(let prop in value3)
if(changed=value3[prop]!==this.value[prop],changed)break;Object.assign(this.value,value3),changed&&this.notify()}notify(){super.notify()}get(){return this.value}},
SharedGlobal=class _SharedGlobal{static initListener(){var _a;return(_a=_SharedGlobal.listenerPromise)!==null&&_a!==void 0?_a:_SharedGlobal.listenerPromise=new Promise(
resolve2=>{let listener2=RegisterViewListener("JS_LISTENER_SHAREDGLOBAL",()=>{listener2.on("SharedGlobalAttached",_SharedGlobal.onGlobalAttached),listener2.on("\
SharedGlobalDetached",_SharedGlobal.onGlobalDetached),resolve2(listener2)})})}static async get(name){let listener2=await _SharedGlobal.initListener(),entry=this.
pendRequest(listener2,name);listener2.call("CREATE_SHARED_GLOBAL",name),await entry.attachPromise;let obj=window[name];if(typeof obj!="object"||obj===null)throw new Error(
`SharedGlobal.get(): failed to get shared global object with name ${name}`);return{instance:obj,isViewOwner:entry.isViewOwner,isDetached:entry.isDetached}}static async await(name){
let listener2=await _SharedGlobal.initListener(),entry=_SharedGlobal.pendRequest(listener2,name);await entry.attachPromise;let obj=window[name];if(typeof obj!="\
object"||obj===null)throw new Error(`SharedGlobal.await(): failed to get shared global object with name ${name}`);return{instance:obj,isViewOwner:entry.isViewOwner,
isDetached:entry.isDetached}}static pendRequest(listener2,name){let existing=_SharedGlobal.globalEntries.get(name);if(existing)return existing;let resolve2,reject,
entry={attachPromise:new Promise((resolveFunc,rejectFunc)=>{resolve2=resolveFunc,reject=rejectFunc}),status:"pending",isViewOwner:!1,isDetached:Subject.create(!1),
resolve:resolve2,reject};return _SharedGlobal.globalEntries.set(name,entry),listener2.call("REQUEST_SHARED_GLOBAL",name),entry}static onGlobalAttached(name,isViewOwner){
var _a;let entry=_SharedGlobal.globalEntries.get(name);entry?(entry.status="attached",entry.isViewOwner=isViewOwner,(_a=entry.resolve)===null||_a===void 0||_a.call(
entry)):_SharedGlobal.globalEntries.set(name,{attachPromise:Promise.resolve(),status:"attached",isViewOwner,isDetached:Subject.create(!1)})}static onGlobalDetached(name){
var _a;let entry=_SharedGlobal.globalEntries.get(name);entry&&(_SharedGlobal.globalEntries.delete(name),delete window[name],entry.status="detached",(_a=entry.reject)===
null||_a===void 0||_a.call(entry,`SharedGlobal: shared global object with name ${name} was detached`),entry.isDetached.set(!0))}};SharedGlobal.globalEntries=new Map;
var NumberUnit=class _NumberUnit{constructor(number3,unit){this._number=number3,this._unit=unit,this.readonly=new NumberUnitReadOnly(this)}get number(){return this.
_number}get unit(){return this._unit}toNumberOfThisUnit(value3,unit){if(typeof value3!="number"&&this.unit.canConvert(value3.unit))return this.unit.convertFrom(
value3.number,value3.unit);if(typeof value3=="number"&&(!unit||this.unit.canConvert(unit)))return unit?this.unit.convertFrom(value3,unit):value3}set(arg1,arg2){
let converted=this.toNumberOfThisUnit(arg1,arg2);if(converted!==void 0)return this._number=converted,this;throw new Error("Invalid unit conversion attempted.")}add(arg1,arg2,arg3){
let isArg2NumberUnit=arg2 instanceof _NumberUnit,converted=this.toNumberOfThisUnit(arg1,isArg2NumberUnit?void 0:arg2);if(converted!==void 0){let out=isArg2NumberUnit?
arg2:arg3;return out?out.set(this.number+converted,this.unit):(out=this,this._number+=converted),out}throw new Error("Invalid unit conversion attempted.")}subtract(arg1,arg2,arg3){
let isArg2NumberUnit=arg2 instanceof _NumberUnit,converted=this.toNumberOfThisUnit(arg1,isArg2NumberUnit?void 0:arg2);if(converted!==void 0){let out=isArg2NumberUnit?
arg2:arg3;return out?out.set(this.number-converted,this.unit):(out=this,this._number-=converted),out}throw new Error("Invalid unit conversion attempted.")}scale(factor,out){
return out?out.set(this.number*factor,this.unit):(this._number*=factor,this)}ratio(value3,unit){let converted=this.toNumberOfThisUnit(value3,unit);if(converted)
return this.number/converted;throw new Error("Invalid unit conversion attempted.")}abs(out){return out?out.set(Math.abs(this.number),this.unit):(this._number=Math.
abs(this._number),this)}asUnit(unit){return this.unit.convertTo(this.number,unit)}compare(value3,unit){let converted=this.toNumberOfThisUnit(value3,unit);if(converted===
void 0)throw new Error("Invalid unit conversion attempted.");let diff=this.number-converted;return Math.abs(diff)<1e-14?0:Math.sign(diff)}equals(value3,unit){let converted=this.
toNumberOfThisUnit(value3,unit);if(converted===void 0)return!1;if(isNaN(converted)&&this.isNaN())return!0;let diff=this.number-converted;return!isNaN(diff)&&Math.
abs(diff)<1e-14}isNaN(){return isNaN(this.number)}copy(){return new _NumberUnit(this.number,this.unit)}},NumberUnitReadOnly=class{constructor(source){this.source=
source}get number(){return this.source.number}get unit(){return this.source.unit}add(arg1,arg2,arg3){let out=arg2 instanceof NumberUnit?arg2:arg3;return typeof arg1==
"number"?this.source.add(arg1,arg2,out):this.source.add(arg1,out)}subtract(arg1,arg2,arg3){let out=arg2 instanceof NumberUnit?arg2:arg3;return typeof arg1=="num\
ber"?this.source.subtract(arg1,arg2,out):this.source.subtract(arg1,out)}scale(factor,out){return this.source.scale(factor,out)}ratio(arg1,arg2){return typeof arg1==
"number"?this.source.ratio(arg1,arg2):this.source.ratio(arg1)}abs(out){return this.source.abs(out)}asUnit(unit){return this.source.asUnit(unit)}compare(arg1,arg2){
return typeof arg1=="number"?this.source.compare(arg1,arg2):this.source.compare(arg1)}equals(arg1,arg2){return typeof arg1=="number"?this.source.equals(arg1,arg2):
this.source.equals(arg1)}isNaN(){return this.source.isNaN()}copy(){return this.source.copy()}},AbstractUnit=class{constructor(name){this.name=name}canConvert(otherUnit){
return this.family===otherUnit.family}createNumber(value3){return new NumberUnit(value3,this)}equals(other){return this.family===other.family&&this.name===other.
name}},SimpleUnit=class _SimpleUnit extends AbstractUnit{constructor(family,name,scaleFactor,zeroOffset=0){super(name),this.family=family,this.scaleFactor=scaleFactor,
this.zeroOffset=zeroOffset}canConvert(otherUnit){return otherUnit instanceof _SimpleUnit&&super.canConvert(otherUnit)}convertTo(value3,toUnit){if(!this.canConvert(
toUnit))throw new Error(`Invalid conversion from ${this.name} to ${toUnit.name}.`);return(value3+this.zeroOffset)*(this.scaleFactor/toUnit.scaleFactor)-toUnit.zeroOffset}convertFrom(value3,fromUnit){
if(!this.canConvert(fromUnit))throw new Error(`Invalid conversion from ${fromUnit.name} to ${this.name}.`);return(value3+fromUnit.zeroOffset)*(fromUnit.scaleFactor/
this.scaleFactor)-this.zeroOffset}},CompoundUnit=class _CompoundUnit extends AbstractUnit{constructor(family,numerator,denominator,name){if(name===void 0){name=
"";let i=0;for(;i<numerator.length-1;)name+=`${numerator[i++].name}-`;if(name+=`${numerator[i].name}`,denominator.length>0){for(name+=" per ",i=0;i<denominator.
length-1;)name+=`${denominator[i++].name}-`;name+=`${denominator[i].name}`}}super(name),this.family=family,this.numerator=Array.from(numerator),this.denominator=
Array.from(denominator),this.numerator.sort((a,b)=>a.family.localeCompare(b.family)),this.denominator.sort((a,b)=>a.family.localeCompare(b.family)),this.scaleFactor=
this.getScaleFactor()}getScaleFactor(){let factor=1;return factor=this.numerator.reduce((prev,curr)=>prev*curr.scaleFactor,factor),factor=this.denominator.reduce(
(prev,curr)=>prev/curr.scaleFactor,factor),factor}canConvert(otherUnit){return otherUnit instanceof _CompoundUnit&&super.canConvert(otherUnit)}convertTo(value3,toUnit){
if(!this.canConvert(toUnit))throw new Error(`Invalid conversion from ${this.name} to ${toUnit.name}.`);return value3*(this.scaleFactor/toUnit.scaleFactor)}convertFrom(value3,fromUnit){
if(!this.canConvert(fromUnit))throw new Error(`Invalid conversion from ${fromUnit.name} to ${this.name}.`);return value3*(fromUnit.scaleFactor/this.scaleFactor)}},
UnitFamily;(function(UnitFamily2){UnitFamily2.Distance="distance",UnitFamily2.Angle="angle",UnitFamily2.Duration="duration",UnitFamily2.Weight="weight",UnitFamily2.
Mass="weight",UnitFamily2.Volume="volume",UnitFamily2.Pressure="pressure",UnitFamily2.Temperature="temperature",UnitFamily2.TemperatureDelta="temperature_delta",
UnitFamily2.Speed="speed",UnitFamily2.Acceleration="acceleration",UnitFamily2.WeightFlux="weight_flux",UnitFamily2.MassFlux="weight_flux",UnitFamily2.VolumeFlux=
"volume_flux",UnitFamily2.Density="density",UnitFamily2.Force="force",UnitFamily2.DistancePerWeight="distance_per_weight",UnitFamily2.DistanceRatio="distance_ra\
tio",UnitFamily2.WeightPerDistance="weight_per_distance",UnitFamily2.Area="area"})(UnitFamily||(UnitFamily={}));var UnitType=class _UnitType{static createFuelWeightUnit(density,...defs){
let kgPerGallon=_UnitType.KILOGRAM.convertFrom(density,_UnitType.POUND);return defs.map(({volumeUnit,name})=>new SimpleUnit(UnitFamily.Weight,name!=null?name:`${volumeUnit.
name} fuel (${density} pounds per gallon)`,_UnitType.GALLON.convertFrom(kgPerGallon,volumeUnit)))}};UnitType.METER=new SimpleUnit(UnitFamily.Distance,"meter",1);
UnitType.CENTIMETER=new SimpleUnit(UnitFamily.Distance,"centimeter",.01);UnitType.KILOMETER=new SimpleUnit(UnitFamily.Distance,"kilometer",1e3);UnitType.INCH=new SimpleUnit(
UnitFamily.Distance,"inch",.0254);UnitType.FOOT=new SimpleUnit(UnitFamily.Distance,"foot",.3048);UnitType.MILE=new SimpleUnit(UnitFamily.Distance,"mile",1609.34);
UnitType.NMILE=new SimpleUnit(UnitFamily.Distance,"nautical mile",1852);UnitType.GA_RADIAN=new SimpleUnit(UnitFamily.Distance,"great arc radian",6378100);UnitType.
G_METER=new SimpleUnit(UnitFamily.Distance,"9.80665 meter",9.80665);UnitType.RADIAN=new SimpleUnit(UnitFamily.Angle,"radian",1);UnitType.DEGREE=new SimpleUnit(UnitFamily.
Angle,"degree",Math.PI/180);UnitType.ARC_MIN=new SimpleUnit(UnitFamily.Angle,"minute",Math.PI/180/60);UnitType.ARC_SEC=new SimpleUnit(UnitFamily.Angle,"second",
Math.PI/180/3600);UnitType.MILLISECOND=new SimpleUnit(UnitFamily.Duration,"millisecond",.001);UnitType.SECOND=new SimpleUnit(UnitFamily.Duration,"second",1);UnitType.
MINUTE=new SimpleUnit(UnitFamily.Duration,"minute",60);UnitType.HOUR=new SimpleUnit(UnitFamily.Duration,"hour",3600);UnitType.KILOGRAM=new SimpleUnit(UnitFamily.
Weight,"kilogram",1);UnitType.POUND=new SimpleUnit(UnitFamily.Weight,"pound",.45359237);UnitType.SLUG=new SimpleUnit(UnitFamily.Weight,"slug",14.5939);UnitType.
TON=new SimpleUnit(UnitFamily.Weight,"ton",907.18474);UnitType.TONNE=new SimpleUnit(UnitFamily.Weight,"tonne",1e3);UnitType.LITER=new SimpleUnit(UnitFamily.Volume,
"liter",1);UnitType.GALLON=new SimpleUnit(UnitFamily.Volume,"gallon",3.785411784);UnitType.IMP_GALLON=new SimpleUnit(UnitFamily.Volume,"imperial gallon",4.54609);
UnitType.HPA=new SimpleUnit(UnitFamily.Pressure,"hectopascal",1);UnitType.MB=new SimpleUnit(UnitFamily.Pressure,"millibar",1);UnitType.ATM=new SimpleUnit(UnitFamily.
Pressure,"atmosphere",1013.25);UnitType.IN_HG=new SimpleUnit(UnitFamily.Pressure,"inch of mercury",33.8639);UnitType.MM_HG=new SimpleUnit(UnitFamily.Pressure,"m\
illimeter of mercury",1.33322);UnitType.PSI=new SimpleUnit(UnitFamily.Pressure,"pound per square inch",68.9476);UnitType.KELVIN=new SimpleUnit(UnitFamily.Temperature,
"kelvin",1,0);UnitType.CELSIUS=new SimpleUnit(UnitFamily.Temperature,"\xB0 Celsius",1,273.15);UnitType.FAHRENHEIT=new SimpleUnit(UnitFamily.Temperature,"\xB0 Fahre\
nheit",5/9,459.67);UnitType.RANKINE=new SimpleUnit(UnitFamily.Temperature,"\xB0 Rankine",5/9,0);UnitType.DELTA_CELSIUS=new SimpleUnit(UnitFamily.TemperatureDelta,
"\u0394\xB0 Celsius",1);UnitType.DELTA_FAHRENHEIT=new SimpleUnit(UnitFamily.TemperatureDelta,"\u0394\xB0 Fahrenheit",5/9);UnitType.KNOT=new CompoundUnit(UnitFamily.
Speed,[UnitType.NMILE],[UnitType.HOUR],"knot");UnitType.KPH=new CompoundUnit(UnitFamily.Speed,[UnitType.KILOMETER],[UnitType.HOUR]);UnitType.MPH=new CompoundUnit(
UnitFamily.Speed,[UnitType.MILE],[UnitType.HOUR]);UnitType.MPM=new CompoundUnit(UnitFamily.Speed,[UnitType.METER],[UnitType.MINUTE]);UnitType.MPS=new CompoundUnit(
UnitFamily.Speed,[UnitType.METER],[UnitType.SECOND]);UnitType.FPM=new CompoundUnit(UnitFamily.Speed,[UnitType.FOOT],[UnitType.MINUTE]);UnitType.FPS=new CompoundUnit(
UnitFamily.Speed,[UnitType.FOOT],[UnitType.SECOND]);UnitType.MPM_PER_SEC=new CompoundUnit(UnitFamily.Acceleration,[UnitType.METER],[UnitType.MINUTE,UnitType.SECOND]);
UnitType.MPS_PER_SEC=new CompoundUnit(UnitFamily.Acceleration,[UnitType.METER],[UnitType.SECOND,UnitType.SECOND]);UnitType.FPM_PER_SEC=new CompoundUnit(UnitFamily.
Acceleration,[UnitType.FOOT],[UnitType.MINUTE,UnitType.SECOND]);UnitType.FPS_PER_SEC=new CompoundUnit(UnitFamily.Acceleration,[UnitType.FOOT],[UnitType.SECOND,UnitType.
SECOND]);UnitType.KNOT_PER_SEC=new CompoundUnit(UnitFamily.Acceleration,[UnitType.NMILE],[UnitType.HOUR,UnitType.SECOND]);UnitType.G_ACCEL=new CompoundUnit(UnitFamily.
Acceleration,[UnitType.G_METER],[UnitType.SECOND,UnitType.SECOND]);UnitType.KGH=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.KILOGRAM],[UnitType.HOUR]);UnitType.
PPH=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.POUND],[UnitType.HOUR]);UnitType.SLUG_PER_FT3=new CompoundUnit(UnitFamily.Density,[UnitType.SLUG],[UnitType.
FOOT,UnitType.FOOT,UnitType.FOOT]);UnitType.KG_PER_M3=new CompoundUnit(UnitFamily.Density,[UnitType.KILOGRAM],[UnitType.METER,UnitType.METER,UnitType.METER]);UnitType.
NEWTON=new CompoundUnit(UnitFamily.Force,[UnitType.KILOGRAM,UnitType.METER],[UnitType.SECOND,UnitType.SECOND]);UnitType.POUND_FORCE=new CompoundUnit(UnitFamily.
Force,[UnitType.POUND,UnitType.G_METER],[UnitType.SECOND,UnitType.SECOND]);UnitType.FOOT_PER_NMILE=new CompoundUnit(UnitFamily.DistanceRatio,[UnitType.FOOT],[UnitType.
NMILE]);UnitType.METER_SQ=new CompoundUnit(UnitFamily.Area,[UnitType.METER,UnitType.METER],[]);UnitType.CENTIMETER_SQ=new CompoundUnit(UnitFamily.Area,[UnitType.
CENTIMETER,UnitType.CENTIMETER],[]);UnitType.KILOMETER_SQ=new CompoundUnit(UnitFamily.Area,[UnitType.KILOMETER,UnitType.KILOMETER],[]);UnitType.INCH_SQ=new CompoundUnit(
UnitFamily.Area,[UnitType.INCH,UnitType.INCH],[]);UnitType.FOOT_SQ=new CompoundUnit(UnitFamily.Area,[UnitType.FOOT,UnitType.FOOT],[]);UnitType.MILE_SQ=new CompoundUnit(
UnitFamily.Area,[UnitType.MILE,UnitType.MILE],[]);UnitType.NMILE_SQ=new CompoundUnit(UnitFamily.Area,[UnitType.NMILE,UnitType.NMILE],[]);UnitType.LITER_FUEL=new SimpleUnit(
UnitFamily.Weight,"liter fuel",UnitType.LITER.convertTo(UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM),UnitType.GALLON));UnitType.GALLON_FUEL=new SimpleUnit(UnitFamily.
Weight,"gallon fuel",UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM));UnitType.IMP_GALLON_FUEL=new SimpleUnit(UnitFamily.Weight,"imperial gallon fuel",UnitType.
IMP_GALLON.convertTo(UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM),UnitType.GALLON));UnitType.LITER_JET_A_FUEL=new SimpleUnit(UnitFamily.Weight,"liter jet a",
UnitType.LITER.convertTo(UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM),UnitType.GALLON));UnitType.GALLON_JET_A_FUEL=new SimpleUnit(UnitFamily.Weight,"gallon j\
et a",UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM));UnitType.IMP_GALLON_JET_A_FUEL=new SimpleUnit(UnitFamily.Weight,"imperial gallon jet a",UnitType.IMP_GALLON.
convertTo(UnitType.POUND.convertTo(6.7,UnitType.KILOGRAM),UnitType.GALLON));UnitType.LITER_100LL_FUEL=new SimpleUnit(UnitFamily.Weight,"liter 100ll",UnitType.LITER.
convertTo(UnitType.POUND.convertTo(6,UnitType.KILOGRAM),UnitType.GALLON));UnitType.GALLON_100LL_FUEL=new SimpleUnit(UnitFamily.Weight,"gallon 100ll",UnitType.POUND.
convertTo(6,UnitType.KILOGRAM));UnitType.IMP_GALLON_100LL_FUEL=new SimpleUnit(UnitFamily.Weight,"imperial gallon 100ll",UnitType.IMP_GALLON.convertTo(UnitType.POUND.
convertTo(6,UnitType.KILOGRAM),UnitType.GALLON));UnitType.LITER_AUTOGAS_FUEL=new SimpleUnit(UnitFamily.Weight,"liter autogas",UnitType.LITER.convertTo(UnitType.
POUND.convertTo(6,UnitType.KILOGRAM),UnitType.GALLON));UnitType.GALLON_AUTOGAS_FUEL=new SimpleUnit(UnitFamily.Weight,"gallon autogas",UnitType.POUND.convertTo(6,
UnitType.KILOGRAM));UnitType.IMP_GALLON_AUTOGAS_FUEL=new SimpleUnit(UnitFamily.Weight,"imperial gallon autogas",UnitType.IMP_GALLON.convertTo(UnitType.POUND.convertTo(
6,UnitType.KILOGRAM),UnitType.GALLON));UnitType.LPH_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.LITER_FUEL],[UnitType.HOUR]);UnitType.GPH_FUEL=new CompoundUnit(
UnitFamily.WeightFlux,[UnitType.GALLON_FUEL],[UnitType.HOUR]);UnitType.IGPH_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.IMP_GALLON_FUEL],[UnitType.HOUR]);
UnitType.LPH_JET_A_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.LITER_JET_A_FUEL],[UnitType.HOUR]);UnitType.GPH_JET_A_FUEL=new CompoundUnit(UnitFamily.
WeightFlux,[UnitType.GALLON_JET_A_FUEL],[UnitType.HOUR]);UnitType.IGPH_JET_A_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.IMP_GALLON_JET_A_FUEL],[UnitType.
HOUR]);UnitType.LPH_100LL_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.LITER_100LL_FUEL],[UnitType.HOUR]);UnitType.GPH_100LL_FUEL=new CompoundUnit(UnitFamily.
WeightFlux,[UnitType.GALLON_100LL_FUEL],[UnitType.HOUR]);UnitType.IGPH_100LL_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.IMP_GALLON_100LL_FUEL],[UnitType.
HOUR]);UnitType.LPH_AUTOGAS_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.LITER_AUTOGAS_FUEL],[UnitType.HOUR]);UnitType.GPH_AUTOGAS_FUEL=new CompoundUnit(
UnitFamily.WeightFlux,[UnitType.GALLON_AUTOGAS_FUEL],[UnitType.HOUR]);UnitType.IGPH_AUTOGAS_FUEL=new CompoundUnit(UnitFamily.WeightFlux,[UnitType.IMP_GALLON_AUTOGAS_FUEL],
[UnitType.HOUR]);UnitType.MILE_PER_GALLON_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.MILE],[UnitType.GALLON_FUEL]);UnitType.NMILE_PER_GALLON_FUEL=
new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.NMILE],[UnitType.GALLON_FUEL]);UnitType.MILE_PER_GALLON_JET_A_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,
[UnitType.MILE],[UnitType.GALLON_JET_A_FUEL]);UnitType.NMILE_PER_GALLON_JET_A_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.NMILE],[UnitType.GALLON_JET_A_FUEL]);
UnitType.MILE_PER_GALLON_100LL_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.MILE],[UnitType.GALLON_100LL_FUEL]);UnitType.NMILE_PER_GALLON_100LL_FUEL=
new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.NMILE],[UnitType.GALLON_100LL_FUEL]);UnitType.MILE_PER_GALLON_AUTOGAS_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,
[UnitType.MILE],[UnitType.GALLON_AUTOGAS_FUEL]);UnitType.NMILE_PER_GALLON_AUTOGAS_FUEL=new CompoundUnit(UnitFamily.DistancePerWeight,[UnitType.NMILE],[UnitType.
GALLON_AUTOGAS_FUEL]);var MathUtils=class _MathUtils{static clamp(value3,min,max){return Math.max(min,Math.min(max,value3))}static round(value3,precision=1){return Math.
round(value3/precision)*precision}static ceil(value3,precision=1){return Math.ceil(value3/precision)*precision}static floor(value3,precision=1){return Math.floor(
value3/precision)*precision}static normalizeAngle(radians,lowerBound=0){return((radians-lowerBound)%_MathUtils.TWO_PI+_MathUtils.TWO_PI)%_MathUtils.TWO_PI+lowerBound}static normalizeAngleDeg(degrees2,lowerBound=0){
return((degrees2-lowerBound)%360+360)%360+lowerBound}static angularDistance(startRadians,endRadians,direction){let sign=direction<0?-1:1,diff=_MathUtils.normalizeAngle(
(endRadians-startRadians)*sign);return direction===0?Math.min(diff,_MathUtils.TWO_PI-diff):diff}static angularDistanceDeg(startDegrees,endDegrees,direction){let sign=direction<
0?-1:1,diff=_MathUtils.normalizeAngleDeg((endDegrees-startDegrees)*sign);return direction===0?Math.min(diff,360-diff):diff}static diffAngle(start,end,directional=!0){
return _MathUtils.angularDistance(start,end,directional?1:0)}static diffAngleDeg(start,end,directional=!0){return _MathUtils.angularDistanceDeg(start,end,directional?
1:0)}static lerp(x,x0,x1,y0,y1,clampStart=!1,clampEnd=!1){return x0!==x1&&y0!==y1?_MathUtils.clamp((x-x0)/(x1-x0),clampStart?0:-1/0,clampEnd?1:1/0)*(y1-y0)+y0:y0}static lerpVector(out,x,x0,x1,y0,y1,clampStart=!1,clampEnd=!1){
let length=Math.min(y0.length,y1.length,out.length);for(let i=0;i<length;i++)out[i]=_MathUtils.lerp(x,x0,x1,y0[i],y1[i],clampStart,clampEnd);return out}static hardSign(n){
return isNaN(n)?NaN:n<0||Object.is(n,-0)?-1:1}static driveLinear(initialValue,targetValue,rate,dt,clampStart=!0,clampEnd=!0){return isNaN(initialValue)||isNaN(targetValue)||
isNaN(rate)||isNaN(dt)?NaN:rate===0||dt===0||initialValue===targetValue?initialValue:targetValue-initialValue<0?_MathUtils.clamp(initialValue-rate*dt,clampEnd?targetValue:
-1/0,clampStart?initialValue:1/0):_MathUtils.clamp(initialValue+rate*dt,clampStart?initialValue:-1/0,clampEnd?targetValue:1/0)}static driveExp(initialValue,targetValue,timeConstant,dt){
return targetValue+(initialValue-targetValue)*Math.exp(-dt/timeConstant)}};MathUtils.TWO_PI=Math.PI*2;MathUtils.HALF_PI=Math.PI/2;MathUtils.THIRD_PI=Math.PI/3;MathUtils.
QUARTER_PI=Math.PI/4;MathUtils.SIXTH_PI=Math.PI/6;MathUtils.SQRT3=Math.sqrt(3);MathUtils.SQRT1_3=1/Math.sqrt(3);var BitFlags=class{static createFlag(index){if(index<
0||index>32)throw new Error(`Invalid index ${index} for bit flag. Index must be between 0 and 32.`);return 1<<index}static not(flags,mask=-1){return flags^mask}static union(...flags){
let result2=0,len=flags.length;for(let i=0;i<len;i++)result2|=flags[i];return result2}static intersection(...flags){let len=flags.length;if(len===0)return 0;let result2=flags[0];
for(let i=1;i<len;i++)result2&=flags[i];return result2}static set(flags,valuesToSet,mask){return flags&~mask|valuesToSet&mask}static isAny(flags,conditions){return(flags&
conditions)!==0}static isAll(flags,conditions){return(flags&conditions)===conditions}static forEach(flags,callback,valueFilter,startIndex,endIndex){startIndex=Utils.
Clamp(startIndex!=null?startIndex:startIndex=0,0,32),endIndex=Utils.Clamp(endIndex!=null?endIndex:endIndex=32,0,32);for(let i=startIndex;i<endIndex;i++){let value3=(flags&
1<<i)!==0;(valueFilter===void 0||valueFilter===value3)&&callback(value3,i,flags)}}},Vec3Math=class _Vec3Math{static create(x,y,z){let vec=new Float64Array(3);return x!==
void 0&&y!==void 0&&z!==void 0&&(vec[0]=x,vec[1]=y,vec[2]=z),vec}static theta(vec){return Math.atan2(Math.hypot(vec[0],vec[1]),vec[2])}static phi(vec){return Math.
atan2(vec[1],vec[0])}static set(x,y,z,vec){return vec[0]=x,vec[1]=y,vec[2]=z,vec}static setFromSpherical(r,theta,phi,vec){let sinTheta=Math.sin(theta);return vec[0]=
r*sinTheta*Math.cos(phi),vec[1]=r*sinTheta*Math.sin(phi),vec[2]=r*Math.cos(theta),vec}static add(v1,v2,out){return out[0]=v1[0]+v2[0],out[1]=v1[1]+v2[1],out[2]=
v1[2]+v2[2],out}static sub(v1,v2,out){return out[0]=v1[0]-v2[0],out[1]=v1[1]-v2[1],out[2]=v1[2]-v2[2],out}static dot(v1,v2){return v1[0]*v2[0]+v1[1]*v2[1]+v1[2]*
v2[2]}static cross(v1,v2,out){let x1=v1[0],y1=v1[1],z1=v1[2],x2=v2[0],y2=v2[1],z2=v2[2];return out[0]=y1*z2-z1*y2,out[1]=z1*x2-x1*z2,out[2]=x1*y2-y1*x2,out}static multScalar(v1,scalar,out){
return out[0]=v1[0]*scalar,out[1]=v1[1]*scalar,out[2]=v1[2]*scalar,out}static abs(v1){return Math.hypot(v1[0],v1[1],v1[2])}static setMagnitude(v1,magnitude,out){
let magnitudeV1=_Vec3Math.abs(v1),factor=magnitudeV1===0?NaN:magnitude/magnitudeV1;return out[0]=factor*v1[0],out[1]=factor*v1[1],out[2]=factor*v1[2],out}static normalize(v1,out){
let mag=_Vec3Math.abs(v1);return out[0]=v1[0]/mag,out[1]=v1[1]/mag,out[2]=v1[2]/mag,out}static distance(vec1,vec2){return Math.hypot(vec2[0]-vec1[0],vec2[1]-vec1[1],
vec2[2]-vec1[2])}static angle(vec1,vec2){let absProduct=_Vec3Math.abs(vec1)*_Vec3Math.abs(vec2);return absProduct===0?NaN:_Vec3Math.unitAngle(vec1,vec2)/absProduct}static unitAngle(vec1,vec2){
return Math.acos(MathUtils.clamp(_Vec3Math.dot(vec1,vec2),-1,1))}static equals(vec1,vec2){return vec1[0]===vec2[0]&&vec1[1]===vec2[1]&&vec1[2]===vec2[2]}static isFinite(vec){
return isFinite(vec[0])&&isFinite(vec[1])&&isFinite(vec[2])}static copy(from,to){return _Vec3Math.set(from[0],from[1],from[2],to)}},ArrayUtils=class _ArrayUtils{static create(length,init){
let newArray=[];for(let i=0;i<length;i++)newArray[i]=init(i);return newArray}static range(length,start=0,increment=1){return _ArrayUtils.fillRange([],length,0,start,
increment)}static fillRange(array,length,startIndex=0,start=startIndex,increment=1){for(let i=0;i<length;i++)array[startIndex+i]=start+i*increment;return array}static at(array,index){
if(index<0&&(index+=array.length),index<0||index>=array.length)throw new RangeError;return array[index]}static peekAt(array,index){return index<0&&(index+=array.
length),array[index]}static first(array){if(array.length===0)throw new RangeError;return array[0]}static peekFirst(array){return array[0]}static last(array){if(array.
length===0)throw new RangeError;return array[array.length-1]}static peekLast(array){return array[array.length-1]}static includes(array,searchElement,fromIndex){
return array.includes(searchElement,fromIndex)}static equals(a,b,equalsFunc=_ArrayUtils.STRICT_EQUALS){if(a.length!==b.length)return!1;for(let i=0;i<a.length;i++)
if(!equalsFunc(a[i],b[i]))return!1;return!0}static flatMap(array,map){let out=[];for(let i=0;i<array.length;i++){let mapped=map(array[i],i,array);if(Array.isArray(
mapped))for(let j=0;j<mapped.length;j++)out[out.length]=mapped[j];else out[out.length]=mapped}return out}static flat(array,depth=1){let out=[];return this.flatHelper(
array,depth,0,out),out}static flatHelper(array,maxDepth,depth,out){for(let i=0;i<array.length;i++){let element=array[i];Array.isArray(element)&&depth<maxDepth?this.
flatHelper(element,maxDepth,depth+1,out):out[out.length]=element}}static shallowCopy(source,target=[]){target.length=source.length;for(let i=0;i<source.length;i++)
target[i]=source[i];return target}static binarySearch(array,element,comparator,first=!0){let min=0,max=array.length,index=Math.floor((min+max)/2);for(;min<max;){
let compare=comparator(element,array[index]);if(compare<0)max=index;else if(compare>0)min=index+1;else{let delta=first?-1:1;for(;index+delta>=0&&index+delta<array.
length&&comparator(element,array[index+delta])===0;)index+=delta;return index}index=Math.floor((min+max)/2)}return-(index+1)}static getMaxStringLength(array){return array.
reduce((accum,curr)=>curr.length>accum?curr.length:accum,0)}};ArrayUtils.STRICT_EQUALS=(a,b)=>a===b;var GeoMath=class{};GeoMath.ANGULAR_TOLERANCE=1e-7;var GeoPointReadOnly=class{constructor(source){
this.source=source}get lat(){return this.source.lat}get lon(){return this.source.lon}isValid(){return this.source.isValid()}distance(arg1,arg2){return typeof arg1==
"number"?this.source.distance(arg1,arg2):this.source.distance(arg1)}distanceRhumb(arg1,arg2){return typeof arg1=="number"?this.source.distanceRhumb(arg1,arg2):this.
source.distanceRhumb(arg1)}bearingTo(arg1,arg2){return typeof arg1=="number"?this.source.bearingTo(arg1,arg2):this.source.bearingTo(arg1)}bearingFrom(arg1,arg2){
return typeof arg1=="number"?this.source.bearingFrom(arg1,arg2):this.source.bearingFrom(arg1)}bearingRhumb(arg1,arg2){return typeof arg1=="number"?this.source.bearingRhumb(
arg1,arg2):this.source.bearingRhumb(arg1)}offset(bearing,distance,out){if(!out)throw new Error("Cannot mutate a read-only GeoPoint.");return this.source.offset(
bearing,distance,out)}offsetRhumb(bearing,distance,out){if(!out)throw new Error("Cannot mutate a read-only GeoPoint.");return this.source.offsetRhumb(bearing,distance,
out)}antipode(out){if(!out)throw new Error("Cannot mutate a read-only GeoPoint.");return this.source.antipode(out)}toCartesian(out){return this.source.toCartesian(
out)}equals(arg1,arg2,arg3){return typeof arg1=="number"?this.source.equals(arg1,arg2,arg3):this.source.equals(arg1,arg2)}copy(to){return this.source.copy(to)}},
GeoPoint=class _GeoPoint{constructor(lat,lon){this.lat=0,this.lon=0,this.set(lat,lon),this.readonly=new GeoPointReadOnly(this)}static asLatLonInterface(arg1,arg2){
return typeof arg1=="number"?_GeoPoint.tempGeoPoint.set(arg1,arg2):arg1}static asVec3(arg1,arg2,arg3){return typeof arg1=="number"?Vec3Math.set(arg1,arg2,arg3,_GeoPoint.
tempVec3):arg1}isValid(){return isFinite(this.lat)&&isFinite(this.lon)}set(arg1,arg2){let lat,lon;return typeof arg1=="number"?(lat=arg1,lon=arg2):(lat=arg1.lat,
lon=arg1.lon),lat=MathUtils.normalizeAngleDeg(lat,-180),lon=MathUtils.normalizeAngleDeg(lon,-180),Math.abs(lat)>90&&(lat=180-lat,lat=MathUtils.normalizeAngleDeg(
lat,-180),lon+=180,lon=MathUtils.normalizeAngleDeg(lon,-180)),this.lat=lat,this.lon=lon,this}setFromCartesian(arg1,arg2,arg3){let vec=_GeoPoint.asVec3(arg1,arg2,
arg3),theta=Vec3Math.theta(vec),phi=Vec3Math.phi(vec);return this.set(90-theta*Avionics.Utils.RAD2DEG,phi*Avionics.Utils.RAD2DEG)}distance(arg1,arg2){let other=_GeoPoint.
asLatLonInterface(arg1,arg2);return _GeoPoint.distance(this.lat,this.lon,other.lat,other.lon)}distanceRhumb(arg1,arg2){let other=_GeoPoint.asLatLonInterface(arg1,
arg2);return _GeoPoint.distanceRhumb(this.lat,this.lon,other.lat,other.lon)}bearingTo(arg1,arg2){let other=_GeoPoint.asLatLonInterface(arg1,arg2);return _GeoPoint.
initialBearing(this.lat,this.lon,other.lat,other.lon)}bearingFrom(arg1,arg2){let other=_GeoPoint.asLatLonInterface(arg1,arg2);return _GeoPoint.finalBearing(other.
lat,other.lon,this.lat,this.lon)}bearingRhumb(arg1,arg2){let other=_GeoPoint.asLatLonInterface(arg1,arg2);return _GeoPoint.bearingRhumb(this.lat,this.lon,other.
lat,other.lon)}offset(bearing,distance,out){let offsetLat,offsetLon;if(Math.abs(this.lat)===90)offsetLat=this.lat+distance*Avionics.Utils.RAD2DEG,offsetLon=this.
lon+bearing*(this.lat>0?-1:1);else{let latRad=this.lat*Avionics.Utils.DEG2RAD,lonRad=this.lon*Avionics.Utils.DEG2RAD,sinLat=Math.sin(latRad),cosLat=Math.cos(latRad),
sinBearing=Math.sin(bearing*Avionics.Utils.DEG2RAD),cosBearing=Math.cos(bearing*Avionics.Utils.DEG2RAD),angularDistance=distance,sinAngularDistance=Math.sin(angularDistance),
cosAngularDistance=Math.cos(angularDistance),offsetLatRad=Math.asin(sinLat*cosAngularDistance+cosLat*sinAngularDistance*cosBearing),offsetLonDeltaRad=Math.atan2(
sinBearing*sinAngularDistance*cosLat,cosAngularDistance-sinLat*Math.sin(offsetLatRad));offsetLat=offsetLatRad*Avionics.Utils.RAD2DEG,offsetLon=(lonRad+offsetLonDeltaRad)*
Avionics.Utils.RAD2DEG}return(out!=null?out:this).set(offsetLat,offsetLon)}offsetRhumb(bearing,distance,out){let latRad=this.lat*Avionics.Utils.DEG2RAD,lonRad=this.
lon*Avionics.Utils.DEG2RAD,bearingRad=bearing*Avionics.Utils.DEG2RAD,deltaLat=distance*Math.cos(bearingRad),offsetLat=latRad+deltaLat,offsetLon;if(Math.abs(offsetLat)>=
Math.PI/2)offsetLat=Math.sign(offsetLat)*90,offsetLon=0;else{let deltaPsi=_GeoPoint.deltaPsi(latRad,offsetLat),correction=_GeoPoint.rhumbCorrection(deltaPsi,latRad,
offsetLat),deltaLon=distance*Math.sin(bearingRad)/correction;offsetLon=lonRad+deltaLon,offsetLat*=Avionics.Utils.RAD2DEG,offsetLon*=Avionics.Utils.RAD2DEG}return(out!=
null?out:this).set(offsetLat,offsetLon)}antipode(out){return(out!=null?out:this).set(-this.lat,this.lon+180)}toCartesian(out){return _GeoPoint.sphericalToCartesian(
this,out)}equals(arg1,arg2,arg3){let other=_GeoPoint.asLatLonInterface(arg1,arg2);if(other){if(isNaN(this.lat)&&isNaN(this.lon)&&isNaN(other.lat)&&isNaN(other.lon))
return!0;let tolerance=typeof arg1=="number"?arg3:arg2,distance=this.distance(other);return!isNaN(distance)&&distance<=(tolerance!=null?tolerance:_GeoPoint.EQUALITY_TOLERANCE)}else
return!1}copy(to){return to?to.set(this.lat,this.lon):new _GeoPoint(this.lat,this.lon)}static sphericalToCartesian(arg1,arg2,arg3){let point=_GeoPoint.asLatLonInterface(
arg1,arg2),theta=(90-point.lat)*Avionics.Utils.DEG2RAD,phi=point.lon*Avionics.Utils.DEG2RAD;return Vec3Math.setFromSpherical(1,theta,phi,arg3!=null?arg3:arg2)}static equals(arg1,arg2,arg3,arg4,arg5){
return arg1 instanceof Float64Array?_GeoPoint.distance(arg1,arg2)<=(arg3!=null?arg3:_GeoPoint.EQUALITY_TOLERANCE):typeof arg1=="number"?_GeoPoint.distance(arg1,
arg2,arg3,arg4)<=(arg5!=null?arg5:_GeoPoint.EQUALITY_TOLERANCE):_GeoPoint.distance(arg1,arg2)<=(arg3!=null?arg3:_GeoPoint.EQUALITY_TOLERANCE)}static distance(arg1,arg2,arg3,arg4){
if(arg1 instanceof Float64Array)return Vec3Math.unitAngle(arg1,arg2);{let lat1,lon1,lat2,lon2;typeof arg1=="number"?(lat1=arg1,lon1=arg2,lat2=arg3,lon2=arg4):(lat1=
arg1.lat,lon1=arg1.lon,lat2=arg2.lat,lon2=arg2.lon),lat1*=Avionics.Utils.DEG2RAD,lon1*=Avionics.Utils.DEG2RAD,lat2*=Avionics.Utils.DEG2RAD,lon2*=Avionics.Utils.
DEG2RAD;let sinHalfDeltaLat=Math.sin((lat2-lat1)/2),sinHalfDeltaLon=Math.sin((lon2-lon1)/2),a=sinHalfDeltaLat*sinHalfDeltaLat+Math.cos(lat1)*Math.cos(lat2)*sinHalfDeltaLon*
sinHalfDeltaLon;return 2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}}static distanceRhumb(arg1,arg2,arg3,arg4){let lat1,lon1,lat2,lon2;if(typeof arg1=="number")lat1=
arg1*Avionics.Utils.DEG2RAD,lon1=arg2*Avionics.Utils.DEG2RAD,lat2=arg3*Avionics.Utils.DEG2RAD,lon2=arg4*Avionics.Utils.DEG2RAD;else if(arg1 instanceof Float64Array){
let point1=_GeoPoint.tempGeoPoint.setFromCartesian(arg1);lat1=point1.lat,lon1=point1.lon;let point2=_GeoPoint.tempGeoPoint.setFromCartesian(arg2);lat2=point2.lat,
lon2=point2.lon}else lat1=arg1.lat,lon1=arg1.lon,lat2=arg2.lat,lon2=arg2.lon;let deltaLat=lat2-lat1,deltaLon=lon2-lon1,deltaPsi=_GeoPoint.deltaPsi(lat1,lat2),correction=_GeoPoint.
rhumbCorrection(deltaPsi,lat1,lat2);return Math.abs(deltaLon)>Math.PI&&(deltaLon+=-Math.sign(deltaLon)*2*Math.PI),Math.sqrt(deltaLat*deltaLat+correction*correction*
deltaLon*deltaLon)}static initialBearing(lat1,lon1,lat2,lon2){lat1*=Avionics.Utils.DEG2RAD,lat2*=Avionics.Utils.DEG2RAD,lon1*=Avionics.Utils.DEG2RAD,lon2*=Avionics.
Utils.DEG2RAD;let cosLat2=Math.cos(lat2),x=Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*cosLat2*Math.cos(lon2-lon1),y=Math.sin(lon2-lon1)*cosLat2;return Math.abs(
x)<1e-14&&Math.abs(y)<1e-14?NaN:(Math.atan2(y,x)*Avionics.Utils.RAD2DEG+360)%360}static finalBearing(lat1,lon1,lat2,lon2){return(_GeoPoint.initialBearing(lat2,lon2,
lat1,lon1)+180)%360}static bearingRhumb(lat1,lon1,lat2,lon2){lat1*=Avionics.Utils.DEG2RAD,lat2*=Avionics.Utils.DEG2RAD,lon1*=Avionics.Utils.DEG2RAD,lon2*=Avionics.
Utils.DEG2RAD;let deltaLon=lon2-lon1,deltaPsi=_GeoPoint.deltaPsi(lat1,lat2);return Math.abs(deltaLon)>Math.PI&&(deltaLon+=-Math.sign(deltaLon)*2*Math.PI),Math.atan2(
deltaLon,deltaPsi)*Avionics.Utils.RAD2DEG}static deltaPsi(latRad1,latRad2){return Math.log(Math.tan(latRad2/2+Math.PI/4)/Math.tan(latRad1/2+Math.PI/4))}static rhumbCorrection(deltaPsi,latRad1,latRad2){
return Math.abs(deltaPsi)>1e-12?(latRad2-latRad1)/deltaPsi:Math.cos(latRad1)}};GeoPoint.EQUALITY_TOLERANCE=GeoMath.ANGULAR_TOLERANCE;GeoPoint.tempVec3=new Float64Array(
3);GeoPoint.tempGeoPoint=new GeoPoint(0,0);var GeoCircle=class _GeoCircle{constructor(center,radius){this._center=Vec3Math.create(),this.center=this._center,this.
radius=0,this._sinRadius=0,this.set(center,radius)}isValid(){return Vec3Math.isFinite(this._center)&&isFinite(this.radius)}isGreatCircle(){return this.radius===
Math.PI/2}arcLength(angle){return this._sinRadius*angle}angularWidth(length){return length/this._sinRadius}set(center,radius){return center instanceof Float64Array?
Vec3Math.abs(center)===0?Vec3Math.set(NaN,NaN,NaN,this._center):Vec3Math.normalize(center,this._center):GeoPoint.sphericalToCartesian(center,this._center),this.
_setRadius(radius)}_setRadius(radius){return this.radius=Math.abs(radius)%Math.PI,this._sinRadius=Math.sin(this.radius),this}setAsGreatCircle(arg1,arg2){return _GeoCircle.
_getGreatCircleNormal(arg1,arg2,this._center),this._setRadius(Math.PI/2)}reverse(){return Vec3Math.multScalar(this._center,-1,this._center),this.radius=Math.PI-
this.radius,this}distanceToCenter(point){return point instanceof Float64Array?point=Vec3Math.normalize(point,_GeoCircle.vec3Cache[0]):point=GeoPoint.sphericalToCartesian(
point,_GeoCircle.vec3Cache[0]),Vec3Math.unitAngle(point,this._center)}closest(point,out){point instanceof Float64Array||(point=GeoPoint.sphericalToCartesian(point,
_GeoCircle.vec3Cache[0]));let offset=Vec3Math.multScalar(this._center,Math.cos(this.radius),_GeoCircle.vec3Cache[1]),dot=Vec3Math.dot(Vec3Math.sub(point,offset,
_GeoCircle.vec3Cache[2]),this._center),planeProjected=Vec3Math.sub(point,Vec3Math.multScalar(this._center,dot,_GeoCircle.vec3Cache[2]),_GeoCircle.vec3Cache[2]);
if(Vec3Math.dot(planeProjected,planeProjected)===0||Math.abs(Vec3Math.dot(planeProjected,this._center))===1)return out instanceof GeoPoint?out.set(NaN,NaN):Vec3Math.
set(NaN,NaN,NaN,out);let displacement=Vec3Math.multScalar(Vec3Math.normalize(Vec3Math.sub(planeProjected,offset,_GeoCircle.vec3Cache[2]),_GeoCircle.vec3Cache[2]),
this._sinRadius,_GeoCircle.vec3Cache[2]),closest=Vec3Math.add(offset,displacement,_GeoCircle.vec3Cache[2]);return out instanceof Float64Array?Vec3Math.normalize(
closest,out):out.setFromCartesian(closest)}distance(point){return this.distanceToCenter(point)-this.radius}includes(point,tolerance=_GeoCircle.ANGULAR_TOLERANCE){
let distance=this.distance(point);return Math.abs(distance)<tolerance}encircles(point,inclusive=!0,tolerance=_GeoCircle.ANGULAR_TOLERANCE){let distance=this.distance(
point);return inclusive?distance<=tolerance:distance<-tolerance}angleAlong(start,end,tolerance=_GeoCircle.ANGULAR_TOLERANCE,equalityTolerance=0){if(start instanceof
Float64Array||(start=GeoPoint.sphericalToCartesian(start,_GeoCircle.vec3Cache[1])),end instanceof Float64Array||(end=GeoPoint.sphericalToCartesian(end,_GeoCircle.
vec3Cache[2])),tolerance<Math.PI&&!this.includes(start,tolerance)||!this.includes(end,tolerance))throw new Error(`GeoCircle: at least one of the two specified a\
rc end points does not lie on this circle (start point distance of ${this.distance(start)}, end point distance of ${this.distance(end)}, vs tolerance of ${tolerance}\
).`);if(this.radius<=_GeoCircle.ANGULAR_TOLERANCE)return 0;let startRadialNormal=Vec3Math.normalize(Vec3Math.cross(this._center,start,_GeoCircle.vec3Cache[3]),_GeoCircle.
vec3Cache[3]),endRadialNormal=Vec3Math.normalize(Vec3Math.cross(this._center,end,_GeoCircle.vec3Cache[4]),_GeoCircle.vec3Cache[4]),angularDistance=Math.acos(Utils.
Clamp(Vec3Math.dot(startRadialNormal,endRadialNormal),-1,1)),angle=Vec3Math.dot(startRadialNormal,end)<0?MathUtils.TWO_PI-angularDistance:angularDistance;return angle>=
MathUtils.TWO_PI-equalityTolerance||angle<=equalityTolerance?0:angle}distanceAlong(start,end,tolerance=_GeoCircle.ANGULAR_TOLERANCE,equalityTolerance=0){return this.
arcLength(this.angleAlong(start,end,tolerance,this.angularWidth(equalityTolerance)))}bearingAt(point,tolerance=_GeoCircle.ANGULAR_TOLERANCE){if(point instanceof
Float64Array||(point=GeoPoint.sphericalToCartesian(point,_GeoCircle.vec3Cache[1])),tolerance<Math.PI&&!this.includes(point,tolerance))throw new Error(`GeoCircle\
: the specified point does not lie on this circle (distance of ${Math.abs(this.distance(point))} vs tolerance of ${tolerance}).`);if(this._sinRadius<=_GeoCircle.
ANGULAR_TOLERANCE||1-Math.abs(Vec3Math.dot(point,_GeoCircle.NORTH_POLE))<=_GeoCircle.ANGULAR_TOLERANCE)return NaN;let radialNormal=Vec3Math.normalize(Vec3Math.cross(
this._center,point,_GeoCircle.vec3Cache[2]),_GeoCircle.vec3Cache[2]),northNormal=Vec3Math.normalize(Vec3Math.cross(point,_GeoCircle.NORTH_POLE,_GeoCircle.vec3Cache[3]),
_GeoCircle.vec3Cache[3]);return(Vec3Math.unitAngle(radialNormal,northNormal)*(radialNormal[2]>=0?1:-1)*Avionics.Utils.RAD2DEG-90+360)%360}offsetDistanceAlong(point,distance,out,tolerance=_GeoCircle.
ANGULAR_TOLERANCE){let angle=distance/Math.sin(this.radius);return this._offsetAngleAlong(point,angle,out,tolerance)}offsetAngleAlong(point,angle,out,tolerance=_GeoCircle.
ANGULAR_TOLERANCE){return this._offsetAngleAlong(point,angle,out,tolerance)}_offsetAngleAlong(point,angle,out,tolerance=_GeoCircle.ANGULAR_TOLERANCE){if(point instanceof
Float64Array||(point=GeoPoint.sphericalToCartesian(point,_GeoCircle.vec3Cache[3])),tolerance<Math.PI&&!this.includes(point,tolerance))throw new Error(`GeoCircle\
: the specified point does not lie on this circle (distance of ${Math.abs(this.distance(point))} vs tolerance of ${tolerance}).`);if(this._sinRadius<=_GeoCircle.
ANGULAR_TOLERANCE)return out instanceof GeoPoint?out.setFromCartesian(this._center):Vec3Math.copy(this._center,out);point=this.closest(point,_GeoCircle.vec3Cache[3]);
let a=Math.sin(angle),b=1-Math.cos(angle),cross=Vec3Math.cross(this._center,point,_GeoCircle.vec3Cache[0]),crossCross=Vec3Math.cross(this._center,cross,_GeoCircle.
vec3Cache[1]),rotX=point[0]+a*cross[0]+b*crossCross[0],rotY=point[1]+a*cross[1]+b*crossCross[1],rotZ=point[2]+a*cross[2]+b*crossCross[2];return out instanceof Float64Array?
Vec3Math.set(rotX,rotY,rotZ,out):out.setFromCartesian(Vec3Math.set(rotX,rotY,rotZ,_GeoCircle.vec3Cache[2]))}rotate(pivot,angle,tolerance=_GeoCircle.ANGULAR_TOLERANCE){
pivot instanceof Float64Array||(pivot=GeoPoint.sphericalToCartesian(pivot,_GeoCircle.vec3Cache[0]));let pivotDistance=Math.abs(this.distance(pivot));if(tolerance<
Math.PI&&pivotDistance>tolerance)throw new Error(`GeoCircle::rotate(): the specified pivot does not lie on this circle (distance of ${pivotDistance} vs toleranc\
e of ${tolerance}).`);let pivotToUse=pivotDistance<=Math.min(tolerance,_GeoCircle.ANGULAR_TOLERANCE)?pivot:this.closest(pivot,_GeoCircle.vec3Cache[0]);if(!Vec3Math.
isFinite(pivotToUse))throw new Error("GeoCircle::rotate(): the specified pivot cannot be projected onto this circle because it is equidistant to all points on t\
he circle.");if(Math.abs(angle)<=_GeoCircle.ANGULAR_TOLERANCE||this._sinRadius<=_GeoCircle.ANGULAR_TOLERANCE)return this;let center=Vec3Math.copy(this._center,_GeoCircle.
vec3Cache[5]);return Vec3Math.copy(pivotToUse,this._center),this._offsetAngleAlong(center,-angle,this._center,Math.PI),this}intersection(other,out,tolerance=0){
let center1=this._center,center2=other.center,radius1=this.radius,radius2=other.radius,dot=Vec3Math.dot(center1,center2),dotSquared=dot*dot;if(dotSquared===1)return 0;
let cross=Vec3Math.cross(center1,center2,_GeoCircle.vec3Cache[0]),crossLengthSquared=Vec3Math.dot(cross,cross);if(crossLengthSquared===0)return 0;let a=(Math.cos(
radius1)-dot*Math.cos(radius2))/(1-dotSquared),b=(Math.cos(radius2)-dot*Math.cos(radius1))/(1-dotSquared),intersection=Vec3Math.add(Vec3Math.multScalar(center1,
a,_GeoCircle.vec3Cache[1]),Vec3Math.multScalar(center2,b,_GeoCircle.vec3Cache[2]),_GeoCircle.vec3Cache[1]),intersectionLengthSquared=Vec3Math.dot(intersection,intersection),
sinTol=Math.sin(tolerance),sinTolSquared=sinTol*sinTol,offsetSquared=(1-intersectionLengthSquared)/crossLengthSquared;if(offsetSquared<-sinTolSquared)return 0;if(offsetSquared<=
sinTolSquared)return intersectionLengthSquared!==1&&Vec3Math.normalize(intersection,intersection),out[0]||(out[0]=new Float64Array(3)),out[0].set(intersection),
1;{let offset=Math.sqrt(offsetSquared);return out[0]||(out[0]=new Float64Array(3)),out[0].set(cross),Vec3Math.multScalar(out[0],offset,out[0]),Vec3Math.add(out[0],
intersection,out[0]),out[1]||(out[1]=new Float64Array(3)),out[1].set(cross),Vec3Math.multScalar(out[1],-offset,out[1]),Vec3Math.add(out[1],intersection,out[1]),
2}}intersectionGeoPoint(other,out,tolerance=0){let solutionCount=this.intersection(other,_GeoCircle.intersectionCache,tolerance);for(let i=0;i<solutionCount;i++)
out[i]||(out[i]=new GeoPoint(0,0)),out[i].setFromCartesian(_GeoCircle.intersectionCache[i]);return solutionCount}numIntersectionPoints(other,tolerance=_GeoCircle.
ANGULAR_TOLERANCE){let center1=this.center,center2=other.center,radius1=this.radius,radius2=other.radius,dot=Vec3Math.dot(center1,center2),dotSquared=dot*dot;if(dotSquared===
1)return dot===1?Math.abs(this.radius-other.radius)<=tolerance?NaN:0:Math.abs(Math.PI-this.radius-other.radius)<=tolerance?NaN:0;let cross=Vec3Math.cross(center1,
center2,_GeoCircle.vec3Cache[0]),crossLengthSquared=Vec3Math.dot(cross,cross);if(crossLengthSquared===0)return 0;let a=(Math.cos(radius1)-dot*Math.cos(radius2))/
(1-dotSquared),b=(Math.cos(radius2)-dot*Math.cos(radius1))/(1-dotSquared),intersection=Vec3Math.add(Vec3Math.multScalar(center1,a,_GeoCircle.vec3Cache[0]),Vec3Math.
multScalar(center2,b,_GeoCircle.vec3Cache[1]),_GeoCircle.vec3Cache[1]),offset=(1-Vec3Math.dot(intersection,intersection))/crossLengthSquared,sinTol=Math.sin(tolerance),
sinTolSquared=sinTol*sinTol;return offset<-sinTolSquared?0:offset>sinTolSquared?2:1}static createFromPoint(point,radius){return new _GeoCircle(GeoPoint.sphericalToCartesian(
point,_GeoCircle.vec3Cache[0]),radius)}static createGreatCircle(arg1,arg2){return new _GeoCircle(_GeoCircle._getGreatCircleNormal(arg1,arg2,_GeoCircle.vec3Cache[0]),
Math.PI/2)}static createGreatCircleFromPointBearing(point,bearing){return new _GeoCircle(_GeoCircle.getGreatCircleNormalFromPointBearing(point,bearing,_GeoCircle.
vec3Cache[0]),Math.PI/2)}static getGreatCircleNormal(arg1,arg2,out){return _GeoCircle._getGreatCircleNormal(arg1,arg2,out)}static _getGreatCircleNormal(arg1,arg2,out){
return typeof arg2=="number"?_GeoCircle.getGreatCircleNormalFromPointBearing(arg1,arg2,out):arg2 instanceof _GeoCircle?_GeoCircle.getGreatCircleNormalFromCircle(
arg1,arg2,out):_GeoCircle.getGreatCircleNormalFromPoints(arg1,arg2,out)}static getGreatCircleNormalFromPoints(point1,point2,out){return point1 instanceof Float64Array||
(point1=GeoPoint.sphericalToCartesian(point1,_GeoCircle.vec3Cache[0])),point2 instanceof Float64Array||(point2=GeoPoint.sphericalToCartesian(point2,_GeoCircle.vec3Cache[1])),
Vec3Math.normalize(Vec3Math.cross(point1,point2,out),out)}static getGreatCircleNormalFromPointBearing(point,bearing,out){point instanceof Float64Array&&(point=_GeoCircle.
geoPointCache[0].setFromCartesian(point));let lat=point.lat*Avionics.Utils.DEG2RAD,long=point.lon*Avionics.Utils.DEG2RAD;bearing*=Avionics.Utils.DEG2RAD;let sinLat=Math.
sin(lat),sinLon=Math.sin(long),cosLon=Math.cos(long),sinBearing=Math.sin(bearing),cosBearing=Math.cos(bearing),x=sinLon*cosBearing-sinLat*cosLon*sinBearing,y=-cosLon*
cosBearing-sinLat*sinLon*sinBearing,z=Math.cos(lat)*sinBearing;return Vec3Math.set(x,y,z,out)}static getGreatCircleNormalFromCircle(point,circle2,out){let projectedPoint=circle2.
closest(point,_GeoCircle.vec3Cache[0]);return Vec3Math.isFinite(projectedPoint)?circle2.isGreatCircle()?Vec3Math.copy(circle2.center,out):Vec3Math.normalize(Vec3Math.
cross(Vec3Math.cross(projectedPoint,circle2.center,out),projectedPoint,out),out):Vec3Math.set(NaN,NaN,NaN,out)}};GeoCircle.ANGULAR_TOLERANCE=GeoMath.ANGULAR_TOLERANCE;
GeoCircle.NORTH_POLE=Vec3Math.create(0,0,1);GeoCircle.geoPointCache=[new GeoPoint(0,0)];GeoCircle.vec3Cache=ArrayUtils.create(6,()=>Vec3Math.create());GeoCircle.
intersectionCache=[Vec3Math.create(),Vec3Math.create()];var NavMath=class _NavMath{static clamp(val,min,max){return Math.min(Math.max(val,min),max)}static normalizeHeading(heading2){
return isFinite(heading2)?(heading2%360+360)%360:(console.error(`normalizeHeading: Invalid heading: ${heading2}`),NaN)}static reciprocateHeading(heading2){return _NavMath.
normalizeHeading(heading2+180)}static turnRadius(airspeedTrue,bankAngle){return Math.pow(airspeedTrue,2)/(11.26*Math.tan(bankAngle*Avionics.Utils.DEG2RAD))/3.2808399}static bankAngle(airspeedTrue,radius){
let airspeedMS=airspeedTrue*.51444444;return Math.atan(Math.pow(airspeedMS,2)/(radius*9.80665))*Avionics.Utils.RAD2DEG}static headingToGroundTrack(heading2,tas,windDirection,windSpeed){
if(windSpeed===0)return heading2;let x=tas*Math.cos(heading2*Avionics.Utils.DEG2RAD)-windSpeed*Math.cos(windDirection*Avionics.Utils.DEG2RAD),y=tas*Math.sin(heading2*
Avionics.Utils.DEG2RAD)-windSpeed*Math.sin(windDirection*Avionics.Utils.DEG2RAD);return x===0&&y===0?NaN:MathUtils.normalizeAngleDeg(Math.atan2(y,x)*Avionics.Utils.
RAD2DEG)}static getTurnDirection(startCourse,endCourse){return _NavMath.normalizeHeading(endCourse-startCourse)>180?"left":"right"}static polarToDegreesNorth(radians){
return _NavMath.normalizeHeading(180/Math.PI*(Math.PI/2-radians))}static degreesNorthToPolar(degrees2){return _NavMath.normalizeHeading(degrees2-90)/(180/Math.PI)}static calculateArcDistance(startBearing,endBearing,radius){
let angularWidth=(endBearing-startBearing+360)%360*Avionics.Utils.DEG2RAD,conversion=UnitType.GA_RADIAN.convertTo(1,UnitType.METER);return angularWidth*Math.sin(
radius/conversion)*conversion}static circleIntersection(x1,y1,x2,y2,cx,cy,r,sRef){let dx=x2-x1,dy=y2-y1,a=dx*dx+dy*dy,b=2*(dx*(x1-cx)+dy*(y1-cy)),c=(x1-cx)*(x1-
cx)+(y1-cy)*(y1-cy)-r*r,det=b*b-4*a*c;if(a<1e-7||det<0)return sRef.x1=NaN,sRef.x2=NaN,sRef.y1=NaN,sRef.y2=NaN,0;if(det==0){let t=-b/(2*a);return sRef.x1=x1+t*dx,
sRef.y1=y1+t*dy,sRef.x2=NaN,sRef.y2=NaN,1}else{let t1=(-b+Math.sqrt(det))/(2*a);sRef.x1=x1+t1*dx,sRef.y1=y1+t1*dy;let t2=(-b-Math.sqrt(det))/(2*a);return sRef.x2=
x1+t2*dx,sRef.y2=y1+t2*dy,2}}static northAngle(cx,cy,x,y){return _NavMath.polarToDegreesNorth(Math.atan2(y-cy,x-cx))}static bearingIsBetween(bearing,start,end){
let range=this.normalizeHeading(end-start),relativeBearing=this.normalizeHeading(bearing-start);return relativeBearing>=0&&relativeBearing<=range}static headingToAngle(heading2,turnDirection){
return _NavMath.normalizeHeading(heading2+(turnDirection==="left"?90:-90))}static angleToHeading(angle,turnDirection){return _NavMath.normalizeHeading(angle+(turnDirection===
"left"?-90:90))}static windCorrectionAngle(course2,airspeedTrue,windDirection,windSpeed){let currCrosswind=windSpeed*Math.sin(course2*Math.PI/180-windDirection*
Math.PI/180);return 180*Math.asin(currCrosswind/airspeedTrue)/Math.PI}static crossTrack(start,end,pos){let path=_NavMath.geoCircleCache[0].setAsGreatCircle(start,
end);return isNaN(path.center[0])?NaN:UnitType.GA_RADIAN.convertTo(path.distance(pos),UnitType.NMILE)}static alongTrack(start,end,pos){let path=_NavMath.geoCircleCache[0].
setAsGreatCircle(start,end);if(isNaN(path.center[0]))return NaN;let distance=path.distanceAlong(start,path.closest(pos,_NavMath.vec3Cache[0]));return UnitType.GA_RADIAN.
convertTo((distance+Math.PI)%(2*Math.PI)-Math.PI,UnitType.NMILE)}static desiredTrack(start,end,pos){let path=_NavMath.geoCircleCache[0].setAsGreatCircle(start,end);
return isNaN(path.center[0])?NaN:path.bearingAt(path.closest(pos,_NavMath.vec3Cache[0]))}static desiredTrackArc(center,turnDirection,pos){let northAngle=_NavMath.
geoPointCache[0].set(pos).bearingFrom(center);return _NavMath.angleToHeading(northAngle,turnDirection)}static percentAlongTrackArc(start,end,center,turnDirection,pos){
let bearingFromCenter=_NavMath.geoPointCache[0].set(center).bearingTo(pos),sign=turnDirection==="right"?1:-1,alpha=((end-start)*sign+360)%360,mid=(start+alpha/2*
sign+360)%360;return((bearingFromCenter-mid+540)%360-180)*sign/alpha+.5}static positionAlongArc(start,center,radius,turnDirection,distance,out){let convertedRadius=UnitType.
GA_RADIAN.convertTo(Math.sin(UnitType.METER.convertTo(radius,UnitType.GA_RADIAN)),UnitType.METER),theta=UnitType.RADIAN.convertTo(distance/convertedRadius,UnitType.
DEGREE),bearing=turnDirection==="right"?start+theta:start-theta;return center.offset(_NavMath.normalizeHeading(bearing),UnitType.METER.convertTo(radius,UnitType.
GA_RADIAN),out),out}static crossTrackArc(center,radius,pos){return UnitType.METER.convertTo(radius,UnitType.NMILE)-UnitType.GA_RADIAN.convertTo(_NavMath.geoPointCache[0].
set(pos).distance(center),UnitType.NMILE)}static diffAngle(a,b){let diff=b-a;for(;diff>180;)diff-=360;for(;diff<=-180;)diff+=360;return diff}static napierSide(b,c,beta,gamma){
return 2*Math.atan(Math.tan(.5*(b-c))*(Math.sin(.5*(beta+gamma))/Math.sin(.5*(beta-gamma))))}static normal(course2,turnDirection,outVector){let normalCourse=_NavMath.
headingToAngle(course2,turnDirection),polarCourse=_NavMath.degreesNorthToPolar(normalCourse);outVector[0]=Math.cos(polarCourse),outVector[1]=Math.sin(polarCourse)}};
NavMath.vec3Cache=[new Float64Array(3)];NavMath.geoPointCache=[new GeoPoint(0,0),new GeoPoint(0,0)];NavMath.geoCircleCache=[new GeoCircle(new Float64Array(3),0)];
var MagVar=class _MagVar{static get(arg1,arg2){return _MagVar.getMagVar(arg1,arg2)}static magneticToTrue(bearing,arg1,arg2){return NavMath.normalizeHeading(bearing+
(typeof arg1=="number"&&arg2===void 0?arg1:_MagVar.getMagVar(arg1,arg2)))}static trueToMagnetic(bearing,arg1,arg2){return NavMath.normalizeHeading(bearing-(typeof arg1==
"number"&&arg2===void 0?arg1:_MagVar.getMagVar(arg1,arg2)))}static getMagVar(arg1,arg2){if(typeof Facilities=="undefined")return 0;let lat,lon;return typeof arg1==
"number"?(lat=arg1,lon=arg2):(lat=arg1.lat,lon=arg1.lon),Facilities.getMagVar(lat,lon)}},UUID=class _UUID{static GenerateUuid(){let first=_UUID.bytesToHexString(
Math.random()*4294967296),fourth=_UUID.bytesToHexString(Math.random()*4294967296),secondBits=Math.random()*4294967296,thirdBits=Math.random()*4294967296;secondBits|=
16384,secondBits&=4294922239;let second=_UUID.bytesToHexString(secondBits);thirdBits|=2147483648,thirdBits&=3221225471;let third=_UUID.bytesToHexString(thirdBits);
return`${first}-${second.substring(0,4)}-${second.substring(4)}-${third.substring(0,4)}-${third.substring(4)}${fourth}`}static bytesToHexString(bits){let string=(bits>>>
0).toString(16);return string="00000000".substring(string.length)+string,string}},SubEvent=class{constructor(){this.subs=[],this.notifyDepth=0,this.onSubDestroyedFunc=
this.onSubDestroyed.bind(this)}on(handler,paused=!1){let sub=new HandlerSubscription(handler,void 0,this.onSubDestroyedFunc);return this.subs.push(sub),paused&&
sub.pause(),sub}clear(){this.notifyDepth++;for(let i=0;i<this.subs.length;i++)this.subs[i].destroy();this.notifyDepth--,this.notifyDepth===0&&(this.subs.length=
0)}notify(sender,data){let needCleanUpSubs=!1;this.notifyDepth++;let subLen=this.subs.length;for(let i=0;i<subLen;i++)try{let sub=this.subs[i];sub.isPaused||sub.
handler(sender,data),needCleanUpSubs||(needCleanUpSubs=!sub.isAlive)}catch(error){console.error(`SubEvent: error in handler: ${error}`),error instanceof Error&&
console.error(error.stack)}this.notifyDepth--,needCleanUpSubs&&this.notifyDepth===0&&(this.subs=this.subs.filter(sub=>sub.isAlive))}onSubDestroyed(sub){this.notifyDepth===
0&&this.subs.splice(this.subs.indexOf(sub),1)}},FacilityType;(function(FacilityType2){FacilityType2.Airport="APT",FacilityType2.Intersection="INT",FacilityType2.
VOR="VOR",FacilityType2.NDB="NDB",FacilityType2.USR="USR",FacilityType2.RWY="RWY",FacilityType2.VIS="VIS"})(FacilityType||(FacilityType={}));var AirportFacilityDataFlags;
(function(AirportFacilityDataFlags2){AirportFacilityDataFlags2[AirportFacilityDataFlags2.Minimal=0]="Minimal",AirportFacilityDataFlags2[AirportFacilityDataFlags2.
Approaches=1]="Approaches",AirportFacilityDataFlags2[AirportFacilityDataFlags2.Departures=2]="Departures",AirportFacilityDataFlags2[AirportFacilityDataFlags2.Arrivals=
4]="Arrivals",AirportFacilityDataFlags2[AirportFacilityDataFlags2.Frequencies=8]="Frequencies",AirportFacilityDataFlags2[AirportFacilityDataFlags2.Gates=16]="Ga\
tes",AirportFacilityDataFlags2[AirportFacilityDataFlags2.HoldingPatterns=32]="HoldingPatterns",AirportFacilityDataFlags2[AirportFacilityDataFlags2.Runways=64]="\
Runways",AirportFacilityDataFlags2[AirportFacilityDataFlags2.All=127]="All"})(AirportFacilityDataFlags||(AirportFacilityDataFlags={}));var AirportClass;(function(AirportClass2){
AirportClass2[AirportClass2.None=0]="None",AirportClass2[AirportClass2.HardSurface=1]="HardSurface",AirportClass2[AirportClass2.SoftSurface=2]="SoftSurface",AirportClass2[AirportClass2.
AllWater=3]="AllWater",AirportClass2[AirportClass2.HeliportOnly=4]="HeliportOnly",AirportClass2[AirportClass2.Private=5]="Private"})(AirportClass||(AirportClass=
{}));var IntersectionType;(function(IntersectionType2){IntersectionType2[IntersectionType2.None=0]="None",IntersectionType2[IntersectionType2.Named=1]="Named",IntersectionType2[IntersectionType2.
Unnamed=2]="Unnamed",IntersectionType2[IntersectionType2.Vor=3]="Vor",IntersectionType2[IntersectionType2.NDB=4]="NDB",IntersectionType2[IntersectionType2.Offroute=
5]="Offroute",IntersectionType2[IntersectionType2.IAF=6]="IAF",IntersectionType2[IntersectionType2.FAF=7]="FAF",IntersectionType2[IntersectionType2.RNAV=8]="RNA\
V",IntersectionType2[IntersectionType2.VFR=9]="VFR"})(IntersectionType||(IntersectionType={}));var UserFacilityType;(function(UserFacilityType2){UserFacilityType2[UserFacilityType2.
RADIAL_RADIAL=0]="RADIAL_RADIAL",UserFacilityType2[UserFacilityType2.RADIAL_DISTANCE=1]="RADIAL_DISTANCE",UserFacilityType2[UserFacilityType2.LAT_LONG=2]="LAT_L\
ONG"})(UserFacilityType||(UserFacilityType={}));var LegType;(function(LegType2){LegType2[LegType2.Unknown=0]="Unknown",LegType2[LegType2.AF=1]="AF",LegType2[LegType2.
CA=2]="CA",LegType2[LegType2.CD=3]="CD",LegType2[LegType2.CF=4]="CF",LegType2[LegType2.CI=5]="CI",LegType2[LegType2.CR=6]="CR",LegType2[LegType2.DF=7]="DF",LegType2[LegType2.
FA=8]="FA",LegType2[LegType2.FC=9]="FC",LegType2[LegType2.FD=10]="FD",LegType2[LegType2.FM=11]="FM",LegType2[LegType2.HA=12]="HA",LegType2[LegType2.HF=13]="HF",
LegType2[LegType2.HM=14]="HM",LegType2[LegType2.IF=15]="IF",LegType2[LegType2.PI=16]="PI",LegType2[LegType2.RF=17]="RF",LegType2[LegType2.TF=18]="TF",LegType2[LegType2.
VA=19]="VA",LegType2[LegType2.VD=20]="VD",LegType2[LegType2.VI=21]="VI",LegType2[LegType2.VM=22]="VM",LegType2[LegType2.VR=23]="VR",LegType2[LegType2.Discontinuity=
99]="Discontinuity",LegType2[LegType2.ThruDiscontinuity=100]="ThruDiscontinuity"})(LegType||(LegType={}));var AltitudeRestrictionType;(function(AltitudeRestrictionType2){
AltitudeRestrictionType2[AltitudeRestrictionType2.Unused=0]="Unused",AltitudeRestrictionType2[AltitudeRestrictionType2.At=1]="At",AltitudeRestrictionType2[AltitudeRestrictionType2.
AtOrAbove=2]="AtOrAbove",AltitudeRestrictionType2[AltitudeRestrictionType2.AtOrBelow=3]="AtOrBelow",AltitudeRestrictionType2[AltitudeRestrictionType2.Between=4]=
"Between"})(AltitudeRestrictionType||(AltitudeRestrictionType={}));var SpeedRestrictionType;(function(SpeedRestrictionType2){SpeedRestrictionType2[SpeedRestrictionType2.
Unused=0]="Unused",SpeedRestrictionType2[SpeedRestrictionType2.At=1]="At",SpeedRestrictionType2[SpeedRestrictionType2.AtOrAbove=2]="AtOrAbove",SpeedRestrictionType2[SpeedRestrictionType2.
AtOrBelow=3]="AtOrBelow",SpeedRestrictionType2[SpeedRestrictionType2.Between=4]="Between"})(SpeedRestrictionType||(SpeedRestrictionType={}));var LegTurnDirection;
(function(LegTurnDirection2){LegTurnDirection2[LegTurnDirection2.None=0]="None",LegTurnDirection2[LegTurnDirection2.Left=1]="Left",LegTurnDirection2[LegTurnDirection2.
Right=2]="Right",LegTurnDirection2[LegTurnDirection2.Either=3]="Either"})(LegTurnDirection||(LegTurnDirection={}));var VorType;(function(VorType2){VorType2[VorType2.
Unknown=0]="Unknown",VorType2[VorType2.VOR=1]="VOR",VorType2[VorType2.VORDME=2]="VORDME",VorType2[VorType2.DME=3]="DME",VorType2[VorType2.TACAN=4]="TACAN",VorType2[VorType2.
VORTAC=5]="VORTAC",VorType2[VorType2.ILS=6]="ILS",VorType2[VorType2.VOT=7]="VOT"})(VorType||(VorType={}));var RunwaySurfaceType;(function(RunwaySurfaceType2){RunwaySurfaceType2[RunwaySurfaceType2.
Concrete=0]="Concrete",RunwaySurfaceType2[RunwaySurfaceType2.Grass=1]="Grass",RunwaySurfaceType2[RunwaySurfaceType2.WaterFSX=2]="WaterFSX",RunwaySurfaceType2[RunwaySurfaceType2.
GrassBumpy=3]="GrassBumpy",RunwaySurfaceType2[RunwaySurfaceType2.Asphalt=4]="Asphalt",RunwaySurfaceType2[RunwaySurfaceType2.ShortGrass=5]="ShortGrass",RunwaySurfaceType2[RunwaySurfaceType2.
LongGrass=6]="LongGrass",RunwaySurfaceType2[RunwaySurfaceType2.HardTurf=7]="HardTurf",RunwaySurfaceType2[RunwaySurfaceType2.Snow=8]="Snow",RunwaySurfaceType2[RunwaySurfaceType2.
Ice=9]="Ice",RunwaySurfaceType2[RunwaySurfaceType2.Urban=10]="Urban",RunwaySurfaceType2[RunwaySurfaceType2.Forest=11]="Forest",RunwaySurfaceType2[RunwaySurfaceType2.
Dirt=12]="Dirt",RunwaySurfaceType2[RunwaySurfaceType2.Coral=13]="Coral",RunwaySurfaceType2[RunwaySurfaceType2.Gravel=14]="Gravel",RunwaySurfaceType2[RunwaySurfaceType2.
OilTreated=15]="OilTreated",RunwaySurfaceType2[RunwaySurfaceType2.SteelMats=16]="SteelMats",RunwaySurfaceType2[RunwaySurfaceType2.Bituminous=17]="Bituminous",RunwaySurfaceType2[RunwaySurfaceType2.
Brick=18]="Brick",RunwaySurfaceType2[RunwaySurfaceType2.Macadam=19]="Macadam",RunwaySurfaceType2[RunwaySurfaceType2.Planks=20]="Planks",RunwaySurfaceType2[RunwaySurfaceType2.
Sand=21]="Sand",RunwaySurfaceType2[RunwaySurfaceType2.Shale=22]="Shale",RunwaySurfaceType2[RunwaySurfaceType2.Tarmac=23]="Tarmac",RunwaySurfaceType2[RunwaySurfaceType2.
WrightFlyerTrack=24]="WrightFlyerTrack",RunwaySurfaceType2[RunwaySurfaceType2.Ocean=26]="Ocean",RunwaySurfaceType2[RunwaySurfaceType2.Water=27]="Water",RunwaySurfaceType2[RunwaySurfaceType2.
Pond=28]="Pond",RunwaySurfaceType2[RunwaySurfaceType2.Lake=29]="Lake",RunwaySurfaceType2[RunwaySurfaceType2.River=30]="River",RunwaySurfaceType2[RunwaySurfaceType2.
WasteWater=31]="WasteWater",RunwaySurfaceType2[RunwaySurfaceType2.Paint=32]="Paint"})(RunwaySurfaceType||(RunwaySurfaceType={}));var RunwayLightingType;(function(RunwayLightingType2){
RunwayLightingType2[RunwayLightingType2.Unknown=0]="Unknown",RunwayLightingType2[RunwayLightingType2.None=1]="None",RunwayLightingType2[RunwayLightingType2.PartTime=
2]="PartTime",RunwayLightingType2[RunwayLightingType2.FullTime=3]="FullTime",RunwayLightingType2[RunwayLightingType2.Frequency=4]="Frequency"})(RunwayLightingType||
(RunwayLightingType={}));var VorClass;(function(VorClass2){VorClass2[VorClass2.Unknown=0]="Unknown",VorClass2[VorClass2.Terminal=1]="Terminal",VorClass2[VorClass2.
LowAlt=2]="LowAlt",VorClass2[VorClass2.HighAlt=3]="HighAlt",VorClass2[VorClass2.ILS=4]="ILS",VorClass2[VorClass2.VOT=5]="VOT"})(VorClass||(VorClass={}));var FacilitySearchType;
(function(FacilitySearchType2){FacilitySearchType2[FacilitySearchType2.All=0]="All",FacilitySearchType2[FacilitySearchType2.Airport=1]="Airport",FacilitySearchType2[FacilitySearchType2.
Intersection=2]="Intersection",FacilitySearchType2[FacilitySearchType2.Vor=3]="Vor",FacilitySearchType2[FacilitySearchType2.Ndb=4]="Ndb",FacilitySearchType2[FacilitySearchType2.
Boundary=5]="Boundary",FacilitySearchType2[FacilitySearchType2.User=6]="User",FacilitySearchType2[FacilitySearchType2.Visual=7]="Visual",FacilitySearchType2[FacilitySearchType2.
AllExceptVisual=8]="AllExceptVisual"})(FacilitySearchType||(FacilitySearchType={}));var IcaoType;(function(IcaoType2){IcaoType2.None="",IcaoType2.Airport="A",IcaoType2.
Vor="V",IcaoType2.Ndb="N",IcaoType2.Waypoint="W",IcaoType2.Runway="R",IcaoType2.User="U",IcaoType2.VisualApproach="S"})(IcaoType||(IcaoType={}));var ICAO=class _ICAO{static isValue(query){
return typeof query=="object"&&query!==null&&query.__Type==="JS_ICAO"}static value(type,region,airport,ident){return{__Type:"JS_ICAO",type,region,airport,ident}}static emptyValue(){
return _ICAO.EMPTY_ICAO_VALUE}static isValueEmpty(value3){return value3.type===""&&value3.region===""&&value3.airport===""&&value3.ident===""}static copyValue(value3){
return Object.assign({},value3)}static stringV1ToValue(icao2){return _ICAO.value(icao2.substring(0,1).trim(),icao2.substring(1,3).trim(),icao2.substring(3,7).trim(),
_ICAO.getIdentFromStringV1(icao2))}static stringV2ToValue(icao2){return _ICAO.value(icao2.substring(0,1).trim(),icao2.substring(1,3).trim(),icao2.substring(3,11).
trim(),_ICAO.getIdentFromStringV2(icao2))}static valueToStringV1(icao2){if(_ICAO.isValueEmpty(icao2))return _ICAO.EMPTY_V1;if(icao2.type.length>1)throw new Error(
`ICAO: cannot convert IcaoValue to V1 string - invalid type '${icao2.type}'`);if(icao2.region.length>2)throw new Error(`ICAO: cannot convert IcaoValue to V1 str\
ing - invalid region '${icao2.region}'`);if(icao2.airport.length>4)throw new Error(`ICAO: cannot convert IcaoValue to V1 string - invalid airport '${icao2.airport}\
'`);return`${icao2.type}${icao2.type===IcaoType.Airport?"  ":icao2.region.padEnd(2," ")}${icao2.airport.padEnd(4," ")}${icao2.ident.padEnd(5," ")}`}static tryValueToStringV1(icao2){
return _ICAO.isValueEmpty(icao2)||icao2.type.length>1||icao2.region.length>2||icao2.airport.length>4?_ICAO.EMPTY_V1:`${icao2.type}${icao2.type===IcaoType.Airport?
"  ":icao2.region.padEnd(2," ")}${icao2.airport.padEnd(4," ")}${icao2.ident.padEnd(5," ")}`}static valueToStringV2(icao2){if(_ICAO.isValueEmpty(icao2))return _ICAO.
EMPTY_V2;if(icao2.type.length>1)throw new Error(`ICAO: cannot convert IcaoValue to V2 string - invalid type '${icao2.type}'`);if(icao2.region.length>2)throw new Error(
`ICAO: cannot convert IcaoValue to V2 string - invalid region '${icao2.region}'`);if(icao2.airport.length>8)throw new Error(`ICAO: cannot convert IcaoValue to V\
2 string - invalid airport '${icao2.airport}'`);return`${icao2.type}${icao2.region.padEnd(2," ")}${icao2.airport.padEnd(8," ")}${icao2.ident.padEnd(8," ")}`}static tryValueToStringV2(icao2){
return _ICAO.isValueEmpty(icao2)||icao2.type.length>1||icao2.region.length>2||icao2.airport.length>8?_ICAO.EMPTY_V2:`${icao2.type}${icao2.region.padEnd(2," ")}${icao2.
airport.padEnd(8," ")}${icao2.ident.padEnd(8," ")}`}static valueEquals(a,b){return a.type===b.type&&(a.type===IcaoType.Airport||a.region===b.region)&&a.airport===
b.airport&&a.ident===b.ident}static getRegionCodeFromStringV1(icao2){return icao2.substring(1,3).trim()}static getRegionCodeFromStringV2(icao2){return icao2.substring(
1,3).trim()}static getAirportIdentFromStringV1(icao2){return icao2.substring(3,7).trim()}static getAirportIdentFromStringV2(icao2){return icao2.substring(3,11).
trim()}static getIdentFromStringV1(icao2){return icao2.substring(7).trim()}static getIdentFromStringV2(icao2){return icao2.substring(11).trim()}static isIcaoTypeFacility(icaoType,facilityType){
switch(icaoType){case"A":return facilityType===void 0||facilityType===FacilityType.Airport;case"W":return facilityType===void 0||facilityType===FacilityType.Intersection;case"\
V":return facilityType===void 0||facilityType===FacilityType.VOR;case"N":return facilityType===void 0||facilityType===FacilityType.NDB;case"U":return facilityType===
void 0||facilityType===FacilityType.USR;case"R":return facilityType===void 0||facilityType===FacilityType.RWY;case"S":return facilityType===void 0||facilityType===
FacilityType.VIS;default:return!1}}static isValueFacility(icao2,facilityType){return _ICAO.isIcaoTypeFacility(icao2.type,facilityType)}static isStringV1Facility(icao2,facilityType){
return _ICAO.isIcaoTypeFacility(icao2[0],facilityType)}static isStringV2Facility(icao2,facilityType){return _ICAO.isIcaoTypeFacility(icao2[0],facilityType)}static getFacilityTypeFromIcaoType(icaoType){
switch(icaoType){case"A":return FacilityType.Airport;case"W":return FacilityType.Intersection;case"V":return FacilityType.VOR;case"N":return FacilityType.NDB;case"\
U":return FacilityType.USR;case"R":return FacilityType.RWY;case"S":return FacilityType.VIS;default:throw new Error(`ICAO: cannot convert ICAO type to facility t\
ype - unknown ICAO type: ${icaoType}`)}}static getFacilityTypeFromValue(icao2){return _ICAO.getFacilityTypeFromIcaoType(icao2.type)}static getFacilityTypeFromStringV1(icao2){
return _ICAO.getFacilityTypeFromIcaoType(icao2[0])}static getFacilityTypeFromStringV2(icao2){return _ICAO.getFacilityTypeFromIcaoType(icao2[0])}static getUid(icao2){
let uid=icao2.__cachedUid;return uid!==void 0||(_ICAO.isValueEmpty(icao2)?uid="":uid=`${icao2.type}
${icao2.type===IcaoType.Airport?"":icao2.region}
${icao2.airport}
${icao2.ident}`,icao2.__cachedUid=uid),uid}};ICAO.EMPTY_V1="            ";ICAO.EMPTY_V2="                   ";ICAO.emptyIcao=ICAO.EMPTY_V1;ICAO.EMPTY_ICAO_VALUE=
ICAO.value("","","","");ICAO.getRegionCode=ICAO.getRegionCodeFromStringV1;ICAO.getAssociatedAirportIdent=ICAO.getAirportIdentFromStringV1;ICAO.getIdent=ICAO.getIdentFromStringV1;
ICAO.isFacility=ICAO.isStringV1Facility;ICAO.getFacilityType=ICAO.getFacilityTypeFromStringV1;var FacilityUtils=class _FacilityUtils{static isFacilityType(facility,type){
return facility.__Type==="JS_FacilityIntersection"?type===FacilityType.Intersection:ICAO.isFacility(facility.icao,type)}static getMagVar(facility){return _FacilityUtils.
isFacilityType(facility,FacilityType.VOR)?-facility.magneticVariation:MagVar.get(facility.lat,facility.lon)}static getLatLonFromRadialDistance(reference,radial,distance,out){
return _FacilityUtils.geoPointCache[0].set(reference).offset(MagVar.magneticToTrue(radial,_FacilityUtils.getMagVar(reference)),UnitType.NMILE.convertTo(distance,
UnitType.GA_RADIAN),out)}static getLatLonFromRadialRadial(reference1,radial1,reference2,radial2,out){let magVar1=_FacilityUtils.getMagVar(reference1),magVar2=_FacilityUtils.
getMagVar(reference2),radialCircle1=_FacilityUtils.geoCircleCache[0].setAsGreatCircle(reference1,MagVar.magneticToTrue(radial1,magVar1)),radialCircle2=_FacilityUtils.
geoCircleCache[1].setAsGreatCircle(reference2,MagVar.magneticToTrue(radial2,magVar2)),radial1IncludesRef2=radialCircle1.includes(reference2),radial2IncludesRef1=radialCircle2.
includes(reference1);return radial1IncludesRef2&&radial2IncludesRef1?out.set(NaN,NaN):radial1IncludesRef2?radialCircle1.angleAlong(reference1,reference2,Math.PI)<
Math.PI?out.set(reference2):out.set(reference2).antipode():radial2IncludesRef1?radialCircle2.angleAlong(reference2,reference1,Math.PI)<Math.PI?out.set(reference1):
out.set(reference1).antipode():(radialCircle1.encircles(reference2)?radialCircle2.intersectionGeoPoint(radialCircle1,_FacilityUtils.intersectionCache):radialCircle1.
intersectionGeoPoint(radialCircle2,_FacilityUtils.intersectionCache))===0?out.set(NaN,NaN):out.set(_FacilityUtils.intersectionCache[0])}};FacilityUtils.geoPointCache=
[new GeoPoint(0,0)];FacilityUtils.geoCircleCache=[new GeoCircle(Vec3Math.create(),0),new GeoCircle(Vec3Math.create(),0)];FacilityUtils.intersectionCache=[new GeoPoint(
0,0),new GeoPoint(0,0)];var FlightPlanSegmentType;(function(FlightPlanSegmentType2){FlightPlanSegmentType2.Origin="Origin",FlightPlanSegmentType2.Departure="Dep\
arture",FlightPlanSegmentType2.Enroute="Enroute",FlightPlanSegmentType2.Arrival="Arrival",FlightPlanSegmentType2.Approach="Approach",FlightPlanSegmentType2.Destination=
"Destination",FlightPlanSegmentType2.MissedApproach="MissedApproach",FlightPlanSegmentType2.RandomDirectTo="RandomDirectTo"})(FlightPlanSegmentType||(FlightPlanSegmentType=
{}));var FlightPlanSegment=class{constructor(segmentIndex,offset,legs2,segmentType=FlightPlanSegmentType.Enroute,airway){this.segmentIndex=segmentIndex,this.offset=
offset,this.legs=legs2,this.segmentType=segmentType,this.airway=airway}};FlightPlanSegment.Empty=new FlightPlanSegment(-1,-1,[]);var LegDefinitionFlags;(function(LegDefinitionFlags2){
LegDefinitionFlags2[LegDefinitionFlags2.None=0]="None",LegDefinitionFlags2[LegDefinitionFlags2.DirectTo=1]="DirectTo",LegDefinitionFlags2[LegDefinitionFlags2.MissedApproach=
2]="MissedApproach",LegDefinitionFlags2[LegDefinitionFlags2.Obs=4]="Obs",LegDefinitionFlags2[LegDefinitionFlags2.VectorsToFinal=8]="VectorsToFinal",LegDefinitionFlags2[LegDefinitionFlags2.
VectorsToFinalFaf=16]="VectorsToFinalFaf"})(LegDefinitionFlags||(LegDefinitionFlags={}));var VerticalFlightPhase;(function(VerticalFlightPhase2){VerticalFlightPhase2.
Climb="Climb",VerticalFlightPhase2.Descent="Descent"})(VerticalFlightPhase||(VerticalFlightPhase={}));var SpeedUnit;(function(SpeedUnit2){SpeedUnit2[SpeedUnit2.
IAS=0]="IAS",SpeedUnit2[SpeedUnit2.MACH=1]="MACH"})(SpeedUnit||(SpeedUnit={}));var LegEventType;(function(LegEventType2){LegEventType2.Added="Added",LegEventType2.
Removed="Removed",LegEventType2.Changed="Changed"})(LegEventType||(LegEventType={}));var SegmentEventType;(function(SegmentEventType2){SegmentEventType2.Added="\
Added",SegmentEventType2.Removed="Removed",SegmentEventType2.Changed="Changed",SegmentEventType2.Inserted="Inserted"})(SegmentEventType||(SegmentEventType={}));
var ActiveLegType;(function(ActiveLegType2){ActiveLegType2.Lateral="Lateral",ActiveLegType2.Vertical="Vertical",ActiveLegType2.Calculating="Calculating"})(ActiveLegType||
(ActiveLegType={}));var OriginDestChangeType;(function(OriginDestChangeType2){OriginDestChangeType2.OriginAdded="OriginAdded",OriginDestChangeType2.OriginRemoved=
"OriginRemoved",OriginDestChangeType2.DestinationAdded="DestinationAdded",OriginDestChangeType2.DestinationRemoved="DestinationRemoved"})(OriginDestChangeType||
(OriginDestChangeType={}));var FlightPlan=class _FlightPlan{get originAirportIcao(){return this._originAirportIcao}get destinationAirportIcao(){return this._destinationAirportIcao}get originAirport(){
return this._originAirport}get destinationAirport(){return this._destinationAirport}get activeLateralLeg(){return this._activeLateralLeg}get activeVerticalLeg(){
return this._activeVerticalLeg}get activeCalculatingLeg(){return this._activeCalculatingLeg}get length(){let segment=this.planSegments[this.planSegments.length-
1];return segment!==void 0?segment.offset+segment.legs.length:0}get segmentCount(){return this.planSegments.length}constructor(planIndex,calculator,onLegNameRequested){
this.planIndex=planIndex,this.calculator=calculator,this.onLegNameRequested=onLegNameRequested,this._activeLateralLeg=0,this._activeVerticalLeg=0,this._activeCalculatingLeg=
0,this.directToData={segmentIndex:-1,segmentLegIndex:-1},this.events={},this.procedureDetails=_FlightPlan.createProcedureDetails(),this.planSegments=[],this.userData=
{},this.batchEntryStack=[],this.batchToCloseIndex=void 0,this.legIndexesCache={segmentIndex:-1,segmentLegIndex:-1}}legs(reverse=!1,startIndex,endIndex){return reverse?
this._legsReverse(startIndex,endIndex):this._legs(startIndex,endIndex)}*_legs(startIndex=0,endIndex=this.length){endIndex=Math.min(this.length,endIndex);for(let i=0;i<
this.planSegments.length;i++){let segment=this.planSegments[i];if(segment!==void 0&&segment.legs.length>0){let end=Math.min(segment.legs.length,endIndex-segment.
offset);if(end<=0)return;for(let l=Math.max(0,startIndex-segment.offset);l<end;l++)yield segment.legs[l]}}}*_legsReverse(startIndex=this.length-1,endIndex=-1){endIndex=
Math.max(-1,endIndex);for(let i=this.planSegments.length-1;i>-1;i--){let segment=this.planSegments[i];if(segment!==void 0&&segment.legs.length>0){let end=Math.max(
-1,endIndex-segment.offset);if(end>=segment.legs.length)return;for(let l=Math.min(segment.legs.length-1,startIndex-segment.offset);l>end;l--)yield segment.legs[l]}}}*segments(){
for(let i=0;i<this.planSegments.length;i++){let segment=this.planSegments[i];segment!==void 0&&(yield segment)}}*segmentsOfType(segmentType){for(let segment of this.
segments())segment.segmentType==segmentType&&(yield segment)}getSegment(segmentIndex){let segment=this.tryGetSegment(segmentIndex);if(segment===null)throw new Error(
`Flight plan segment with ${segmentIndex===void 0?"active leg":`segment index ${segmentIndex}`} could not be found.`);return segment}tryGetSegment(segmentIndex){
if(segmentIndex===void 0){let calculatedSegmentIndex=0;for(let segment2 of this.segments())if(this.activeLateralLeg==0&&segment2.legs.length==0)calculatedSegmentIndex++;else if(this.
activeLateralLeg>segment2.offset+segment2.legs.length)calculatedSegmentIndex++;else break;let segment=this.planSegments[calculatedSegmentIndex];if(segment!==void 0)
return segment}else if(segmentIndex>=0){let segment=this.planSegments[segmentIndex];if(segment!==void 0)return segment}return null}getLeg(arg1,arg2){let leg2=this.
_tryGetLeg(arg1,arg2);if(leg2)return leg2;let indexes=typeof arg1=="object"||arg2!==void 0?arg2===void 0?`segment index ${arg1.segmentIndex}, segment leg index ${arg1.
segmentLegIndex}`:`segment index ${arg1}, segment leg index ${arg2}`:`global leg index ${arg1}`;throw new Error(`Leg with ${indexes} could not be found.`)}tryGetLeg(arg1,arg2){
return this._tryGetLeg(arg1,arg2)}_tryGetLeg(arg1,arg2){var _a,_b;if(typeof arg1=="object"||arg2!==void 0){let segmentIndex,segmentLegIndex;return arg2===void 0?
{segmentIndex,segmentLegIndex}=arg1:(segmentIndex=arg1,segmentLegIndex=arg2),(_b=(_a=this.planSegments[segmentIndex])===null||_a===void 0?void 0:_a.legs[segmentLegIndex])!==
null&&_b!==void 0?_b:null}else{let legIndex=arg1;for(let i=0;i<this.planSegments.length;i++){let segment=this.planSegments[i];if(segment&&segment.offset<=legIndex&&
legIndex<segment.offset+segment.legs.length)return segment.legs[legIndex-segment.offset]}return null}}getLegIndexFromLeg(leg2){let index=0;for(let toCompare of this.
legs()){if(toCompare===leg2)return index;index++}return-1}getLegIndexesFromLeg(leg2,out){out!=null||(out={segmentIndex:-1,segmentLegIndex:-1});for(let segmentIndex=0;segmentIndex<
this.planSegments.length;segmentIndex++){let segment=this.planSegments[segmentIndex];if(segment!==void 0&&segment.legs.length>0){for(let segmentLegIndex=0;segmentLegIndex<
segment.legs.length;segmentLegIndex++)if(segment.legs[segmentLegIndex]===leg2)return out.segmentIndex=segmentIndex,out.segmentLegIndex=segmentLegIndex,out}}return out}getLegIndexesFromGlobalLegIndex(globalLegIndex,out){
if(out!=null||(out={segmentIndex:-1,segmentLegIndex:-1}),globalLegIndex>=0&&globalLegIndex<this.length)for(let i=0;i<this.planSegments.length;i++){let segment=this.
planSegments[i];if(segment&&segment.offset<=globalLegIndex&&globalLegIndex<segment.offset+segment.legs.length)return out.segmentIndex=segment.segmentIndex,out.segmentLegIndex=
globalLegIndex-segment.offset,out}return out}getSegmentIndex(globalLegIndex){return this.getLegIndexesFromGlobalLegIndex(globalLegIndex,this.legIndexesCache).segmentIndex}getSegmentLegIndex(globalLegIndex){
return this.getLegIndexesFromGlobalLegIndex(globalLegIndex,this.legIndexesCache).segmentLegIndex}getSegmentFromLeg(leg2){for(let segment of this.segments())if(segment.
legs.includes(leg2))return segment;return null}getPrevLeg(arg1,arg2){var _a,_b;let segmentIndex,segmentLegIndex;if(arg2===void 0?{segmentIndex,segmentLegIndex}=
arg1:(segmentIndex=arg1,segmentLegIndex=arg2),segmentIndex<0)return null;segmentIndex=Math.min(segmentIndex,this.planSegments.length),segmentLegIndex=Math.min(segmentLegIndex,
(_b=(_a=this.planSegments[segmentIndex])===null||_a===void 0?void 0:_a.legs.length)!==null&&_b!==void 0?_b:0);let segment=this.planSegments[segmentIndex],leg2=segment==
null?void 0:segment.legs[segmentLegIndex-1];for(;!leg2&&--segmentIndex>=0;)segment=this.planSegments[segmentIndex],segment&&(leg2=segment.legs[segment.legs.length-
1]);return leg2!=null?leg2:null}getNextLeg(arg1,arg2){let segmentIndex,segmentLegIndex;if(arg2===void 0?{segmentIndex,segmentLegIndex}=arg1:(segmentIndex=arg1,segmentLegIndex=
arg2),segmentIndex>=this.planSegments.length)return null;segmentIndex=Math.max(segmentIndex,-1),segmentLegIndex=Math.max(segmentLegIndex,-1);let segment=this.planSegments[segmentIndex],
leg2=segment==null?void 0:segment.legs[segmentLegIndex+1];for(;!leg2&&++segmentIndex<this.planSegments.length;)segment=this.planSegments[segmentIndex],segment&&
(leg2=segment.legs[0]);return leg2!=null?leg2:null}forEachLeg(callback,reverse=!1,startIndex,endIndex){reverse?this.findLegReverse(callback,startIndex,endIndex):
this.findLegForward(callback,startIndex,endIndex)}findLeg(predicate,reverse=!1,startIndex,endIndex){return reverse?this.findLegReverse(predicate,startIndex,endIndex):
this.findLegForward(predicate,startIndex,endIndex)}findLegForward(predicate,startIndex=0,endIndex=this.length){endIndex=Math.min(this.length,endIndex);for(let segmentIndex=0;segmentIndex<
this.planSegments.length;segmentIndex++){let segment=this.planSegments[segmentIndex];if(segment!==void 0&&segment.legs.length>0){let end=Math.min(segment.legs.length,
endIndex-segment.offset);if(end<=0)return null;for(let segmentLegIndex=Math.max(0,startIndex-segment.offset);segmentLegIndex<end;segmentLegIndex++)if(predicate(
segment.legs[segmentLegIndex],segment,segment.segmentIndex,segmentLegIndex,this))return segment.legs[segmentLegIndex]}}return null}findLegReverse(predicate,startIndex=this.
length-1,endIndex=-1){endIndex=Math.max(-1,endIndex);for(let segmentIndex=this.planSegments.length-1;segmentIndex>-1;segmentIndex--){let segment=this.planSegments[segmentIndex];
if(segment!==void 0&&segment.legs.length>0){let end=Math.max(-1,endIndex-segment.offset);if(end>=segment.legs.length)return null;for(let segmentLegIndex=Math.min(
segment.legs.length-1,startIndex-segment.offset);segmentLegIndex>end;segmentLegIndex--)if(predicate(segment.legs[segmentLegIndex],segment,segment.segmentIndex,segmentLegIndex,
this))return segment.legs[segmentLegIndex]}}return null}getUserData(key){return this.userData[key]}getBatchStack(){return this.batchEntryStack.length>0?this.batchEntryStack.
map(entry=>entry.batch):void 0}openBatch(name){let parent=this.batchEntryStack[this.batchEntryStack.length-1],uuid=UUID.GenerateUuid(),batch={uuid,name},entry={
batch,parent,isClosed:!1,pendingCalculateCount:0};this.batchEntryStack.push(entry);try{this.events.onBatchOpened&&this.events.onBatchOpened(batch)}catch(e){console.
error(e),e instanceof Error&&console.error(e.stack)}return uuid}closeBatch(uuid){let stopIndex=this.batchEntryStack.length;if(uuid===void 0)this.batchEntryStack.
length>0&&(stopIndex=this.batchEntryStack.length-1);else{let index=this.batchEntryStack.findIndex(entry=>entry.batch.uuid===uuid);index>=0&&(stopIndex=index)}this.
closeBatchIndex(stopIndex)}closeAllBatches(){this.closeBatchIndex(0)}closeBatchIndex(index){if(index=Math.max(index,0),this.batchToCloseIndex===void 0){for(this.
batchToCloseIndex=index;this.batchEntryStack.length>this.batchToCloseIndex;){let entry=this.batchEntryStack.pop(),currentBatchToCloseIndex=this.batchToCloseIndex,
isClosingLast=this.batchEntryStack.length===currentBatchToCloseIndex+1;if(entry.isClosed=!0,this.events.onBatchClosed&&this.events.onBatchClosed(entry.batch),entry.
pendingCalculateCount===0&&this.events.onBatchAsyncClosed&&this.events.onBatchAsyncClosed(entry.batch),isClosingLast&&this.batchToCloseIndex===currentBatchToCloseIndex)
break}this.batchToCloseIndex=void 0}else this.batchToCloseIndex=Math.min(this.batchToCloseIndex,index)}addSegment(segmentIndex,segmentType=FlightPlanSegmentType.
Enroute,airway,notify=!0){let segment=new FlightPlanSegment(segmentIndex,-1,[],segmentType,airway);return this.planSegments[segmentIndex]=segment,this.reflowSegmentOffsets(),
notify&&this.events.onSegmentChanged&&this.events.onSegmentChanged(segmentIndex,SegmentEventType.Added,segment,this.getBatchStack()),segment}insertSegment(segmentIndex,segmentType=FlightPlanSegmentType.
Enroute,airway,notify=!0){if(this.planSegments[segmentIndex]!==void 0){let newSegment=new FlightPlanSegment(segmentIndex,-1,[],segmentType,airway);return this.planSegments.
splice(segmentIndex,0,newSegment),this.reflowSegments(),this.reflowSegmentOffsets(),notify&&this.events.onSegmentChanged&&this.events.onSegmentChanged(segmentIndex,
SegmentEventType.Inserted,newSegment,this.getBatchStack()),newSegment}else return this.addSegment(segmentIndex,segmentType,airway,notify)}reflowSegments(){for(let i=0;i<
this.planSegments.length;i++){let segment=this.planSegments[i];segment!==void 0&&segment.segmentIndex!==i&&(segment.segmentIndex=i)}}deleteSegment(segmentIndex,notify=!0){
let segment=this.planSegments[segmentIndex];segmentIndex===this.planSegments.length-1?this.planSegments.splice(segmentIndex,1):delete this.planSegments[segmentIndex],
this.directToData.segmentIndex,this.reflowSegmentOffsets(),notify&&this.events.onSegmentChanged&&this.events.onSegmentChanged(segmentIndex,SegmentEventType.Removed,
segment,this.getBatchStack())}removeSegment(segmentIndex,notify=!0){let segment=this.planSegments[segmentIndex];this.planSegments.splice(segmentIndex,1),this.reflowSegments(),
this.reflowSegmentOffsets(),notify&&this.events.onSegmentChanged&&this.events.onSegmentChanged(segmentIndex,SegmentEventType.Removed,segment,this.getBatchStack())}addLeg(segmentIndex,leg2,segmentLegIndex,flags=0,notify=!0){
let segment=this.getSegment(segmentIndex),legDefinition={name:this.onLegNameRequested(leg2),leg:leg2,flags,verticalData:{phase:VerticalFlightPhase.Descent,altDesc:AltitudeRestrictionType.
Unused,altitude1:0,altitude2:0,displayAltitude1AsFlightLevel:!1,displayAltitude2AsFlightLevel:!1,isAltitude1TempCompensated:!1,isAltitude2TempCompensated:!1,speedDesc:SpeedRestrictionType.
Unused,speed:0,speedUnit:SpeedUnit.IAS},userData:{}};return segmentLegIndex===void 0?(segment.legs.push(legDefinition),segmentLegIndex=segment.legs.length-1):segment.
legs.splice(segmentLegIndex,0,legDefinition),this.reflowSegmentOffsets(),notify&&this.events.onLegChanged&&this.events.onLegChanged(segmentIndex,segmentLegIndex,
LegEventType.Added,legDefinition,this.getBatchStack()),legDefinition}removeLeg(segmentIndex,segmentLegIndex,notify=!0){let segment=this.getSegment(segmentIndex),
legDefinition;return segmentLegIndex===void 0?(legDefinition=segment.legs.pop(),segmentLegIndex=segment.legs.length):legDefinition=segment.legs.splice(segmentLegIndex,
1)[0],this.directToData.segmentIndex===segmentIndex&&this.directToData.segmentLegIndex,this.reflowSegmentOffsets(),notify&&legDefinition&&this.events.onLegChanged&&
this.events.onLegChanged(segmentIndex,segmentLegIndex,LegEventType.Removed,legDefinition,this.getBatchStack()),legDefinition!=null?legDefinition:null}reflowSegmentOffsets(){
let nextOffset;for(let i=0;i<this.planSegments.length;i++){let segment=this.planSegments[i];segment&&(nextOffset===void 0?segment.offset=0:segment.offset=nextOffset,
nextOffset=segment.legs.length+segment.offset)}}setOriginAirport(facilityIcao,notify=!0){typeof facilityIcao=="object"?(this._originAirportIcao=facilityIcao,this.
_originAirport=ICAO.valueToStringV1(facilityIcao)):(this._originAirportIcao=ICAO.stringV1ToValue(facilityIcao),this._originAirport=facilityIcao),notify&&this.events.
onOriginDestChanged&&this.events.onOriginDestChanged(OriginDestChangeType.OriginAdded,this._originAirportIcao,this.getBatchStack())}removeOriginAirport(notify=!0){
let facilityIcao=this._originAirportIcao;this._originAirportIcao=void 0,this._originAirport=void 0,this.procedureDetails.departureIndex=-1,this.procedureDetails.
departureRunwayIndex=-1,this.procedureDetails.departureTransitionIndex=-1,this.procedureDetails.originRunway=void 0,notify&&this.events.onOriginDestChanged&&this.
events.onOriginDestChanged(OriginDestChangeType.OriginRemoved,facilityIcao,this.getBatchStack())}setDestinationAirport(facilityIcao,notify=!0){typeof facilityIcao==
"object"?(this._destinationAirportIcao=facilityIcao,this._destinationAirport=ICAO.valueToStringV1(facilityIcao)):(this._destinationAirportIcao=ICAO.stringV1ToValue(
facilityIcao),this._destinationAirport=facilityIcao),notify&&this.events.onOriginDestChanged&&this.events.onOriginDestChanged(OriginDestChangeType.DestinationAdded,
this._destinationAirportIcao,this.getBatchStack())}removeDestinationAirport(notify=!0){let facilityIcao=this._destinationAirportIcao;this._destinationAirportIcao=
void 0,this._destinationAirport=void 0,this.procedureDetails.approachIndex=-1,this.procedureDetails.approachTransitionIndex=-1,this.procedureDetails.arrivalIndex=
-1,this.procedureDetails.arrivalRunwayTransitionIndex=-1,this.procedureDetails.arrivalRunway=void 0,this.procedureDetails.arrivalTransitionIndex=-1,this.procedureDetails.
destinationRunway=void 0,notify&&this.events.onOriginDestChanged&&this.events.onOriginDestChanged(OriginDestChangeType.DestinationRemoved,facilityIcao,this.getBatchStack())}setLateralLeg(globalLegIndex,notify=!0){
let previousLegIndex=-1,previousSegmentIndex=-1,segmentIndex=-1,segmentLegIndex=-1;this.length>0?(previousSegmentIndex=this.getSegmentIndex(this._activeLateralLeg),
previousSegmentIndex>-1&&(previousLegIndex=this._activeLateralLeg-this.getSegment(previousSegmentIndex).offset),this._activeLateralLeg=Utils.Clamp(globalLegIndex,
0,this.length-1),segmentIndex=this.getSegmentIndex(this._activeLateralLeg),segmentIndex>-1&&(segmentLegIndex=this._activeLateralLeg-this.getSegment(segmentIndex).
offset)):this._activeLateralLeg=0,notify&&this.events.onActiveLegChanged&&this.events.onActiveLegChanged(this._activeLateralLeg,segmentIndex,segmentLegIndex,previousSegmentIndex,
previousLegIndex,ActiveLegType.Lateral,this.getBatchStack())}setVerticalLeg(globalLegIndex,notify=!0){let previousLegIndex=-1,previousSegmentIndex=-1,segmentIndex=-1,
segmentLegIndex=-1;this.length>0?(previousSegmentIndex=this.getSegmentIndex(this._activeVerticalLeg),previousSegmentIndex>-1&&(previousLegIndex=this._activeVerticalLeg-
this.getSegment(previousSegmentIndex).offset),this._activeVerticalLeg=Utils.Clamp(globalLegIndex,0,this.length-1),segmentIndex=this.getSegmentIndex(this._activeVerticalLeg),
segmentIndex>-1&&(segmentLegIndex=this._activeVerticalLeg-this.getSegment(segmentIndex).offset)):this._activeVerticalLeg=0,notify&&this.events.onActiveLegChanged&&
this.events.onActiveLegChanged(this._activeVerticalLeg,segmentIndex,segmentLegIndex,previousSegmentIndex,previousLegIndex,ActiveLegType.Vertical,this.getBatchStack())}setCalculatingLeg(globalLegIndex,notify=!0){
let previousLegIndex=-1,previousSegmentIndex=-1,segmentIndex=-1,segmentLegIndex=-1;this.length>0?(previousSegmentIndex=this.getSegmentIndex(this._activeCalculatingLeg),
previousSegmentIndex>-1&&(previousLegIndex=this._activeCalculatingLeg-this.getSegment(previousSegmentIndex).offset),this._activeCalculatingLeg=Utils.Clamp(globalLegIndex,
0,this.length-1),segmentIndex=this.getSegmentIndex(this._activeCalculatingLeg),segmentIndex>-1&&(segmentLegIndex=this._activeCalculatingLeg-this.getSegment(segmentIndex).
offset)):this._activeCalculatingLeg=0,notify&&this.events.onActiveLegChanged&&this.events.onActiveLegChanged(this._activeCalculatingLeg,segmentIndex,segmentLegIndex,
previousSegmentIndex,previousLegIndex,ActiveLegType.Calculating,this.getBatchStack())}setProcedureDetails(details,notify=!0){let modifiedDetails=Object.assign({},
details);this.reconcileProcedureDetailsIcaoPropPair(modifiedDetails,"departureFacilityIcaoStruct","departureFacilityIcao"),this.reconcileProcedureDetailsIcaoPropPair(
modifiedDetails,"arrivalFacilityIcaoStruct","arrivalFacilityIcao"),this.reconcileProcedureDetailsIcaoPropPair(modifiedDetails,"approachFacilityIcaoStruct","appr\
oachFacilityIcao");let _arr_1=Object.keys(modifiedDetails);for(let _i_1=0;_i_1<_arr_1.length;++_i_1){let key=_arr_1[_i_1];this.procedureDetails[key]=modifiedDetails[key]}
notify&&this.events.onProcedureDetailsChanged&&this.events.onProcedureDetailsChanged(this.procedureDetails,this.getBatchStack())}reconcileProcedureDetailsIcaoPropPair(details,icaoStructProp,icaoStringProp){
let isStructPropDefined=icaoStructProp in details,isStringPropDefined=icaoStringProp in details;if(isStructPropDefined&&!isStringPropDefined)details[icaoStringProp]=
details[icaoStructProp]?ICAO.tryValueToStringV1(details[icaoStructProp]):void 0;else if(!isStructPropDefined&&isStringPropDefined)details[icaoStructProp]=details[icaoStringProp]!==
void 0?ICAO.stringV1ToValue(details[icaoStringProp]):void 0;else if(isStructPropDefined&&isStringPropDefined){let structProp=details[icaoStructProp],stringProp=details[icaoStringProp];
(structProp!==void 0&&stringProp===void 0||structProp===void 0&&stringProp!==void 0||structProp!==void 0&&stringProp!==void 0&&ICAO.valueToStringV1(structProp)!==
stringProp)&&(details[icaoStringProp]=structProp?ICAO.tryValueToStringV1(structProp):void 0)}}setDirectToData(arg1,arg2,arg3){typeof arg1!="number"&&(arg1=arg1?
this.getLegIndexFromLeg(arg1):-1);let segmentIndex=-1,segmentLegIndex=-1,notify=!0;if(typeof arg2!="number"){let globalLegIndex=arg1;globalLegIndex>=0&&(segmentIndex=
this.getSegmentIndex(globalLegIndex),segmentIndex>=0&&(segmentLegIndex=globalLegIndex-this.getSegment(segmentIndex).offset)),notify=arg2!=null?arg2:!0}else segmentIndex=
arg1,segmentLegIndex=arg2,notify=arg3!=null?arg3:!0;this.directToData.segmentIndex=segmentIndex,this.directToData.segmentLegIndex=segmentLegIndex,notify&&this.events.
onDirectDataChanged&&this.events.onDirectDataChanged(this.directToData,this.getBatchStack())}setLegVerticalData(arg1,arg2,arg3,arg4){let notify=!0,segmentIndex=-1,
segmentLegIndex=-1,verticalData;if(typeof arg2!="number"){segmentIndex=this.getSegmentIndex(arg1);let segment=this.getSegment(segmentIndex);segmentLegIndex=arg1-
segment.offset,verticalData=arg2,notify=arg3!==void 0?arg3:notify}else segmentIndex=arg1,segmentLegIndex=arg2,verticalData=arg3,notify=arg4!==void 0?arg4:notify;
let leg2=this.tryGetLeg(segmentIndex,segmentLegIndex);leg2?(Object.assign(leg2.verticalData,verticalData),notify&&this.events.onLegChanged&&this.events.onLegChanged(
segmentIndex,segmentLegIndex,LegEventType.Changed,leg2,this.getBatchStack())):console.warn(`Failed to set Leg Vertical Data for Segment ${segmentIndex} Leg ${segmentLegIndex}\
.`)}setAirway(segmentIndex,airway,notify=!0){let segment=this.getSegment(segmentIndex);airway?segment.airway=airway:segment.airway=void 0,this.events.onSegmentChanged&&
notify&&this.events.onSegmentChanged(segmentIndex,SegmentEventType.Changed,segment,this.getBatchStack())}setUserData(key,data,notify=!0){if(data===void 0){this.
deleteUserData(key,notify);return}this.userData[key]=data,this.events.onUserDataSet&&notify&&this.events.onUserDataSet(key,data,this.getBatchStack())}deleteUserData(key,notify=!0){
this.userData[key]!==void 0&&delete this.userData[key],this.events.onUserDataDelete&&notify&&this.events.onUserDataDelete(key,this.getBatchStack())}setLegUserData(arg1,arg2,arg3,arg4,arg5){
let notify,segmentIndex=-1,segmentLegIndex=-1,key,data;if(typeof arg2!="number"){segmentIndex=this.getSegmentIndex(arg1);let segment=this.getSegment(segmentIndex);
segmentLegIndex=arg1-segment.offset,key=arg2,data=arg3,notify=arg4===void 0?!0:arg4}else segmentIndex=arg1,segmentLegIndex=arg2,key=arg3,data=arg4,notify=arg5===
void 0?!0:arg5;if(data===void 0){this.deleteLegUserData(segmentIndex,segmentLegIndex,key,notify);return}let leg2=this.tryGetLeg(segmentIndex,segmentLegIndex);leg2?
(leg2.userData[key]=data,notify&&this.events.onLegUserDataSet&&this.events.onLegUserDataSet(segmentIndex,segmentLegIndex,leg2,key,data,this.getBatchStack())):console.
warn(`FlightPlan: failed to set leg user data; leg does not exist at segment index ${segmentIndex}, segment leg index ${segmentLegIndex}.`)}deleteLegUserData(arg1,arg2,arg3,arg4){
let notify,segmentIndex=-1,segmentLegIndex=-1,key;if(typeof arg2!="number"){segmentIndex=this.getSegmentIndex(arg1);let segment=this.getSegment(segmentIndex);segmentLegIndex=
arg1-segment.offset,key=arg2,notify=arg3===void 0?!0:arg3}else segmentIndex=arg1,segmentLegIndex=arg2,key=arg3,notify=arg4===void 0?!0:arg4;let leg2=this.tryGetLeg(
segmentIndex,segmentLegIndex);leg2?(delete leg2.userData[key],notify&&this.events.onLegUserDataDelete&&this.events.onLegUserDataDelete(segmentIndex,segmentLegIndex,
leg2,key,this.getBatchStack())):console.warn(`FlightPlan: failed to delete leg user data; leg does not exist at segment index ${segmentIndex}, segment leg index\
 ${segmentLegIndex}.`)}setOriginRunway(runway=void 0,notify=!0){this.procedureDetails.originRunway=runway;let details=Object.assign(_FlightPlan.createProcedureDetails(),
this.procedureDetails);this.events.onProcedureDetailsChanged&&notify&&this.events.onProcedureDetailsChanged(details,this.getBatchStack())}setDestinationRunway(runway=void 0,notify=!0){
this.procedureDetails.destinationRunway=runway;let details=Object.assign(_FlightPlan.createProcedureDetails(),this.procedureDetails);this.events.onProcedureDetailsChanged&&
notify&&this.events.onProcedureDetailsChanged(details,this.getBatchStack())}setDeparture(facilityIcao,departureIndex=-1,departureTransitionIndex=-1,departureRunwayIndex=-1,notify=!0){
this.procedureDetails.departureIndex=departureIndex,facilityIcao===void 0?(this.procedureDetails.departureFacilityIcaoStruct=void 0,this.procedureDetails.departureFacilityIcao=
void 0):typeof facilityIcao=="object"?(this.procedureDetails.departureFacilityIcaoStruct=facilityIcao,this.procedureDetails.departureFacilityIcao=ICAO.valueToStringV1(
facilityIcao)):(this.procedureDetails.departureFacilityIcaoStruct=ICAO.stringV1ToValue(facilityIcao),this.procedureDetails.departureFacilityIcao=facilityIcao),this.
procedureDetails.departureTransitionIndex=departureTransitionIndex,this.procedureDetails.departureRunwayIndex=departureRunwayIndex;let details=Object.assign(_FlightPlan.
createProcedureDetails(),this.procedureDetails);this.events.onProcedureDetailsChanged&&notify&&this.events.onProcedureDetailsChanged(details,this.getBatchStack())}setArrival(facilityIcao,arrivalIndex=-1,arrivalTransitionIndex=-1,arrivalRunwayTransitionIndex=-1,arrivalRunway,notify=!0){
this.procedureDetails.arrivalIndex=arrivalIndex,facilityIcao===void 0?(this.procedureDetails.arrivalFacilityIcaoStruct=void 0,this.procedureDetails.arrivalFacilityIcao=
void 0):typeof facilityIcao=="object"?(this.procedureDetails.arrivalFacilityIcaoStruct=facilityIcao,this.procedureDetails.arrivalFacilityIcao=ICAO.valueToStringV1(
facilityIcao)):(this.procedureDetails.arrivalFacilityIcaoStruct=ICAO.stringV1ToValue(facilityIcao),this.procedureDetails.arrivalFacilityIcao=facilityIcao),this.
procedureDetails.arrivalTransitionIndex=arrivalTransitionIndex,this.procedureDetails.arrivalRunwayTransitionIndex=arrivalRunwayTransitionIndex,this.procedureDetails.
arrivalRunway=arrivalRunway;let details=Object.assign(_FlightPlan.createProcedureDetails(),this.procedureDetails);this.events.onProcedureDetailsChanged&&notify&&
this.events.onProcedureDetailsChanged(details,this.getBatchStack())}setApproach(facilityIcao,approachIndex=-1,approachTransitionIndex=-1,notify=!0){this.procedureDetails.
approachIndex=approachIndex,facilityIcao===void 0?(this.procedureDetails.approachFacilityIcaoStruct=void 0,this.procedureDetails.approachFacilityIcao=void 0):typeof facilityIcao==
"object"?(this.procedureDetails.approachFacilityIcaoStruct=facilityIcao,this.procedureDetails.approachFacilityIcao=ICAO.valueToStringV1(facilityIcao)):(this.procedureDetails.
approachFacilityIcaoStruct=ICAO.stringV1ToValue(facilityIcao),this.procedureDetails.approachFacilityIcao=facilityIcao),this.procedureDetails.approachIndex=approachIndex,
this.procedureDetails.approachTransitionIndex=approachTransitionIndex;let details=Object.assign(_FlightPlan.createProcedureDetails(),this.procedureDetails);this.
events.onProcedureDetailsChanged&&notify&&this.events.onProcedureDetailsChanged(details,this.getBatchStack())}async calculate(globalLegIndex,notify=!0){let batchStack=this.
getBatchStack(),batchEntry=this.batchEntryStack[this.batchEntryStack.length-1],currentBatchEntry=batchEntry;for(;currentBatchEntry;)currentBatchEntry.pendingCalculateCount++,
currentBatchEntry=currentBatchEntry.parent;notify&&this.events.onCalculatePended&&this.events.onCalculatePended(globalLegIndex,batchStack);let legs2=[...this.legs()];
try{await this.calculator.calculateFlightPath(legs2,this.activeLateralLeg,globalLegIndex===void 0?this.activeCalculatingLeg:globalLegIndex)}catch(e){console.error(
e),e instanceof Error&&console.error(e.stack)}for(notify&&this.events.onCalculated&&this.events.onCalculated(globalLegIndex,batchStack),currentBatchEntry=batchEntry;currentBatchEntry;)
currentBatchEntry.pendingCalculateCount--,currentBatchEntry.isClosed&&currentBatchEntry.pendingCalculateCount===0&&this.events.onBatchAsyncClosed&&this.events.onBatchAsyncClosed(
currentBatchEntry.batch),currentBatchEntry=currentBatchEntry.parent}copy(planIndex,copyCalcs=!1){planIndex===void 0&&(planIndex=this.planIndex);let newPlan=new _FlightPlan(
planIndex,this.calculator,this.onLegNameRequested);return newPlan.copyFrom(this,copyCalcs),newPlan}copyFrom(sourcePlan,copyCalcs=!1){sourcePlan._originAirportIcao!==
void 0?this.setOriginAirport(sourcePlan._originAirportIcao,!1):this.removeOriginAirport(!1),sourcePlan._destinationAirportIcao!==void 0?this.setDestinationAirport(
sourcePlan._destinationAirportIcao,!1):this.removeDestinationAirport(!1),this.setProcedureDetails(Object.assign(_FlightPlan.createProcedureDetails(),sourcePlan.
procedureDetails),!1);let targetPlanSegmentsCount=this.planSegments.length;for(let i=0;i<targetPlanSegmentsCount;i++)this.removeSegment(0,!1);for(let i=0;i<sourcePlan.
planSegments.length;i++){let segment=sourcePlan.planSegments[i];if(segment!==void 0){this.addSegment(segment.segmentIndex,segment.segmentType,segment.airway,!1);
let _arr_2=segment.legs;for(let _i_2=0;_i_2<_arr_2.length;++_i_2){let leg2=_arr_2[_i_2],newLeg=this.addLeg(segment.segmentIndex,leg2.leg,void 0,leg2.flags,!1),legIndex=this.
getLegIndexFromLeg(newLeg);this.setLegVerticalData(legIndex,leg2.verticalData,!1);for(let key in leg2.userData)this.setLegUserData(legIndex,key,leg2.userData[key],
!1);copyCalcs&&_FlightPlan.copyLegCalculations(leg2,newLeg)}}}this.setDirectToData(sourcePlan.directToData.segmentIndex,sourcePlan.directToData.segmentLegIndex,
!1),this.setLateralLeg(sourcePlan._activeLateralLeg,!1),this.setVerticalLeg(sourcePlan._activeVerticalLeg,!1),this.setCalculatingLeg(sourcePlan._activeCalculatingLeg,
!1);for(let key in this.userData)this.deleteUserData(key,!1);for(let key in sourcePlan.userData)this.setUserData(key,sourcePlan.userData[key],!1)}static copyLegCalculations(existingLeg,newLeg){
var _a,_b,_c,_d;if(existingLeg.calculated!==void 0){let copyVector=vector=>Object.assign({},vector);newLeg.calculated={courseMagVar:existingLeg.calculated.courseMagVar,
initialDtk:existingLeg.calculated.initialDtk,distance:existingLeg.calculated.distance,cumulativeDistance:existingLeg.calculated.cumulativeDistance,distanceWithTransitions:existingLeg.
calculated.distanceWithTransitions,cumulativeDistanceWithTransitions:existingLeg.calculated.cumulativeDistanceWithTransitions,startLat:existingLeg.calculated.startLat,
startLon:existingLeg.calculated.startLon,endLat:existingLeg.calculated.endLat,endLon:existingLeg.calculated.endLon,flightPath:existingLeg.calculated.flightPath.
map(copyVector),ingressBase:((_a=existingLeg.calculated.ingressBase)!==null&&_a!==void 0?_a:existingLeg.calculated.ingress).map(copyVector),ingressBaseJoinIndex:(_b=
existingLeg.calculated.ingressBaseJoinIndex)!==null&&_b!==void 0?_b:existingLeg.calculated.ingressJoinIndex,egressBase:((_c=existingLeg.calculated.egressBase)!==
null&&_c!==void 0?_c:existingLeg.calculated.egress).map(copyVector),egressBaseJoinIndex:(_d=existingLeg.calculated.egressBaseJoinIndex)!==null&&_d!==void 0?_d:existingLeg.
calculated.egressJoinIndex,ingress:existingLeg.calculated.ingress.map(copyVector),ingressJoinIndex:existingLeg.calculated.ingressJoinIndex,ingressToEgress:existingLeg.
calculated.ingressToEgress.map(copyVector),egressJoinIndex:existingLeg.calculated.egressJoinIndex,egress:existingLeg.calculated.egress.map(copyVector),endsInDiscontinuity:existingLeg.
calculated.endsInDiscontinuity,endsInFallback:existingLeg.calculated.endsInFallback}}return newLeg}static createLeg(partial){var _a,_b,_c,_d,_e,_f,_g,_h,_j,_k,_l,
_m,_o,_p,_q,_r,_s,_t,_u,_v,_w,_x,_y;return partial=Object.assign({},partial),_FlightPlan.reconcileFlightPlanLegIcaoPropPair(partial,"fixIcaoStruct","fixIcao"),_FlightPlan.
reconcileFlightPlanLegIcaoPropPair(partial,"originIcaoStruct","originIcao"),_FlightPlan.reconcileFlightPlanLegIcaoPropPair(partial,"arcCenterFixIcaoStruct","arc\
CenterFixIcao"),{type:(_a=partial.type)!==null&&_a!==void 0?_a:LegType.Unknown,fixIcao:(_b=partial.fixIcao)!==null&&_b!==void 0?_b:ICAO.EMPTY_V1,fixIcaoStruct:(_c=
partial.fixIcaoStruct)!==null&&_c!==void 0?_c:ICAO.emptyValue(),arcCenterFixIcao:(_d=partial.arcCenterFixIcao)!==null&&_d!==void 0?_d:ICAO.EMPTY_V1,arcCenterFixIcaoStruct:(_e=
partial.arcCenterFixIcaoStruct)!==null&&_e!==void 0?_e:ICAO.emptyValue(),originIcao:(_f=partial.originIcao)!==null&&_f!==void 0?_f:ICAO.EMPTY_V1,originIcaoStruct:(_g=
partial.originIcaoStruct)!==null&&_g!==void 0?_g:ICAO.emptyValue(),flyOver:(_h=partial.flyOver)!==null&&_h!==void 0?_h:!1,turnDirection:(_j=partial.turnDirection)!==
null&&_j!==void 0?_j:LegTurnDirection.None,trueDegrees:(_k=partial.trueDegrees)!==null&&_k!==void 0?_k:!1,theta:(_l=partial.theta)!==null&&_l!==void 0?_l:0,rho:(_m=
partial.rho)!==null&&_m!==void 0?_m:0,distance:(_o=partial.distance)!==null&&_o!==void 0?_o:0,distanceMinutes:(_p=partial.distanceMinutes)!==null&&_p!==void 0?_p:
!1,speedRestriction:(_q=partial.speedRestriction)!==null&&_q!==void 0?_q:0,speedRestrictionDesc:(_r=partial.speedRestrictionDesc)!==null&&_r!==void 0?_r:SpeedRestrictionType.
Unused,altDesc:(_s=partial.altDesc)!==null&&_s!==void 0?_s:AltitudeRestrictionType.Unused,altitude1:(_t=partial.altitude1)!==null&&_t!==void 0?_t:0,altitude2:(_u=
partial.altitude2)!==null&&_u!==void 0?_u:0,course:(_v=partial.course)!==null&&_v!==void 0?_v:0,fixTypeFlags:(_w=partial.fixTypeFlags)!==null&&_w!==void 0?_w:0,
verticalAngle:(_x=partial.verticalAngle)!==null&&_x!==void 0?_x:0,rnp:(_y=partial.rnp)!==null&&_y!==void 0?_y:0,lat:partial.lat,lon:partial.lon}}static reconcileFlightPlanLegIcaoPropPair(leg2,icaoStructProp,icaoStringProp){
let isStructPropDefined=leg2[icaoStructProp]!==void 0,isStringPropDefined=leg2[icaoStringProp]!==void 0;if(isStructPropDefined&&!isStringPropDefined)leg2[icaoStringProp]=
ICAO.tryValueToStringV1(leg2[icaoStructProp]);else if(!isStructPropDefined&&isStringPropDefined)leg2[icaoStructProp]=ICAO.stringV1ToValue(leg2[icaoStringProp]);else if(isStructPropDefined&&
isStringPropDefined){let structString=ICAO.tryValueToStringV1(leg2[icaoStructProp]);structString!==leg2[icaoStringProp]&&(leg2[icaoStringProp]=structString)}}static createProcedureDetails(){
return{originRunway:void 0,departureFacilityIcaoStruct:void 0,departureFacilityIcao:void 0,departureIndex:-1,departureTransitionIndex:-1,departureRunwayIndex:-1,
arrivalFacilityIcaoStruct:void 0,arrivalFacilityIcao:void 0,arrivalIndex:-1,arrivalTransitionIndex:-1,arrivalRunwayTransitionIndex:-1,arrivalRunway:void 0,approachFacilityIcaoStruct:void 0,
approachFacilityIcao:void 0,approachIndex:-1,approachTransitionIndex:-1,destinationRunway:void 0}}},FlightPlanner=class _FlightPlanner{set activePlanIndex(planIndex){
this._activePlanIndex=planIndex}get activePlanIndex(){return this._activePlanIndex}constructor(id,bus,options){var _a;this.id=id,this.bus=bus,this.eventSuffix=this.
id===""?"":`_${this.id}`,this.eventSubscriber=this.bus.getSubscriber(),this.flightPlans=[],this.ignoreSync=!1,this._activePlanIndex=0,this.syncedBatchEntries=[],
this.flightPlanSynced=new SubEvent,this.calculator=options.calculator,this.getLegNameFunc=(_a=options==null?void 0:options.getLegName)!==null&&_a!==void 0?_a:_FlightPlanner.
buildDefaultLegName,this.publisher=bus.getPublisher();let subscriber=bus.getSubscriber();subscriber.on(`fplsync_fplRequest${this.eventSuffix}`).handle(data=>!this.
ignoreSync&&this.onFlightPlanRequest(data)),subscriber.on(`fplsync_fplResponse${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onFlightPlanResponse(data)),
subscriber.on(`fplsync_fplCreated${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onPlanCreated(data)),subscriber.on(`fplsync_fplDeleted${this.eventSuffix}`).
handle(data=>!this.ignoreSync&&this.onPlanDeleted(data)),subscriber.on(`fplsync_fplActiveLegChange${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onActiveLegChanged(
data)),subscriber.on(`fplsync_fplLegChange${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onLegChanged(data)),subscriber.on(`fplsync_fplSegmentChange${this.
eventSuffix}`).handle(data=>!this.ignoreSync&&this.onSegmentChanged(data)),subscriber.on(`fplsync_fplOriginDestChanged${this.eventSuffix}`).handle(data=>!this.ignoreSync&&
this.onOriginDestChanged(data)),subscriber.on(`fplsync_fplProcDetailsChanged${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onProcedureDetailsChanged(
data)),subscriber.on(`fplsync_fplIndexChanged${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onPlanIndexChanged(data)),subscriber.on(`fplsync_fplUserD\
ataSet${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onUserDataSet(data)),subscriber.on(`fplsync_fplUserDataDelete${this.eventSuffix}`).handle(data=>!this.
ignoreSync&&this.onUserDataDelete(data)),subscriber.on(`fplsync_fplLegUserDataSet${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onLegUserDataSet(data)),
subscriber.on(`fplsync_fplLegUserDataDelete${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onLegUserDataDelete(data)),subscriber.on(`fplsync_fplDirect\
ToDataChanged${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onDirectToDataChanged(data)),subscriber.on(`fplsync_fplCalculatePended${this.eventSuffix}`).
handle(data=>!this.ignoreSync&&this.onCalculatePended(data)),subscriber.on(`fplsync_fplCopied${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onPlanCopied(
data)),subscriber.on(`fplsync_fplBatchOpened${this.eventSuffix}`).handle(data=>!this.ignoreSync&&this.onBatchOpened(data)),subscriber.on(`fplsync_fplBatchClosed${this.
eventSuffix}`).handle(data=>!this.ignoreSync&&this.onBatchClosed(data))}getEventSubscriber(){return this.eventSubscriber}onEvent(baseTopic){return this.eventSubscriber.
on(`${baseTopic}${this.eventSuffix}`)}requestSync(){this.sendFlightPlanRequest()}onFlightPlanRequest(data){this.ignoreSync=!0,this.publisher.pub(`fplsync_fplRes\
ponse${this.eventSuffix}`,{uid:data.uid,flightPlans:this.flightPlans.map(plan=>{if(!plan)return null;let newPlan=Object.assign({},plan);return newPlan.calculator=
void 0,newPlan}),planIndex:this.activePlanIndex},!0,!1),this.ignoreSync=!1}sendFlightPlanRequest(){this.ignoreSync=!0,this.publisher.pub(`fplsync_fplRequest${this.
eventSuffix}`,{uid:this.lastRequestUid=Math.trunc(Math.random()*Number.MAX_SAFE_INTEGER)},!0,!1),this.ignoreSync=!1}onFlightPlanResponse(data){if(data.uid===this.
lastRequestUid){this.lastRequestUid=void 0;for(let i=0;i<data.flightPlans.length;i++){let flightPlan=data.flightPlans[i];if(flightPlan===null||flightPlan.segmentCount===
0)continue;let newPlan=new FlightPlan(i,this.calculator,this.getLegNameFunc);newPlan.copyFrom(flightPlan,!0),newPlan.events=this.buildPlanEventHandlers(i),this.
flightPlans[i]=newPlan,this.sendLocalEvent("fplLoaded",{planIndex:i}),newPlan.calculate(0)}this.flightPlans[data.planIndex]&&this.onPlanIndexChanged(data),this.
flightPlanSynced.notify(this,!0)}}hasFlightPlan(planIndex){return!!this.flightPlans[planIndex]}getFlightPlan(planIndex){let plan=this.flightPlans[planIndex];if(!plan)
throw new Error(`FlightPlanner: Flight plan does not exist at index ${planIndex}`);return plan}createFlightPlan(planIndex,notify=!0){if(this.flightPlans[planIndex])
return this.flightPlans[planIndex];let flightPlan=new FlightPlan(planIndex,this.calculator,this.getLegNameFunc);return flightPlan.events=this.buildPlanEventHandlers(
planIndex),this.flightPlans[planIndex]=flightPlan,notify&&this.sendPlanCreated(planIndex),flightPlan}onPlanCreated(data){this.createFlightPlan(data.planIndex,!1),
this.sendLocalEvent("fplCreated",data)}sendPlanCreated(planIndex){let data={planIndex};this.sendSyncEvent("fplsync_fplCreated",data),this.sendLocalEvent("fplCre\
ated",data)}deleteFlightPlan(planIndex,notify=!0){let flightPlan=this.flightPlans[planIndex];flightPlan&&(flightPlan.events={},this.flightPlans[planIndex]=void 0,
this.syncedBatchEntries[planIndex]=void 0,notify&&this.sendPlanDeleted(planIndex)),planIndex===this.flightPlans.length-1&&this.flightPlans.length--}onPlanDeleted(data){
this.deleteFlightPlan(data.planIndex,!1),this.sendLocalEvent("fplDeleted",data)}sendPlanDeleted(planIndex){let data={planIndex};this.sendSyncEvent("fplsync_fplD\
eleted",data),this.sendLocalEvent("fplDeleted",data)}buildPlanEventHandlers(planIndex){return{onLegChanged:this.sendLegChanged.bind(this,planIndex),onSegmentChanged:this.
sendSegmentChanged.bind(this,planIndex),onActiveLegChanged:this.sendActiveLegChange.bind(this,planIndex),onOriginDestChanged:this.sendOriginDestChanged.bind(this,
planIndex),onProcedureDetailsChanged:this.sendProcedureDetailsChanged.bind(this,planIndex),onUserDataSet:this.sendUserDataSet.bind(this,planIndex),onUserDataDelete:this.
sendUserDataDelete.bind(this,planIndex),onLegUserDataSet:this.sendLegUserDataSet.bind(this,planIndex),onLegUserDataDelete:this.sendLegUserDataDelete.bind(this,planIndex),
onDirectDataChanged:this.sendDirectToData.bind(this,planIndex),onCalculatePended:this.sendCalculatePended.bind(this,planIndex),onCalculated:this.sendCalculated.
bind(this,planIndex),onBatchOpened:this.sendBatchOpened.bind(this,planIndex),onBatchClosed:this.sendBatchClosed.bind(this,planIndex),onBatchAsyncClosed:this.sendBatchAsyncClosed.
bind(this,planIndex)}}hasActiveFlightPlan(){return this.hasFlightPlan(this.activePlanIndex)}getActiveFlightPlan(){return this.getFlightPlan(this.activePlanIndex)}copyFlightPlan(sourcePlanIndex,targetPlanIndex,copyCalcs=!1,notify=!0){
let sourcePlan=this.flightPlans[sourcePlanIndex];if(sourcePlan){if(this.flightPlans[targetPlanIndex])this.flightPlans[targetPlanIndex].copyFrom(sourcePlan,copyCalcs);else{
let newPlan=sourcePlan.copy(targetPlanIndex,copyCalcs);newPlan.events=this.buildPlanEventHandlers(targetPlanIndex),this.flightPlans[targetPlanIndex]=newPlan}notify&&
this.sendPlanCopied(sourcePlanIndex,targetPlanIndex,copyCalcs)}}onPlanCopied(data){this.copyFlightPlan(data.planIndex,data.targetPlanIndex,data.copyCalcs,!1),this.
sendLocalEvent("fplCopied",data)}sendPlanCopied(planIndex,targetPlanIndex,copyCalcs){var _a;let data={planIndex,targetPlanIndex,copyCalcs,batch:(_a=this.flightPlans[targetPlanIndex])===
null||_a===void 0?void 0:_a.getBatchStack()};this.sendSyncEvent("fplsync_fplCopied",data),this.sendLocalEvent("fplCopied",data)}onLegChanged(data){let plan=this.
getFlightPlan(data.planIndex),localLeg;switch(data.type){case LegEventType.Added:{if(!data.leg)return;localLeg=plan.addLeg(data.segmentIndex,data.leg.leg,data.legIndex,
data.leg.flags,!1);break}case LegEventType.Removed:{let leg2=plan.removeLeg(data.segmentIndex,data.legIndex,!1);if(!leg2)return;localLeg=leg2;break}case LegEventType.
Changed:{if(!data.leg)return;let leg2=plan.tryGetLeg(data.segmentIndex,data.legIndex);if(!leg2)return;localLeg=leg2;let verticalData=Object.assign({alongTrackOffset:void 0,
fpa:void 0},data.leg.verticalData);plan.setLegVerticalData(data.segmentIndex,data.legIndex,verticalData,!1);break}default:return}let localData={planIndex:data.planIndex,
type:data.type,segmentIndex:data.segmentIndex,legIndex:data.legIndex,leg:localLeg,batch:data.batch};this.sendLocalEvent("fplLegChange",localData)}sendLegChanged(planIndex,segmentIndex,index,type,leg2,batch){
let syncLeg;switch(type){case LegEventType.Added:case LegEventType.Changed:syncLeg={leg:leg2.leg,verticalData:leg2.verticalData,flags:leg2.flags};break}this.sendSyncEvent(
"fplsync_fplLegChange",{planIndex,segmentIndex,legIndex:index,type,leg:syncLeg,batch}),this.sendLocalEvent("fplLegChange",{planIndex,segmentIndex,legIndex:index,
type,leg:leg2,batch})}onSegmentChanged(data){let plan=this.flightPlans[data.planIndex];if(!plan)return;let localSegment=null;switch(data.type){case SegmentEventType.
Added:if(!data.segment)return;localSegment=plan.addSegment(data.segmentIndex,data.segment.segmentType,data.segment.airway,!1);break;case SegmentEventType.Inserted:
if(!data.segment)return;localSegment=plan.insertSegment(data.segmentIndex,data.segment.segmentType,data.segment.airway,!1);break;case SegmentEventType.Removed:if(localSegment=
plan.tryGetSegment(data.segmentIndex),!localSegment)return;plan.removeSegment(data.segmentIndex,!1);break;case SegmentEventType.Changed:if(!data.segment||(localSegment=
plan.tryGetSegment(data.segmentIndex),!localSegment))return;plan.setAirway(data.segmentIndex,data.segment.airway,!1);break;default:return}let localData={planIndex:data.
planIndex,type:data.type,segmentIndex:data.segmentIndex,segment:localSegment,batch:data.batch};this.sendLocalEvent("fplSegmentChange",localData)}sendSegmentChanged(planIndex,index,type,segment,batch){
this.sendSyncEvent("fplsync_fplSegmentChange",{planIndex,segmentIndex:index,type,segment:segment?{segmentType:segment.segmentType,airway:segment.airway}:void 0,
batch}),this.sendLocalEvent("fplSegmentChange",{planIndex,segmentIndex:index,type,segment,batch})}onActiveLegChanged(data){let plan=this.flightPlans[data.planIndex];
if(plan){switch(data.type){case ActiveLegType.Lateral:plan.setLateralLeg(data.index,!1);break;case ActiveLegType.Vertical:plan.setVerticalLeg(data.index,!1);break;case ActiveLegType.
Calculating:plan.setCalculatingLeg(data.index,!1);break}this.sendLocalEvent("fplActiveLegChange",data)}}sendActiveLegChange(planIndex,index,segmentIndex,legIndex,previousSegmentIndex,previousLegIndex,type,batch){
let data={planIndex,index,segmentIndex,legIndex,previousSegmentIndex,previousLegIndex,type,batch};this.sendSyncEvent("fplsync_fplActiveLegChange",data),this.sendLocalEvent(
"fplActiveLegChange",data)}onOriginDestChanged(data){let plan=this.flightPlans[data.planIndex];if(plan){switch(data.type){case OriginDestChangeType.OriginAdded:
data.airport&&plan.setOriginAirport(data.airport,!1);break;case OriginDestChangeType.OriginRemoved:plan.removeOriginAirport(!1);break;case OriginDestChangeType.
DestinationAdded:data.airport&&plan.setDestinationAirport(data.airport,!1);break;case OriginDestChangeType.DestinationRemoved:plan.removeDestinationAirport(!1);
break}this.sendLocalEvent("fplOriginDestChanged",data)}}sendOriginDestChanged(planIndex,type,airportIcao,batch){let data={planIndex,type,airportIcao,airport:airportIcao?
ICAO.valueToStringV1(airportIcao):void 0,batch};this.sendSyncEvent("fplsync_fplOriginDestChanged",data),this.sendLocalEvent("fplOriginDestChanged",data)}onProcedureDetailsChanged(data){
let plan=this.flightPlans[data.planIndex];plan&&(plan.setProcedureDetails(Object.assign(FlightPlan.createProcedureDetails(),data.details),!1),this.sendLocalEvent(
"fplProcDetailsChanged",data))}sendProcedureDetailsChanged(planIndex,details,batch){let data={planIndex,details,batch};this.sendSyncEvent("fplsync_fplProcDetail\
sChanged",data),this.sendLocalEvent("fplProcDetailsChanged",data)}onPlanIndexChanged(data){this.activePlanIndex=data.planIndex,this.sendLocalEvent("fplIndexChan\
ged",data)}sendPlanIndexChanged(planIndex){let data={planIndex};this.sendSyncEvent("fplsync_fplIndexChanged",data),this.sendLocalEvent("fplIndexChanged",data)}onUserDataSet(data){
let plan=this.flightPlans[data.planIndex];plan&&(plan.setUserData(data.key,data.data,!1),this.sendLocalEvent("fplUserDataSet",data))}onUserDataDelete(data){let plan=this.
flightPlans[data.planIndex];plan&&(plan.deleteUserData(data.key,!1),this.sendLocalEvent("fplUserDataDelete",data))}sendUserDataSet(planIndex,key,userData,batch){
let data={planIndex,key,data:userData,batch};this.sendSyncEvent("fplsync_fplUserDataSet",data),this.sendLocalEvent("fplUserDataSet",data)}sendUserDataDelete(planIndex,key,batch){
let data={planIndex,key,batch};this.sendSyncEvent("fplsync_fplUserDataDelete",data),this.sendLocalEvent("fplUserDataDelete",data)}onLegUserDataSet(data){let plan=this.
flightPlans[data.planIndex];if(!plan)return;let localLeg=plan.tryGetLeg(data.segmentIndex,data.segmentIndex);if(!localLeg)return;plan.setLegUserData(data.segmentIndex,
data.legIndex,data.key,data.data,!1);let localData={planIndex:data.planIndex,segmentIndex:data.segmentIndex,legIndex:data.legIndex,leg:localLeg,key:data.key,data:data.
data,batch:data.batch};this.sendLocalEvent("fplLegUserDataSet",localData)}onLegUserDataDelete(data){let plan=this.flightPlans[data.planIndex];if(!plan)return;let localLeg=plan.
tryGetLeg(data.segmentIndex,data.segmentIndex);if(!localLeg)return;plan.deleteLegUserData(data.segmentIndex,data.legIndex,data.key,!1);let localData={planIndex:data.
planIndex,segmentIndex:data.segmentIndex,legIndex:data.legIndex,leg:localLeg,key:data.key,batch:data.batch};this.sendLocalEvent("fplLegUserDataDelete",localData)}sendLegUserDataSet(planIndex,segmentIndex,segmentLegIndex,leg2,key,userData,batch){
this.sendSyncEvent("fplsync_fplLegUserDataSet",{planIndex,segmentIndex,legIndex:segmentLegIndex,key,data:userData,batch}),this.sendLocalEvent("fplLegUserDataSet",
{planIndex,segmentIndex,legIndex:segmentLegIndex,leg:leg2,key,data:userData,batch})}sendLegUserDataDelete(planIndex,segmentIndex,segmentLegIndex,leg2,key,batch){
this.sendSyncEvent("fplsync_fplLegUserDataDelete",{planIndex,segmentIndex,legIndex:segmentLegIndex,key,batch}),this.sendLocalEvent("fplLegUserDataDelete",{planIndex,
segmentIndex,legIndex:segmentLegIndex,leg:leg2,key,batch})}onDirectToDataChanged(data){let plan=this.flightPlans[data.planIndex];plan&&(plan.setDirectToData(data.
directToData.segmentIndex,data.directToData.segmentLegIndex,!1),this.sendLocalEvent("fplDirectToDataChanged",data))}sendDirectToData(planIndex,directToData,batch){
let data={planIndex,directToData,batch};this.sendSyncEvent("fplsync_fplDirectToDataChanged",data),this.sendLocalEvent("fplDirectToDataChanged",data)}async onCalculatePended(data){
let plan=this.flightPlans[data.planIndex];if(!plan)return;let syncedBatchEntries=this.syncedBatchEntries[data.planIndex];if(syncedBatchEntries&&data.batch)for(let i=data.
batch.length-1;i>=0;i--){let batch=data.batch[i],entry=syncedBatchEntries.get(batch.uuid);entry&&entry.pendingCalculateCount++}if(this.sendLocalEvent("fplCalcul\
atePended",data),await plan.calculate(data.index,!1),this.flightPlans[data.planIndex]===plan&&(this.sendLocalEvent("fplCalculated",data),syncedBatchEntries&&data.
batch))for(let i=data.batch.length-1;i>=0;i--){let batch=data.batch[i],entry=syncedBatchEntries.get(batch.uuid);entry&&(entry.pendingCalculateCount--,entry.isClosed&&
entry.pendingCalculateCount===0&&(this.sendLocalEvent("fplBatchAsyncClosed",entry.eventData),syncedBatchEntries.delete(batch.uuid)))}}sendCalculatePended(planIndex,index,batch){
let data={planIndex,index,batch};this.sendSyncEvent("fplsync_fplCalculatePended",data),this.sendLocalEvent("fplCalculatePended",data)}sendCalculated(planIndex,index,batch){
let data={planIndex,index,batch};this.sendSyncEvent("fplsync_fplCalculated",data),this.sendLocalEvent("fplCalculated",data)}onBatchOpened(data){var _a,_b,_c;if(!this.
flightPlans[data.planIndex])return;let localData={planIndex:data.planIndex,isSynced:!0,batch:data.batch};((_a=(_b=this.syncedBatchEntries)[_c=data.planIndex])!==
null&&_a!==void 0?_a:_b[_c]=new Map).set(data.batch.uuid,{batch:data.batch,isClosed:!1,pendingCalculateCount:0,eventData:localData}),this.sendLocalEvent("fplBat\
chOpened",localData)}sendBatchOpened(planIndex,batch){let data={planIndex,isSynced:!1,batch};this.sendSyncEvent("fplsync_fplBatchOpened",data),this.sendLocalEvent(
"fplBatchOpened",data)}onBatchClosed(data){if(!this.flightPlans[data.planIndex])return;let entries2=this.syncedBatchEntries[data.planIndex],entry=entries2==null?
void 0:entries2.get(data.batch.uuid);entry&&(entry.isClosed=!0,this.sendLocalEvent("fplBatchClosed",entry.eventData),entry.pendingCalculateCount===0&&(this.sendLocalEvent(
"fplBatchAsyncClosed",entry.eventData),entries2.delete(data.batch.uuid)))}sendBatchClosed(planIndex,batch){let data={planIndex,isSynced:!1,batch};this.sendSyncEvent(
"fplsync_fplBatchClosed",data),this.sendLocalEvent("fplBatchClosed",data)}sendBatchAsyncClosed(planIndex,batch){let data={planIndex,isSynced:!1,batch};this.sendLocalEvent(
"fplBatchAsyncClosed",data)}setActivePlanIndex(planIndex){this.hasFlightPlan(planIndex)&&(this.activePlanIndex=planIndex,this.sendPlanIndexChanged(planIndex))}sendLocalEvent(topic,data){
this.publisher.pub(`${topic}${this.eventSuffix}`,data,!1,!1)}sendSyncEvent(topic,data){this.ignoreSync=!0,this.publisher.pub(`${topic}${this.eventSuffix}`,data,
!0,!1),this.ignoreSync=!1}static getPlanner(arg1,arg2,arg3){let id,bus,options;typeof arg1=="string"?(id=arg1,bus=arg2,options=arg3):(id="",bus=arg1,options={calculator:arg2,
getLegName:arg3});let instance=_FlightPlanner.instances.get(id);return instance||(instance=new _FlightPlanner(id,bus,options),_FlightPlanner.instances.set(id,instance)),
instance}static buildDefaultLegName(leg2){let legDistanceNM;switch(leg2.type){case LegType.CA:case LegType.FA:case LegType.VA:return`${UnitType.METER.convertTo(
leg2.altitude1,UnitType.FOOT).toFixed(0)}FT`;case LegType.FM:case LegType.VM:return"MANSEQ";case LegType.FC:return legDistanceNM=Math.round(UnitType.METER.convertTo(
leg2.distance,UnitType.NMILE)),`D${leg2.course.toFixed(0).padStart(3,"0")}${String.fromCharCode(64+Utils.Clamp(legDistanceNM,1,26))}`;case LegType.CD:case LegType.
FD:case LegType.VD:return legDistanceNM=UnitType.METER.convertTo(leg2.distance,UnitType.NMILE),`${ICAO.getIdent(leg2.originIcao)}${legDistanceNM.toFixed(1)}`;case LegType.
CR:case LegType.VR:return`${ICAO.getIdent(leg2.originIcao)}${leg2.theta.toFixed(0)}`;case LegType.CI:case LegType.VI:return"INTRCPT";case LegType.PI:return"PROC\
. TURN";case LegType.HA:case LegType.HM:case LegType.HF:return"HOLD";default:return ICAO.getIdent(leg2.fixIcao)}}};FlightPlanner.instances=new Map;var RunwaySurfaceCategory;
(function(RunwaySurfaceCategory2){RunwaySurfaceCategory2[RunwaySurfaceCategory2.Unknown=1]="Unknown",RunwaySurfaceCategory2[RunwaySurfaceCategory2.Hard=2]="Hard",
RunwaySurfaceCategory2[RunwaySurfaceCategory2.Soft=4]="Soft",RunwaySurfaceCategory2[RunwaySurfaceCategory2.Water=8]="Water"})(RunwaySurfaceCategory||(RunwaySurfaceCategory=
{}));var RunwayUtils=class _RunwayUtils{static emptyIdentifier(){return{__Type:"JS_RunwayIdentifier",number:"",designator:""}}static toEmptyIdentifier(ident){return ident.
number="",ident.designator="",ident}static getIdentifierFromOneWayRunway(runway,out=_RunwayUtils.emptyIdentifier()){return out.number=_RunwayUtils.getNumberString(
runway.direction),out.designator=_RunwayUtils.getDesignatorLetter(runway.runwayDesignator),out}static getNumberString(runwayNumber){var _a;return(_a=_RunwayUtils.
RUNWAY_NUMBER_STRINGS[runwayNumber])!==null&&_a!==void 0?_a:""}static getDesignatorLetter(designator,lowerCase=!1){let letter2=_RunwayUtils.RUNWAY_DESIGNATOR_LETTERS[designator];
return lowerCase?letter2.toLowerCase():letter2}static createEmptyOneWayRunway(){return{parentRunwayIndex:-1,designation:"",direction:36,runwayDesignator:RunwayDesignator.
RUNWAY_DESIGNATOR_NONE,course:0,elevation:0,elevationEnd:0,gradient:0,latitude:0,longitude:0,length:0,width:0,startThresholdLength:0,endThresholdLength:0,surface:RunwaySurfaceType.
Concrete,lighting:RunwayLightingType.Unknown}}static getOneWayRunwaysFromAirport(airport){let runways=[];return airport.runways.map((r,i)=>_RunwayUtils.getOneWayRunways(
r,i)).forEach(d=>{runways.push(d[0]),runways.push(d[1])}),runways.sort(_RunwayUtils.sortRunways),runways}static getOneWayRunways(runway,index){let splitRunways=[],
designations=runway.designation.split("-");for(let i=0;i<designations.length;i++){let runwayNumber=parseInt(designations[i]),designator=RunwayDesignator.RUNWAY_DESIGNATOR_NONE,
course2=0,thresholdDistanceFromCenter=0,thresholdElevation=0,endThresholdElevation=0,ilsFrequency,startThresholdLength=0,endThresholdLength=0;i===0?(designator=
runway.designatorCharPrimary,course2=runway.direction,thresholdDistanceFromCenter=runway.length/2-runway.primaryThresholdLength,thresholdElevation=runway.primaryElevation,
endThresholdElevation=runway.secondaryElevation,ilsFrequency=runway.primaryILSFrequency.freqMHz===0?void 0:runway.primaryILSFrequency,startThresholdLength=runway.
primaryThresholdLength,endThresholdLength=runway.secondaryThresholdLength):i===1&&(designator=runway.designatorCharSecondary,course2=NavMath.normalizeHeading(runway.
direction+180),thresholdDistanceFromCenter=runway.length/2-runway.secondaryThresholdLength,thresholdElevation=runway.secondaryElevation,endThresholdElevation=runway.
primaryElevation,ilsFrequency=runway.secondaryILSFrequency.freqMHz===0?void 0:runway.secondaryILSFrequency,startThresholdLength=runway.secondaryThresholdLength,
endThresholdLength=runway.primaryThresholdLength);let designation=_RunwayUtils.getRunwayNameString(runwayNumber,designator),coordinates=_RunwayUtils.tempGeoPoint.
set(runway.latitude,runway.longitude).offset(course2-180,UnitType.METER.convertTo(thresholdDistanceFromCenter,UnitType.GA_RADIAN));splitRunways.push({parentRunwayIndex:index,
designation,direction:runwayNumber,runwayDesignator:designator,course:course2,elevation:thresholdElevation,elevationEnd:endThresholdElevation,gradient:(endThresholdElevation-
thresholdElevation)/(runway.length-startThresholdLength-endThresholdLength)*100,latitude:coordinates.lat,longitude:coordinates.lon,ilsFrequency,length:runway.length,
width:runway.width,startThresholdLength,endThresholdLength,surface:runway.surface,lighting:runway.lighting})}return splitRunways}static getRunwayPairNameString(runway,padded=!0){
let pad=padded?2:0,dashIndex=runway.designation.search("-"),primary=`${(dashIndex<0?runway.designation:runway.designation.substring(0,dashIndex)).padStart(pad,"\
0")}${_RunwayUtils.getDesignatorLetter(runway.designatorCharPrimary)}`,secondary=dashIndex<0?"":`-${runway.designation.substring(dashIndex+1).padStart(pad,"0")}${_RunwayUtils.
getDesignatorLetter(runway.designatorCharSecondary)}`;return primary+secondary}static getRunwayNameString(runwayNumber,designator,padded=!0,prefix=""){let numberText=`${runwayNumber}`;
return padded&&(numberText=numberText.padStart(2,"0")),prefix+numberText+_RunwayUtils.getDesignatorLetter(designator)}static getRunwayNumberPrimary(runway){let dashIndex=runway.
designation.search("-");return dashIndex<0?parseInt(runway.designation):parseInt(runway.designation.substring(0,dashIndex))}static getRunwayNumberSecondary(runway){
let dashIndex=runway.designation.search("-");if(!(dashIndex<0))return parseInt(runway.designation.substring(dashIndex+1))}static matchOneWayRunway(airport,runwayNumber,runwayDesignator){
let length=airport.runways.length;for(let r=0;r<length;r++){let runway=airport.runways[r],designation=runway.designation,primaryRunwayNumber=parseInt(designation.
split("-")[0]),secondaryRunwayNumber=parseInt(designation.split("-")[1]);if(primaryRunwayNumber===runwayNumber&&runway.designatorCharPrimary===runwayDesignator)
return _RunwayUtils.getOneWayRunways(runway,r)[0];if(secondaryRunwayNumber===runwayNumber&&runway.designatorCharSecondary===runwayDesignator)return _RunwayUtils.
getOneWayRunways(runway,r)[1]}}static matchOneWayRunwayFromDesignation(airport,designation){let length=airport.runways.length;for(let i=0;i<length;i++){let match=_RunwayUtils.
getOneWayRunways(airport.runways[i],i).find(r=>r.designation===designation);if(match)return match}}static matchOneWayRunwayFromIdent(airport,ident){return _RunwayUtils.
matchOneWayRunwayFromDesignation(airport,ident.substr(2).trim())}static getProceduresForRunway(procedures,runway){let oneways=new Array,designations=runway.designation.
split("-");for(let i=0;i<designations.length;i++){let runwayNumber=parseInt(designations[i]),runwayName2;i===0?runwayName2=_RunwayUtils.getRunwayNameString(runwayNumber,
runway.designatorCharPrimary,!1,""):runwayName2=_RunwayUtils.getRunwayNameString(runwayNumber,runway.designatorCharSecondary,!1,""),oneways.push(runwayName2)}let found=new Array;
for(let _i_1=0;_i_1<procedures.length;++_i_1){let procedure=procedures[_i_1];(oneways.includes(procedure.runway.trim())||procedure.runwayNumber===0)&&found.push(
procedure)}return found}static getLocFrequency(airport,arg1,arg2){let runway;if(typeof arg1=="string"){let matchedRunway=_RunwayUtils.matchOneWayRunwayFromDesignation(
airport,arg1);if(!matchedRunway)return;runway=matchedRunway}else if(typeof arg1=="number"){let matchedRunway=_RunwayUtils.matchOneWayRunway(airport,arg1,arg2);if(!matchedRunway)
return;runway=matchedRunway}else runway=arg1;let runwayDesignation=runway.designation;if(runway.ilsFrequency)return runway.ilsFrequency;for(let i=0;i<airport.frequencies.
length;i++)if(airport.frequencies[i].name.search(runwayDesignation.replace(/^0/,""))>-1)return airport.frequencies[i]}static getBcFrequency(airport,runwayNumber,runwayDesignator){
let matchedRunway=_RunwayUtils.getOppositeOneWayRunway(airport,runwayNumber,runwayDesignator);if(matchedRunway)return _RunwayUtils.getLocFrequency(airport,matchedRunway)}static getOppositeOneWayRunway(airport,runwayNumber,runwayDesignator){
let oppositeRunwayNumber=Math.round(NavMath.normalizeHeading(10*(runwayNumber+18))/10),oppositeRunwayDesignator=RunwayDesignator.RUNWAY_DESIGNATOR_NONE;switch(runwayDesignator){case RunwayDesignator.
RUNWAY_DESIGNATOR_LEFT:oppositeRunwayDesignator=RunwayDesignator.RUNWAY_DESIGNATOR_RIGHT;break;case RunwayDesignator.RUNWAY_DESIGNATOR_RIGHT:oppositeRunwayDesignator=
RunwayDesignator.RUNWAY_DESIGNATOR_LEFT;break;default:oppositeRunwayDesignator=runwayDesignator;break}return _RunwayUtils.matchOneWayRunway(airport,oppositeRunwayNumber,
oppositeRunwayDesignator)}static sortRunways(r1,r2){if(r1.direction===r2.direction){let v1=0;r1.designation.indexOf("L")!=-1?v1=1:r1.designation.indexOf("C")!=-1?
v1=2:r1.designation.indexOf("R")!=-1&&(v1=3);let v2=0;return r2.designation.indexOf("L")!=-1?v2=1:r2.designation.indexOf("C")!=-1?v2=2:r2.designation.indexOf("R")!=
-1&&(v2=3),v1-v2}return r1.direction-r2.direction}static getRunwayFacilityIcaoValue(airport,runway){let airportIcao=airport.__Type==="JS_ICAO"?airport:airport.icaoStruct;
return ICAO.value(IcaoType.Runway,"",airportIcao.ident,`RW${runway.designation}`)}static getRunwayFacilityIcao(airport,runway){return`R  ${(typeof airport=="str\
ing"?airport:airport.icao).substring(7,11)}RW${runway.designation.padEnd(3," ")}`}static createRunwayFacility(airport,runway){let icaoStruct=_RunwayUtils.getRunwayFacilityIcaoValue(
airport,runway);return{icao:ICAO.tryValueToStringV1(icaoStruct),icaoStruct,name:`Runway ${runway.designation}`,region:airport.region,city:airport.city,lat:runway.
latitude,lon:runway.longitude,runway}}static getRunwayCode(number3){let n=Math.round(number3);return String.fromCharCode(48+n+(n>9?7:0))}static getSurfaceCategory(runway){
let surface=typeof runway=="object"?runway.surface:runway;return this.SURFACES_HARD.includes(surface)?RunwaySurfaceCategory.Hard:this.SURFACES_SOFT.includes(surface)?
RunwaySurfaceCategory.Soft:this.SURFACES_WATER.includes(surface)?RunwaySurfaceCategory.Water:RunwaySurfaceCategory.Unknown}};RunwayUtils.RUNWAY_NUMBER_STRINGS=[
"",...ArrayUtils.create(36,index=>`${index+1}`.padStart(2,"0")),"N","NE","E","SE","S","SW","W","NW"];RunwayUtils.RUNWAY_DESIGNATOR_LETTERS={[RunwayDesignator.RUNWAY_DESIGNATOR_NONE]:"",
[RunwayDesignator.RUNWAY_DESIGNATOR_LEFT]:"L",[RunwayDesignator.RUNWAY_DESIGNATOR_RIGHT]:"R",[RunwayDesignator.RUNWAY_DESIGNATOR_CENTER]:"C",[RunwayDesignator.RUNWAY_DESIGNATOR_WATER]:"\
W",[RunwayDesignator.RUNWAY_DESIGNATOR_A]:"A",[RunwayDesignator.RUNWAY_DESIGNATOR_B]:"B"};RunwayUtils.SURFACES_HARD=[RunwaySurfaceType.Asphalt,RunwaySurfaceType.
Bituminous,RunwaySurfaceType.Brick,RunwaySurfaceType.Concrete,RunwaySurfaceType.Ice,RunwaySurfaceType.Macadam,RunwaySurfaceType.Paint,RunwaySurfaceType.Planks,RunwaySurfaceType.
SteelMats,RunwaySurfaceType.Tarmac,RunwaySurfaceType.Urban];RunwayUtils.SURFACES_SOFT=[RunwaySurfaceType.Coral,RunwaySurfaceType.Dirt,RunwaySurfaceType.Forest,RunwaySurfaceType.
Grass,RunwaySurfaceType.GrassBumpy,RunwaySurfaceType.Gravel,RunwaySurfaceType.HardTurf,RunwaySurfaceType.LongGrass,RunwaySurfaceType.OilTreated,RunwaySurfaceType.
Sand,RunwaySurfaceType.Shale,RunwaySurfaceType.ShortGrass,RunwaySurfaceType.Snow,RunwaySurfaceType.WrightFlyerTrack];RunwayUtils.SURFACES_WATER=[RunwaySurfaceType.
WaterFSX,RunwaySurfaceType.Lake,RunwaySurfaceType.Ocean,RunwaySurfaceType.Pond,RunwaySurfaceType.River,RunwaySurfaceType.WasteWater,RunwaySurfaceType.Water];RunwayUtils.
tempGeoPoint=new GeoPoint(0,0);var AiracUtils=class _AiracUtils{static parseFacilitiesCycle(facilitiesDateRange,out){let match=facilitiesDateRange.match(_AiracUtils.
MSFS_DATE_RANGE_REGEX);if(match===null){console.warn("AiracUtils: Failed to parse facilitiesDateRange",facilitiesDateRange);return}let effMonth=match[1],effDay=match[2],
expMonth=match[3],expDay=match[4],expYear=match[5],effDate=new Date(`${effMonth}-${effDay}-${expYear} UTC`),expDate=new Date(`${expMonth}-${expDay}-${expYear} U\
TC`);effDate.getTime()>expDate.getTime()&&effDate.setUTCFullYear(effDate.getUTCFullYear()-1);let effectiveTimestamp=effDate.getTime(),result2=out!==void 0?out:{};
return _AiracUtils.fillCycleFromEffectiveTimestamp(effectiveTimestamp,result2)}static getOffsetCycle(baseCycle,offset,out){let effectiveTimestamp=baseCycle.effectiveTimestamp+
offset*_AiracUtils.CYCLE_DURATION,result2=out!==void 0?out:{};return _AiracUtils.fillCycleFromEffectiveTimestamp(effectiveTimestamp,result2)}static getCycleNumber(effectiveTimestamp){
_AiracUtils.dateCache.setTime(effectiveTimestamp);let january1=Date.UTC(_AiracUtils.dateCache.getUTCFullYear(),0,1),january1Delta=effectiveTimestamp-january1;return Math.
trunc(january1Delta/_AiracUtils.CYCLE_DURATION)+1}static getCurrentCycle(date,out){let datumDelta=date.getTime()-_AiracUtils.DATUM_CYCLE_TIMESTAMP,offset=Math.floor(
datumDelta/_AiracUtils.CYCLE_DURATION),effectiveTimestamp=_AiracUtils.DATUM_CYCLE_TIMESTAMP+offset*_AiracUtils.CYCLE_DURATION,result2=out!==void 0?out:{};return _AiracUtils.
fillCycleFromEffectiveTimestamp(effectiveTimestamp,result2)}static fillCycleFromEffectiveTimestamp(effectiveTimestamp,out){return _AiracUtils.dateCache.setTime(
effectiveTimestamp),out.effectiveTimestamp=effectiveTimestamp,out.expirationTimestamp=effectiveTimestamp+_AiracUtils.CYCLE_DURATION,out.cycle=_AiracUtils.getCycleNumber(
effectiveTimestamp),out.cycleString=out.cycle.toString().padStart(2,"0"),out.ident=`${(_AiracUtils.dateCache.getUTCFullYear()%100).toString().padStart(2,"0")}${out.
cycleString}`,out}};AiracUtils.dateCache=new Date;AiracUtils.CYCLE_DURATION=864e5*28;AiracUtils.MSFS_DATE_RANGE_REGEX=/([A-Z]{3})(\d\d?)([A-Z]{3})(\d\d?)\/(\d\d)/;
AiracUtils.DATUM_CYCLE_TIMESTAMP=Date.UTC(2024,0,25);var BinaryHeap=class _BinaryHeap{get size(){return this.tree.length}constructor(comparator){this.comparator=
comparator,this.tree=[]}findMin(){return this.tree[0]}removeMin(){if(this.tree.length===0)return;let min=this.tree[0];return this.swap(0,this.tree.length-1),this.
tree.length--,this.heapifyDown(0),min}insert(element){return this.tree.push(element),this.heapifyUp(this.tree.length-1),this}insertAndRemoveMin(element){return this.
tree.length===0||this.comparator(element,this.tree[0])<=0?element:this.removeMinAndInsert(element)}removeMinAndInsert(element){let min=this.tree[0];return this.
tree[0]=element,this.heapifyDown(0),min}clear(){return this.tree.length=0,this}heapifyUp(index){let parent=_BinaryHeap.parent(index);for(;parent>=0&&this.comparator(
this.tree[index],this.tree[parent])<0;)this.swap(parent,index),index=parent,parent=_BinaryHeap.parent(index)}heapifyDown(index){let len=this.tree.length;for(;index<
len;){let left=_BinaryHeap.left(index),right=_BinaryHeap.right(index),needSwapFlags=0;if(left<len&&this.comparator(this.tree[index],this.tree[left])>0&&(needSwapFlags|=
1),right<len&&this.comparator(this.tree[index],this.tree[right])>0&&(needSwapFlags|=2),needSwapFlags===3&&(needSwapFlags=this.comparator(this.tree[left],this.tree[right])<=
0?1:2),needSwapFlags===0)break;let swapChild=needSwapFlags===1?left:right;this.swap(index,swapChild),index=swapChild}}swap(index1,index2){let old1=this.tree[index1];
this.tree[index1]=this.tree[index2],this.tree[index2]=old1}static parent(index){return index-1>>1}static left(index){return index*2+1}static right(index){return index*
2+2}},KdTree=class _KdTree{get size(){return this.elements.length}constructor(dimensionCount,keyFunc){if(this.keyFunc=keyFunc,this.elements=[],this.keys=[],this.
nodes=[],this.minDepth=-1,this.maxDepth=-1,this.dimensionCount=Math.trunc(dimensionCount),this.dimensionCount<2)throw new Error(`KdTree: cannot create a tree wi\
th ${this.dimensionCount} dimensions.`);this.indexArrays=Array.from({length:this.dimensionCount+1},()=>[]),this.indexSortFuncs=Array.from({length:this.dimensionCount},
(v,index)=>(a,b)=>{let aKey=this.keys[a],bKey=this.keys[b];for(let i=0;i<this.dimensionCount;i++){let dimension=(i+index)%this.dimensionCount;if(aKey[dimension]<
bKey[dimension])return-1;if(aKey[dimension]>bKey[dimension])return 1}return 0}),this.keyCache=[new Float64Array(this.dimensionCount)]}searchKey(key,radius,arg3,out,filter){
if(typeof arg3=="number")return this.doResultsSearch(void 0,key,radius,arg3,out,filter);this.doVisitorSearch(void 0,key,radius,arg3)}search(element,radius,arg3,out,filter){
let key=this.keyFunc(element,this.keyCache[0]);if(typeof arg3=="number")return this.doResultsSearch(element,key,radius,arg3,out,filter);this.doVisitorSearch(element,
key,radius,arg3)}doVisitorSearch(element,key,radius,visitor){let resultHandler=(elementIndex,elementInner,keyInner,distance,queryKey,queryElement)=>visitor(elementInner,
keyInner,distance,queryKey,queryElement),traversalHandler=(offsetFromPivot,searchRadius,child)=>searchRadius+offsetFromPivot*child>=0;this.searchTree(element,key,
radius,0,0,resultHandler,traversalHandler)}doResultsSearch(element,key,radius,maxResultCount,out,filter){if(maxResultCount<=0)return out.length=0,out;let heap=new BinaryHeap(
(a,b)=>_KdTree.distance(key,this.keys[b],this.dimensionCount)-_KdTree.distance(key,this.keys[a],this.dimensionCount)),resultHandler=(elementIndex,elementInner,keyInner,distance,queryKey,queryElement)=>((!filter||
filter(elementInner,keyInner,distance,queryKey,queryElement))&&(heap.size===maxResultCount?heap.insertAndRemoveMin(elementIndex):heap.insert(elementIndex)),!0),
traversalHandler=(offsetFromPivot,searchRadius,child)=>{let maxDist=searchRadius;return heap.size===maxResultCount&&(maxDist=Math.min(maxDist,_KdTree.distance(key,
this.keys[heap.findMin()],this.dimensionCount))),maxDist+offsetFromPivot*child>=0};this.searchTree(element,key,radius,0,0,resultHandler,traversalHandler),out.length=
heap.size;for(let i=out.length-1;i>=0;i--)out[i]=this.elements[heap.removeMin()];return out}searchTree(element,key,radius,nodeIndex,pivotDimension,resultHandler,traversalHandler){
let elementIndex=this.nodes[nodeIndex];if(elementIndex===void 0)return!0;let nodeKey=this.keys[elementIndex],distanceFromNode=_KdTree.distance(key,nodeKey,this.
dimensionCount);if(distanceFromNode<=radius&&!resultHandler(elementIndex,this.elements[elementIndex],nodeKey,distanceFromNode,key,element))return!1;let offsetFromPivot=key[pivotDimension]-
nodeKey[pivotDimension],nextPivotDimension=(pivotDimension+1)%this.dimensionCount,lesserNodeIndex=_KdTree.lesser(nodeIndex),greaterNodeIndex=_KdTree.greater(nodeIndex);
return!(this.nodes[lesserNodeIndex]!==void 0&&traversalHandler(offsetFromPivot,radius,-1)&&!this.searchTree(element,key,radius,lesserNodeIndex,nextPivotDimension,
resultHandler,traversalHandler)||this.nodes[greaterNodeIndex]!==void 0&&traversalHandler(offsetFromPivot,radius,1)&&!this.searchTree(element,key,radius,greaterNodeIndex,
nextPivotDimension,resultHandler,traversalHandler))}insert(element){let insertDepth=this.insertElementInTree(element)+1;this.maxDepth=Math.max(this.maxDepth,insertDepth),
insertDepth===this.minDepth+1&&(this.minDepth=_KdTree.depth(this.nodes.indexOf(void 0,_KdTree.leastIndexAtDepth(Math.max(0,this.minDepth))))),this.maxDepth+1>(this.
minDepth+1)*2&&this.rebuild()}insertAll(elements){for(let element of elements){this.elements.push(element),this.keys.push(this.keyFunc(element,new Float64Array(
this.dimensionCount)));let insertedIndex=this.elements.length-1;for(let i=0;i<this.dimensionCount;i++)this.indexArrays[i].push(insertedIndex)}this.rebuild()}insertElementInTree(element){
let key=this.keyFunc(element,new Float64Array(this.dimensionCount)),index=0,depth=0,elementIndex;for(;(elementIndex=this.nodes[index])!==void 0;){let pivotDimension=depth%
this.dimensionCount;key[pivotDimension]<=this.keys[elementIndex][pivotDimension]?index=_KdTree.lesser(index):index=_KdTree.greater(index),depth++}this.elements.
push(element),this.keys.push(key);let insertedIndex=this.elements.length-1;this.nodes[index]=insertedIndex;for(let i=0;i<this.dimensionCount;i++)this.indexArrays[i].
push(insertedIndex);return depth}remove(element){return this.removeElementFromArrays(element)?(this.resetIndexArrays(),this.rebuild(),!0):!1}removeAll(elements){
let removed=!1;for(let element of elements)removed=this.removeElementFromArrays(element)||removed;return removed&&(this.resetIndexArrays(),this.rebuild()),removed}removeElementFromArrays(element){
let index=this.elements.indexOf(element);if(index<0)return!1;let lastIndex=this.elements.length-1;return this.elements[index]=this.elements[lastIndex],this.keys[index]=
this.keys[lastIndex],this.elements.length--,this.keys.length--,!0}resetIndexArrays(){for(let i=0;i<this.dimensionCount;i++){let array=this.indexArrays[i];array.
length=this.elements.length;for(let j=0;j<array.length;j++)array[j]=j}}removeAndInsert(toRemove,toInsert){let removed=!1;for(let element of toRemove)removed=this.
removeElementFromArrays(element)||removed;removed&&this.resetIndexArrays(),this.insertAll(toInsert)}rebuild(){if(this.nodes.length=0,this.size===0)return;for(let i=0;i<
this.dimensionCount;i++)this.indexArrays[i].sort(this.indexSortFuncs[i]);this.buildSubTree(0,0,0,this.indexArrays[0].length);let log=Math.log2(this.elements.length+
1);this.minDepth=Math.floor(log)-1,this.maxDepth=Math.ceil(log)-1}buildSubTree(nodeIndex,pivotDimension,start,end){let tempArray=this.indexArrays[this.dimensionCount],
sortedArray=this.indexArrays[0],medianIndex=Math.trunc((start+end)/2),medianKeyIndex=sortedArray[medianIndex];if(this.nodes[nodeIndex]=medianKeyIndex,end-start===
1)return;if(end-start<=3){let lesserIndex=medianIndex-1,greaterIndex=medianIndex+1;lesserIndex>=start&&(this.nodes[_KdTree.lesser(nodeIndex)]=sortedArray[lesserIndex]),
greaterIndex<end&&(this.nodes[_KdTree.greater(nodeIndex)]=sortedArray[greaterIndex]);return}for(let i=start;i<end;i++)tempArray[i]=sortedArray[i];for(let i=1;i<
this.dimensionCount;i++){let targetArray=this.indexArrays[i-1],toPartitionArray=this.indexArrays[i],lesserCount=0,greaterCount=0;for(let j=start;j<end;j++){let keyIndex=toPartitionArray[j];
if(keyIndex===medianKeyIndex)targetArray[medianIndex]=keyIndex;else if(this.indexSortFuncs[pivotDimension](keyIndex,medianKeyIndex)<=0){let index=start+lesserCount++;
targetArray[index]=keyIndex}else{let index=medianIndex+1+greaterCount++;targetArray[index]=keyIndex}}}let newSortedArray=this.indexArrays[this.dimensionCount-1];
for(let i=start;i<end;i++)newSortedArray[i]=tempArray[i];let nextPivotDimension=(pivotDimension+1)%this.dimensionCount;this.buildSubTree(_KdTree.lesser(nodeIndex),
nextPivotDimension,start,medianIndex),this.buildSubTree(_KdTree.greater(nodeIndex),nextPivotDimension,medianIndex+1,end)}clear(){this.elements.length=0,this.keys.
length=0,this.nodes.length=0;for(let i=0;i<this.indexArrays.length;i++)this.indexArrays[i].length=0;this.minDepth=-1,this.maxDepth=-1}static parent(index){return index-
1>>1}static lesser(index){return index*2+1}static greater(index){return index*2+2}static leastIndexAtDepth(depth){return 1<<depth-1}static depth(index){return Math.
trunc(Math.log2(index+1))}static distance(key1,key2,dimensionCount){let sumSq=0;for(let i=0;i<dimensionCount;i++){let diff=key1[i]-key2[i];sumSq+=diff*diff}return Math.
sqrt(sumSq)}},GeoKdTree=class _GeoKdTree{constructor(keyFunc){this.keyFunc=keyFunc,this.cartesianTree=new KdTree(3,(element,out)=>{let vec=this.keyFunc(element,
_GeoKdTree.vec3Cache[0]);return out[0]=vec[0],out[1]=vec[1],out[2]=vec[2],out})}search(arg1,arg2,arg3,arg4,arg5,arg6){let center,radius,argA,argB,argC;typeof arg1==
"number"?(center=GeoPoint.sphericalToCartesian(arg1,arg2,_GeoKdTree.vec3Cache[1]),radius=arg3,argA=arg4,argB=arg5,argC=arg6):arg1 instanceof Float64Array?(center=
arg1,radius=arg2,argA=arg3,argB=arg4,argC=arg5):(center=GeoPoint.sphericalToCartesian(arg1,_GeoKdTree.vec3Cache[1]),radius=arg2,argA=arg3,argB=arg4,argC=arg5);let radiusCartesian=Math.
sqrt(2*(1-Math.cos(Utils.Clamp(radius,0,Math.PI))));if(typeof argA=="number")return this.doResultsSearch(center,radiusCartesian,argA,argB,argC);this.doVisitorSearch(
center,radiusCartesian,argA)}doVisitorSearch(center,radiusCartesian,visitor){this.cartesianTree.searchKey(center,radiusCartesian,(element,key)=>{let vec=Vec3Math.
set(key[0],key[1],key[2],_GeoKdTree.vec3Cache[2]),greatCircleDist=GeoPoint.distance(vec,center);return visitor(element,vec,greatCircleDist,center)})}doResultsSearch(center,radiusCartesian,maxResultCount,out,filter){
let cartesianFilter=filter?(element,key)=>{let vec=Vec3Math.set(key[0],key[1],key[2],_GeoKdTree.vec3Cache[2]),greatCircleDist=GeoPoint.distance(vec,center);return filter(
element,vec,greatCircleDist,center)}:void 0;return this.cartesianTree.searchKey(center,radiusCartesian,maxResultCount,out,cartesianFilter)}insert(element){this.
cartesianTree.insert(element)}insertAll(elements){this.cartesianTree.insertAll(elements)}remove(element){return this.cartesianTree.remove(element)}removeAll(elements){
return this.cartesianTree.removeAll(elements)}removeAndInsert(toRemove,toInsert){this.cartesianTree.removeAndInsert(toRemove,toInsert)}rebuild(){this.cartesianTree.
rebuild()}clear(){this.cartesianTree.clear()}};GeoKdTree.vec3Cache=[new Float64Array(3),new Float64Array(3),new Float64Array(3),new Float64Array(3)];var NearestIcaoSearchSessionDataType;
(function(NearestIcaoSearchSessionDataType2){NearestIcaoSearchSessionDataType2.Struct="Struct",NearestIcaoSearchSessionDataType2.StringV1="StringV1"})(NearestIcaoSearchSessionDataType||
(NearestIcaoSearchSessionDataType={}));var AirwayObject=class{constructor(name,type){this._waypoints=[],this._name=name,this._type=type}get name(){return this._name}get type(){
return this._type}get waypoints(){return this._waypoints}set waypoints(waypoints){this._waypoints=waypoints}},FacilityLoader=class _FacilityLoader{constructor(facilityRepo,onInitialized=()=>{},options){
this.facilityRepo=facilityRepo,this.onInitialized=onInitialized,this.isInit=!1,this.facCache=(options==null?void 0:options.sharedFacilityCacheId)===void 0?new LocalFacilityCache:
new SharedFacilityCache(options.sharedFacilityCacheId),this.initPromise=Promise.all([_FacilityLoader.initListener(),this.facCache.init()]).then(()=>{this.isInit=
!0}),this.awaitInitialization().then(()=>{this.onInitialized()})}static initListener(){return _FacilityLoader.listenerInitPromise?_FacilityLoader.listenerInitPromise:
this.listenerInitPromise=new Promise(resolve2=>{_FacilityLoader.facilityListener=RegisterViewListener("JS_LISTENER_FACILITY",()=>{_FacilityLoader.facilityListener.
on("SendAirport",_FacilityLoader.onFacilityReceived),_FacilityLoader.facilityListener.on("SendIntersection",_FacilityLoader.onFacilityReceived),_FacilityLoader.
facilityListener.on("SendVor",_FacilityLoader.onFacilityReceived),_FacilityLoader.facilityListener.on("SendNdb",_FacilityLoader.onFacilityReceived),_FacilityLoader.
facilityListener.on("NearestSearchCompleted",_FacilityLoader.onNearestSearchCompleted),_FacilityLoader.facilityListener.on("NearestSearchCompletedWithStruct",_FacilityLoader.
onNearestSearchCompleted),setTimeout(()=>resolve2(),2e3)},!0)})}awaitInitialization(){return this.initPromise}tryGetFacility(type,icao2,airportDataFlags){return this.
_tryGetFacility(type,icao2,airportDataFlags)}async getFacility(type,icao2,airportDataFlags){typeof icao2=="string"&&(icao2=ICAO.stringV1ToValue(icao2));let result2=await this.
_tryGetFacility(type,icao2,airportDataFlags);if(result2===null)throw new Error(`FacilityLoader: facility could not be retrieved for ICAO ${ICAO.tryValueToStringV2(
icao2)}`);return result2}getFacilities(icaos,airportDataFlags){return Promise.all(icaos.map(icao2=>ICAO.isValueFacility(icao2)?this._tryGetFacility(ICAO.getFacilityTypeFromValue(
icao2),icao2,airportDataFlags):null))}getFacilitiesOfType(type,icaos,airportDataFlags){return Promise.all(icaos.map(icao2=>ICAO.isValueFacility(icao2)?this._tryGetFacility(
type,icao2,airportDataFlags):null))}async _tryGetFacility(type,icao2,airportDataFlags){switch(type){case FacilityType.USR:case FacilityType.RWY:case FacilityType.
VIS:return this.getFacilityFromRepo(type,icao2);case FacilityType.Airport:return this.getFacilityFromCoherent(type,icao2,airportDataFlags!=null?airportDataFlags:
AirportFacilityDataFlags.All);case FacilityType.VOR:case FacilityType.NDB:case FacilityType.Intersection:return this.getFacilityFromCoherent(type,icao2);default:
return console.warn(`FacilityLoader: facility request for facility type ${type} is unsupported.`),null}}async getFacilityFromRepo(type,icao2){let fac=this.facilityRepo.
get(icao2);if(fac)return fac;if(type===FacilityType.RWY)try{let airport=await this.getFacility(FacilityType.Airport,ICAO.value(IcaoType.Airport,"","",icao2.airport)),
runway=RunwayUtils.matchOneWayRunwayFromIdent(airport,icao2.ident);if(runway){let runwayFac=RunwayUtils.createRunwayFacility(airport,runway);return this.facilityRepo.
add(runwayFac),runwayFac}}catch(e){}return console.warn(`FacilityLoader: facility ${ICAO.tryValueToStringV2(icao2)} could not be found.`),null}async getFacilityFromCoherent(type,icao2,airportDataFlags=0){
let isTypeMismatch=ICAO.getFacilityTypeFromValue(icao2)!==type;if(isTypeMismatch&&type!==FacilityType.Intersection)return Promise.resolve(null);let queue=isTypeMismatch?
_FacilityLoader.intersectionRequestQueue:_FacilityLoader.requestQueue;this.isInit||await this.awaitInitialization();let uid=ICAO.getUid(icao2),cachedFac=isTypeMismatch?
this.facCache.getIntersectionFacility(uid):this.facCache.getFacility(uid);if(cachedFac!==void 0)if(type===FacilityType.Airport&&!BitFlags.isAll(cachedFac.loadedDataFlags,
airportDataFlags))airportDataFlags|=cachedFac.loadedDataFlags;else return cachedFac;let currentTime=Date.now(),request=queue.get(uid);if(request&&currentTime<request.
timeStamp&&(request.timeStamp=currentTime),request===void 0||currentTime-request.timeStamp>(request.isIcaoConfirmedValid?6e4:1e4)){if(request!==void 0){console.
warn(`FacilityLoader: facility request for ${ICAO.tryValueToStringV2(icao2)} has timed out.`);for(let i=0;i<request.resolveFuncs.length;i++)request.resolveFuncs[i](
null,isTypeMismatch)}return this.dispatchCoherentFacilityRequest(queue,void 0,type,icao2,isTypeMismatch,airportDataFlags)}else if(type===FacilityType.Airport&&(airportDataFlags!=
null||(airportDataFlags=0),!BitFlags.isAll(request.airportDataFlags,airportDataFlags)))return this.dispatchCoherentFacilityRequest(queue,request,type,icao2,isTypeMismatch,
airportDataFlags|request.airportDataFlags);return request.promise}dispatchCoherentFacilityRequest(queue,existingRequest,type,icao2,isIntersection,airportDataFlags=0){
var _a;let uid=ICAO.getUid(icao2),isAirport=type===FacilityType.Airport,request={isIcaoConfirmedValid:!1,timeStamp:Date.now(),resolveFuncs:(_a=existingRequest==
null?void 0:existingRequest.resolveFuncs)!==null&&_a!==void 0?_a:[],airportDataFlags};return request.promise=new Promise(resolution=>{request.resolveFuncs.push(
(facility,isTypeMismatchVal)=>{facility!==null&&(isTypeMismatchVal?this.facCache.addIntersectionFacility(facility):this.facCache.addFacility(facility)),resolution(
facility)}),(isAirport?Coherent.call(_FacilityLoader.coherentLoadFacilityCalls[type],icao2,airportDataFlags!=null?airportDataFlags:AirportFacilityDataFlags.All):
Coherent.call(_FacilityLoader.coherentLoadFacilityCalls[type],icao2)).then(isValid=>{if(isValid)queue.get(uid)===request&&(request.isIcaoConfirmedValid=!0);else{
console.warn(`FacilityLoader: facility ${ICAO.tryValueToStringV2(icao2)} could not be found.`),queue.delete(uid);for(let i=0;i<request.resolveFuncs.length;i++)request.
resolveFuncs[i](null,isIntersection)}})}),queue.set(uid,request),request.promise}async tryGetAirway(airwayName,airwayType,icao2){return this._tryGetAirway(airwayName,
airwayType,icao2)}async getAirway(airwayName,airwayType,icao2){typeof icao2=="string"&&(icao2=ICAO.stringV1ToValue(icao2));let airway=await this._tryGetAirway(airwayName,
airwayType,icao2);if(airway)return airway;throw new Error(`FacilityLoader: airway ${airwayName} could not be found on waypoint ${ICAO.tryValueToStringV2(icao2)}\
.`)}async _tryGetAirway(airwayName,airwayType,icao2){let cachedAirway=this.facCache.getAirway(airwayName);if(cachedAirway&&cachedAirway.waypoints.find(w=>ICAO.valueEquals(
w.icaoStruct,icao2))!==void 0)return cachedAirway;let fac=await this.getFacility(FacilityType.Intersection,icao2),route=fac.routes.find(r=>r.name===airwayName);
if(route!==void 0){let airwayBuilder=new AirwayBuilder(fac,route,this);if(await airwayBuilder.startBuild()===AirwayStatus.COMPLETE){let waypoints=airwayBuilder.
waypoints;if(waypoints!==null){let airway=new AirwayObject(airwayName,airwayType);return airway.waypoints=waypoints,this.facCache.addAirway(airway),airway}}}return null}async startNearestSearchSessionWithIcaoStructs(type){
switch(type){case FacilitySearchType.User:case FacilitySearchType.Visual:return this.startRepoNearestSearchSession(type,NearestIcaoSearchSessionDataType.Struct);case FacilitySearchType.
AllExceptVisual:return this.startCoherentNearestSearchSession(FacilitySearchType.All,NearestIcaoSearchSessionDataType.Struct);default:return this.startCoherentNearestSearchSession(
type,NearestIcaoSearchSessionDataType.Struct)}}async startNearestSearchSession(type){switch(type){case FacilitySearchType.User:case FacilitySearchType.Visual:return this.
startRepoNearestSearchSession(type,NearestIcaoSearchSessionDataType.StringV1);case FacilitySearchType.AllExceptVisual:return this.startCoherentNearestSearchSession(
FacilitySearchType.All,NearestIcaoSearchSessionDataType.StringV1);default:return this.startCoherentNearestSearchSession(type,NearestIcaoSearchSessionDataType.StringV1)}}async startCoherentNearestSearchSession(type,icaoDataType){
this.isInit||await this.awaitInitialization();let sessionId=await Coherent.call(icaoDataType===NearestIcaoSearchSessionDataType.Struct?"START_NEAREST_SEARCH_SES\
SION_WITH_STRUCT":"START_NEAREST_SEARCH_SESSION",type),session;switch(type){case FacilitySearchType.Airport:session=new NearestAirportSearchSession(sessionId,icaoDataType);
break;case FacilitySearchType.Intersection:session=new NearestIntersectionSearchSession(sessionId,icaoDataType);break;case FacilitySearchType.Vor:session=new NearestVorSearchSession(
sessionId,icaoDataType);break;case FacilitySearchType.Boundary:session=new NearestBoundarySearchSession(sessionId);break;default:session=new CoherentIcaoNearestSearchSession(
sessionId,icaoDataType);break}return _FacilityLoader.searchSessions.set(sessionId,session),session}startRepoNearestSearchSession(type,icaoDataType){let sessionId=_FacilityLoader.
repoSearchSessionId--;switch(type){case FacilitySearchType.User:return new NearestRepoFacilitySearchSession(this.facilityRepo,sessionId,FacilityType.USR,icaoDataType);case FacilitySearchType.
Visual:return new NearestRepoFacilitySearchSession(this.facilityRepo,sessionId,FacilityType.VIS,icaoDataType);default:throw new Error}}async getMetar(arg){this.
isInit||await this.awaitInitialization();let ident=typeof arg=="string"?arg:arg.icaoStruct.ident,metar=await Coherent.call("GET_METAR_BY_IDENT",ident);return _FacilityLoader.
cleanMetar(metar)}async searchMetar(lat,lon){this.isInit||await this.awaitInitialization();let metar=await Coherent.call("GET_METAR_BY_LATLON",lat,lon);return _FacilityLoader.
cleanMetar(metar)}static cleanMetar(raw){var _a;if(raw.icao!=="")return raw.windSpeed<0&&delete raw.windSpeed,raw.maxWindDir<0&&delete raw.maxWindDir,raw.minWindDir<
0&&delete raw.minWindDir,raw.windDir<0&&delete raw.windDir,raw.gust<0&&delete raw.gust,(_a=raw.cavok)!==null&&_a!==void 0||(raw.cavok=!1),raw.vis===null&&delete raw.
vis,raw.vertVis===null&&delete raw.vertVis,raw.temp===-2147483648&&delete raw.temp,raw.dew===-2147483648&&delete raw.dew,raw.altimeterA<0&&delete raw.altimeterA,
raw.altimeterQ<0&&delete raw.altimeterQ,raw.slp<0&&delete raw.slp,raw}async getTaf(arg){this.isInit||await this.awaitInitialization();let ident=typeof arg=="str\
ing"?arg:arg.icaoStruct.ident,taf=await Coherent.call("GET_TAF_BY_IDENT",ident);return _FacilityLoader.cleanTaf(taf)}async searchTaf(lat,lon){this.isInit||await this.
awaitInitialization();let taf=await Coherent.call("GET_TAF_BY_LATLON",lat,lon);return _FacilityLoader.cleanTaf(taf)}static cleanTaf(raw){var _a;if(raw.icao!==""){
for(let group of raw.conditionChangeGroups)group.windSpeed<0&&delete group.windSpeed,group.windDir<0&&delete group.windDir,group.gust<0&&delete group.gust,group.
vis===null&&delete group.vis,group.vertVis===null&&delete group.vertVis;return raw.windSpeed<0&&delete raw.windSpeed,raw.maxWindDir<0&&delete raw.maxWindDir,raw.
minWindDir<0&&delete raw.minWindDir,raw.windDir<0&&delete raw.windDir,raw.gust<0&&delete raw.gust,(_a=raw.cavok)!==null&&_a!==void 0||(raw.cavok=!1),raw.vis===null&&
delete raw.vis,raw.vertVis===null&&delete raw.vertVis,raw.altimeterA<0&&delete raw.altimeterA,raw.altimeterQ<0&&delete raw.altimeterQ,raw.slp<0&&delete raw.slp,
raw}}async searchByIdentWithIcaoStructs(filter,ident,maxItems=40){this.isInit||await this.awaitInitialization();let results;if(filter!==FacilitySearchType.User&&
filter!==FacilitySearchType.Visual){let coherentFilter=filter===FacilitySearchType.AllExceptVisual?FacilitySearchType.All:filter;results=await Coherent.call("SE\
ARCH_BY_IDENT_WITH_STRUCT",ident,coherentFilter,maxItems)}else results=[];let facRepositorySearchTypes=_FacilityLoader.facRepositorySearchTypes[filter];return facRepositorySearchTypes&&
this.facilityRepo.forEach(fac=>{let facIdent=fac.icaoStruct.ident;facIdent===ident?results.unshift(fac.icaoStruct):facIdent.startsWith(ident)&&results.push(fac.
icaoStruct)},facRepositorySearchTypes),results}async searchByIdent(filter,ident,maxItems=40){this.isInit||await this.awaitInitialization();let results;if(filter!==
FacilitySearchType.User&&filter!==FacilitySearchType.Visual){let coherentFilter=filter===FacilitySearchType.AllExceptVisual?FacilitySearchType.All:filter;results=
await Coherent.call("SEARCH_BY_IDENT",ident,coherentFilter,maxItems)}else results=[];let facRepositorySearchTypes=_FacilityLoader.facRepositorySearchTypes[filter];
return facRepositorySearchTypes&&this.facilityRepo.forEach(fac=>{let facIdent=ICAO.getIdent(fac.icao);facIdent===ident?results.unshift(fac.icao):facIdent.startsWith(
ident)&&results.push(fac.icao)},facRepositorySearchTypes),results}async findNearestFacilitiesByIdent(filter,ident,lat,lon,maxItems=40){let results=await this.searchByIdentWithIcaoStructs(
filter,ident,maxItems);if(!results)return[];let promises=[];for(let i=0;i<results.length;i++){let icao2=results[i];if(icao2.ident===ident){let facType=ICAO.getFacilityTypeFromValue(
icao2);promises.push(this.getFacility(facType,icao2))}}let foundFacilities=await Promise.all(promises);return foundFacilities.length>1?(foundFacilities.sort((a,b)=>GeoPoint.
distance(lat,lon,a.lat,a.lon)-GeoPoint.distance(lat,lon,b.lat,b.lon)),foundFacilities):foundFacilities.length===1?foundFacilities:[]}static onFacilityReceived(facility){
let isTypeMismatch=facility.__Type==="JS_FacilityIntersection"&&facility.icaoStruct.type!==IcaoType.Waypoint,queue=isTypeMismatch?_FacilityLoader.intersectionRequestQueue:
_FacilityLoader.requestQueue,uid=ICAO.getUid(facility.icaoStruct),request=queue.get(uid);if(request!==void 0){if(FacilityUtils.isFacilityType(facility,FacilityType.
Airport)&&!BitFlags.isAll(facility.loadedDataFlags,request.airportDataFlags))return;queue.delete(uid);for(let i=0;i<request.resolveFuncs.length;i++)request.resolveFuncs[i](
facility,isTypeMismatch)}}static onNearestSearchCompleted(results){let session=_FacilityLoader.searchSessions.get(results.sessionId);session instanceof CoherentNearestSearchSession&&
session.onSearchCompleted(results)}static getDatabaseCycles(){if(_FacilityLoader.databaseCycleCache===void 0){let facilitiesRange=SimVar.GetGameVarValue("FLIGHT\
 NAVDATA DATE RANGE",SimVarValueType.String),current=AiracUtils.parseFacilitiesCycle(facilitiesRange);current===void 0&&(console.error("FacilityLoader: Could no\
t get facility database AIRAC cycle! Falling back to current cycle."),current=AiracUtils.getCurrentCycle(new Date));let previous=AiracUtils.getOffsetCycle(current,
-1),next=AiracUtils.getOffsetCycle(current,1);_FacilityLoader.databaseCycleCache={previous,current,next}}return _FacilityLoader.databaseCycleCache}};FacilityLoader.
coherentLoadFacilityCalls={[FacilityType.Airport]:"LOAD_AIRPORT_FROM_STRUCT",[FacilityType.VOR]:"LOAD_VOR_FROM_STRUCT",[FacilityType.NDB]:"LOAD_NDB_FROM_STRUCT",
[FacilityType.Intersection]:"LOAD_INTERSECTION_FROM_STRUCT"};FacilityLoader.requestQueue=new Map;FacilityLoader.intersectionRequestQueue=new Map;FacilityLoader.
searchSessions=new Map;FacilityLoader.facRepositorySearchTypes={[FacilitySearchType.All]:[FacilityType.USR,FacilityType.VIS],[FacilitySearchType.User]:[FacilityType.
USR],[FacilitySearchType.Visual]:[FacilityType.VIS],[FacilitySearchType.AllExceptVisual]:[FacilityType.USR]};FacilityLoader.repoSearchSessionId=-1;var CoherentNearestSearchSession=class{constructor(sessionId){
this.sessionId=sessionId,this.searchRequestResolves=new Map,this.searchResultQueue=[],this.isDequeueActive=!1}searchNearest(lat,lon,radius,maxItems){return new Promise(
resolve2=>{Coherent.call("SEARCH_NEAREST",this.sessionId,lat,lon,radius,maxItems).then(searchId=>{this.searchRequestResolves.set(searchId,resolve2),this.dequeueResults()})})}onSearchCompleted(results){
this.searchResultQueue.push(results),this.dequeueResults()}dequeueResults(){if(!this.isDequeueActive){for(this.isDequeueActive=!0;this.searchResultQueue.length>
0;){let queueHead=this.searchResultQueue[0],requestResolve=this.searchRequestResolves.get(queueHead.searchId);if(requestResolve)this.searchResultQueue.shift(),this.
searchRequestResolves.delete(queueHead.searchId),requestResolve(queueHead);else break}this.isDequeueActive=!1}}},CoherentIcaoNearestSearchSession=class extends CoherentNearestSearchSession{constructor(sessionId,icaoDataType){
super(sessionId),this.icaoDataType=icaoDataType}},NearestAirportSearchSession=class extends CoherentIcaoNearestSearchSession{setAirportFilter(showClosed,classMask){
Coherent.call("SET_NEAREST_AIRPORT_FILTER",this.sessionId,showClosed?1:0,classMask)}setExtendedAirportFilters(surfaceTypeMask,approachTypeMask,toweredMask,minRunwayLength){
Coherent.call("SET_NEAREST_EXTENDED_AIRPORT_FILTERS",this.sessionId,surfaceTypeMask,approachTypeMask,toweredMask,minRunwayLength)}};NearestAirportSearchSession.
Defaults={ShowClosed:!1,ClassMask:BitFlags.union(BitFlags.createFlag(AirportClass.HardSurface),BitFlags.createFlag(AirportClass.SoftSurface),BitFlags.createFlag(
AirportClass.AllWater),BitFlags.createFlag(AirportClass.HeliportOnly),BitFlags.createFlag(AirportClass.Private)),SurfaceTypeMask:2147483647,ApproachTypeMask:2147483647,
MinimumRunwayLength:0,ToweredMask:3};var NearestIntersectionSearchSession=class extends CoherentIcaoNearestSearchSession{setIntersectionFilter(typeMask,showTerminalWaypoints=!0){
Coherent.call("SET_NEAREST_INTERSECTION_FILTER",this.sessionId,typeMask,showTerminalWaypoints?1:0)}};NearestIntersectionSearchSession.Defaults={TypeMask:BitFlags.
union(BitFlags.createFlag(IntersectionType.Named),BitFlags.createFlag(IntersectionType.Unnamed),BitFlags.createFlag(IntersectionType.Offroute),BitFlags.createFlag(
IntersectionType.IAF),BitFlags.createFlag(IntersectionType.FAF))};var NearestVorSearchSession=class extends CoherentIcaoNearestSearchSession{setVorFilter(classMask,typeMask){
Coherent.call("SET_NEAREST_VOR_FILTER",this.sessionId,classMask,typeMask)}};NearestVorSearchSession.Defaults={ClassMask:BitFlags.union(BitFlags.createFlag(VorClass.
Terminal),BitFlags.createFlag(VorClass.HighAlt),BitFlags.createFlag(VorClass.LowAlt)),TypeMask:BitFlags.union(BitFlags.createFlag(VorType.VOR),BitFlags.createFlag(
VorType.DME),BitFlags.createFlag(VorType.VORDME),BitFlags.createFlag(VorType.VORTAC),BitFlags.createFlag(VorType.TACAN))};var NearestBoundarySearchSession=class extends CoherentNearestSearchSession{setBoundaryFilter(classMask){
Coherent.call("SET_NEAREST_BOUNDARY_FILTER",this.sessionId,classMask)}},NearestRepoFacilitySearchSession=class{constructor(repo,sessionId,facilityType,icaoDataType){
this.repo=repo,this.sessionId=sessionId,this.facilityType=facilityType,this.icaoDataType=icaoDataType,this.filter=void 0,this.cachedResults=new Map,this.searchId=
0}searchNearest(lat,lon,radius,maxItems){let radiusGAR=UnitType.METER.convertTo(radius,UnitType.GA_RADIAN),results=this.repo.search(this.facilityType,lat,lon,radiusGAR,
maxItems,[],this.filter),added=[];if(this.icaoDataType===NearestIcaoSearchSessionDataType.Struct)for(let i=0;i<results.length;i++){let icao2=results[i].icaoStruct,
uid=ICAO.getUid(icao2);this.cachedResults.has(uid)?this.cachedResults.delete(uid):added.push(icao2)}else for(let i=0;i<results.length;i++){let icao2=results[i].
icao;icao2!==""&&(this.cachedResults.has(icao2)?this.cachedResults.delete(icao2):added.push(icao2))}let removed=Array.from(this.cachedResults.values());if(this.
cachedResults.clear(),this.icaoDataType===NearestIcaoSearchSessionDataType.Struct)for(let i=0;i<results.length;i++){let result2=results[i];this.cachedResults.set(
ICAO.getUid(result2.icaoStruct),result2.icaoStruct)}else for(let i=0;i<results.length;i++){let result2=results[i];result2.icao!==""&&this.cachedResults.set(result2.
icao,result2.icao)}return Promise.resolve({sessionId:this.sessionId,searchId:this.searchId++,added,removed})}setFacilityFilter(filter){this.filter=filter}},AirwayStatus;
(function(AirwayStatus2){AirwayStatus2[AirwayStatus2.INCOMPLETE=0]="INCOMPLETE",AirwayStatus2[AirwayStatus2.COMPLETE=1]="COMPLETE",AirwayStatus2[AirwayStatus2.PARTIAL=
2]="PARTIAL"})(AirwayStatus||(AirwayStatus={}));var AirwayBuilder=class{constructor(_initialWaypoint,_initialData,facilityLoader){this._initialWaypoint=_initialWaypoint,
this._initialData=_initialData,this.facilityLoader=facilityLoader,this._waypointsArray=[],this._hasStarted=!1,this._isDone=!1}get hasStarted(){return this._hasStarted}get isDone(){
return this._isDone}get waypoints(){return this._waypointsArray}async _step(stepForward,arrayInsertFunc){let isDone=!1,current=this._initialData;for(;!isDone&&current;){
let nextIcao=stepForward?current.nextIcaoStruct:current.prevIcaoStruct;if(ICAO.isValueFacility(nextIcao)&&this._waypointsArray!==null&&!this._waypointsArray.find(
waypoint=>ICAO.valueEquals(waypoint.icaoStruct,nextIcao))){let fac=await this.facilityLoader.getFacility(FacilityType.Intersection,nextIcao);arrayInsertFunc(fac);
let next=fac.routes.find(route=>route.name===current.name);next!==void 0?current=next:isDone=!0}else isDone=!0}}async _stepForward(){if(this._waypointsArray!==null)
return this._step(!0,this._waypointsArray.push.bind(this._waypointsArray))}async _stepBackward(){if(this._waypointsArray!==null)return this._step(!1,this._waypointsArray.
unshift.bind(this._waypointsArray))}startBuild(){return this.hasStarted?Promise.reject(new Error("Airway builder has already started building.")):new Promise(resolve2=>{
this._hasStarted=!0,this._waypointsArray!==null&&(this._waypointsArray.push(this._initialWaypoint),Promise.all([this._stepForward(),this._stepBackward()]).then(
()=>{this._isDone=!0,resolve2(AirwayStatus.COMPLETE)}).catch(()=>{this._isDone=!0,resolve2(AirwayStatus.PARTIAL)}))})}},LocalFacilityCache=class _LocalFacilityCache{init(){
return Promise.resolve()}getFacility(uid){return _LocalFacilityCache.facCache.get(uid)}getIntersectionFacility(uid){return _LocalFacilityCache.intersectionFacCache.
get(uid)}getAirway(name){return _LocalFacilityCache.airwayCache.get(name)}addFacility(facility){this.addFacilityToCache(_LocalFacilityCache.facCache,facility)}addIntersectionFacility(facility){
this.addFacilityToCache(_LocalFacilityCache.intersectionFacCache,facility)}addAirway(airway){_LocalFacilityCache.airwayCache.set(airway.name,airway),_LocalFacilityCache.
airwayCache.size>_LocalFacilityCache.MAX_AIRWAY_ITEMS&&_LocalFacilityCache.airwayCache.delete(_LocalFacilityCache.airwayCache.keys().next().value)}addFacilityToCache(cache,facility){
cache.set(ICAO.getUid(facility.icaoStruct),facility),cache.size>_LocalFacilityCache.MAX_FACILITY_ITEMS&&cache.delete(cache.keys().next().value)}};LocalFacilityCache.
MAX_FACILITY_ITEMS=1e3;LocalFacilityCache.MAX_AIRWAY_ITEMS=100;LocalFacilityCache.facCache=new Map;LocalFacilityCache.intersectionFacCache=new Map;LocalFacilityCache.
airwayCache=new Map;var SharedFacilityCache=class _SharedFacilityCache{constructor(id){this.id=id,this.sharedGlobalName=`__sharedFacilityCache-${this.id}`}init(){
return this.initGlobal()}async initGlobal(){var _a,_b,_c,_d,_e,_f;let globalRef=await SharedGlobal.get(this.sharedGlobalName);(_a=(_d=globalRef.instance).facCache)!==
null&&_a!==void 0||(_d.facCache=new Map),(_b=(_e=globalRef.instance).intersectionFacCache)!==null&&_b!==void 0||(_e.intersectionFacCache=new Map),(_c=(_f=globalRef.
instance).airwayCache)!==null&&_c!==void 0||(_f.airwayCache=new Map),this.global=globalRef.instance;let detachedSub=globalRef.isDetached.sub(isDetached=>{isDetached&&
(detachedSub.destroy(),this.global=void 0,this.initGlobal())},!0)}getFacility(uid){var _a;return(_a=this.global)===null||_a===void 0?void 0:_a.facCache.get(uid)}getIntersectionFacility(uid){
var _a;return(_a=this.global)===null||_a===void 0?void 0:_a.intersectionFacCache.get(uid)}getAirway(name){var _a;return(_a=this.global)===null||_a===void 0?void 0:
_a.airwayCache.get(name)}addFacility(facility){this.global&&this.addFacilityToCache(this.global.facCache,facility)}addIntersectionFacility(facility){this.global&&
this.addFacilityToCache(this.global.intersectionFacCache,facility)}addAirway(airway){this.global&&(this.global.airwayCache.set(airway.name,airway),this.global.airwayCache.
size>_SharedFacilityCache.MAX_AIRWAY_ITEMS&&this.global.airwayCache.delete(this.global.airwayCache.keys().next().value))}addFacilityToCache(cache,facility){cache.
set(ICAO.getUid(facility.icaoStruct),facility),cache.size>_SharedFacilityCache.MAX_FACILITY_ITEMS&&cache.delete(cache.keys().next().value)}};SharedFacilityCache.
MAX_FACILITY_ITEMS=1e3;SharedFacilityCache.MAX_AIRWAY_ITEMS=100;var FacilityRepositorySyncType;(function(FacilityRepositorySyncType2){FacilityRepositorySyncType2.
Add="Add",FacilityRepositorySyncType2.Remove="Remove",FacilityRepositorySyncType2.DumpRequest="DumpRequest",FacilityRepositorySyncType2.DumpResponse="DumpRespon\
se"})(FacilityRepositorySyncType||(FacilityRepositorySyncType={}));var FacilityRepository=class _FacilityRepository{constructor(bus){this.bus=bus,this.publisher=
this.bus.getPublisher(),this.repos=new Map,this.trees={[FacilityType.USR]:new GeoKdTree(_FacilityRepository.treeKeyFunc),[FacilityType.VIS]:new GeoKdTree(_FacilityRepository.
treeKeyFunc)},this.ignoreSync=!1,bus.getSubscriber().on(_FacilityRepository.SYNC_TOPIC).handle(this.onSyncEvent.bind(this)),this.pubSyncEvent({type:FacilityRepositorySyncType.
DumpRequest,uid:this.lastDumpRequestUid=Math.random()*Number.MAX_SAFE_INTEGER})}size(types){var _a,_b;let size=0;if(types===void 0)for(let repo of this.repos.values())
size+=repo.size;else for(let i=0;i<types.length;i++)size+=(_b=(_a=this.repos.get(types[i]))===null||_a===void 0?void 0:_a.size)!==null&&_b!==void 0?_b:0;return size}get(icao2){
var _a;if(ICAO.isValueFacility(icao2))return(_a=this.repos.get(ICAO.getFacilityTypeFromValue(icao2)))===null||_a===void 0?void 0:_a.get(ICAO.getUid(icao2))}search(type,lat,lon,radius,arg5,out,filter){
if(type!==FacilityType.USR&&type!==FacilityType.VIS)throw new Error(`FacilityRepository: spatial searches are not supported for facility type ${type}`);if(typeof arg5==
"number")return this.trees[type].search(lat,lon,radius,arg5,out,filter);this.trees[type].search(lat,lon,radius,arg5)}add(fac){if(!ICAO.isValueFacility(fac.icaoStruct))
throw new Error(`FacilityRepository: invalid facility ICAO ${ICAO.tryValueToStringV2(fac.icaoStruct)}`);this.addToRepo(fac),this.pubSyncEvent({type:FacilityRepositorySyncType.
Add,facs:[fac]})}addMultiple(facs){this.addMultipleToRepo(facs),this.pubSyncEvent({type:FacilityRepositorySyncType.Add,facs:Array.from(facs)})}remove(fac){let icao2=ICAO.
isValue(fac)?fac:fac.icaoStruct;if(!ICAO.isValueFacility(icao2))throw new Error(`FacilityRepository: invalid facility ICAO ${ICAO.tryValueToStringV2(icao2)}`);this.
removeFromRepo(icao2),this.pubSyncEvent({type:FacilityRepositorySyncType.Remove,facs:[icao2]})}removeMultiple(facs){this.removeMultipleFromRepo(facs),this.pubSyncEvent(
{type:FacilityRepositorySyncType.Remove,facs:facs.map(fac=>ICAO.isValue(fac)?fac:fac.icaoStruct)})}forEach(fn,types){var _a;if(types===void 0)for(let repo of this.
repos.values())repo.forEach(fn);else for(let i=0;i<types.length;i++)(_a=this.repos.get(types[i]))===null||_a===void 0||_a.forEach(fn)}addToRepo(fac){let facilityType=ICAO.
getFacilityTypeFromValue(fac.icaoStruct),repo=this.repos.get(facilityType);repo===void 0&&this.repos.set(facilityType,repo=new Map);let uid=ICAO.getUid(fac.icaoStruct),
existing=repo.get(uid);repo.set(uid,fac),(facilityType===FacilityType.USR||facilityType===FacilityType.VIS)&&(existing===void 0?this.trees[facilityType].insert(
fac):this.trees[facilityType].removeAndInsert([existing],[fac])),existing===void 0?this.publisher.pub("facility_added",fac,!1,!1):(this.publisher.pub(`facility_\
changed_${uid}`,fac,!1,!1),this.publisher.pub("facility_changed",fac,!1,!1))}addMultipleToRepo(facs){if(facs.length===0)return;let addedFacilities=[],changedFacilitiesRemoved=[],
changedFacilitiesAdded=[];for(let i=0;i<facs.length;i++){let fac=facs[i],facilityType=ICAO.getFacilityTypeFromValue(fac.icaoStruct),repo=this.repos.get(facilityType);
repo===void 0&&this.repos.set(facilityType,repo=new Map);let existing=repo.get(ICAO.getUid(fac.icaoStruct));repo.set(ICAO.getUid(fac.icaoStruct),fac),existing===
void 0?addedFacilities.push(fac):(changedFacilitiesRemoved.push(existing),changedFacilitiesAdded.push(fac))}let addedUserFacilities=facs.filter(fac=>FacilityUtils.
isFacilityType(fac,FacilityType.USR));if(addedUserFacilities.length>0){let removedUserFacilities=changedFacilitiesRemoved.filter(fac=>FacilityUtils.isFacilityType(
fac,FacilityType.USR));this.trees[FacilityType.USR].removeAndInsert(removedUserFacilities,addedUserFacilities)}let addedVisFacilities=facs.filter(fac=>FacilityUtils.
isFacilityType(fac,FacilityType.VIS));if(addedVisFacilities.length>0){let removedVisFacilities=changedFacilitiesRemoved.filter(fac=>FacilityUtils.isFacilityType(
fac,FacilityType.VIS));this.trees[FacilityType.VIS].removeAndInsert(removedVisFacilities,addedVisFacilities)}for(let i=0;i<addedFacilities.length;i++){let fac=addedFacilities[i];
this.publisher.pub("facility_added",fac,!1,!1)}for(let i=0;i<changedFacilitiesAdded.length;i++){let fac=changedFacilitiesAdded[i];this.publisher.pub(`facility_c\
hanged_${ICAO.getUid(fac.icaoStruct)}`,fac,!1,!1),this.publisher.pub("facility_changed",fac,!1,!1)}}removeFromRepo(fac){let icao2=ICAO.isValue(fac)?fac:fac.icaoStruct,
facilityType=ICAO.getFacilityTypeFromValue(icao2),repo=this.repos.get(facilityType);if(repo===void 0)return;let uid=ICAO.getUid(icao2),facilityInRepo=repo.get(uid);
facilityInRepo!==void 0&&(repo.delete(uid),(facilityType===FacilityType.USR||facilityType===FacilityType.VIS)&&this.trees[facilityType].remove(facilityInRepo),this.
publisher.pub(`facility_removed_${uid}`,facilityInRepo,!1,!1),this.publisher.pub("facility_removed",facilityInRepo,!1,!1))}removeMultipleFromRepo(facs){if(facs.
length===0)return;let removedFacilities=[];for(let i=0;i<facs.length;i++){let fac=facs[i],icao2=ICAO.isValue(fac)?fac:fac.icaoStruct,repo=this.repos.get(ICAO.getFacilityTypeFromValue(
icao2));if(repo===void 0)continue;let facilityInRepo=repo.get(ICAO.getUid(icao2));facilityInRepo!==void 0&&(repo.delete(ICAO.getUid(icao2)),removedFacilities.push(
facilityInRepo))}let removedUserFacilities=removedFacilities.filter(fac=>FacilityUtils.isFacilityType(fac,FacilityType.USR));removedUserFacilities.length>0&&this.
trees[FacilityType.USR].removeAll(removedUserFacilities);let removedVisFacilities=removedFacilities.filter(fac=>FacilityUtils.isFacilityType(fac,FacilityType.VIS));
removedVisFacilities.length>0&&this.trees[FacilityType.VIS].removeAll(removedVisFacilities);for(let i=0;i<removedFacilities.length;i++){let removedFac=removedFacilities[i];
this.publisher.pub(`facility_removed_${ICAO.getUid(removedFac.icaoStruct)}`,removedFac,!1,!1),this.publisher.pub("facility_removed",removedFac,!1,!1)}}pubSyncEvent(data){
this.ignoreSync=!0,this.publisher.pub(_FacilityRepository.SYNC_TOPIC,data,!0,!1),this.ignoreSync=!1}onSyncEvent(data){if(!this.ignoreSync)switch(data.type){case FacilityRepositorySyncType.
DumpResponse:if(data.uid!==this.lastDumpRequestUid)break;this.lastDumpRequestUid=void 0;case FacilityRepositorySyncType.Add:data.facs.length===1?this.addToRepo(
data.facs[0]):this.addMultipleToRepo(data.facs);break;case FacilityRepositorySyncType.Remove:data.facs.length===1?this.removeFromRepo(data.facs[0]):this.removeMultipleFromRepo(
data.facs);break;case FacilityRepositorySyncType.DumpRequest:if(data.uid!==this.lastDumpRequestUid){let facs=[];this.forEach(fac=>facs.push(fac)),this.pubSyncEvent(
{type:FacilityRepositorySyncType.DumpResponse,uid:data.uid,facs})}break}}static getRepository(bus){var _a;return(_a=_FacilityRepository.INSTANCE)!==null&&_a!==void 0?
_a:_FacilityRepository.INSTANCE=new _FacilityRepository(bus)}};FacilityRepository.SYNC_TOPIC="facilityrepo_sync";FacilityRepository.treeKeyFunc=(fac,out)=>GeoPoint.
sphericalToCartesian(fac,out);var METRES=1852,MANY=40,KINDS2=/^[AVNWU]$/,value2=({type,region,airport,ident})=>ICAO.value(type,region,airport,ident),SimBase=class{constructor(bus){this.repository=
FacilityRepository.getRepository(bus),this.loader=new FacilityLoader(this.repository)}async find(ident,near){let names=await this.loader.searchByIdentWithIcaoStructs(
FacilitySearchType.AllExceptVisual,ident,MANY),found=await this.loader.getFacilities(names.filter(one=>one.ident.trim()===ident&&KINDS2.test(one.type)),AirportFacilityDataFlags.
Minimal),far=one=>near?course(near,one).distance:0;return found.filter(Boolean).sort((a,b)=>far(a)-far(b))}async load(icao2){let one=value2(icao2),airport=icao2.
type==="A",found=ICAO.isValueFacility(one)?await this.loader.tryGetFacility(ICAO.getFacilityTypeFromValue(one),one,airport?AirportFacilityDataFlags.All:void 0):
null;return found!=null?found:void 0}async airway(name,from){var _a;let found=await this.loader.tryGetAirway(name,0,value2(from)).catch(()=>null);return(_a=found==
null?void 0:found.waypoints)!=null?_a:void 0}async airport({lat,lon},miles){var _a;(_a=this.airports)!=null||(this.airports=await this.loader.startNearestSearchSessionWithIcaoStructs(
FacilitySearchType.Airport));let{added}=await this.airports.searchNearest(lat,lon,miles*METRES,1);return added[0]&&this.load(added[0])}runways(airport){return RunwayUtils.
getOneWayRunwaysFromAirport(airport).map(({designation,latitude:lat,longitude:lon,course:course2})=>({name:"RW"+designation,lat,lon,course:course2}))}variation(place3){
return FacilityUtils.getMagVar(place3)}own(ident,{lat,lon}){let icaoStruct=ICAO.value("U","","",ident);return this.repository.add({icao:ICAO.valueToStringV1(icaoStruct),
icaoStruct,name:ident,lat,lon,region:"",city:"",isTemporary:!0,userFacilityType:UserFacilityType.LAT_LONG}),icaoStruct}},SEGMENTS={origin:FlightPlanSegmentType.
Departure,departure:FlightPlanSegmentType.Departure,enroute:FlightPlanSegmentType.Enroute,arrival:FlightPlanSegmentType.Arrival,approach:FlightPlanSegmentType.Approach,
destination:FlightPlanSegmentType.Destination,missed:FlightPlanSegmentType.MissedApproach},LIMITS3={at:AltitudeRestrictionType.At,above:AltitudeRestrictionType.
AtOrAbove,below:AltitudeRestrictionType.AtOrBelow},LEG="do328_leg",REST="do328_plan",SimKeeper=class{constructor(bus){let calculator={calculateFlightPath:async()=>{}};
this.planner=FlightPlanner.getPlanner("do328",bus,{calculator}),this.planner.createFlightPlan(0)}read(){let plan=this.planner.getFlightPlan(0),legs2=[...plan.legs()].
map(leg2=>leg2.userData[LEG]);return legs2.length?__spreadProps(__spreadValues({},plan.getUserData(REST)),{origin:plan.originAirportIcao,destination:plan.destinationAirportIcao,
legs:legs2,active:Math.max(1,plan.activeLateralLeg)}):__spreadValues(__spreadValues({},EMPTY),plan.getUserData(REST))}write(_a){var _b=_a,{legs:legs2,active:active2}=_b,
rest=__objRest(_b,["legs","active"]);let plan=this.planner.getFlightPlan(0),batch=plan.openBatch("do328");for(let i=plan.segmentCount-1;i>=0;i--)plan.removeSegment(
i);rest.origin?plan.setOriginAirport(value2(rest.origin)):plan.removeOriginAirport(),rest.destination?plan.setDestinationAirport(value2(rest.destination)):plan.
removeDestinationAirport(),this.procedures(plan,rest);let last2,segment=-1;legs2.forEach((leg2,i)=>{var _a2;(!last2||SEGMENTS[last2.part]!==SEGMENTS[leg2.part]||
last2.via!==leg2.via)&&plan.insertSegment(++segment,SEGMENTS[leg2.part],leg2.via),plan.addLeg(segment,this.leg(leg2,i===0),void 0,leg2.part==="missed"?LegDefinitionFlags.
MissedApproach:LegDefinitionFlags.None),plan.setLegUserData(i,LEG,leg2),(leg2.feet||leg2.speed)&&plan.setLegVerticalData(i,__spreadValues(__spreadValues({},leg2.
feet&&{altDesc:LIMITS3[(_a2=leg2.limit)!=null?_a2:"at"],altitude1:leg2.feet/FEET}),leg2.speed&&{speed:leg2.speed,speedDesc:SpeedRestrictionType.AtOrBelow})),last2=
leg2}),plan.setUserData(REST,rest),legs2.length&&(plan.setLateralLeg(active2),plan.setCalculatingLeg(active2)),plan.closeBatch(batch)}procedures(plan,_c){var _d=_c,
{origin,destination}=_d,rest=__objRest(_d,["origin","destination"]);let{departure,arrival,approach}=rest;origin&&departure?plan.setDeparture(value2(origin),departure.
index,departure.transitionIndex,departure.runwayIndex):plan.setDeparture(),destination&&arrival?plan.setArrival(value2(destination),arrival.index,arrival.transitionIndex,
arrival.runwayIndex):plan.setArrival(),destination&&approach?plan.setApproach(value2(destination),approach.index,approach.transitionIndex):plan.setApproach()}leg({
raw,icao:icao2,gap,at},first){return gap?FlightPlan.createLeg({type:LegType.Discontinuity}):raw?FlightPlan.createLeg(raw):FlightPlan.createLeg(__spreadValues({type:first?
LegType.IF:LegType.TF,fixIcaoStruct:icao2&&value2(icao2)},at))}},SHELF=simShelf("DO328_FMS_PLANS");function simBrain(routes){let bus=new EventBus((()=>({sendSyncedEvent:()=>{}})),
!1);return new Brain(new SimBase(bus),new SimKeeper(bus),new Planned(routes),SHELF)}var Mirror=class{constructor(url,open2){this.tried=-1/0;this.sent="";this.url=url,this.open=open2}show(words,now){if(!this.socket||this.socket.readyState>1){if(now-
this.tried<5)return;[this.tried,this.sent]=[now,""];try{this.socket=this.open(this.url)}catch(e){this.socket=void 0;return}}this.socket.readyState!==1||words===
this.sent||(this.socket.send(words),this.sent=words)}};var SAVED=["AILERON_TRIM_RESET_GUARD","AIR_AVIONIC_FAN","AIR_BLEED_APU","AIR_CABIN","AIR_COCKPIT","AIR_EFIS_FAN","AIR_FLOW_MODE","AIR_PACK_LH","AIR_PACK_RH","AI\
R_RECIRC","AIR_TEMP_CABIN","AIR_TEMP_COCKPIT","AIR_XBLEED","ANNUNCIATOR_BRIGHTNESS","ANTI_SKID","APU_MASTER","ARM_REST_L_LEFT","ARM_REST_L_RIGHT","ARM_REST_R_LE\
FT","ARM_REST_R_RIGHT","BREAKER_A01","BREAKER_A02","BREAKER_A03","BREAKER_A04","BREAKER_A05","BREAKER_A06","BREAKER_A07","BREAKER_A08","BREAKER_A09","BREAKER_A1\
0","BREAKER_A11","BREAKER_A12","BREAKER_A13","BREAKER_A14","BREAKER_A15","BREAKER_A16","BREAKER_A17","BREAKER_A18","BREAKER_A19","BREAKER_A20","BREAKER_A21","BR\
EAKER_A22","BREAKER_A23","BREAKER_A24","BREAKER_A25","BREAKER_A27","BREAKER_A28","BREAKER_B01","BREAKER_B02","BREAKER_B03","BREAKER_B04","BREAKER_B05","BREAKER_\
B06","BREAKER_B07","BREAKER_B09","BREAKER_B10","BREAKER_B11","BREAKER_B12","BREAKER_B14","BREAKER_B18","BREAKER_B19","BREAKER_B20","BREAKER_B21","BREAKER_B22","\
BREAKER_B23","BREAKER_B25","BREAKER_B26","BREAKER_B27","BREAKER_B28","BREAKER_C01","BREAKER_C02","BREAKER_C03","BREAKER_C04","BREAKER_C05","BREAKER_C06","BREAKE\
R_C07","BREAKER_C08","BREAKER_C09","BREAKER_C10","BREAKER_C11","BREAKER_C13","BREAKER_C14","BREAKER_C15","BREAKER_C16","BREAKER_C17","BREAKER_C18","BREAKER_C19",
"BREAKER_C20","BREAKER_C21","BREAKER_C22","BREAKER_C23","BREAKER_C24","BREAKER_C25","BREAKER_C26","BREAKER_C27","BREAKER_C28","BREAKER_D01","BREAKER_D02","BREAK\
ER_D03","BREAKER_D05","BREAKER_D06","BREAKER_D07","BREAKER_D08","BREAKER_D09","BREAKER_D10","BREAKER_D11","BREAKER_D12","BREAKER_D13","BREAKER_D14","BREAKER_D15",
"BREAKER_D16","BREAKER_D17","BREAKER_D18","BREAKER_D19","BREAKER_D20","BREAKER_D21","BREAKER_D22","BREAKER_D23","BREAKER_D24","BREAKER_D25","BREAKER_D26","BREAK\
ER_D27","BREAKER_D28","BREAKER_E01","BREAKER_E02","BREAKER_E03","BREAKER_E04","BREAKER_E05","BREAKER_E06","BREAKER_E07","BREAKER_E08","BREAKER_E09","BREAKER_E10",
"BREAKER_E11","BREAKER_E12","BREAKER_E13","BREAKER_E14","BREAKER_E15","BREAKER_E16","BREAKER_E17","BREAKER_E18","BREAKER_E19","BREAKER_E20","BREAKER_E21","BREAK\
ER_E22","BREAKER_E23","BREAKER_E24","BREAKER_E25","BREAKER_E27","BREAKER_E28","BREAKER_REAR_S1","BREAKER_REAR_S2","BREAKER_REAR_S5","BREAKER_REAR_S7","BREAKER_R\
EAR_T1","BREAKER_REAR_T2","BREAKER_REAR_T5","BREAKER_REAR_T6","BREAKER_REAR_U1","BREAKER_REAR_U2","BREAKER_REAR_U3","BREAKER_REAR_U5","BREAKER_REAR_V1","BREAKER\
_REAR_V2","BREAKER_REAR_V3","BREAKER_REAR_V4","BREAKER_REAR_V5","BREAKER_REAR_V7","BREAKER_REAR_V8","BREAKER_REAR_W1","BREAKER_REAR_W3","BREAKER_REAR_W5","BREAK\
ER_REAR_W6","BREAKER_REAR_W7","BREAKER_REAR_W8","BREAKER_REAR_X1","BREAKER_REAR_X2","BREAKER_REAR_X3","BREAKER_REAR_X4","BREAKER_REAR_X5","BREAKER_REAR_X6","BRE\
AKER_REAR_Y1","BREAKER_REAR_Y2","BREAKER_REAR_Y3","BREAKER_REAR_Y4","BREAKER_REAR_Y5","BREAKER_REAR_Y6","BREAKER_REAR_Z1","BREAKER_REAR_Z2","BREAKER_REAR_Z4","B\
REAKER_REAR_Z6","BREAKER_REAR_Z8","BREAKER_WALL_L_F1","BREAKER_WALL_L_F2","BREAKER_WALL_L_F5","BREAKER_WALL_L_F6","BREAKER_WALL_L_F7","BREAKER_WALL_L_G6","BREAK\
ER_WALL_L_G9","BREAKER_WALL_L_I1","BREAKER_WALL_L_I2","BREAKER_WALL_L_K1","BREAKER_WALL_L_K2","BREAKER_WALL_L_K3","BREAKER_WALL_L_K4","BREAKER_WALL_L_K5","BREAK\
ER_WALL_L_K6","BREAKER_WALL_L_K7","BREAKER_WALL_L_K8","BREAKER_WALL_L_K9","BREAKER_WALL_L_L1","BREAKER_WALL_L_L2","BREAKER_WALL_L_L3","BREAKER_WALL_L_L5","BREAK\
ER_WALL_R_M7","BREAKER_WALL_R_M9","BREAKER_WALL_R_N1","BREAKER_WALL_R_N2","BREAKER_WALL_R_N3","BREAKER_WALL_R_N5","BREAKER_WALL_R_N8","BREAKER_WALL_R_N9","BREAK\
ER_WALL_R_O2","BREAKER_WALL_R_O4","BREAKER_WALL_R_P1","BREAKER_WALL_R_P2","BREAKER_WALL_R_P3","BREAKER_WALL_R_P5","BREAKER_WALL_R_Q1","BREAKER_WALL_R_Q3","BREAK\
ER_WALL_R_Q4","BREAKER_WALL_R_Q5","BREAKER_WALL_R_Q6","BREAKER_WALL_R_Q7","BREAKER_WALL_R_Q9","BREAKER_WALL_R_R1","BREAKER_WALL_R_R2","BREAKER_WALL_R_R3","BREAK\
ER_WALL_R_R4","BREAKER_WALL_R_R5","BREAKER_WALL_R_R6","BREAKER_WALL_R_R7","BREAKER_WALL_R_R8","BREAKER_WALL_R_R9","COLD_CROSS","COM1_HOT","DIM_EFIS1","DIM_EFIS1\
_INNER","DIM_EFIS2","DIM_EFIS2_INNER","DIM_EICAS","DIM_STBY","ECU_LH","ECU_RH","ELEC_AC_TIE","ELEC_ALT_LH","ELEC_ALT_RH","ELEC_DC_TIE","ELEC_GEN_APU","ELEC_INV_\
1","ELEC_INV_2","ELEC_NON_ESS_1","ELEC_NON_ESS_2","ELEC_TRU","ELEC_TRU_GUARD","ELEVATOR_TRIM_RESET_GUARD","EMERGENCY_LIGHTS","ENGINE_TRIM_LH","ENGINE_TRIM_RH","\
FEATHER_AUTO","FEATHER_LH_GUARD","FEATHER_RH_GUARD","FIRE_APU_GUARD","FIRE_LH_GUARD","FIRE_RH_GUARD","FLAPS_OVERRIDE","FMS1_BRT","FUEL_ELPMP_AUTO_LH","FUEL_ELPM\
P_AUTO_RH","FUEL_ELPMP_LH","FUEL_ELPMP_RH","FUEL_JETPMP_LH","FUEL_JETPMP_RH","FUEL_XFEED","GEAR_LOCK_RELEASE","GS_CNCL_L","GS_CNCL_R","HEADPHONE_L","HEADPHONE_R",
"HYD_MAIN","HYD_STBY_PUMP","HYD_VALVE","HYD_VALVE_GUARD","ICE_BLEED_LH","ICE_BLEED_RH","ICE_HORNS_LH","ICE_HORNS_RH","ID_VOICE_L","ID_VOICE_R","MARKER_L","MARKE\
R_MUTE_L","MARKER_MUTE_R","MARKER_R","MIC_MASK_L","MIC_MASK_R","NWS","OXY_DROP_OUT","OXY_DROP_OUT_GUARD","OXY_PAX_SUPPLY","OXY_PAX_SUPPLY_GUARD","PRESS_AUTO_MAN",
"PRESS_CAB_DUMP_GUARD","PROP_OVERSPEED_TEST_GUARD","RUDDER_LIMIT","SIDETONE_L","SIDETONE_R","SIGN_NO_SMOKING","SIGN_SEAT_BELT","SOURCE_ADC","SOURCE_ATT_HDG","SO\
URCE_DAU","SOURCE_MFD1","SOURCE_MFD2","SOURCE_SG","SPEAKER_L","SPEAKER_R","STICK_PUSHER","TEST_COVER_L","TEST_COVER_R","VOL_ADF1_L","VOL_ADF1_R","VOL_ADF2_L","V\
OL_ADF2_R","VOL_AUX_L","VOL_AUX_R","VOL_DME_L","VOL_DME_R","VOL_HF_L","VOL_HF_R","VOL_INT_L","VOL_INT_R","VOL_MLS_L","VOL_MLS_R","VOL_NAV1_L","VOL_NAV1_R","VOL_\
NAV2_L","VOL_NAV2_R","VOL_VHF1_L","VOL_VHF1_R","VOL_VHF2_L","VOL_VHF2_R","WIPER_LH","WIPER_RH"],SWITCHED=[{variable:"A:LIGHT NAV",event:"NAV_LIGHTS_SET"},{variable:"\
A:LIGHT BEACON",event:"BEACON_LIGHTS_SET"},{variable:"A:LIGHT STROBE",event:"STROBES_SET"},{variable:"A:LIGHT TAXI",event:"TAXI_LIGHTS_SET"},{variable:"A:LIGHT \
WING",event:"WING_LIGHTS_SET"},{variable:"A:LIGHT LOGO",event:"LOGO_LIGHTS_SET"},{variable:"A:ELECTRICAL MASTER BATTERY:1",event:"TOGGLE_MASTER_BATTERY",index:1},
{variable:"A:ELECTRICAL MASTER BATTERY:2",event:"TOGGLE_MASTER_BATTERY",index:2},{variable:"A:ELECTRICAL GENERATOR SWITCH:1"},{variable:"A:ELECTRICAL GENERATOR \
SWITCH:2"}],TANKS=[1,2,3,4,5,6].map(n=>"A:FUELSYSTEM TANK QUANTITY:"+n),FAULTS2=["GEN_LH","GEN_RH","GCU_LH","GCU_RH","GEN_HOT_LH","GEN_HOT_RH","BAT_1","BAT_2","\
BAT_HOT_1","BAT_HOT_2","ALT_LH","ALT_RH","INV_1","INV_2","TRU","SHORT_MAIN_1","SHORT_MAIN_2","SHORT_BUS_1","SHORT_BUS_2","SHORT_ESS","ESS_FEED","DC_TIE","HYD_MA\
IN_PUMP","HYD_STBY_PUMP","HYD_REGULATOR","HYD_SENSOR","HYD_LEAK","HYD_AUX_LEAK","HYD_PRIO_VALVE","HYD_PRIO_CLOSES","PROXI_A","PROXI_B","PROXI_C","PROXI_LOCK","P\
ROXI_WOW","PROXI_BYPASS","PSEU","WOW_1","WOW_2","GEAR_VALVE","GEAR_UPLOCK","FLAP_JAM","FLAP_CTRL","ANTI_SKID","NWS","NWS_BYPASS","NWS_PWR_UP","BRAKE_PROBE_1","B\
RAKE_PROBE_2","BRAKE_PROBE_3","BRAKE_PROBE_4","PARK_BRAKE_LEAK","ENG_FLAMEOUT_LH","ENG_FLAMEOUT_RH","ENG_HOT_START_LH","ENG_HOT_START_RH","ENG_HUNG_START_LH","E\
NG_HUNG_START_RH","ECU_LH","ECU_RH","ENG_OIL_LH","ENG_OIL_RH","PROP_FEATHER_LH","PROP_FEATHER_RH","PROP_LEVER_LH","PROP_LEVER_RH","PROP_FEATHERS_LH","PROP_FEATH\
ERS_RH","ENG_SURGE_LH","ENG_SURGE_RH","PROP_OIL_LH","PROP_OIL_RH","PROP_OVERSPEED_LH","PROP_OVERSPEED_RH","PROP_LOW_PITCH_LH","PROP_LOW_PITCH_RH","JETPMP_LH","J\
ETPMP_RH","ELPMP_LH","ELPMP_RH","ELPMP_AUTO_LH","ELPMP_AUTO_RH","FUEL_TRANSFER_LH","FUEL_TRANSFER_RH","FUEL_QTY_LH","FUEL_QTY_RH","FUEL_SENSOR_LH","FUEL_SENSOR_\
RH","FUEL_LOW_LH","FUEL_LOW_RH","FUEL_SOV_LH","FUEL_SOV_RH","FUEL_XFEED","ELPMP_ON_LH","ELPMP_ON_RH","JETPMP_ON_LH","JETPMP_ON_RH","FUEL_LEAK_WING_LH","FUEL_LEA\
K_WING_RH","FUEL_LEAK_ENG_LH","FUEL_LEAK_ENG_RH","FUEL_CONTAMIN_LH","FUEL_CONTAMIN_RH","FUEL_FILTER_LH","FUEL_FILTER_RH","FUEL_LP_FILTER_LH","FUEL_LP_FILTER_RH",
"BLEED_HP_LH","BLEED_HP_RH","BLEED_SOV_LH","BLEED_SOV_RH","BLEED_REG_LH","BLEED_REG_RH","BLEED_LEAK_LH","BLEED_LEAK_RH","BLEED_CROSS","PACK_LH","PACK_RH","FAN_E\
FIS","FAN_AVIONIC","CPCS_AUTO","OUTFLOW_REAR","OUTFLOW_FRONT","HULL","BOOT_WING","BOOT_INTAKE_LH","BOOT_INTAKE_RH","HEAT_PROP_LH","HEAT_PROP_RH","HEAT_HORN_LH",
"HEAT_HORN_RH","HEAT_WINDSHIELD_LH","HEAT_WINDSHIELD_RH","HEAT_PITOT_LH","HEAT_PITOT_RH","HEAT_PITOT_STBY","ICE_DETECTOR","OXYGEN_LEAK","MASK_SWITCH","GPWS","TC\
AS","FGC","FGC_DATA","AP_SERVO_AIL","AP_SERVO_ELEV","YD_SERVO","RUDDER_LIMIT","RUDDER_LIMIT_STUCK","DOOR_SWITCH","APU_OIL","APU_OVERSPEED","APU_HOT_START","APU_\
NO_LIGHT","APU_FIRE","FIRE_ENG_LH","FIRE_ENG_RH","FIRE_SHORT_LH","FIRE_SHORT_RH","FIRE_SHORT_APU","FIRE_OPEN_LH","FIRE_OPEN_RH","FIRE_OPEN_APU","BOTTLE_LH_1","B\
OTTLE_LH_2","BOTTLE_RH_1","BOTTLE_RH_2","BOTTLE_APU","FUEL_SOV_APU","GEN_APU","GEN_APU_HOT","BLEED_SOV_APU","BLEED_LEAK_APU","SMOKE_LAV","SMOKE_CARGO","FIRE_LAV",
"FIRE_CARGO","SMOKE_LAV_DET","SMOKE_CARGO_DET","ADC_1","ADC_2","PITOT_LH","PITOT_RH","PITOT_STBY","STATIC_LH","STATIC_RH","STATIC_STBY","ADC_WRONG_1","ADC_WRONG\
_2","AHRS_1","AHRS_2","AHRS_WRONG_1","AHRS_WRONG_2","RAD_ALT_1","RAD_ALT_2","RAD_ALT_WRONG_1","RAD_ALT_WRONG_2","NAV_WRONG_1","NAV_WRONG_2","DAU_1A","DAU_1B","D\
AU_2A","DAU_2B","DAU_DIFF_ENG_LH","DAU_DIFF_ENG_RH","DAU_DIFF_FUEL_LH","DAU_DIFF_FUEL_RH","DAU_DIFF_TRIM","DAU_DIFF_AIR","TAT_PROBE_1","TAT_PROBE_2","WXR","IAC_\
1","IAC_2","SG_1","SG_2","FWC_1","FWC_2","FWC_DIFF","DISP_CTRL_1","DISP_CTRL_2","REV_CTRL","JAM_AILERON","JAM_ELEVATOR","JAM_RUDDER","TRIM_AILERON","TRIM_ELEVAT\
OR","TRIM_RUDDER","TRIM_ELEV_ASYM","TRIM_SPEED","SPOILER_RUN_LH","SPOILER_RUN_RH","SPOILER_JAM_LH","SPOILER_JAM_RH","AOA_LH","AOA_RH","SHAKER_LH","SHAKER_RH","P\
USHER","PUSHER_RESET","PUSHER_ICE","AOA_DIFF","COM_1","COM_2","NAV_1","NAV_2","ADF_1","ADF_2","DME_1","DME_2","ATC_1","ATC_2","RMU_1","RMU_2","AUDIO_1","AUDIO_2"];var SETTLE=8,VERSION=1,gone=value3=>value3===1||value3===2,KEPT=[...SAVED.map(name=>["L:DO328_"+name,"number"]),...SWITCHED.map(one=>[one.variable,"bool"]),...TANKS.
map(name=>[name,"gallons"])],Keeper=class{constructor(sim,shelf=simShelf){this.restored=!1;this.saved="";this.sim=sim,this.shelf=shelf}number(name,unit="number"){
return Number(this.sim.read(name,unit))||0}failures(){return this.number("L:DO328_STATE_FAILURES")>.5}step(){var _a;if(!this.sim.flying())return;let time=this.number(
"E:SIMULATION TIME","seconds");(_a=this.began)!=null||(this.began=time);let forget=this.number("L:DO328_STATE_FORGET")>.5,off=this.number("L:DO328_STATE_OFF")>.5;
if(!forget&&(off||time-this.began<SETTLE))return;let shelf=this.shelf("DO328_STATE:"+(String(this.sim.read("A:LIVERY NAME","string")||"")||"default"));if(forget){
this.saved!=="forgotten"&&shelf.write(""),this.saved="forgotten";return}if(!this.restored&&(this.restored=!0,this.number("SIM ON GROUND","bool")>.5&&[1,2].every(
n=>this.number("GENERAL ENG COMBUSTION:"+n,"bool")<.5))){this.restore(shelf.read());return}let values={};for(let[name,unit]of KEPT)values[name]=this.number(name,
unit);if(this.failures())for(let name of FAULTS2){let value3=this.number("L:DO328_FAIL_"+name);gone(value3)&&(values["L:DO328_FAIL_"+name]=value3)}let words=JSON.
stringify({version:VERSION,values});words!==this.saved&&shelf.write(this.saved=words)}restore(words){let all={};try{let record=Object(JSON.parse(words||"{}"));record.
version===VERSION&&(all=Object(record.values))}catch(e){}let differs=(name,unit)=>{let value3=all[name];return typeof value3=="number"&&Number.isFinite(value3)&&
value3!==this.number(name,unit)?value3:void 0};for(let name of SAVED){let value3=differs("L:DO328_"+name,"number");value3!==void 0&&this.sim.write("L:DO328_"+name,
value3)}if(this.failures())for(let name of FAULTS2){let value3=all["L:DO328_FAIL_"+name];gone(value3)&&this.sim.write("L:DO328_FAIL_"+name,value3)}for(let name of TANKS){
let value3=differs(name,"gallons");value3!==void 0&&this.sim.write(name,value3,"gallons")}for(let{variable,event,index}of SWITCHED){let value3=differs(variable,
"bool");value3!==void 0&&this.sim.write(event?"K:"+event:variable,event&&index!=null?index:value3)}}};var LENGTH=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LENGTH_EXTRA=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,
5,5,5,5,0],DISTANCE=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DISTANCE_EXTRA=[0,0,0,0,1,
1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],ORDER=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];function code(lengths){let count=new Array(16).
fill(0),next=new Array(16).fill(0),bits=0;for(let i=0;i<lengths.length;i++)count[lengths[i]]++,bits=Math.max(bits,lengths[i]);count[0]=0;for(let long=1;long<=bits;long++)
next[long]=next[long-1]+count[long-1]<<1;let map=new Int32Array(1<<bits);for(let symbol=0;symbol<lengths.length;symbol++){let long=lengths[symbol];if(!long)continue;
let forward=next[long]++,back=0;for(let i=0;i<long;i++,forward>>=1)back=back<<1|forward&1;for(let at=back;at<map.length;at+=1<<long)map[at]=symbol<<4|long}return{
bits,map}}var FIXED=code(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8)),FIXED_DISTANCE=code(new Array(30).fill(5));function inflate(data,size){let out=new Uint8Array(
size),at=0,held2=0,bits=0,made=0,wrong=()=>new Error("deflate: the file is damaged"),fill=wanted=>{for(;bits<wanted&&at<data.length;bits+=8)held2|=data[at++]<<bits},
take=wanted=>{if(fill(wanted),bits<wanted)throw wrong();let value3=held2&(1<<wanted)-1;return held2>>>=wanted,bits-=wanted,value3},decode=({bits:most,map})=>{fill(
most);let entry=map[held2&(1<<most)-1],long=entry&15;if(!long||long>bits)throw wrong();return held2>>>=long,bits-=long,entry>>4},put=value3=>{if(made>=size)throw wrong();
out[made++]=value3},own3=()=>{let symbols=take(5)+257,distances=take(5)+1,named2=take(4)+4,of3=new Array(19).fill(0);for(let i=0;i<named2;i++)of3[ORDER[i]]=take(
3);let namer=code(of3),lengths=[];for(;lengths.length<symbols+distances;){let one=decode(namer);if(one<16)lengths.push(one);else{let value3=one===16?lengths[lengths.
length-1]:0,times=one===16?3+take(2):one===17?3+take(3):11+take(7);for(let i=0;i<times;i++)lengths.push(value3)}}return[code(lengths.slice(0,symbols)),code(lengths.
slice(symbols))]};for(let last2=0;!last2;){last2=take(1);let kind=take(2);if(kind===0){at-=bits>>3,held2=bits=0;let long=data[at]|data[at+1]<<8;if(at+4+long>data.
length||made+long>size)throw wrong();out.set(data.subarray(at+4,at+4+long),made),at+=4+long,made+=long;continue}if(kind===3)throw wrong();let[symbols,distances]=kind===
1?[FIXED,FIXED_DISTANCE]:own3();for(;;){let symbol=decode(symbols);if(symbol<256)put(symbol);else{if(symbol===256)break;{let long=LENGTH[symbol-257]+take(LENGTH_EXTRA[symbol-
257]),far=decode(distances),back=made-DISTANCE[far]-take(DISTANCE_EXTRA[far]);if(back<0||made+long>size)throw wrong();for(let i=0;i<long;i++)out[made+i]=out[back+
i];made+=long}}}}if(made!==size)throw wrong();return out}var AT_ONCE=2,TRIES2=3;function unpack2(data,wide){let size=wide*wide,plain=inflate(data,3*size),heights=new Int16Array(size);for(let at=0,height3=0;at<size;at++)
at%wide===0&&(height3=0),height3+=plain[at]<<8|plain[size+at],heights[at]=height3;return{heights,kinds:plain.slice(2*size),used:0}}var two=(value3,digits)=>String(
Math.abs(value3)).padStart(digits,"0"),Ground=class{constructor(load,most=48){this.asked=!1;this.kept=new Map;this.refused=new Map;this.coming=0;this.clock=0;this.
load=load,this.most=most}get there(){return this.index===void 0?void 0:this.index!==null}at(lat,lon){let index=this.index;if(!index){this.ask();return}let per=index.
samples/index.side,round2=360*per,last2=180*per-1,x=((lon+180)%360+360)%360*per-.5,y=(90-lat)*per-.5,left=Math.floor(x),top=Math.floor(y),right=x-left,down2=y-top,
height3=0,land=0,water=0,town=0,missing=!1;for(let corner=0;corner<4;corner++){let share=(corner&1?right:1-right)*(corner&2?down2:1-down2);if(share<=0)continue;
let column=(left+(corner&1)+round2)%round2,row=Math.min(last2,Math.max(0,top+(corner>>1))),across=Math.floor(column/index.samples),from=180/index.side-1-Math.floor(
row/index.samples),key=from*(360/index.side)+across;if(index.tiles[key]!=="1"){water+=share;continue}let tile=this.tile(key,from,across,index);if(!tile){missing=
!0;continue}let at=row%index.samples*index.samples+column%index.samples,kind=tile.kinds[at];if(kind===0){water+=share;continue}height3+=share*tile.heights[at]*index.
step,land+=share,kind===2&&(town+=share)}return missing?void 0:{height:land?height3/land:0,water,town}}tile(key,row,column,{side,samples}){let kept=this.kept.get(
key);if(kept)return kept.used=++this.clock,kept;if(kept===null||this.coming>=AT_ONCE)return;let lat=row*side-90,lon=column*side-180,file2=`${lat<0?"S":"N"}${two(
lat,2)}${lon<0?"W":"E"}${two(lon,3)}.bin`;this.kept.set(key,null),this.coming++,this.load(file2).then(data=>{let tile=unpack2(data,samples);tile.used=++this.clock,
this.keep(key,tile)}).catch(wrong=>{var _a;console.warn(`DO328 radar: ${file2}: ${wrong}`);let tries=((_a=this.refused.get(key))!=null?_a:0)+1;this.refused.set(
key,tries),tries<TRIES2?this.kept.delete(key):this.index=null}).then(()=>{this.coming--})}keep(key,tile){let held2=[...this.kept].filter(one=>one[1]!==null);held2.
length>=this.most&&this.kept.delete(held2.reduce((old,one)=>one[1].used<old[1].used?one:old)[0]),this.kept.set(key,tile)}ask(){this.asked||this.index===null||(this.
asked=!0,this.load("index.json").then(data=>{let text4="";for(let i=0;i<data.length;i++)text4+=String.fromCharCode(data[i]);this.index=JSON.parse(text4)}).catch(
wrong=>{this.index=null,console.warn("DO328 radar: no terrain, so the simulator's map: "+wrong)}))}};var EARTH=8494666666666666e-9,LAND=-16,ROUGH=10,TOWN=-3,WATER=-35,SHOWN={ground:{from:[-33,-24,-15],even:60},weather:{from:[-28,-20,-13],even:30}},GAIN=20,RAYS=[
[-7.9/4,.25],[0,.5],[7.9/4,.25]],METRES2=1852,TURN6=Math.PI/180,ratio=decibels=>10**(decibels/10);function grain(step,seed){let mixed=Math.imul(step+1,2654435761)^
Math.imul(seed+7,2246822507);return mixed=Math.imul(mixed^mixed>>>15,739982445),((mixed^mixed>>>13)>>>0)/2147483648-1}function ray(ground2,from,bearing,step,tilt,weight,power){
let north=Math.cos(bearing*TURN6)/(60*METRES2),east=Math.sin(bearing*TURN6)/(60*METRES2),horizon=-Math.PI/2,before,whole2=!0;for(let bin=0;bin<160;bin++){let far=(bin+
.5)*step,lat=from.lat+far*north,spot2=ground2.at(lat,from.lon+far*east/Math.max(.05,Math.cos((from.lat+lat)/2*TURN6)));if(!spot2){whole2=!1;continue}let{water,town}=spot2,
wet=water>=.5,height3=wet?before!=null?before:0:spot2.height,slope=Math.atan((height3-(before!=null?before:height3))/step);wet||(before=height3);let angle=Math.
atan((height3-far*far/(2*EARTH)-from.altitude)/far);if(angle<=horizon)continue;horizon=angle;let grazing=slope-angle-far/EARTH;if(grazing<=0)continue;let off=(angle/
TURN6-tilt)/7.9,land=(1-town)*ratio(LAND+Math.min(ROUGH,Math.abs(slope)/TURN6))+town*ratio(TOWN);power[bin]+=weight*((1-water)*land+water*ratio(WATER))*Math.sin(
grazing)*ratio(-24.08*off*off)}return whole2}function echo(ground2,from,bearing,range,antenna,seed){let power=new Float32Array(160),step=range/160,whole2=!0;for(let[
aside,weight]of RAYS)whole2=ray(ground2,from,bearing+aside,step,antenna.tilt,weight,power)&&whole2;if(!whole2)return;let{from:colours,even}=antenna.weather?SHOWN.
weather:SHOWN.ground,gain=antenna.gain===void 0?0:(antenna.gain-50)/50*GAIN;return Uint8Array.from(power,(value3,bin)=>{if(value3<=0)return 0;let miles=(bin+.5)*
step/METRES2,level=10*Math.log10(value3)+gain-(miles>even?30*Math.log10(miles/even):0)+(seed===void 0?0:3*grain(bin,seed));return level>=colours[2]?3:level>=colours[1]?
2:level>=colours[0]?1:0})}var Sweep=class{constructor(){this.step=0;this.way=1;this.sweep=0;this.part=0}next(seconds,open2){let lines=2*open2/1,due=[];for(this.part+=seconds*24/1,this.step=
Math.min(this.step,lines-1);this.part>=1-1e-9;this.part--)due.push({angle:(this.step+.5)*1-open2,sweep:this.sweep}),this.step+=this.way,(this.step<0||this.step>=
lines)&&(this.way=-this.way,this.step+=this.way,this.sweep++);return due}};var OVER=.15,TURN7=Math.PI/180;function paintLine(on,middle2,radius,angle,levels,colours,ground2){let from=(angle-1/2-OVER-90)*TURN7,to=(angle+1/2+OVER-90)*TURN7,
slice=(near,far)=>{on.beginPath(),on.arc(middle2,middle2,far,from,to),on.arc(middle2,middle2,near,to,from,!0),on.closePath(),on.fill()};ground2===void 0&&(on.globalCompositeOperation=
"destination-out"),on.fillStyle=ground2!=null?ground2:"#000000",slice(0,radius),on.globalCompositeOperation="source-over";for(let start=0,at=1;at<=levels.length;at++)
at<levels.length&&levels[at]===levels[start]||(levels[start]&&(on.fillStyle=colours[levels[start]-1],slice(start*radius/levels.length,at*radius/levels.length)),
start=at)}var GROUND=[COLOURS.cyan,COLOURS.yellow,COLOURS.magenta],WEATHER=[COLOURS.green,COLOURS.yellow,COLOURS.red],METRES3=1852,FEET2=.3048,TerrainScope=class{constructor(ground2){
this.sweep=new Sweep;this.told="";this.ground=ground2}show(beam,make,wide,high,seconds,dots=1){var _a;if(beam&&this.ground.there!==!0&&this.ground.at(beam.lat,beam.
lon),!beam||this.ground.there!==!0)return this.sheet&&(this.sheet.style.display="none"),this.told="",!!(beam!=null&&beam.ground)&&this.ground.there===void 0;let{
x,y,radius,miles,open:open2,lat,lon,heading:heading2,gain,tilt,altitude}=beam,weather=!beam.ground,sheet=(_a=this.sheet)!=null?_a:this.sheet=make(),on=sheet.getContext(
"2d");if(!on)return!1;let wanted=[weather,miles,open2,radius,dots].join(),middle2=Math.round(radius*dots);wanted!==this.told&&(this.told=wanted,sheet.width=sheet.
height=middle2*2,on.clearRect(0,0,middle2*2,middle2*2),this.sweep=new Sweep);let share=(part,all)=>`${part/all*100}%`;Object.assign(sheet.style,{display:"",position:"\
absolute",left:share(x-radius,wide),top:share(y-radius,high),width:share(radius*2,wide),height:share(radius*2,high)});let from={lat,lon,altitude:altitude*FEET2};
for(let{angle,sweep}of this.sweep.next(seconds,open2)){let levels=echo(this.ground,from,heading2+angle,miles*METRES3,{tilt,gain,weather},sweep*512+Math.round(angle));
levels&&paintLine(on,middle2,middle2,angle,levels,weather?WEATHER:GROUND,weather?void 0:COLOURS.black)}return sheet.style.opacity=sheet.style.opacity==="1"?"0.9\
99":"1",!weather}};var MOST5=12,OFTEN=1,GIVEN_UP=5,FAR=40,HIGH4=1e4,US=.02,OVER2=100,FEET3=1/.3048,Feeler=class{constructor(made){this.asked=-1/0;this.busy=!1;this.places=Array.from(
{length:MOST5},()=>{});this.count=0;this.made=made}async update(now,read3,send){let gone2=now-this.asked;if(!(gone2>=0&&gone2<(this.busy?GIVEN_UP:OFTEN))){[this.
asked,this.busy]=[now,!0];try{let found=await(await this.made()).call("GET_AIR_TRAFFIC");this.asked===now&&Array.isArray(found)&&this.pass(found,read3,send)}catch(e){}
this.asked===now&&(this.busy=!1)}}pass(found,read3,send){let here={lat:read3("PLANE LATITUDE","degrees"),lon:read3("PLANE LONGITUDE","degrees")},altitude=read3(
"PLANE ALTITUDE","feet"),near=found.filter(one=>one&&[one.uId,one.lat,one.lon,one.alt].every(Number.isFinite)).map(one=>({one,distance:course(here,one).distance,
above:Math.abs(one.alt*FEET3-altitude)})).filter(({distance,above})=>distance<=FAR&&above<=HIGH4&&(distance>US||above>OVER2)).sort((a,b)=>a.distance-b.distance).
slice(0,MOST5).map(({one})=>one),{places}=this,set=(at,what,value3)=>send(`L:DO328_TCAS_${at+1}_${what}`,"number",value3);places.forEach((place3,at)=>{!place3||
near.some(one=>one.uId===place3.uId)||(places[at]=void 0,set(at,"ID",0))});for(let one of near){let at=places.findIndex(place3=>(place3==null?void 0:place3.uId)===
one.uId);at<0&&(at=places.indexOf(void 0),places[at]={uId:one.uId,number:this.count+=1}),set(at,"LAT",one.lat),set(at,"LON",one.lon),set(at,"ALT",one.alt*FEET3),
set(at,"ID",places[at].number)}send("L:DO328_TCAS_TIME","number",read3("E:SIMULATION TIME","seconds"))}},SLOTS=Array.from({length:MOST5},(_,at)=>at+1),OTHERS=Object.
assign({},...SLOTS.map(at=>Object.assign({},...["Lat","Lon","Alt","Seen"].map(what=>({[`other${what}${at}`]:[`L:DO328_TCAS_${at}_${what.toUpperCase()}`,"number"]}))))),
ALONE=Object.assign({},...Object.keys(OTHERS).map(key=>({[key]:0})));var RAIN=[["00000000",1],["22e03aff",4],["fff04aff",12],["ff2a1eff",50],["f03cf0ff",50]],GROUND2=["000000","25d9f0","fff04a","f03cf0"],STEP=2500,GAIN2=4,SHARP=1024,
AGAIN=1,METRES4=1852,colour=hex=>hex.match(/../g).reduce((sum,part,i)=>sum+parseInt(part,16)*256**i,0),rates=gain=>RAIN.map(([,most])=>most*GAIN2**((50-(gain!=null?
gain:50))/50)),place2=(lat,lon)=>typeof LatLong=="undefined"?{__Type:"LatLong",lat,long:lon}:new LatLong(lat,lon),Scope=class{constructor(name,listen,call){this.
asked=!1;this.told="";this.at=0;this.name=name,this.listen=listen,this.call=call}show(beam,make,wide,high,now){var _a;if(!beam&&!this.image)return;let{style}=(_a=
this.image)!=null?_a:this.image=make();if(!beam){style.display="none";return}this.asked||this.bind();let{x,y,radius,ground:ground2,heading:heading2}=beam,share=(part,all)=>`${part/
all*100}%`;Object.assign(style,{display:"",position:"absolute",left:share(x-radius,wide),top:share(y-radius,high),width:share(radius*2,wide),height:share(radius*
2,high),transform:ground2?`rotate(${-heading2}deg)`:""}),this.map!==void 0&&(this.choose(beam),!(Math.abs(now-this.at)<AGAIN)&&(this.at=now,this.tell("SET_MAP_P\
ARAMS",place2(beam.lat,beam.lon),beam.miles*METRES4)))}tell(name,...given){this.call(name,this.map,...given)}bind(){this.asked=!0,this.listen().then(from=>{var _a;
from.on("MapBinded",(one,map)=>{(one==null?void 0:one.friendlyName)!==this.name||this.map!==void 0||(this.map=map,this.tell("SHOW_MAP",!0),this.tell("SET_MAP_RE\
SOLUTION",SHARP,SHARP),this.tell("SET_MAP_CLEAR_COLOR",0))}),from.on("MapUpdated",(map,address)=>{map===this.map&&this.image&&this.image.src!==address&&(this.image.
src=address)}),(_a=from.trigger)==null||_a.call(from,"JS_BIND_BINGMAP",this.name,0)}).catch(wrong=>{this.asked=!1,console.warn("DO328 radar: "+wrong)})}choose({
ground:ground2,gain,open:open2,miles}){let wanted=[ground2,gain,open2,miles].join();wanted!==this.told&&(this.told=wanted,this.at=-AGAIN,this.tell("SET_MAP_HEIG\
HT_COLORS",ground2?GROUND2.map(colour):[0,0]),this.tell("SET_MAP_ALTITUDE_RANGE",-STEP,STEP*(GROUND2.length-1)),this.tell("SET_MAP_WEATHER_RADAR_COLORS",RAIN.map(
([hex])=>colour(hex)),rates(gain)),this.tell("SHOW_MAP_WEATHER",ground2?LOOKS.off:LOOKS.ahead,open2*Math.PI/90))}},LOOKS={off:"Off",ahead:"Horizontal"};function listener(name){let made;return()=>made!=null?made:made=new Promise(done=>{let one=RegisterViewListener(name,()=>setTimeout(()=>done(one),0),!0);setTimeout(
()=>done(one),2e3)}).catch(wrong=>{throw made=void 0,wrong})}var ROUTES=listener("JS_LISTENER_PLANNEDROUTE"),[PLANS,PLACES3,TRAFFIC,MAPS]=["FLIGHTPLAN","FACILIT\
Y","AIR_TRAFFIC","MAPS"].map(one=>listener("JS_LISTENER_"+one)),routeOf=unit=>new Route([...unit?[]:[{number:1,name:"GET_EFB_ROUTE",ask:planned(async()=>(await ROUTES()).
call("GET_EFB_ROUTE"),new Facilities2(PLACES3))}],{number:2,name:"GET_FLIGHTPLAN",ask:async()=>read2(await(await PLANS()).call("GET_FLIGHTPLAN"))}]),KEYS2=listener(
"JS_LISTENER_KEYEVENT"),TOGA="AUTO_THROTTLE_TO_GA",PRESSED="L:DO328_GA_PRESSED";async function hearToga(){await KEYS2(),Coherent.on("keyIntercepted",key=>{key===
TOGA&&SimVar.SetSimVarValue(PRESSED,"number",figure(PRESSED,"number")+1)}),await Coherent.call("INTERCEPT_KEY_EVENT",TOGA,0)}var TERRAIN="/Pages/VCockpit/Instru\
ments/Do328/terrain/";function file(name){return new Promise((done,failed2)=>{let asked=new XMLHttpRequest,none=()=>failed2(new Error("not read: "+name));asked.
open("GET",TERRAIN+name),asked.responseType="arraybuffer",asked.onload=()=>{var _a;return(_a=asked.response)!=null&&_a.byteLength&&asked.status!==404?done(new Uint8Array(
asked.response)):none()},asked.onerror=none,asked.send()})}var ground,SELDOM=.5,seldom=([name,unit])=>unit==="supply"||/^L:DO328_(FAIL_|TCAS_\d)/.test(name),feels=(name,index)=>name===
"mfd"&&index===1,keeps=name=>name==="volts",LONGEST2=1;function clean(value3,unit){if(unit==="string")return typeof value3=="string"?value3:"";let number3=Number(
value3);return Number.isFinite(number3)?number3:0}var figure=(...one)=>Number(ask(one));function ask([name,unit,instead],led=!1){if(led&&LED[name]){let value3=clean(
SimVar.GetSimVarValue(LED[name],"number"),"number");return unit==="string"?unpack(Number(value3)):value3}if(unit==="supply")return fed(name,figure);let guidance=unit===
"guidance";return instead!=null&&instead.length&&!(guidance?figure(GUIDES,"number")>0:running(figure))?instead.reduce((sum,one)=>sum+figure(...one),0):clean(SimVar.
GetSimVarValue(name,guidance?"number":unit),unit)}var SENSOR=["GLASSCOCKPIT AUTOMATIC BRIGHTNESS","number"],DARK2=.1,HALF=50,within=part=>Math.min(1,Math.max(0,
part)),brightness=(dimmer,sensor=1)=>(.1+.9*Math.sqrt(within(dimmer/100)))*(DARK2+(1-DARK2)*within(sensor)**2);function paint(canvas,shown2,picture,light=1){let on=canvas.
getContext("2d");if(!on)return;on.setTransform(canvas.width/shown2.width,0,0,canvas.height/shown2.height,0,0);let pen=new Pen(on);if(pen.cover(shown2.width,shown2.
height),light<=0)return;let{under}=picture!=null?picture:{};under&&pen.cut(under.x,under.y,under.radius,under.open),on.save(),shown2.draw(pen,picture),on.restore(),
light<1&&pen.cover(shown2.width,shown2.height,"black",1-light)}function show(canvas){canvas.style.opacity=canvas.style.opacity==="1"?"0.999":"1"}function register(name,all){
class Screen extends BaseInstrument{constructor(){super(...arguments);this.last=0;this.flown=new Flown;this.told="";this.kept={};this.keptAt=0;this.hears=!1;this.
keeperAt=0;this.feeler=new Feeler(TRAFFIC);this.blank=""}get templateID(){return"DO328_"+name.toUpperCase()}Update(){var _a,_b,_c,_d,_e,_f;super.Update();let canvas=this.
querySelector("canvas:not(.radar)"),now=Date.now()/1e3;if(feels(name,Number((_a=this.urlConfig)==null?void 0:_a.index)||1)&&(this.hears||(this.hears=!0,hearToga()),
this.feeler.update(now,(...one)=>figure(...one),(...one)=>{SimVar.SetSimVarValue(...one)})),keeps(name)&&now-this.keeperAt>=1&&(this.keeperAt=now,(_b=this.keeper)!=
null||(this.keeper=new Keeper({read:(variable,unit)=>clean(SimVar.GetSimVarValue(variable,unit),unit),write:(variable,value3,unit="number")=>{SimVar.SetSimVarValue(
variable,unit,value3)},flying:()=>{var _a2;return((_a2=document.body.getAttribute("gamestate"))!=null?_a2:"ingame")==="ingame"}})),this.keeper.step()),!canvas)return;
let own3=(_d=this.own)!=null?_d:this.own=all[name](Number((_c=this.urlConfig)==null?void 0:_c.index)||1),gone2=now-this.last;if(gone2>=0&&gone2<1/own3.rate)return;
this.last=now;let shown2=this.choose(own3),seconds=gone2>0&&gone2<LONGEST2?gone2:0;if(own3.power&&!ask(own3.power)){this.memory=void 0,own3.dark&&this.order(own3.
dark(this.values(own3,seconds),seconds)),this.radar(canvas,shown2,void 0,seconds),paint(canvas,shown2,void 0,0),show(canvas),(_e=this.mirror)==null||_e.show(this.
blank,now);return}(_f=this.memory)!=null||(this.memory=shown2.start());let picture=shown2.step(this.values(shown2,seconds),this.memory,seconds),{send=[]}=picture!=
null?picture:{};(shown2===own3||shown2.power&&!ask(shown2.power))&&this.order(send),this.radar(canvas,shown2,picture==null?void 0:picture.under,seconds),this.outside(
picture==null?void 0:picture.mirror,now);let dimmer=own3.dimmer?Number(ask([own3.dimmer,"number"])):HALF;paint(canvas,shown2,picture,brightness(dimmer,figure(...SENSOR))),
show(canvas)}outside(shown2,now){var _a;shown2&&((_a=this.mirror)!=null||(this.mirror=new Mirror(shown2.url,url=>new WebSocket(url))),this.blank=shown2.dark,this.
mirror.show(shown2.words,now))}radar(canvas,{width,height:height3},beam,seconds){var _a,_b,_c,_d;let place3=(made,before)=>canvas.parentNode.insertBefore(made,before);
beam&&((_a=this.terrain)!=null||(this.terrain=new TerrainScope(ground!=null?ground:ground=new Ground(file))));let map=((_b=this.terrain)==null?void 0:_b.show(beam,
()=>{let sheet=document.createElement("canvas");return sheet.className="radar",place3(sheet,canvas)},width,height3,seconds,canvas.width/width))?void 0:beam;!map&&
!this.scope||((_d=this.scope)!=null||(this.scope=new Scope(`DO328_${name.toUpperCase()}_${Number((_c=this.urlConfig)==null?void 0:_c.index)||1}`,MAPS,(...all2)=>Coherent.
call(...all2))),this.scope.show(map,()=>{var _a2;return place3(document.createElement("img"),(_a2=canvas.parentNode.firstChild)!=null?_a2:canvas)},width,height3,
this.last))}values(shown2,seconds){var _a,_b,_c;let values={},led=!shown2.dark&&leads(figure);Math.abs(this.last-this.keptAt)>=SELDOM&&(this.kept={},this.keptAt=
this.last);for(let key of Object.keys(shown2.sources)){let source=shown2.sources[key];values[key]=source[1]==="route"?this.plan(seconds,!!shown2.dark):seldom(source)?
(_c=(_a=this.kept)[_b=source[0]])!=null?_c:_a[_b]=ask(source):ask(source,led)}return values}order(send){for(let[order2,unit,value3]of send)SimVar.SetSimVarValue(
order2,unit,value3)}choose(own3){var _a,_b;if(!own3.stands||!running(figure))return(_a=this.shown)!=null?_a:this.shown=own3;let place3=failed(figure("L:DO328_FA\
IL_REV_CTRL","number"))?1:Math.round(figure(own3.stands.variable,"number"));if(this.shown&&place3===this.place)return this.shown;let[other,side]=(_b=own3.stands.
places[place3])!=null?_b:[];return this.place=place3,this.memory=void 0,this.shown=other&&side?all[other](side):own3}plan(seconds,unit){var _a,_b;let flown2=unit?
void 0:this.flown.read(figure),own3=(_a=this.route)!=null?_a:this.route=routeOf(unit),asked=flown2?{name:"flight management unit",source:3}:own3,fixes=flown2!=null?
flown2:own3.update(seconds),said=`${asked.name}, ${fixes.length} places`;if(said!==this.told){let screen2=`${name.toUpperCase()}_${Number((_b=this.urlConfig)==null?
void 0:_b.index)||1}`;this.told=said,console.info(`DO328 ${screen2} flight plan: ${said}`),SimVar.SetSimVarValue("L:DO328_ROUTE_SOURCE_"+screen2,"number",asked.
source),SimVar.SetSimVarValue("L:DO328_ROUTE_PLACES_"+screen2,"number",fixes.length)}return fixes}}registerInstrument("do328-"+name,Screen)}register("fms",{fms:side=>fms(side,()=>simBrain(ROUTES))});})();
