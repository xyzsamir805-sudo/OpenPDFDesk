/* Page assembly and size checking. Image conversion is always opt-in. */
const Studio = (() => {
  const {PDFDocument,degrees}=globalThis.PDFLib
  const A4=[595.276,841.89]
  async function load(bytes,type,name,viewer){
    let doc
    if(type==='pdf') doc=await PDFDocument.load(bytes,{updateMetadata:false})
    else {
      doc=await PDFDocument.create()
      const image=await (type==='png'?doc.embedPng(bytes):doc.embedJpg(bytes))
      const k=Math.min(A4[1]/Math.max(image.width,image.height),1)
      doc.addPage([image.width*k,image.height*k]).drawImage(image,{x:0,y:0,width:image.width*k,height:image.height*k})
      bytes=await doc.save()
    }
    if(!doc.getPageCount())throw Error('Empty PDF')
    const view=await viewer(bytes)
    return {name,doc,view,bytes}
  }
  function pagesOf(src){
    return src.doc.getPages().map((page,index)=>({src,index,turn:0}))
  }
  async function assemble(items,opts={}){
    const out=await PDFDocument.create()
    const copies=new Map()
    for(const {src} of items)if(!copies.has(src)){
      const indices=items.filter(p=>p.src===src).map(p=>p.index)
      const pages=await out.copyPages(src.doc,indices)
      copies.set(src,new Map(indices.map((idx,i)=>[idx,pages[i]])))
    }
    for(const {src,index,turn} of items){
      const p=copies.get(src).get(index)
      p.setRotation(degrees((p.getRotation().angle+turn)%360))
      out.addPage(p)
    }
    await decorate(out,opts)
    return out.save()
  }
  async function render(p,side,canvas){
    const page=await p.src.view.getPage(p.index+1)
    const rotation=(page.rotate+p.turn)%360
    const {width,height}=page.getViewport({scale:1,rotation})
    if(!(width>0&&height>0))throw Error('Invalid page size')
    const viewport=page.getViewport({scale:side/Math.max(width,height),rotation})
    canvas.width=Math.max(1,Math.round(viewport.width))
    canvas.height=Math.max(1,Math.round(viewport.height))
    await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'#ffffff'}).promise
    return {width,height}
  }
  async function compress(items,limit,a4,makeCanvas,jpeg,progress,opts={}){
    let smallest
    const levels=[[2200,.89],[1800,.81],[1500,.74],[1280,.66],[1100,.56],[930,.48],[800,.4]]
    for(const [side,quality] of levels){
      const out=await PDFDocument.create(), canvas=makeCanvas()
      for(const [i,p] of items.entries()){
        progress(side,i+1)
        const {width,height}=await render(p,side,canvas)
        const image=await out.embedJpg(await jpeg(canvas,quality))
        const [w,h]=a4?A4:[width,height]
        const k=Math.min(w/width,h/height)
        out.addPage([w,h]).drawImage(image,{width:width*k,height:height*k,x:(w-width*k)/2,y:(h-height*k)/2})
      }
      canvas.width=canvas.height=1
      await decorate(out,opts)
      const bytes=await out.save()
      if(!smallest||bytes.length<smallest.bytes.length)smallest={bytes,side}
      if(bytes.length<=limit)break
    }
    return smallest
  }
  async function demo(){
    const pdf=await PDFDocument.create()
    const {rgb,StandardFonts}=PDFLib
    const font=await pdf.embedFont(StandardFonts.HelveticaBold)
    for(const [i,title] of ['Application checklist','Document summary','Final review'].entries()){
      const p=pdf.addPage(A4)
      const ink=rgb(.1,.18,.27), accent=rgb(.06,.44,.38)
      p.drawRectangle({x:38,y:645,width:518,height:155,color:ink})
      p.drawText('SAMPLE     /     0'+(i+1),{x:64,y:750,size:14,font,color:rgb(.6,.94,.84)})
      p.drawText(title,{x:64,y:688,size:30,font,color:rgb(1,1,1)})
      const rows=[['Read the upload requirements','Collect the requested pages','Check dates and spelling'],['File type     PDF','Paper size     A4','Total pages     3'],['Check page order','Zoom in on fine print','Confirm the final file size']][i]
      rows.forEach((line,j)=>{
        const y=540-j*108
        p.drawRectangle({x:48,y:y-16,width:500,height:72,color:rgb(.93,.96,.95)})
        p.drawText('0'+(j+1),{x:70,y:y+10,size:16,font,color:accent})
        p.drawText(line,{x:119,y:y+10,size:18,font,color:ink})
      })
      p.drawText('Practice document  /  Fictional example', {x:48,y:55,size:12,font,color:accent})
    }
    return pdf.save()
  }
  // Commas separate output files in split mode. All page numbers are 1-based.
  function ranges(text,n,split=false){
    if(!n)throw Error('Add a document first.')
    if(!text.trim())return split?Array.from({length:n},(_,i)=>[i]):[Array.from({length:n},(_,i)=>i)]
    const used=new Set()
    return text.split(',').map(token=>{
      const match=token.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
      if(!match)throw Error('Use a list such as 1-2, 3. Leave it blank for all pages.')
      const lo=Number(match[1]),hi=Number(match[2]||match[1])
      if(lo<1||lo>hi||hi>n)throw Error('Use ascending ranges between 1 and '+n+'.')
      const group=[]
      for(let i=lo-1;i<hi;i++){
        if(used.has(i))throw Error('Page '+(i+1)+' occurs more than once. Remove overlapping ranges.')
        used.add(i)
        group.push(i)
      }
      return group
    })
  }

  // Map visible coordinates back to each PDF crop box, including rotated pages.
  function stampOptions(options={}){
    const text=(options.mark||'').trim()
    if(text.length>60||/[^\x20-\x7e]/.test(text))throw Error('Use up to 60 English letters, numbers or basic punctuation for the watermark.')
    return {...options,mark:text}
  }
  async function decorate(doc,opts={}){
    const {mark,numbers}=stampOptions(opts)
    if(!mark&&!numbers)return
    const font=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold)
    const pages=doc.getPages()
    for(const [i,page] of pages.entries()){
      const {x,y,width:w,height:h}=page.getCropBox()
      const r=(page.getRotation().angle%360+360)%360
      const W=r%180?h:w,H=r%180?w:h
      const local=(u,v)=>({
        0:[x+u,y+v],90:[x+w-v,y+u],180:[x+w-u,y+h-v],270:[x+v,y+h-u]
      })[r]
      function write(s,size,cx,cy,a,opacity){
        const half=font.widthOfTextAtSize(s,size)/2, rad=a*Math.PI/180
        const u=cx-half*Math.cos(rad)+size*.34*Math.sin(rad)
        const v=cy-half*Math.sin(rad)-size*.34*Math.cos(rad)
        const [px,py]=local(u,v)
        page.drawText(s,{font,size,x:px,y:py,rotate:degrees(r+a),opacity,color:PDFLib.rgb(.13,.18,.25)})
      }
      if(mark){
        const size=Math.min(W*.76/font.widthOfTextAtSize(mark,1),W*.13,H*.14,H*1.48/font.widthOfTextAtSize(mark,1))
        write(mark,size,W/2,H/2,26,.2)
      }
      if(numbers){
        const size=Math.min(11,W/17,H/14)
        write((i+1)+' / '+pages.length,size,W/2,Math.min(20,H*.05),0,1)
      }
    }
  }

  // Store already encoded images/PDFs in a portable, uncompressed ZIP archive.
  const crcTable=Uint32Array.from({length:256},(_,i)=>{
    for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1
    return i>>>0
  })
  function archive(files){
    const local=[],central=[]
    let offset=0,total=0
    const u16=(a,p,x)=>new DataView(a.buffer).setUint16(p,x,true)
    const u32=(a,p,x)=>new DataView(a.buffer).setUint32(p,x,true)
    for(const {name,bytes} of files){
      const filename=new TextEncoder().encode(name)
      let crc=-1
      for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8)
      const head=new Uint8Array(30+filename.length)
      u32(head,0,0x04034b50);u16(head,4,20);u16(head,6,2048);u16(head,12,33)
      u32(head,14,~crc);u32(head,18,bytes.length);u32(head,22,bytes.length)
      u16(head,26,filename.length);head.set(filename,30)
      const rec=new Uint8Array(46+filename.length)
      u32(rec,0,0x02014b50);u16(rec,4,20);rec.set(head.subarray(4,30),6)
      u32(rec,42,offset);rec.set(filename,46)
      local.push(head,bytes);central.push(rec)
      offset+=head.length+bytes.length;total+=rec.length
    }
    const end=new Uint8Array(22)
    u32(end,0,0x06054b50);u16(end,8,files.length);u16(end,10,files.length)
    u32(end,12,total);u32(end,16,offset)
    return new Blob([...local,...central,end],{type:'application/zip'})
  }

  function dimensions(w,h){
    if(![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=5000)||w*h>12000000)
      throw Error('Use whole numbers from 1 to 5000 pixels, up to 12 million pixels in total.')
  }
  // Shared drawing logic for the live crop and the downloaded image.
  function frame(canvas,image,{w,h,turn=0,fit=false,zoom=1,panX=0,panY=0}){
    dimensions(w,h)
    canvas.width=w;canvas.height=h
    const g=canvas.getContext('2d')
    const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height
    const rw=turn%180?ih:iw,rh=turn%180?iw:ih
    const scale=fit?Math.min(w/rw,h/rh):Math.max(w/rw,h/rh)*zoom
    const dx=fit?0:(rw*scale-w)/2,dy=fit?0:(rh*scale-h)/2
    g.fillStyle='white';g.fillRect(0,0,w,h)
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    g.save()
    g.translate(w/2+panX*dx,h/2+panY*dy)
    g.rotate(turn*Math.PI/180)
    g.drawImage(image,-iw*scale/2,-ih*scale/2,iw*scale,ih*scale)
    g.restore()
    return {dx,dy,scale}
  }
  async function encodeSize(encode,max,format){
    if(format==='png')return {bytes:await encode(),quality:null}
    let best,smallest
    async function attempt(q){
      const bytes=await encode(q/100)
      const candidate={bytes,quality:q}
      if(!smallest||bytes.length<smallest.bytes.length)smallest=candidate
      if(bytes.length<=max&&(!best||best.quality<q))best=candidate
      return bytes.length<=max
    }
    if(await attempt(100))return best
    let lo=1,hi=99
    while(lo<=hi){
      const mid=(lo+hi)>>1
      if(await attempt(mid))lo=mid+1
      else hi=mid-1
    }
    return best||smallest
  }
  return {load,pagesOf,assemble,render,compress,demo,ranges,archive,dimensions,frame,encodeSize,stampOptions}
})()
