'use strict'
const $=id=>document.getElementById(id)
const make=tag=>document.createElement(tag)
const canvas=()=>make('canvas')
const bytesLabel=n=>n.toLocaleString('en-US')+' bytes'
const blobModule=b64=>URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'text/javascript'}))
let viewer, busy=false, items=[], preview=[], index=0, outputURL, resultDoc, epoch=0
const modes={
  pdf:['Prepare a PDF for upload','Combine files, arrange pages and check the final size against your upload limit.','Export settings','Prepare PDF'],
  split:['Split a PDF by page range','Make one file per page or choose groups of pages to keep together.','Split settings','Split PDF'],
  images:['Save pages as images','Export selected pages as JPG or PNG, individually or in a ZIP.','Image settings','Export images'],
  photo:['Resize a photo or signature','Match the dimensions and file size on your form. Preview the crop before downloading.']
}
let mode='pdf'
const batchURLs=[]
function theme(dark){
  document.documentElement.classList.toggle('dark',dark)
  $('theme').title='Switch to '+(dark?'light':'dark')+' mode'
  $('theme').setAttribute('aria-label',$('theme').title)
  try{localStorage.setItem('openpdfdesk-theme',dark?'dark':'light')}catch{}
}
let initialTheme
try{initialTheme=localStorage.getItem('openpdfdesk-theme')}catch{}
theme(initialTheme?initialTheme==='dark':matchMedia('(prefers-color-scheme: dark)').matches)
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'))

