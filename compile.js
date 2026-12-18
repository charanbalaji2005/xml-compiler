// Translate the parsed root into instructions. Each name and text value is stored once.
export function generateModule(root){
 const strings=new Map(), code=[]
 function id(value){
  if(!strings.has(value))strings.set(value,strings.size)
  return strings.get(value)
 }
 function emit(node){
  if(node.nodeType===1){
   code.push([1,id(node.nodeName),id(node.namespaceURI)])
   for(const a of node.attributes)code.push([2,id(a.name),id(a.value),id(a.namespaceURI)])
   for(const child of node.childNodes)emit(child)
   code.push([0])
  }else if([3,4,7,8].includes(node.nodeType)){
   code.push([node.nodeType,id(node.nodeValue),id(node.nodeName)])
  }
 }
 emit(root)
 // User strings are serialized as data and never interpolated into function bodies.
 return 'const pool = '+JSON.stringify([...strings.keys()])+'\nconst ops = '+JSON.stringify(code)+'\n'+
 'export function createDocument(){\n'+
 '  const doc=document.implementation.createDocument(null,null)\n'+
 '  let parent=doc\n'+
 '  for(const [op,a,b,c] of ops){\n'+
 '    switch(op){\n'+
 '      case 0: parent=parent.parentNode; break\n'+
 '      case 1: parent=parent.appendChild(doc.createElementNS(pool[b],pool[a])); break\n'+
 '      case 2: parent.setAttributeNS(pool[c],pool[a],pool[b]); break\n'+
 '      case 3: parent.appendChild(doc.createTextNode(pool[a])); break\n'+
 '      case 4: parent.appendChild(doc.createCDATASection(pool[a])); break\n'+
 '      case 7: parent.appendChild(doc.createProcessingInstruction(pool[b],pool[a])); break\n'+
 '      case 8: parent.appendChild(doc.createComment(pool[a])); break\n'+
 '    }\n'+
 '  }\n  return doc\n}\n'+
 'export function toXML(){return new XMLSerializer().serializeToString(createDocument())}\n'
}
export function compileXML(doc,content,add){
 const source=generateModule(doc.documentElement)
 add(content,'p','Compiled the root element into a browser module. Use createDocument() for an XML DOM or toXML() for a string. The declaration, DTD and content outside the root are omitted.')
 const tools=add(content,'div','')
 tools.className='languages'
 const run=add(tools,'button','Run module')
 const save=add(tools,'button','Download .mjs')
 const show=add(tools,'button','Show code')
 const output=add(content,'pre',source)
 const url=()=>URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 run.onclick=async()=>{
  const file=url()
  try{output.textContent=(await import(file)).toXML()}
  catch(e){output.textContent=e.message}
  finally{URL.revokeObjectURL(file)}
 }
 show.onclick=()=>output.textContent=source
 save.onclick=()=>{
  const link=document.createElement('a')
  link.href=url()
  link.download='document.mjs'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
}
