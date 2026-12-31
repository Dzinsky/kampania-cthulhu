// Dopisuje do adresów własnych plików ?v=skrót treści, żeby po aktualizacji przeglądarka nie wzięła starego pliku z pamięci.
// Uruchom przed każdym wysłaniem: node testy/wersja.mjs. Z parametrem --sprawdz tylko pilnuje, czy skróty są aktualne.
import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
let zle=0;for(const f of ['gracz/index.html','straznik/index.html']){const u=new URL('../'+f,import.meta.url),s=readFileSync(u,'utf8');
 const n=s.replace(/(<script src|<link rel="stylesheet" href)="(?!https?:)([^"?]+)(\?v=\w+)?"/g,(_,a,p)=>`${a}="${p}?v=${createHash('md5').update(readFileSync(new URL(p,u))).digest('hex').slice(0,8)}"`);
 if(n!==s){if(process.argv[2]==='--sprawdz'){zle=1;console.log('Nieaktualne wersje plików:',f)}else{writeFileSync(u,n);console.log('nowe wersje:',f)}}}
if(zle)process.exit(1);
