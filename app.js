'use strict'
const $=id=>document.getElementById(id)
const make=tag=>document.createElement(tag)
const canvas=()=>make('canvas')
const bytesLabel=n=>n.toLocaleString('en-US')+' bytes'
const blobModule=b64=>URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'text/javascript'}))
let viewer, busy=false, items=[], preview=[], index=0, outputURL, resultDoc, epoch=0
function message(text='',bad=false){
  const notice=$('status')
  if($('result').hidden && items.length) $('feedback').append(notice)
  else $('workspace').append(notice)
  notice.textContent=text
  notice.className=bad?'bad':''
  if(bad)notice.scrollIntoView({block:'nearest'})
}
function invalidate(){
  if(outputURL)URL.revokeObjectURL(outputURL)
  if(resultDoc)resultDoc.view.destroy()
  outputURL=resultDoc=null
  $('result').hidden=true
  $('result').replaceChildren()
}
function lock(value){
  busy=value
  $('buildLabel').textContent=value?'Working…':'Prepare PDF'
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
  invalidate();message()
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
  invalidate()
  const limit=Math.floor(Number($('limit').value)*($('unit').value==='MB'?1000000:1000))
  const max=$('max').value===''?30:Number($('max').value)
  if(!(limit>0&&Number.isSafeInteger(limit))||!Number.isInteger(max)||max<1){message('Enter a positive file size and a whole page count.',true);return}
  if(items.length>max){message('Remove '+(items.length-max)+' page(s) to meet the page limit.',true);return}
  lock(true);message('Building your PDF…')
  try{
    const a4=$('a4').checked
    let bytes,side=0
    const src=items[0].src
    const unchanged=items.length===src.doc.getPageCount()&&items.every((p,i)=>p.src===src&&p.index===i&&!p.turn)
    if(!a4)bytes=unchanged?src.bytes:await Studio.assemble(items)
    if(a4||($('allow').checked&&bytes.length>limit)){
      const result=await Studio.compress(items,limit,a4,canvas,jpeg,(s,i)=>message('Trying '+s+' px · Page '+i+' of '+items.length))
      if(a4||result.bytes.length<bytes.length){bytes=result.bytes;side=result.side}
    }
    resultDoc=await Studio.load(bytes,'pdf','prepared.pdf',viewer)
    if(resultDoc.doc.getPageCount()!==items.length)throw Error('Page count differs.')
    const ok=bytes.length<=limit
    const box=$('result'), title=make('strong'), detail=make('p'), info=make('p')
    title.textContent=ok?'Within your limits':'Over by '+bytesLabel(bytes.length-limit)
    detail.textContent=bytesLabel(bytes.length)+' · '+items.length+(items.length===1?' page':' pages')
    info.textContent=side?'Image PDF · '+side+' px long edge. Check small text.':'No additional image conversion.'
    box.className=ok?'':'warn'
    box.append(title,detail,info)
    if(!ok){
      const advice=make('p')
      advice.textContent=(!a4&&!$('allow').checked)?'Try enabling image compression.':'Try fewer pages or a larger limit. No lower-quality version was attempted.'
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
$('clear').onclick=()=>{const old=items;items=[];releaseUnused(old);redraw()}
function syncSize(){
  const kb=Number($('limit').value)*($('unit').value==='MB'?1000:1)
  for(const el of document.querySelectorAll('[data-kb]'))el.setAttribute('aria-pressed', String(Number(el.dataset.kb)===kb))
  $('allow').disabled=$('a4').checked
  $('allowHint').textContent=$('a4').checked?'A4 mode already converts pages to images.':'Only if needed. Image conversion removes text selection and can soften small print.'
}
syncSize()
for(const el of document.querySelectorAll('aside input,aside select'))el.oninput=()=>{invalidate();message();syncSize()}
for(const el of document.querySelectorAll('[data-kb]'))el.onclick=()=>{
  const kb=Number(el.dataset.kb)
  $('limit').value=kb===1000?1:kb;$('unit').value=kb===1000?'MB':'KB';invalidate();message();syncSize()
}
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
