const ts=require('typescript')
const fs=require('fs')
const path=require('path')
const root=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,'src',name),'utf8')
const parse=name=>ts.createSourceFile(name,read(name),ts.ScriptTarget.Latest,true,name.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
const data=name=>JSON.parse(read(name).slice(read(name).indexOf('=')+1))
const ui=data('translations-interface.ts'),lessons=data('translations-lessons.ts')
const normalize=value=>value.trim().replace(/\s+/g,' ')
const missing=new Set()
const check=value=>{
  const key=normalize(value)
  if(!/[A-Za-z]/.test(key)||key==='K')return
  for(const language of ['ru','kk'])if(!(ui[language][key]||lessons[language][key]))missing.add(`${language}: ${key}`)
}
function checkInterface(name){
 const source=parse(name)
 function walk(node){
  if(ts.isJsxText(node)&&/[A-Za-z]/.test(node.getText(source).trim()))missing.add(`Untranslated JSX in ${name}: ${node.getText(source).trim()}`)
  if(ts.isCallExpression(node)&&node.expression.getText(source)==='tr'&&node.arguments[0]&&ts.isStringLiteral(node.arguments[0]))check(node.arguments[0].text)
  ts.forEachChild(node,walk)
 }
 walk(source)
}
function scanInterface(directory=''){
 for(const entry of fs.readdirSync(path.join(root,'src',directory),{withFileTypes:true})){
  const name=path.join(directory,entry.name)
  if(entry.isDirectory())scanInterface(name)
  else if(name.endsWith('.tsx'))checkInterface(name)
 }
}
scanInterface()
const content=parse('content.ts')
function strings(node){if(ts.isStringLiteral(node))check(node.text);ts.forEachChild(node,strings)}
function walkContent(node){
  if(ts.isPropertyAssignment(node)&&['module','title','short','deep','example','question','options','feedback','name','category','desc'].includes(node.name.getText(content)))strings(node.initializer)
  ts.forEachChild(node,walkContent)
}
walkContent(content)
const bank=parse('bank.ts')
function walkBank(node){if((ts.isNewExpression(node)||ts.isCallExpression(node))&&node.expression.getText(bank)==='Error'&&node.arguments?.[0]&&ts.isStringLiteral(node.arguments[0]))check(node.arguments[0].text);ts.forEachChild(node,walkBank)}
walkBank(bank)
const accountClient=parse('account-client.ts')
for(const statement of accountClient.statements)if(ts.isVariableStatement(statement)){
 for(const property of statement.declarationList.declarations){
  if(property.name.getText(accountClient)==='accountErrors')strings(property.initializer)
 }
}
for(const [name,phrases] of [['interface',ui],['lessons',lessons]])for(const language of ['ru','kk'])for(const [key,value] of Object.entries(phrases[language])){
  if(!value.trim())missing.add(`${name} ${language}: empty ${key}`)
  const latin=value.replace(/\b(?:KC|WCAG)\b|\{(?:current|total)\}/g,'').match(/[A-Za-z]{2,}/g)
  if(latin)missing.add(`${name} ${language}: Latin text in ${key}: ${latin.join(', ')}`)
}
const i18n=parse('i18n.ts')
let copy
function findCopy(node){if(ts.isVariableDeclaration(node)&&node.name.getText(i18n)==='copy')copy=node.initializer;ts.forEachChild(node,findCopy)}
findCopy(i18n)
for(const language of ['ru','kk']){
  const branch=copy?.properties?.find(p=>p.name?.getText(i18n)===language)
  function scan(node){if(ts.isStringLiteral(node)&&!(ts.isPropertyAssignment(node.parent)&&node.parent.name===node)){const latin=node.text.replace(/\bKC\b/g,'').match(/[A-Za-z]{2,}/g);if(latin)missing.add(`copy ${language}: ${node.text}`)}ts.forEachChild(node,scan)}
  if(!branch)missing.add(`copy ${language}: missing`);else scan(branch.initializer)
}
const tutorial=parse('tutorial-copy.ts')
let tutorialCopy
function findTutorialCopy(node){if(ts.isVariableDeclaration(node)&&node.name.getText(tutorial)==='tutorialCopy')tutorialCopy=node.initializer;ts.forEachChild(node,findTutorialCopy)}
findTutorialCopy(tutorial)
for(const language of ['ru','kk']){
  const branch=tutorialCopy?.properties?.find(p=>p.name?.getText(tutorial)===language)
  function scan(node){
    if(ts.isPropertyAssignment(node)&&node.name.getText(tutorial)==='page')return
    if(ts.isStringLiteral(node)){
      const latin=node.text.replace(/\bKC\b|\{goal\}/g,'').match(/[A-Za-z]{2,}/g)
      if(latin)missing.add(`tutorial ${language}: ${node.text}`)
    }
    ts.forEachChild(node,scan)
  }
  if(!branch)missing.add(`tutorial ${language}: missing`);else scan(branch.initializer)
}
if(missing.size){console.error([...missing].join('\n'));process.exit(1)}
console.log('Translation coverage passed: interface, lessons, tutorial, content, and bank errors (ru/kk).')
