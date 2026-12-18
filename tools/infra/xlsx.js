// tiny xlsx sheet reader: node xlsx.js <unzippedDir> -> JSON rows on stdout
const fs=require('fs'),p=require('path');const D=process.argv[2];
const ss=[...fs.readFileSync(p.join(D,'xl/sharedStrings.xml'),'utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>[...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join('').replace(/&amp;/g,'&'));
const xml=fs.readFileSync(p.join(D,'xl/worksheets/sheet1.xml'),'utf8');const rows=[];
for(const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)){const row={};for(const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const v=(c[3]||'').match(/<v>([\s\S]*?)<\/v>/);if(!v)continue;row[c[1]]=/t="s"/.test(c[2])?ss[+v[1]]:+v[1];}rows.push(row);}
process.stdout.write(JSON.stringify(rows));
