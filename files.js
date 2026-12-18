export function setupFiles(input,refresh,setName,notify){
 const $=id=>document.getElementById(id)
 const list=$('documents')
 const docs=[]
 let current
 function add(path,text,handle=null){
  const doc={path,text:text.replace(/\r\n?/g,'\n'),raw:text,handle}
  doc.saved=doc.text
  list.add(new Option(path,docs.length))
  docs.push(doc)
  const tab=document.createElement('button')
  tab.textContent=path.split('/').pop()
  tab.title=path
  tab.onclick=()=>select(doc)
  $('tabs').append(tab)
  $('tabs').hidden=docs.length<2
  return doc
 }
 function sync(){
  current.text=input.value
  $('tabs').children[docs.indexOf(current)].classList.toggle('dirty',current.text!==current.saved)
  $('fileState').textContent=(current.text!==current.saved?'Modified · ':'')+docs.length+' files'+(current.handle?' · Linked':' · Download copy')
  $('reload').disabled=!current.handle
 }
 function select(doc){
  if(current)sync()
  current=doc
  list.value=docs.indexOf(doc)
  for(const [i,b] of Array.from($('tabs').children).entries())b.setAttribute('aria-pressed',String(docs[i]===doc))
  $('tabs').children[list.selectedIndex].scrollIntoView({block:'nearest',inline:'nearest'})
  input.value=doc.text
  setName(doc.path.split('/').pop())
  input.scrollTop=input.scrollLeft=0
  refresh()
  sync()
 }
 select(add('resume.xml',input.value))
 list.onchange=()=>select(docs[list.value])
 input.addEventListener('input',sync)
 input.addEventListener('keydown',sync)
 for(const id of ['clear','beautify'])$(id).addEventListener('click',sync)
 async function read(file){
  const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer())
  if(raw.includes('\0'))throw Error('Unsupported encoding')
  return raw
 }
 async function load(entries){
  let first,skipped=0
  $('fileState').textContent='Reading files…'
  for(const {path,handle,file} of entries){
   try{
    const doc=add(path,await read(file||await handle.getFile()),handle)
    first??=doc
   }catch{skipped++}
  }
  if(first)select(first)
  else sync()
  if(skipped)notify(skipped+' unreadable files skipped. Use UTF-8.')
  else if(!first)notify('No XML files found.')
 }
 const folder=document.createElement('input')
 folder.type='file'
 folder.webkitdirectory=true
 folder.multiple=true
 for(const picker of [folder,$('file')])picker.onchange=()=>{
  const entries=Array.from(picker.files).filter(f=>picker!==folder||/\.xml$/i.test(f.name))
   .map(file=>({file,path:file.webkitRelativePath||file.name}))
  picker.value=''
  load(entries)
 }
 $('multi').onclick=async()=>{
  if(!window.showOpenFilePicker)return $('file').click()
  try{
   const handles=await showOpenFilePicker({multiple:true,types:[{description:'XML files',accept:{'application/xml':['.xml','.txt']}}]})
   await load(handles.map(handle=>({path:handle.name,handle})))
  }catch(e){if(e.name!=='AbortError')$('file').click()}
 }
 $('upload').onclick=()=>$('multi').click()
 $('connect').onclick=async()=>{
  if(!window.showDirectoryPicker)return folder.click()
  try{
   const root=await showDirectoryPicker({mode:'read'})
   const entries=[]
   async function scan(dir,path){
    for await(const handle of dir.values()){
     if(handle.kind==='directory')await scan(handle,path+handle.name+'/')
     else if(/\.xml$/i.test(handle.name))entries.push({path:path+handle.name,handle})
    }
   }
   await scan(root,root.name+'/')
   await load(entries.sort((a,b)=>a.path.localeCompare(b.path)))
  }catch(e){if(e.name!=='AbortError')notify('Folder access failed. Try Open XML files.')}
 }
 $('save').onclick=async()=>{
  sync()
  const doc=current, text=doc.text
  if(!doc.handle)return $('download').click()
  try{
   if(!confirm('Save changes to '+doc.path+' on disk?'))return
   if(await doc.handle.requestPermission({mode:'readwrite'})!=='granted')return notify('Write access denied. Use Download.')
   const raw=await read(await doc.handle.getFile())
   if(raw!==doc.raw)return notify('File changed outside the editor. Download your edits or reload first.')
   const data=raw.includes('\r\n')?text.replace(/\n/g,'\r\n'):text
   const stream=await doc.handle.createWritable()
   await stream.write(data)
   await stream.close()
   doc.raw=data
   doc.saved=text
   notify('Saved '+doc.path)
   sync()
  }catch{notify('Save failed. Download a copy to keep your changes.')}
 }
 $('reload').onclick=async()=>{
  sync()
  const doc=current
  if(doc.text!==doc.saved&&!confirm('Discard unsaved edits to '+doc.path+'?'))return
  try{
   const before=doc.text
   const raw=await read(await doc.handle.getFile())
   if(current!==doc||input.value!==before)return
   doc.raw=raw
   input.value=doc.saved=raw.replace(/\r\n?/g,'\n')
   refresh()
   sync()
  }catch{notify('Could not reload file.')}
 }
 $('all').onclick=()=>{
  sync()
  const panel=$('panel'),body=$('content')
  body.replaceChildren()
  const parser=new DOMParser()
  let invalid=0
  for(const doc of docs){
   const error=parser.parseFromString(doc.text,'application/xml').querySelector('parsererror')
   const button=document.createElement('button')
   if(error)invalid++
   button.textContent=doc.path+' — '+(error?(error.querySelector('div')||error).textContent:'Well-formed')
   button.className=error?'invalid':''
   button.onclick=()=>{panel.close();select(doc)}
   body.append(button)
  }
  $('panelTitle').textContent=docs.length+' documents · '+invalid+' invalid'
  panel.showModal()
 }
 window.addEventListener('beforeunload',e=>{
  sync()
  if(docs.some(d=>d.text!==d.saved)){e.preventDefault();e.returnValue=true}
 })
 return {addExample:item=>select(add(item._id+'.xml',item.xml))}
}
