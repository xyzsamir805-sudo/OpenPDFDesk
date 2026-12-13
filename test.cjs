// Exercise the exact scripts embedded in the release file with Node 24.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {runInThisContext:run}=require('node:vm')
const drawing=require('@napi-rs/canvas')
for(const k of ['DOMMatrix','ImageData','Path2D'])globalThis[k]=drawing[k]
const pageHTML=readFileSync('index.html','utf8')
assert.match(pageHTML,/<title>OpenPDFDesk/)
assert.doesNotMatch(pageHTML,/PDFStudio/)
assert.match(readFileSync('PDFStudio.html','utf8'),/http-equiv="refresh" content="0; url=\.\/index\.html"/)
const ui=readFileSync('app.js','utf8')
for (const [,id] of ui.matchAll(/\$\('([a-zA-Z]+)'\)/g)){
  assert.ok(pageHTML.includes('id="'+id+'"'), 'Missing UI element '+id)
}
console.log('Passed homepage title, controls and old URL checks.')
const scripts=pageHTML.split('<script>').slice(1).map(s=>s.split('</script>')[0])
assert.equal(scripts.length,4)
scripts.slice(0,3).forEach(code=>run(code))
new (require('node:vm').Script)(scripts[3])
async function test(){
  const fs=require('node:fs'), folder=fs.mkdtempSync('./tmp-test-')
  process.on('exit',()=>fs.rmSync(folder,{recursive:true,force:true}))
  fs.writeFileSync(folder+'/pdf.mjs',Buffer.from(viewerCode,'base64'))
  fs.writeFileSync(folder+'/worker.mjs',Buffer.from(workerCode,'base64'))
  const lib=await import(folder+'/pdf.mjs')
  lib.GlobalWorkerOptions.workerSrc='./worker.mjs'
  const viewer=data=>lib.getDocument({data:data.slice(),useSystemFonts:true,useWasm:false,isEvalSupported:false,verbosity:0}).promise
  const sample=await Studio.demo()
  const src=await Studio.load(sample,'pdf','sample.pdf',viewer)
  const pages=Studio.pagesOf(src)
  assert.equal(pages.length,3)
  const c=drawing.createCanvas(460,680)
  const ctx=c.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,460,680)
  for(let j=0;j<400;j++){ctx.fillStyle='rgb('+j%255+',60,60)';ctx.fillRect(j,j,30,20)}
  const png=await Studio.load(Uint8Array.from(c.toBuffer('image/png')),'png','example.png',viewer)
  const jpg=await Studio.load(Uint8Array.from(c.toBuffer('image/jpeg')),'jpg','example.jpg',viewer)
  const picked=[pages[2],...Studio.pagesOf(png),pages[0],...Studio.pagesOf(jpg)]
  picked[0].turn=90
  const merged=await Studio.assemble(picked)
  const copy=await PDFLib.PDFDocument.load(merged)
  assert.equal(copy.getPageCount(),4)
  assert.equal(copy.getPage(0).getRotation().angle,90)
  console.log('Passed mixed import, removal, page order and rotation.')
  const raster=(max)=>Studio.compress(picked,max,true,()=>drawing.createCanvas(1,1),(canvas,q)=>Uint8Array.from(canvas.toBuffer('image/jpeg',Math.round(q*100))),()=>{})
  const good=await raster(500000)
  assert.ok(good.bytes.length<500000)
  const small=await raster(500)
  assert.ok(small.bytes.length>500)
  assert.ok(small.bytes.length<good.bytes.length)
  const out=await PDFLib.PDFDocument.load(good.bytes)
  assert.equal(out.getPageCount(),4)
  assert.ok(out.getPages().every(p=>Math.abs(p.getHeight()-841.89)<.01))
  console.log('Passed A4, achievable and impossible targets.',good.bytes.length,small.bytes.length)
  if(process.env.EXAMPLES)for(const [file,data] of Object.entries({merged,good:good.bytes,sample}))require('fs').writeFileSync('/tmp/'+file+'.pdf',data)
  for(const s of [src,png,jpg])await s.view.destroy()
}
test().catch(e=>{console.error(e.message,e.stack?.slice(0,280));process.exitCode=1})