function rangeSummary(){
  if(!['split','images'].includes(mode))return
  const note=$('rangeCount')
  note.textContent=''
  if(!items.length)return
  try{
    const groups=Studio.ranges($('ranges').value,items.length,mode==='split')
    const count=mode==='split'?groups.length:groups.flat().length
    note.textContent=count+(count===1?' file':' files')+' · '+groups.flat().length+' of '+items.length+' pages selected'
    note.style.color=''
  }catch(e){note.style.color='var(--selected)';note.textContent=e.message}
}
function changeMode(next){
  if(busy||mode===next)return
  invalidate();message()
  mode=next
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  $('headline').textContent=modes[mode][0]
  $('subtitle').textContent=modes[mode][1]
  $('pdfPanel').hidden=mode==='photo'
  $('imagePanel').hidden=mode!=='photo'
  if(mode==='photo')return
  $('setup').textContent=modes[mode][2]
  $('buildLabel').textContent=modes[mode][3]
  $('pdfSettings').hidden=mode!=='pdf'
  $('batchSettings').hidden=mode==='pdf'
  $('rasterSettings').hidden=mode!=='images'
  $('rangeTitle').textContent=mode==='split'?'Page ranges':'Pages to export'
  $('ranges').value=''
  $('rangeHelp').textContent=mode==='split'?'Leave blank for one PDF per page. Enter 1-2, 3 for two PDFs. Unlisted pages are skipped.':'Leave blank for all pages, or enter 1-2, 4 to export three images.'
  rangeSummary()
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>changeMode(b.dataset.mode)

function downloadLink(blob,name,label){
  const a=make('a')
  a.href=URL.createObjectURL(blob)
  batchURLs.push(a.href)
  a.download=name
  a.textContent=label
  return a
}
const encodeCanvas=(c,type,q)=>new Promise((resolve,reject)=>{
  c.toBlob(async b=>{
    if(!b||b.type!==type){reject(Error('The browser could not encode that image format.'));return}
    try{resolve(new Uint8Array(await b.arrayBuffer()))}catch(e){reject(e)}
  },type,q)
})
async function batch(){
  invalidate()
  const split=mode==='split'
  try{
    const parsed=Studio.ranges($('ranges').value,items.length,split)
    const groups=split?parsed:parsed.flat().map(i=>[i])
    const kind=split?'pdf':$('exportType').value
    const mime=split?'application/pdf':kind==='jpg'?'image/jpeg':'image/png'
    lock(true)
    const files=[]
    let total=0
    const fmt=i=>String(i+1).padStart(2,'0')
    const surface=canvas()
    for(const [j,group] of groups.entries()){
      message('Preparing '+(j+1)+' of '+groups.length+'…')
      const suffix=fmt(group[0])+(group.length>1?'-'+fmt(group.at(-1)):'')
      const name='pages-'+suffix+'.'+kind
      let bytes
      if(split)bytes=await Studio.assemble(group.map(i=>items[i]))
      else {
        await Studio.render(items[group[0]],Number($('edge').value),surface)
        bytes=await encodeCanvas(surface,mime,Number($('quality').value)/100)
      }
      total+=bytes.length
      if(total>100000000)throw Error('Combined output exceeded 100 MB. Choose fewer pages or a smaller resolution.')
      files.push({bytes,name})
    }
    surface.width=surface.height=1
    const box=$('result'), title=make('strong'), note=make('p')
    box.className=''
    title.textContent=files.length+' '+kind.toUpperCase()+(files.length===1?' file ready':' files ready')
    note.textContent=bytesLabel(total)+' in total'
    box.append(title,note)
    if(files.length===1){
      const a=downloadLink(new Blob([files[0].bytes],{type:mime}),files[0].name,'Download '+kind.toUpperCase())
      a.className='primary';box.append(a)
    }else{
      const a=downloadLink(Studio.archive(files),'OpenPDFDesk-'+kind+'.zip','Download all as ZIP')
      a.className='primary';box.append(a)
      const individual=make('details'),summary=make('summary')
      summary.textContent='Download individual files';individual.append(summary)
      for(const f of files){
        const link=downloadLink(new Blob([f.bytes],{type:mime}),f.name,f.name)
        const size=make('small');size.textContent=Math.ceil(f.bytes.length/1000)+' KB'
        link.append(size);individual.append(link)
      }
      box.append(individual)
    }
    message();box.hidden=false;box.scrollIntoView({block:'nearest'})
  }catch(e){invalidate();message(e.message,true)}
  finally{if(busy)lock(false)}
}

function message(text='',bad=false){
  const notice=$('status')
  if($('result').hidden && items.length) $('feedback').append(notice)
  else $('workspace').append(notice)
  notice.textContent=text
  notice.className=bad?'bad':''
  if(bad)notice.scrollIntoView({block:'nearest'})
}
function invalidate(){
  for(const url of batchURLs.splice(0))URL.revokeObjectURL(url)
  if(outputURL)URL.revokeObjectURL(outputURL)
  if(resultDoc)resultDoc.view.destroy()
  outputURL=resultDoc=null
  $('result').hidden=true
  $('result').replaceChildren()
}
function lock(value){
  busy=value
  $('buildLabel').textContent=value?'Working…':modes[mode][3]||'Prepare PDF'
  for(const el of document.querySelectorAll('main button, main input, main select')) {
    if(value){el.dataset.was=el.disabled?'1':'0';el.disabled=true}
    else if(el.dataset.was!==undefined){el.disabled=el.dataset.was==='1';delete el.dataset.was}
  }
  $('build').disabled=busy||!items.length
}
function button(label,title,action,disabled=false){
  const b=make('button')
  b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.disabled=disabled;b.onclick=action
  return b
}
function releaseUnused(old){
  const sources=new Set(items.map(p=>p.src))
  for(const src of new Set(old.map(p=>p.src)))if(!sources.has(src))src.view.destroy()
}
function redraw(){
  invalidate();message();rangeSummary()
  const pages=$('pages'), n=items.length
  $('count').textContent=n?n+' page'+(n===1?'':'s'):'Your files'
  $('emptyHint').hidden=!!n
  $('editHint').hidden=!n
  $('tools').hidden=pages.hidden=!n
  $('drop').hidden=!!n
  $('build').disabled=busy||!n
  pages.replaceChildren()
  for(const [i,p] of items.entries()){
    const card=make('div'), c=canvas(), num=make('strong'), name=make('small'), row=make('div')
    card.className='card';row.className='row'
    num.textContent='Page '+(i+1)
    name.textContent=p.src.name+' · '+(p.index+1);name.title=name.textContent
    const thumb=button('','Preview page '+(i+1),()=>show(items,i,'Original'))
    thumb.className='thumb';thumb.append(c)
    function move(d){[items[i],items[i+d]]=[items[i+d],items[i]];redraw()}
    row.append(button('←','Move earlier',()=>move(-1),i===0),button('→','Move later',()=>move(1),i===n-1),
      button('↻','Rotate clockwise',()=>{p.turn=(p.turn+90)%360;redraw()}),
      button('×','Remove page',()=>{releaseUnused(items.splice(i,1));redraw()}))
    card.append(thumb,num,name,row);pages.append(card)
    if(p.cached&&p.cached.turn===p.turn)c.replaceWith(p.cached.canvas)
    else{
      p.cached={canvas:c,turn:p.turn}
      Studio.render(p,350,c).catch(()=>{if(c.isConnected)thumb.textContent='Preview unavailable'})
    }
  }
}
async function add(files){
  if(busy||!viewer||!files.length)return
  invalidate();lock(true)
  const errors=[]
  try{
    for(const f of files){
      let src
      try{
        message('Opening '+f.name+'…')
        const type=f.name.split('.').pop().toLowerCase()
        if(!['pdf','jpg','jpeg','png'].includes(type))throw Error('Choose PDF, JPEG or PNG.')
        if(f.size>30000000)throw Error('File exceeds 30 MB.')
        src=await Studio.load(new Uint8Array(await f.arrayBuffer()),type,f.name,viewer)
        if(items.length+src.doc.getPageCount()>30)throw Error('This would exceed 30 pages.')
        items.push(...Studio.pagesOf(src))
      }catch(e){
        if(src)src.view.destroy()
        errors.push(f.name+' — '+(e.message.includes('would exceed')||e.message.includes('File exceeds')||e.message.startsWith('Choose')?e.message:'Could not open. Check the format and password protection.'))
      }
    }
    redraw()
    if(errors.length)message(errors.join(' '),true)
  }finally{lock(false)}
}
async function show(list,i,title){
  const seq=++epoch
  preview=list;index=i
  const box=$('sheet'), c=canvas()
  box.className='';box.textContent='Rendering…'
  $('which').textContent=title+' · '+(i+1)+' of '+list.length
  $('zoom').textContent='Zoom in'
  $('prev').disabled=i===0;$('next').disabled=i===list.length-1
  $('prev').onclick=()=>show(list,i-1,title)
  $('next').onclick=()=>show(list,i+1,title)
  if(!$('modal').open)$('modal').showModal()
  try{await Studio.render(list[i],1750,c);if(seq===epoch)box.replaceChildren(c)}
  catch{if(seq===epoch)box.textContent='This page could not be previewed.'}
}
$('close').onclick=()=>$('modal').close()
$('modal').onclose=()=>{epoch++;preview=[];$('sheet').replaceChildren()}
$('zoom').onclick=()=>{$('zoom').textContent=$('sheet').classList.toggle('zoom')?'Fit page':'Zoom in'}
const jpeg=(c,q)=>new Promise((resolve,reject)=>c.toBlob(b=>b?b.arrayBuffer().then(resolve,reject):reject(Error('Could not encode page.')),'image/jpeg',q))
async function prepare(){
  if(!items.length||busy)return
  if(mode!=='pdf')return batch()
  invalidate()
  const limit=Math.floor(Number($('limit').value)*($('unit').value==='MB'?1000000:1000))
  const max=$('max').value===''?30:Number($('max').value)
  if(!(limit>0&&Number.isSafeInteger(limit))||!Number.isInteger(max)||max<1){message('Enter a positive file size and a whole page count.',true);return}
  if(items.length>max){message('Remove '+(items.length-max)+' page(s) to meet the page limit.',true);return}
  lock(true);message('Building your PDF…')
  try{
    const a4=$('a4').checked
    const opts=Studio.stampOptions({mark:$('mark').value,numbers:$('numbers').checked})
    let bytes,side=0
    const src=items[0].src
    const unchanged=!opts.mark&&!opts.numbers&&items.length===src.doc.getPageCount()&&items.every((p,i)=>p.src===src&&p.index===i&&!p.turn)
    if(!a4)bytes=unchanged?src.bytes:await Studio.assemble(items,opts)
    if(a4||($('allow').checked&&bytes.length>limit)){
      const result=await Studio.compress(items,limit,a4,canvas,jpeg,(s,i)=>message('Trying '+s+' px · Page '+i+' of '+items.length),opts)
      if(a4||result.bytes.length<bytes.length){bytes=result.bytes;side=result.side}
    }
    resultDoc=await Studio.load(bytes,'pdf','prepared.pdf',viewer)
    if(resultDoc.doc.getPageCount()!==items.length)throw Error('Page count differs.')
    const ok=bytes.length<=limit
    const box=$('result'), title=make('strong'), detail=make('p'), info=make('p')
    title.textContent=ok?'Within your limits':'Over by '+bytesLabel(bytes.length-limit)
    detail.textContent=bytesLabel(bytes.length)+' · '+items.length+(items.length===1?' page':' pages')
    info.textContent=side?'Image PDF · '+side+' px long edge. Check small text.':'No page rasterisation.'
    box.className=ok?'':'warn'
    box.append(title,detail,info)
    if(!ok){
      const advice=make('p')
      advice.textContent=(!a4&&!$('allow').checked)?'Try enabling image compression.':'Try fewer pages or a larger limit. Check that the output is still readable.'
      box.append(advice)
    }
    box.append(button('Preview output','Preview output',()=>show(Studio.pagesOf(resultDoc),0,'Output')))
    outputURL=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
    const link=make('a')
    link.href=outputURL;link.download='OpenPDFDesk.pdf';link.textContent=ok?'Download PDF':'Download over-limit PDF'
    if(ok)link.className='primary'
    box.append(link);box.hidden=false;message()
    box.scrollIntoView({block:'nearest'})
  }catch(e){message('Could not prepare the PDF. Try fewer pages or a different source file. '+e.message,true)}
  finally{lock(false)}
}
$('add').onclick=$('pick').onclick=()=>$('files').click()
$('files').onchange=e=>{const files=[...e.target.files];e.target.value='';add(files)}
$('demo').onclick=async()=>{try{await add([new File([await Studio.demo()],'Example.pdf')])}catch(e){message(e.message,true)}}
$('build').onclick=prepare
$('clear').onclick=()=>{const old=items;items=[];$('ranges').value='';$('mark').value='';$('numbers').checked=false;releaseUnused(old);redraw()}
function syncSize(){
  $('jpgLabel').hidden=$('quality').hidden=$('exportType').value==='png'
  $('qualityLabel').textContent=$('quality').value+'%'
  rangeSummary()
  const kb=Number($('limit').value)*($('unit').value==='MB'?1000:1)
  for(const el of document.querySelectorAll('[data-kb]'))el.setAttribute('aria-pressed', String(Number(el.dataset.kb)===kb))
  $('allow').disabled=$('a4').checked
  $('allowHint').textContent=$('a4').checked?'A4 mode already converts pages to images.':'Only if needed. Image conversion removes text selection and can soften small print.'
}
syncSize()
for(const el of document.querySelectorAll('#pdfPanel aside input,#pdfPanel aside select'))el.oninput=()=>{invalidate();message();syncSize()}
for(const el of document.querySelectorAll('[data-kb]'))el.onclick=()=>{
  const kb=Number(el.dataset.kb)
  $('limit').value=kb===1000?1:kb;$('unit').value=kb===1000?'MB':'KB';invalidate();message();syncSize()
}
// The image editor has its own local file and result. Switching tools retains the crop.
let sourceImage=null,turn=0,framed,frameOptions,imageURL,drag,paintID=0,loadID=0
const pad=()=> $('framing').value==='fit'
function clearImageResult(){
  if(imageURL)URL.revokeObjectURL(imageURL)
  imageURL=null
  $('imageResult').replaceChildren()
  $('imageResult').hidden=true
}
function imageOptions(){
  const w=Number($('iw').value),h=Number($('ih').value)
  Studio.dimensions(w,h)
  return {w,h,turn,fit:pad(),zoom:Number($('mag').value)/100,panX:Number($('shiftX').value)/100,panY:Number($('shiftY').value)/100}
}
function draw(){
  clearImageResult()
  $('imageError').textContent=''
  $('editor').hidden=!sourceImage
  $('imageTools').hidden=!sourceImage
  $('imageDrop').hidden=!!sourceImage
  $('sliders').hidden=pad()
  $('makeImage').disabled=!sourceImage
  $('magValue').textContent=(Number($('mag').value)/100).toFixed(2)+'×'
  $('sizeHint').textContent=$('format').value==='jpg'?'JPG quality adjusts to the maximum. No extra bytes are added to meet a minimum.':'PNG size is checked after encoding. For smaller files, try JPG.'
  if(!sourceImage)return
  const c=$('imageCanvas')
  try{
    frameOptions=imageOptions()
    framed=Studio.frame(c,sourceImage,frameOptions)
    const {w,h}=frameOptions
    c.hidden=false
    const widthRatio=w/h
    c.style.setProperty?.('--imageRatio',widthRatio)
    c.style.width='min(100%, '+Math.max(1,Math.round(330*widthRatio))+'px)'
    c.style.height='auto'
    c.style.aspectRatio=w+' / '+h
    $('imageMeta').textContent='Original '+sourceImage.width+' × '+sourceImage.height+' px  →  Output '+w+' × '+h+' px'
    $('frameHint').textContent=framed.scale>1.001?'Enlarged · Check sharpness':pad()?'White margins':'Cropped to fit'
    $('shiftX').disabled=framed.dx<.01
    $('shiftY').disabled=framed.dy<.01
  }catch(e){
    c.hidden=true;framed=null;$('imageMeta').textContent='';$('frameHint').textContent=''
    $('imageError').textContent=e.message;$('makeImage').disabled=true
  }
}
function resetFrame(){
  $('mag').value=100;$('shiftX').value=0;$('shiftY').value=0
  draw()
}
function setImage(image){
  loadID++
  sourceImage=image
  turn=0;drag=null
  resetFrame()
  if(!image)$('imageCanvas').width=$('imageCanvas').height=1
}
async function readImage(file){
  if(!file||busy)return
  setImage(null)
  const id=loadID
  let url
  try{
    if(!/\.(jpe?g|png)$/i.test(file.name)||file.size>30000000)throw Error('Choose a JPG or PNG file up to 30 MB.')
    const img=new Image()
    url=URL.createObjectURL(file)
    img.src=url
    await img.decode()
    if(id!==loadID)return
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error('Choose an image up to 50 megapixels.')
    setImage(img)
  }catch(e){
    if(id===loadID){setImage(null);$('imageError').textContent=e.message.startsWith('Choose')?e.message:'Could not decode this image. Try another JPG or PNG.'}
  }finally{if(url)URL.revokeObjectURL(url)}
}
function exampleImage(){
  const c=canvas(), g=c.getContext('2d')
  c.width=660;c.height=840
  g.fillStyle='#e1eeeb';g.fillRect(0,0,660,840)
  g.fillStyle='#39645c';g.beginPath();g.arc(330,806,255,Math.PI,2*Math.PI);g.fill()
  g.fillStyle='#334356';g.beginPath();g.arc(330,337,172,0,Math.PI*2);g.fill()
  g.fillStyle='#f7be93';g.beginPath();g.ellipse(330,361,136,158,0,0,Math.PI*2);g.fill()
  g.fillStyle='#334356';g.beginPath();g.arc(330,324,154,Math.PI,Math.PI*2);g.fill()
  for(const x of [276,384]){g.beginPath();g.arc(x,366,10,0,Math.PI*2);g.fill()}
  g.strokeStyle='#813b2f';g.lineWidth=7;g.beginPath();g.arc(330,398,45,.42,2.72);g.stroke()
  g.fillStyle='white';g.font='bold 40px sans-serif';g.textAlign='center';g.fillText('SAMPLE',330,723)
  return c
}
function rangeKB(id,otherwise){
  const el=$(id)
  if(el.validity?.badInput)throw Error('Enter a valid file size.')
  if(el.value==='')return otherwise
  const v=Number(el.value)*1000
  if(!Number.isFinite(v)||v<0)throw Error('The size limits must be positive.')
  return id==='minKB'?Math.ceil(v):Math.floor(v)
}
async function makePicture(){
  if(!sourceImage||busy)return
  if(paintID){cancelAnimationFrame(paintID);paintID=0}
  draw()
  if(!framed)return
  try{
    const min=rangeKB('minKB',0),max=rangeKB('maxKB',Infinity)
    if(max<1||min>max)throw Error('Use a positive maximum at least as large as the minimum.')
    const kind=$('format').value,mime=kind==='png'?'image/png':'image/jpeg'
    const c=$('imageCanvas')
    const sig=$('preset').value==='200x50'||$('preset').value==='140x60'
    lock(true)
    $('makeImage').textContent='Encoding…'
    const {bytes,quality}=await Studio.encodeSize(q=>encodeCanvas(c,mime,q),max,kind)
    const fits=min<=bytes.length&&bytes.length<=max
    const box=$('imageResult'),heading=make('strong'),detail=make('p')
    box.className=fits?'':'warn'
    heading.textContent=fits?(max===Infinity&&!min?'Image ready':'Within your limits'):bytes.length>max?'Over by '+bytesLabel(bytes.length-max):'Below minimum by '+bytesLabel(min-bytes.length)
    detail.textContent=c.width+' × '+c.height+' px · '+bytesLabel(bytes.length)+(quality?' · JPG '+quality+'%':' · PNG')
    box.append(heading,detail)
    if(!fits||quality&&quality<45){
      const hint=make('p')
      hint.textContent=!fits?(bytes.length<min?'The file is too small. Try PNG if allowed, or check the dimensions.':'This file exceeds your limit. Try JPG or review the required dimensions.'):'Low JPEG quality. Check the preview for lost detail.'
      box.append(hint)
    }
    imageURL=URL.createObjectURL(new Blob([bytes],{type:mime}))
    const details=make('details'),summary=make('summary'),img=make('img')
    summary.textContent='Preview encoded image';img.alt='Final encoded image';img.src=imageURL
    details.open=true
    details.append(summary,img)
    const a=make('a')
    a.href=imageURL;a.download=(sig?'signature':'image')+'-'+c.width+'x'+c.height+'.'+kind
    a.textContent='Download '+kind.toUpperCase()+(fits?'':' anyway')
    if(fits)a.className='primary'
    box.append(details,a);box.hidden=false;box.scrollIntoView({block:'nearest'})
  }catch(e){$('imageError').textContent=e.message;$('imageError').scrollIntoView({block:'nearest'})}
  finally{if(busy)lock(false);$('makeImage').textContent='Prepare image →'}
}
$('pickImage').onclick=$('replaceImage').onclick=()=>$('imageInput').click()
$('imageInput').onchange=e=>{const f=e.target.files[0];e.target.value='';readImage(f)}
$('imageWorkspace').ondragover=e=>{e.preventDefault();$('imageDrop').classList.add('over')}
$('imageWorkspace').ondragleave=()=>$('imageDrop').classList.remove('over')
$('imageWorkspace').ondrop=e=>{e.preventDefault();$('imageDrop').classList.remove('over');readImage(e.dataTransfer.files[0])}
$('sampleImage').onclick=()=>setImage(exampleImage())
$('clearImage').onclick=()=>setImage(null)
$('turnImage').onclick=()=>{turn=(turn+90)%360;resetFrame()}
$('resetCrop').onclick=()=>{turn=0;resetFrame()}
$('makeImage').onclick=makePicture
$('preset').onchange=()=>{
  if($('preset').value!=='custom'){
    const [w,h]=$('preset').value.split('x').map(Number)
    $('iw').value=w;$('ih').value=h
    $('framing').value=w>h?'fit':'crop'
  }
  resetFrame()
}
for(const id of ['iw','ih','mag','shiftX','shiftY','framing','format']){
  $(id).oninput=()=>{
    if(id==='iw'||id==='ih')$('preset').value='custom'
    scheduleFrame()
  }
}
for(const id of ['minKB','maxKB'])$(id).oninput=()=>{clearImageResult();$('imageError').textContent=''}
function scheduleFrame(){
  clearImageResult()
  if(!paintID)paintID=requestAnimationFrame(()=>{paintID=0;draw()})
}
const photoSurface=$('imageCanvas')
photoSurface.onpointerdown=e=>{
  if(!framed||busy||pad())return
  const r=photoSurface.getBoundingClientRect()
  const scale=Math.min(r.width/frameOptions.w,r.height/frameOptions.h)
  if(!scale)return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,w:frameOptions.w*scale,h:frameOptions.h*scale,ox:frameOptions.panX,oy:frameOptions.panY}
  photoSurface.setPointerCapture(e.pointerId)
}
photoSurface.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||!framed||busy)return
  const clamp=v=>Math.round(100*Math.max(-1,Math.min(1,v)))
  if(framed.dx>.01)$('shiftX').value=clamp(drag.ox+(e.clientX-drag.x)*frameOptions.w/drag.w/framed.dx)
  if(framed.dy>.01)$('shiftY').value=clamp(drag.oy+(e.clientY-drag.y)*frameOptions.h/drag.h/framed.dy)
  scheduleFrame()
}
photoSurface.onpointerup=photoSurface.onpointercancel=photoSurface.onlostpointercapture=()=>{drag=null}
draw()

const area=$('workspace')
area.ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
area.ondragleave=()=>$('drop').classList.remove('over')
area.ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');add([...e.dataTransfer.files])}
lock(true)
;(async()=>{
  try{
    const lib=await import(blobModule(viewerCode))
    lib.GlobalWorkerOptions.workerSrc=blobModule(workerCode)
    viewer=data=>lib.getDocument({data:data.slice(),isEvalSupported:false,useSystemFonts:true,useWasm:false}).promise
    lock(false);message()
  }catch(e){message('Viewer unavailable. Open the downloaded HTML in a current Chrome or Edge browser. '+e.message,true)}
})()
