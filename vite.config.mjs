import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {Readable} from 'node:stream'
import {defineConfig} from 'vite'

export default defineConfig(({mode})=>({
 server:{fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.kidbank-dev/**']}},
 plugins:mode==='accounts'?[{
  name:'local-kidbank-accounts',
  configureServer(server){
   let accountApi
   async function initialize(){
    const {PGlite}=await import('@electric-sql/pglite')
    const {accountHandler}=await server.ssrLoadModule('/server/account-handler.ts')
    const database=new PGlite(process.env.KIDBANK_LOCAL_DB||'.kidbank-dev')
    await database.exec(await readFile(new URL('./server/accounts.sql',import.meta.url),'utf8'))
    return accountHandler((sql,parameters)=>database.query(sql,parameters),randomBytes(32).toString('hex'))
   }
   server.middlewares.use(async(req,res,next)=>{
    const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`)
    if(url.pathname!=='/api/account')return next()
    const headers=new Headers()
    for(const [name,value] of Object.entries(req.headers))if(value)headers.set(name,Array.isArray(value)?value.join(', '):value)
    const body=req.method==='GET'||req.method==='HEAD'?undefined:Readable.toWeb(req)
    try{
     accountApi??=initialize()
     const handle=await accountApi
     const response=await handle(new Request(url,{method:req.method,headers,body,duplex:'half'}))
     res.writeHead(response.status,Object.fromEntries(response.headers))
     res.end(Buffer.from(await response.arrayBuffer()))
    }catch(error){next(error)}
   })
  },
 }]:[],
}))
