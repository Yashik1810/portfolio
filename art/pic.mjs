// pic.mjs <html> : saves every [data-pic] element in a page as a PNG in tex/
import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'chrome'});for(const f of process.argv.slice(2)){const p=await b.newPage({viewport:{width:2600,height:1600}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+f);await p.waitForTimeout(600);for(const e of await p.$$('[data-pic]')){const n=await e.getAttribute('data-pic');await e.screenshot({path:new URL(`tex/${n}.png`,import.meta.url).pathname,omitBackground:true});console.log(n)}await p.close()}await b.close();
