import {course} from './tutorials.js'
import {compileXML} from './compile.js'
export function setupMenus(input,render,notify,workspace){
 const get=id=>document.getElementById(id)
 const main=document.querySelector('main')
 const panel=get('panel'), content=get('content')
 function add(parent,tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  parent.append(node)
  return node
 }
 function open(title){
  content.replaceChildren()
  get('panelTitle').textContent=title
  panel.showModal()
 }
 const action=id=>()=>get(id).click()
 function layout(mode=''){
  main.className=mode?'single '+mode:''
 }
 function xmlTool(fn){
  return ()=>{
   const doc=render()
   if(doc)fn(doc)
   else {layout();notify('Enter valid XML first')}
  }
 }
 function json(doc){
  function convert(node){
   if(node.nodeType!==1)return node.data
   return {name:node.nodeName,attributes:Object.fromEntries(Array.from(node.attributes,a=>[a.name,a.value])),
    children:Array.from(node.childNodes).filter(c=>[1,3,4].includes(c.nodeType)).map(convert)}
  }
  open('XML to JSON')
  const result=JSON.stringify(convert(doc.documentElement),null,2)
  const button=add(content,'button','Copy JSON')
  const output=add(content,'pre',result)
  button.onclick=async()=>{
   try{await navigator.clipboard.writeText(result);button.textContent='Copied'}
   catch{window.getSelection().selectAllChildren(output);button.textContent='Press Ctrl+C to copy'}
  }
 }
 function xpath(doc){
  open('XPath query')
  const field=add(content,'input','')
  field.setAttribute('aria-label','XPath expression')
  field.value='/*/*'
  const output=add(content,'pre','')
  field.oninput=()=>{
   try{
    const result=doc.evaluate(field.value,doc,p=>doc.documentElement.lookupNamespaceURI(p),0,null)
    const values=[]
    if(result.resultType===1)values.push(result.numberValue)
    else if(result.resultType===2)values.push(result.stringValue)
    else if(result.resultType===3)values.push(result.booleanValue)
    else for(let n=result.iterateNext();n;n=result.iterateNext())
     values.push(n.nodeType===2?n.value:new XMLSerializer().serializeToString(n))
    output.textContent=values.length?values.join('\n'):'No matches'
   }catch{output.textContent='Invalid XPath expression or unknown namespace prefix.'}
  }
  field.oninput()
  field.focus()
 }
 const languages=[['Nova.njs','nova','#6338ad'],['C++','cpp','#175eaf'],['Python','python','#995300'],['Java','java','#b63227']]
 const requested=new URLSearchParams(location.search).get('language')
 function shortcuts(parent){
  const xml=add(parent,'button','Compile XML')
  xml.style.setProperty('--accent','#00765b')
  xml.onclick=xmlTool(doc=>{
   if(panel.open){panel.onclose=null;panel.classList.remove('workspace');panel.close()}
   open('XML Compiler · JavaScript module')
   compileXML(doc,content,add)
  })
  for(const [name,key,color] of languages){
   const button=add(parent,'button',name+' ↗')
   button.style.setProperty('--accent',color)
   button.title='Open '+name+' in a new tab'
   button.onclick=()=>window.open('?language='+key,'_blank','noopener,noreferrer')
  }
 }
 shortcuts(get('languages'))
 function compilers(target){
  const choice=languages.find(([,key])=>key===target)
  open(choice?choice[0]+' Compiler':'Online Compilers')
  panel.classList.add('workspace')
  panel.onclose=()=>{panel.classList.remove('workspace');content.replaceChildren()}
  const bar=add(content,'div','')
  bar.className='shortcuts'
  shortcuts(bar)
  const area=add(content,'div','')
  function select(language,slug){
   const screen=add(area,'div','')
   if(!slug){
    add(screen,'p','NovaJS 0.2.0 · Standalone files only. Check and Run send the source to Render. Run executes WebAssembly in your browser for up to 5 seconds.')
    const editor=add(screen,'textarea','')
    editor.setAttribute('aria-label','NovaJS source')
    editor.spellcheck=false
    editor.value=sessionStorage.getItem('nova-source')??'print("Hello, NovaJS!")'
    const tools=add(screen,'div','')
    tools.className='languages'
    const run=add(tools,'button','Run NovaJS')
    const check=add(tools,'button','Check NovaJS')
    const upload=add(tools,'button','Open .njs')
    const file=add(tools,'input','')
    file.type='file'
    file.accept='.njs'
    file.hidden=true
    upload.onclick=()=>file.click()
    file.onchange=async()=>{
     if(!file.files.length)return
     editor.value=await file.files[0].text()
     editor.oninput()
     file.value=''
    }
    add(tools,'button','Download .njs').onclick=()=>{
     const a=document.createElement('a')
     a.download='main.njs'
     a.href=URL.createObjectURL(new Blob([editor.value],{type:'text/plain'}))
     a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    }
    const output=add(screen,'pre','Ready')
    output.setAttribute('role','status')
    editor.oninput=()=>{output.textContent='Ready';sessionStorage.setItem('nova-source',editor.value)}
    run.onclick=check.onclick=async event=>{
     const execute=event.currentTarget===run
     const code=editor.value
     if(new Blob([code]).size>12288){output.textContent='Limit: 12 KB';return}
     run.disabled=check.disabled=true
     output.textContent=execute?'Compiling…':'Checking…'
     try{
      const r=await fetch(execute?'/api/nova/wasm':'/api/nova/check',{method:'POST',body:code})
      let text
      if(execute&&r.ok){
       const bytes=await r.arrayBuffer()
       output.textContent='Running…'
       text=await new Promise(resolve=>{
        const worker=new Worker('/worker.js')
        const finish=value=>{clearTimeout(timer);worker.terminate();resolve(value)}
        const timer=setTimeout(()=>finish('Stopped after 5 seconds.'),5000)
        worker.onmessage=e=>finish(e.data)
        worker.onerror=()=>finish('Execution failed.')
        worker.postMessage(bytes,[bytes])
       })
      }else text=await r.text()
      if(code===editor.value)output.textContent=text
     }catch{output.textContent='Could not reach the compiler.'}
     finally{run.disabled=check.disabled=false}
    }
    return
   }
   add(screen,'p','This editor runs on OneCompiler. Code entered there is shared with OneCompiler. Your XML stays here. Save your work before closing.')
   const url='https://onecompiler.com/embed/'+slug
   const link=add(screen,'a','Open '+language+' in a new tab ↗')
   link.href='https://onecompiler.com/'+slug
   link.target='_blank'
   link.rel='noopener noreferrer'
   const frame=add(screen,'iframe','')
   frame.title=language+' compiler'
   frame.referrerPolicy='no-referrer'
   frame.src=url
  }
  add(content,'small','Each language opens in a new tab. C++, Python and Java use OneCompiler.')
  if(choice)select(choice[0],target==='nova'?'':target)
 }
 if(languages.some(([,key])=>key===requested)){
  document.title=languages.find(([,key])=>key===requested)[0]+' Compiler'
  compilers(requested)
 }
 function tutorials(){
  open('XML Tutorial')
  course(panel,content,add,workspace)
 }
 function help(){
  open('XML Compiler Help')
  add(content,'p','Save your files in VS Code first. In desktop Chrome or Edge, choose Open VS Code folder and select that same folder. Nested UTF-8 .xml files open locally. Use Reload file for external edits. Save file writes only the selected file after confirmation. Other browsers download a copy. Unsaved VS Code buffers are not visible here.')
  add(content,'p','Type XML or choose Upload File to open a UTF-8 document. Preview checks the XML structure. For parser errors, check the indicated line for missing tags or unescaped & characters.')
  add(content,'p','Beautify adjusts indentation. Download saves the current XML. Save your work before refreshing or loading another file.')
  add(content,'p','Use View → Split view to restore both panes. Press Esc to close a menu or dialog.')
 }
 const items=[
  ['Dev Tools','M3 3l4 1 1 4 13 13M4 21l8-8m2-3 2-6 5-2-3 5 3 1-5 3-2-1Z',
   {'Compile XML':()=>get('languages').firstChild.click(),'Validate XML':()=>{layout();action('preview')()},'XML to JSON':xmlTool(json),'XPath query':xmlTool(xpath),'Beautify':action('beautify')}],
  ['Edit','M13 4H3v17h17V11M9 15l1-4L19 2l3 3-9 9Z',
   {'Select all':()=>{layout();input.focus();input.select()},'Copy XML':action('copy'),'Clear editor':action('clear'),'Upload File':action('upload'),'Download':action('download')}],
  ['View','M1 12Q12-4 23 12Q12 28 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
   {'Split view':()=>layout(),'Editor only':()=>layout('editorOnly'),'Tree only':()=>layout('treeOnly'),'Expand all':action('expand'),'Collapse all':action('collapse')}],
  ['Online Compilers','M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',compilers],
  ['Tutorials','M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 0-5-2-10 0ZM12 6v14',tutorials],
  ['Help','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v1',help]
 ]
 const list=add(document.body,'div','')
 list.className='toolList'
 let active
 function close(){
  list.hidden=true
  active?.setAttribute('aria-expanded','false')
  active=null
 }
 close()
 for(const [name,path,commands] of items){
  const button=add(get('tools'),'button',name)
  button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="'+path+'"/></svg>')
  if(typeof commands==='function'){button.onclick=commands;continue}
  button.setAttribute('aria-expanded','false')
  button.onclick=()=>{
   if(active===button)return close()
   close()
   active=button
   button.setAttribute('aria-expanded','true')
   list.replaceChildren()
   for(const [label,run] of Object.entries(commands)){
    add(list,'button',label).onclick=()=>{close();button.focus();run()}
   }
   const rect=button.getBoundingClientRect()
   list.style.left=Math.max(0,Math.min(rect.left,innerWidth-180))+'px'
   list.style.top=rect.bottom+'px'
   list.hidden=false
   list.firstChild.focus()
  }
 }
 document.addEventListener('click',e=>{if(active&&!active.contains(e.target)&&!list.contains(e.target))close()},true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){active.focus();close()}})
 window.addEventListener('resize',close)
 get('more').addEventListener('click',()=>get('actions').style.top=get('more').getBoundingClientRect().bottom+'px')
}
