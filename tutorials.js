const books='<books>\n  <book id="1">XML Basics</book>\n  <book id="2">Trees</book>\n</books>'
const lessons=[
 ['HOME','Start with one document. Open the example, expand books and compare the two book entries with the source. Return here to continue.',books],
 ['Introduction','XML describes structured data. You choose the names. Change the text inside city and see which part of the tree changes.','<city>Hyderabad</city>'],
 ['How to use','Choose Open VS Code folder to read the saved XML files in a project. Pick a document, use Beautify and Preview, then Save file. Validate all checks the open documents for syntax errors.',books],
 ['Tree','The outer element is the root. Two elements with the same parent are siblings. Here, title and author are siblings under book.','<book><title>Orbit</title><author>Ali</author></book>'],
 ['Syntax','An XML document has one root. Names are case-sensitive and closing tags must match. Write &amp; to represent a literal ampersand. Try changing the closing tag to </Note>.','<note>Tea &amp; coffee</note>'],
 ['Elements','An element can contain text, other elements or nothing. A slash before the final angle bracket closes an empty element.','<order><item>Pen</item><paid/></order>'],
 ['Attributes','An attribute gives a named value in the opening tag. Use quotes and avoid repeating an attribute name on the same element.','<item price="20" currency="INR">Pen</item>'],
 ['Namespaces','A prefix refers to the namespace URI declared with xmlns. The two title elements here have different expanded names.','<data xmlns:b="urn:book" xmlns:f="urn:film"><b:title>Orbit</b:title><f:title>Orbit</f:title></data>'],
 ['Display','The tree shows structure. To display only a title on a page, assign its text to textContent so the browser treats it as text.','output.textContent = doc.querySelector("title").textContent'],
 ['HttpRequest','An XMLHttpRequest can load XML from a server. With an XML response type and a successful request, responseXML holds the parsed document.','const req = new XMLHttpRequest()\nreq.open("GET", "/books.xml")\nreq.onload = () => console.log(req.responseXML)\nreq.send()'],
 ['Parser','A parser turns source into a document. Check for a parser error before using the result.','const doc = new DOMParser().parseFromString(source, "application/xml")\nconsole.log(doc.querySelector("parsererror"))'],
 ['DOM','A DOM node can be edited in memory. Serialize the document to get updated XML text.','doc.querySelector("book").textContent = "New title"\nconst xml = new XMLSerializer().serializeToString(doc)'],
 ['XPath','Open this example, then Dev Tools → XPath query. Try //book[@id="2"] for the second title and count(//book) for the total.',books],
 ['XSLT','An XSLT processor transforms XML using templates. This stylesheet produces a heading from the first book in the sample. The editor can inspect the stylesheet as XML.','<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">\n<xsl:template match="/"><h1><xsl:value-of select="books/book[1]"/></h1></xsl:template>\n</xsl:stylesheet>'],
 ['XQuery','XQuery can construct a new result from selected nodes. In an XQuery engine this expression wraps each book title in a result element.','for $b in /books/book\nreturn <result>{string($b)}</result>'],
 ['XLink','The XLink namespace describes links inside XML. A simple link has a destination in xlink:href. The preview shows the attribute without following the link.','<reference xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="books.xml"/>'],
 ['Validator','Well-formedness checks syntax. Schema validation additionally tests rules about types and required elements. Validate all checks well-formedness only. Try removing the last closing tag.',books],
 ['DTD','A document type definition can specify child order. This declaration describes a note with one body containing text.','<!DOCTYPE note [\n<!ELEMENT note (body)>\n<!ELEMENT body (#PCDATA)>\n]>\n<note><body>Hello</body></note>'],
 ['Schema','An XML Schema can restrict values by type. This XSD declares a count that must be a nonnegative integer. A schema validator would reject −1.','<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"><xs:element name="count" type="xs:nonNegativeInteger"/></xs:schema>'],
 ['Server','Send XML with an XML media type. This Express example responds to the request shown in the HttpRequest lesson.','app.get("/books.xml", (req,res) => {\n  res.type("application/xml").send("<books/>")\n})'],
 ['Examples','Try selecting //product/@sku with XPath. Then convert the document to JSON and compare attributes and text.','<inventory>\n  <product sku="A1">Pen</product>\n  <product sku="B2">Book</product>\n</inventory>'],
 ['Quiz'],['Certificate']
]
const questions=[
 ['How many root elements does a document have?',['One','Two','Any number'],0],
 ['Which element is well-formed?',['<A></a>','<A/>','<A>'],1],
 ['Which selects book IDs?',['//book','//id','//book/@id'],2],
 ['What declares a namespace?',['xmlns','class','src'],0],
 ['Which language transforms XML using templates?',['XPath','XSLT','XLink'],1]
]
export function course(panel,content,add,workspace){
 panel.classList.add('workspace')
 panel.onclose=()=>{panel.classList.remove('workspace');content.replaceChildren()}
 content.className='course'
 panel.addEventListener('close',()=>content.className='',{once:true})
 const menu=add(content,'div',''), body=add(content,'div','')
 const buttons=lessons.map(([title],i)=>{
  const b=add(menu,'button','XML '+title)
  b.onclick=()=>go(i)
  return b
 })
 function go(i){
  sessionStorage.setItem('lesson',i)
  buttons.forEach((b,n)=>b.setAttribute('aria-current',String(n===i)))
  buttons[i].scrollIntoView({block:'nearest'})
  body.replaceChildren()
  body.scrollTop=0
  const [title,description,example]=lessons[i]
  add(body,'h2','XML '+title)
  if(example){
   add(body,'p',description)
   add(body,'pre',example)
   if(example.startsWith('<'))add(body,'button','Open example in editor').onclick=()=>{
    panel.close()
    workspace.addExample({_id:title,xml:example})
   }
   add(body,'button','Next → XML '+lessons[i+1][0]).onclick=()=>go(i+1)
  }else if(title==='Quiz'){
   const fields=questions.map(([q,answers])=>{
    const label=add(body,'label',q)
    const select=add(label,'select','')
    select.add(new Option('Select an answer',''))
    answers.forEach((answer,n)=>select.add(new Option(answer,n)))
    return select
   })
   const grade=add(body,'button','Check answers')
   const result=add(body,'p','')
   grade.onclick=()=>{
    const score=fields.filter((f,n)=>f.value===String(questions[n][2])).length
    result.textContent=score+'/5 · '+(score===5?'Certificate unlocked.':'Review the lessons and try again. Get all five correct to unlock your certificate.')
    if(score===5){
     localStorage.setItem('xml-quiz-date',new Date().toLocaleDateString())
     add(result,'button','View certificate').onclick=()=>go(i+1)
    }
   }
  }else{
   const date=localStorage.getItem('xml-quiz-date')
   if(!date){
    add(body,'p','Score 5/5 on the XML quiz to unlock a printable practice certificate.')
    add(body,'button','Start quiz').onclick=()=>go(i-1)
    return
   }
   const name=add(body,'input','')
   name.placeholder='Your name'
   const cert=add(body,'div','')
   cert.className='certificate'
   add(cert,'h2','XML Compiler · Practice Certificate')
   const who=add(cert,'h3','Learner')
   name.oninput=()=>who.textContent=name.value.trim()||'Learner'
   add(cert,'p','Completed the XML fundamentals quiz with 5/5 on '+date+'.')
   add(cert,'small','Personal learning record · No external accreditation')
   add(body,'button','Print or save PDF').onclick=()=>window.print()
  }
 }
 go(Number(sessionStorage.getItem('lesson'))||0)
}
