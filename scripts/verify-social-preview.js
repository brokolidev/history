import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const origin = process.argv[2];
assert.ok(origin, 'Pass the canonical origin');
const pages = [path.join(root,'dist/index.html'), ...fs.readdirSync(path.join(root,'dist/posts')).filter(name=>name.endsWith('.html')).map(name=>path.join(root,'dist/posts',name))];
let generated=0,content=0;
for(const file of pages){
 const html=fs.readFileSync(file,'utf8');
 const tags=new Map();
 for(const tag of html.matchAll(/<meta\b[^>]+>/gi)){
  const attrs=Object.fromEntries(Array.from(tag[0].matchAll(/([\w:-]+)="([^"]*)"/g),m=>[m[1],m[2]]));
  if(attrs.property||attrs.name)tags.set(attrs.property||attrs.name,attrs.content);
 }
 for(const name of ['og:title','og:description','og:url','og:image','twitter:title','twitter:description','twitter:image'])assert.ok(tags.get(name),`${file}: missing ${name}`);
 assert.equal(tags.get('og:image'),tags.get('twitter:image'),`${file}: inconsistent social images`);
 assert.ok(!/profile|avatar/i.test(tags.get('og:image')),`${file}: profile image fallback`);
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1,`${file}: duplicate canonical URL`);
 const image=new URL(tags.get('og:image').replaceAll('&amp;','&'));
 if(image.origin===origin){
  const local=path.join(root,'dist',decodeURIComponent(image.pathname));
  assert.ok(fs.existsSync(local),`${file}: missing image ${image.pathname}`);
  if(image.pathname.startsWith('/social/')){
   const bytes=fs.readFileSync(local);
   assert.equal(bytes.subarray(1,4).toString(),'PNG');
   assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),630);generated++;
  }else content++;
 }
}
console.log(`Verified ${pages.length} pages: ${generated} generated title cards, ${content} content images; no profile fallbacks.`);
