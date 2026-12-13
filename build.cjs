// Bundle the offline app using Node only. Dependencies stay in the output HTML.
const fs=require('fs'), path=require('path'), {createRequire}=require('module')
const read=f=>fs.readFileSync(f,'utf8')
const modules=new Map(), sources=[], deps=new Set()
function collect(file){
  if(modules.has(file))return modules.get(file)
  const id=modules.size
  modules.set(file,id)
  const local=createRequire(file)
  let source=read(file)
  if(file.endsWith('.json'))source='module.exports='+source
  else source=source.replace(/\brequire\((['"])([^'"]+)\1\)/g,(_,q,key)=>{
    if(!key.startsWith('.')) deps.add(key)
    return 'getModule('+collect(local.resolve(key))+')'
  })
  sources[id]='function(module,exports,getModule){\n'+source+'\n}'
  return id
}
collect(require.resolve('pdf-lib'))
const bundle='globalThis.PDFLib=(()=>{const list=['+sources.join(',\n')+'],cache={};function getModule(i){ if(!cache[i]){const m=cache[i]={exports:{}};list[i](m,m.exports,getModule)} return cache[i].exports } return getModule(0)})();'
const base=path.dirname(require.resolve('pdfjs-dist/package.json'))
let notices=''
for(const key of ['pdf-lib',...deps,'pdfjs-dist']){
  let dir=path.dirname(require.resolve(key))
  while(!fs.existsSync(path.join(dir,'package.json'))&&dir!==path.dirname(dir))dir=path.dirname(dir)
  const name=fs.readdirSync(dir).find(x=>/^license(\.txt|\.md)?$/i.test(x))
  notices+=key+'\n'+read(path.join(dir,name))+'\n\n'
  if(key==='tslib') notices+=read(path.join(dir,'CopyrightNotice.txt'))
}
fs.writeFileSync('NOTICE.txt',notices)
const pdfjs=name=>fs.readFileSync(path.join(base,'legacy','build',name+'.min.mjs')).toString('base64')
const scripts=[bundle,'const viewerCode="'+pdfjs('pdf')+'",workerCode="'+pdfjs('pdf.worker')+'";',read('engine.js'),read('app.js')]
const html=read('shell.html').replace('<!--code-->',()=>scripts.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>').join('\n')).replace('<!--notices-->',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;'))
fs.writeFileSync('index.html',html)
console.log('Built',html.length,'characters,',modules.size,'modules.')
// Existing project links should keep working after the move to the homepage.
fs.writeFileSync('PDFStudio.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="0; url=./index.html">
<title>OpenPDFDesk</title></head>
<body><p><a href="./index.html">Open OpenPDFDesk</a></p></body></html>
`)
