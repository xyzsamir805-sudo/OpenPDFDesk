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
  async function assemble(items){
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
  async function compress(items,limit,a4,makeCanvas,jpeg,progress){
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
  return {load,pagesOf,assemble,render,compress,demo}
})()
