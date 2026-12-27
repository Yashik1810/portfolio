// Writes the cart's line and the stops, as the site itself computes them.
import fs from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const L=await import(pathToFileURL(new URL('../scene/layout.js',import.meta.url).pathname));
const pts=L.path.getSpacedPoints(3200).map(p=>p.toArray().map(v=>+v.toFixed(4)));fs.writeFileSync(process.argv[2],JSON.stringify({slope:L.SLOPE,stations:L.stations,length:L.path.getLength(),points:pts}));console.log('length',L.path.getLength().toFixed(1));

const src=fs.readFileSync(new URL('../scene/main.js',import.meta.url).pathname,'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const make=new Function('near','stations',cut('const pauses =','const cartStops')+cut('function shotList','/** Lets the browser paint')+'return {pauses,shotList}');
const {pauses,shotList}=make(L.near,L.stations);const cams=[];
for(const tall of [false,true]){const list=shotList(tall);const slope=(i,n,a)=>Number.isInteger(list[i].at)?0:(list[i+1][n][a]-list[i-1][n][a])/(list[i+1].at-list[i-1].at);
for(let p=0;p<=pauses.length-1+1e-6;p+=.05){const i=Math.max(1,list.findIndex(s=>s.at>=p-1e-6));const f=list[i-1],to=list[i],sp=to.at-f.at,t=Math.min(1,Math.max(0,(p-f.at)/sp)),q=t*t,c=q*t;const v=n=>['x','y','z'].map(a=>(2*c-3*q+1)*f[n][a]+(c-2*q+t)*sp*slope(i-1,n,a)+(3*q-2*c)*to[n][a]+(c-q)*sp*slope(i,n,a));cams.push({p:+p.toFixed(2),tall,eye:v('eye'),look:v('look'),fov:f.fov+(to.fov-f.fov)*t})}}
const out=JSON.parse(fs.readFileSync(process.argv[2]));out.pauses=pauses;out.rests=Object.fromEntries(pauses.map(n=>[n,L.path.getPoint(L.pathTime(n)).toArray()]));out.cams=cams;fs.writeFileSync(process.argv[2],JSON.stringify(out));console.log(cams.length,'cameras');
