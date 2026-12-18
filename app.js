const $ = id => document.getElementById(id)
const input = $('source')
const icons = {
 terminal:'M1 4h22v16H1ZM5 9l3 3-3 3m6-2h6',
 code:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
 upload:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',
 download:'M12 3v13m-5-5 5 5 5-5M3 15v5h18v-5',
 play:'M6 3l14 9-14 9Z',
 doc:'M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8m-8 5h6',
 tree:'M9 2h6v6H9ZM2 16h6v6H2Zm14 0h6v6h-6ZM12 8v4M5 16v-4h14v4',
 copy:'M8 8h13v13H8ZM4 16H3V3h13v1',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 wand:'M3 18L16 5l3 3L6 21ZM12 9l3 3M6 2v6M3 5h6m10 9v6m-3-3h6',
 expand:'M6 8l6-6 6 6M6 16l6 6 6-6',
 collapse:'M6 2l6 6 6-6M6 22l6-6 6 6'
}
for(const el of document.querySelectorAll('[data-icon]')){
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[el.dataset.icon]+'"/></svg>')
}
let timer, filename='resume.xml'
function notify(message){
 $('toast').textContent=message
 clearTimeout(timer)
 timer=setTimeout(()=>$('toast').textContent='',2200)
}
function add(parent,name,text='',cls=''){
 const el=document.createElement(name)
 el.textContent=text
 el.className=cls
 parent.append(el)
 return el
}
function highlight(xml){
 const layer=$('paint')
 layer.replaceChildren()
 for(const part of xml.match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+|</g)||[]){
  if(!part.startsWith('<')) layer.append(part)
  else if(part.startsWith('<!')) add(layer,'span',part,'comment')
  else {
   const tag=add(layer,'span','','tag')
   for(const token of part.split(/("[^"]*"|'[^']*'|[^\s=<>]+(?=\s*=))/g)){
    if(/^["']/.test(token)) add(tag,'span',token,'value')
    else if(/^[\w:.-]+$/.test(token)) add(tag,'span',token,'attr')
    else tag.append(token)
   }
  }
 }
}
function sync(){
 $('paint').style.width=input.clientWidth+'px'
 $('paint').style.height=$('numbers').style.height=input.clientHeight+'px'
 $('paint').scrollTop=$('numbers').scrollTop=input.scrollTop
 $('paint').scrollLeft=input.scrollLeft
}
function position(){
 const rows=input.value.slice(0,input.selectionStart).split('\n')
 document.querySelector('.editor').style.setProperty('--line',((rows.length-1)*14-input.scrollTop)+'px')
 $('position').textContent='Ln '+rows.length+', Col '+(rows.at(-1).length+1)
}
function render(){
 const xml=input.value, tree=$('tree'), status=$('status')
 const lines=xml.split('\n').length
 $('lines').textContent=lines+(lines===1?' line':' lines')
 $('numbers').textContent=Array.from({length:lines},(_,i)=>i+1).join('\n')
 highlight(xml)
 sync()
 position()
 tree.replaceChildren()
 $('counts').textContent=''
 status.className=''
 if(!xml.trim()){
  status.textContent='Empty document'
  add(tree,'div','Enter XML to preview the tree.','comment')
  return
 }
 const doc=new DOMParser().parseFromString(xml,'application/xml')
 const error=doc.getElementsByTagNameNS('http://www.mozilla.org/newlayout/xml/parsererror.xml','parsererror')[0]
  ||doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml','parsererror')[0]
 if(error){
  status.textContent='Invalid XML'
  status.className='error'
  add(tree,'div',error.querySelector('div')?.textContent||error.textContent,'error')
  return
 }
 let elements=0, attributes=0
 function visit(node,parent){
  elements++
  const leaf=!node.children.length&&!node.attributes.length
  const box=add(parent,leaf?'article':'details')
  box.open=true
  const title=add(box,leaf?'div':'summary')
  add(title,'em',node.nodeName)
  if(leaf){
   title.className='leaf'
   if(node.textContent)title.append(': '+node.textContent)
   return
  }
  const branch=add(box,'div','','branch')
  for(const attr of node.attributes){
   attributes++
   const row=add(branch,'div')
   add(row,'span','@'+attr.name,'attr')
   add(row,'span',' = "'+attr.value+'"','value')
  }
  for(const child of node.childNodes){
   if(child.nodeType===1) visit(child,branch)
   else if([3,4].includes(child.nodeType)&&child.data.trim()) add(branch,'div',child.data)
  }
 }
 visit(doc.documentElement,tree)
 status.textContent='Valid XML'
 status.className='valid'
 $('counts').textContent=elements+' element'+(elements===1?'':'s')+' · '+attributes+' attribute'+(attributes===1?'':'s')
 return doc
}
input.oninput=render
input.onscroll=()=>{sync();position()}
new ResizeObserver(sync).observe(input)
document.addEventListener('selectionchange',position)
input.onkeydown=e=>{
 if(e.key==='Tab'&&!e.shiftKey){
  e.preventDefault()
  input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end')
  render()
 }
}
$('preview').onclick=()=>{render();$('tree').scrollIntoView({block:'nearest'});notify($('status').textContent)}
for(const id of ['expand','collapse']) $(id).onclick=()=>{
 for(const box of document.querySelectorAll('details')) box.open=id==='expand'
}
$('clear').onclick=()=>{
 input.focus()
 input.select()
 document.execCommand('delete')
 if(input.value) input.value=''
 render()
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(input.value);notify('XML copied')}
 catch{input.select();notify('Press Ctrl+C to copy')}
}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
  const xml=await file.text()
  filename=file.name.replace(/\.[^.]+$/,'')+'.xml'
  input.value=xml
  render()
 }catch{notify('Unable to open file')}
 e.target.value=''
}
$('download').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([input.value],{type:'application/xml'}))
 link.download=filename
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
$('beautify').onclick=()=>{
 const doc=render()
 if(!doc)return notify('Enter valid XML first')
 if(doc.doctype)return notify('Formatting documents with a DTD is unsupported')
 function format(node,pad){
  const children=Array.from(node.childNodes)
  if(!node.children.length||node.getAttribute('xml:space')==='preserve'||
   children.some(c=>c.nodeType===4||(c.nodeType===3&&c.data.trim())))return
  for(const child of children){
   if(child.nodeType===3){child.remove();continue}
   node.insertBefore(doc.createTextNode('\n'+pad+'    '),child)
   if(child.nodeType===1)format(child,pad+'    ')
  }
  node.appendChild(doc.createTextNode('\n'+pad))
 }
 format(doc.documentElement,'')
 const declaration=input.value.match(/^<\?xml\s.*?\?>/s)?.[0]
 const serializer=new XMLSerializer()
 input.value=[declaration,...Array.from(doc.childNodes,n=>serializer.serializeToString(n))].filter(Boolean).join('\n')
 render()
}
$('actions').onclick=()=>$('actions').hidePopover()
input.setSelectionRange(input.value.length,input.value.length)
render()
