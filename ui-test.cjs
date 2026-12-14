// Offline UI logic tests with a minimal DOM and real PDF and canvas implementations.
// This suite does not exercise a browser's layout or file chooser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const native=require('@napi-rs/canvas')
for(const k of ['DOMMatrix','ImageData','Path2D'])globalThis[k]=native[k]
class Element {
  constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.value='';this.disabled=false;this.style={}}
  setAttribute(k,v){this[k]=v}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  scrollIntoView(){}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose()}
}
function makeElement(tag){
  if(tag!=='canvas')return new Element(tag)
  const c=native.createCanvas(1,1)
  c.toBlob=(cb,mime,q)=>cb(new Blob([c.toBuffer(mime,Math.round(100*(q||.9)))],{type:mime}))
  c.replaceWith=()=>{}
  c.style={}
  return c
}
const html=fs.readFileSync('index.html','utf8'),elements={}
for(const [,tag,id] of html.split('<script>')[0].matchAll(/<([a-z0-9]+)[^<>]*? id="(\w+)"/g)){
  assert.ok(!elements[id],id+' occurs twice')
  elements[id]=makeElement(tag)
}
const sizeButtons=[100,200,500,1000].map(n=>{const e=new Element('button');e.dataset.kb=n;return e})
const tabs=['pdf','photo','split','images'].map(mode=>{const e=new Element('button');e.dataset.mode=mode;return e})
for(const [id,value] of Object.entries({limit:'500',unit:'KB',max:'',iw:'110',ih:'140',preset:'110x140',format:'jpg',maxKB:'50',framing:'crop',mag:'100',shiftX:'0',shiftY:'0',exportType:'jpg',edge:'1600',quality:'90'}))elements[id].value=value
elements.result.hidden=true
let dark=false
globalThis.matchMedia=()=>({matches:false})
globalThis.document={
  documentElement:{classList:{toggle:(cls,v)=>{dark=v},contains:()=>dark}},
  getElementById:id=>elements[id],
  querySelectorAll:q=>q==='[data-mode]'?tabs:q==='[data-kb]'?sizeButtons:q.startsWith('#pdfPanel')?['max','unit','limit','allow','a4','ranges','mark','numbers','edge','quality','exportType'].map(id=>elements[id]):Object.values(elements).filter(e=>['button','select','input'].includes(e.tag)).concat(sizeButtons,tabs),
  createElement:makeElement
}
const codes=html.split('<script>').slice(1).map(s=>s.split('</script>')[0])
codes.slice(0,3).forEach(c=>vm.runInThisContext(c))
async function readOutput(link,name){
  const blob=require('node:buffer').resolveObjectURL(link.href)
  assert.ok(blob,'Missing download URL')
  const data=Buffer.from(await blob.arrayBuffer())
  if(process.env.DESK_TEST_OUTPUT)fs.writeFileSync(require('path').join(process.env.DESK_TEST_OUTPUT,name),data)
  return data
}
async function exercise(){
  const lib=await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs'))
  globalThis.testViewer=data=>lib.getDocument({data:data.slice(),useSystemFonts:true,useWasm:false,verbosity:0}).promise
  vm.runInThisContext(codes[3].split(';(async()=>')[0]+'; viewer=globalThis.testViewer;lock(false)')
  const e=elements
  e.theme.onclick();assert.equal(dark,true);e.theme.onclick()
  await e.demo.onclick()
  assert.equal(e.pages.children.length,3)
  assert.equal(e.build.disabled,false)
  await e.build.onclick()
  assert.equal(e.result.children[0].textContent,'Within your limits')
  assert.equal(e.result.children.at(-1).download,'OpenPDFDesk.pdf')
  await e.result.children[3].onclick()
  assert.ok(e.modal.open)
  e.close.onclick()
  e.max.value='1';e.max.oninput()
  await e.build.onclick()
  assert.match(e.status.textContent,/Remove 2/)
  e.max.value='3';e.a4.checked=true;e.a4.oninput()
  e.limit.value='1'
  await e.build.onclick()
  assert.match(e.result.children[0].textContent,/Over by/)
  sizeButtons[2].onclick()
  e.mark.value='SAMPLE ONLY';e.numbers.checked=true
  await e.build.onclick()
  assert.equal(e.result.children[0].textContent,'Within your limits')
  await readOutput(e.result.children.at(-1),'a4.pdf')
  e.a4.checked=false;e.a4.oninput()
  e.pages.children[0].children[3].children[2].onclick()
  await e.build.onclick()
  await readOutput(e.result.children.at(-1),'landscape.pdf')
  console.log('Passed demo, preview, page/size limits, rotated pages, numbering and watermark.')
  tabs[2].onclick()
  e.ranges.value='2-4';e.ranges.oninput();await e.build.onclick()
  assert.match(e.status.textContent,/ascending/)
  e.ranges.value='1-2, 3';e.ranges.oninput();await e.build.onclick()
  assert.equal(e.result.children[0].textContent,'2 PDF files ready')
  const pkg=await readOutput(e.result.children[2],'parts.zip')
  assert.equal(pkg.readUInt32LE(0),0x04034b50)
  assert.equal(pkg.readUInt16LE(pkg.length-12),2)
  const individual=e.result.children[3].children
  for(const i of [1,2]){
    const part=await readOutput(individual[i],'part'+i+'.pdf')
    const pdf=await PDFLib.PDFDocument.load(part)
    assert.equal(pdf.getPageCount(),3-i)
  }
  tabs[3].onclick();e.ranges.value='1,3';await e.build.onclick()
  assert.equal(e.result.children[0].textContent,'2 JPG files ready')
  await readOutput(e.result.children[2],'pictures.zip')
  const pic=await native.loadImage(await readOutput(e.result.children[3].children[1],'first.jpg'))
  assert.equal(pic.width,1600)
  e.exportType.value='png';e.exportType.oninput();e.ranges.value='2'
  await e.build.onclick()
  const png=await native.loadImage(await readOutput(e.result.children.at(-1),'second.png'))
  assert.equal(png.height,1600)
  console.log('Passed invalid input, split files, ZIP, JPG and PNG exports.')
  tabs[1].onclick()
  e.sampleImage.onclick()
  for(const [preset,format,w,h] of [['110x140','jpg',110,140],['200x50','jpg',200,50],['140x60','png',140,60],['200x230','png',200,230]]){
    e.preset.value=preset;e.preset.onchange()
    e.format.value=format
    await e.makeImage.onclick()
    const a=e.imageResult.children.at(-1)
    const img=await native.loadImage(await readOutput(a,preset+'.'+format))
    assert.equal(img.width,w);assert.equal(img.height,h)
    assert.match(a.download,new RegExp(preset))
  }
  e.iw.value='320';e.ih.value='151';e.format.value='jpg'
  e.turnImage.onclick()
  e.minKB.value='200';e.maxKB.value='20';await e.makeImage.onclick()
  assert.match(e.imageError.textContent,/at least/)
  e.minKB.value='';e.maxKB.value='0.1';await e.makeImage.onclick()
  assert.match(e.imageResult.children[0].textContent,/Over by/)
  e.minKB.value='100';e.maxKB.value='200';await e.makeImage.onclick()
  assert.match(e.imageResult.children[0].textContent,/Below minimum/)
  e.minKB.value='';e.maxKB.value='5';await e.makeImage.onclick()
  const data=await readOutput(e.imageResult.children.at(-1),'custom.jpg')
  const custom=await native.loadImage(data)
  assert.equal(custom.width,320);assert.equal(custom.height,151)
  assert.ok(data.length<=5000)
  e.clearImage.onclick();assert.equal(e.makeImage.disabled,true)
  tabs[0].onclick();assert.equal(e.pages.children.length,3)
  e.clear.onclick();assert.equal(e.build.disabled,true)
  console.log('Passed all presets, custom pixel sizes, format selection, min/max limits and switching tools.')
}
exercise().catch(e=>{console.error(e);process.exitCode=1})
