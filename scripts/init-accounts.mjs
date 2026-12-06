import {readFile} from 'node:fs/promises'
import pg from 'pg'

async function initialize(){
 const connectionString=process.env.DATABASE_URL
 if(!connectionString){
  console.error('DATABASE_URL is required to initialize KidBank accounts.')
  process.exitCode=1
  return
 }

 let database
 try{
  const schema=await readFile(new URL('../server/accounts.sql',import.meta.url),'utf8')
  database=new pg.Client({connectionString,connectionTimeoutMillis:15000,statement_timeout:15000})
  await database.connect()
  await database.query('BEGIN')
  await database.query(schema)
  await database.query('COMMIT')
  console.log('KidBank account tables are ready.')
 }catch(error){
  const code=typeof error?.code==='string'&&/^[A-Z0-9_]{1,24}$/.test(error.code)?` (${error.code})`:''
  console.error(`Could not initialize KidBank account tables${code}.`)
  process.exitCode=1
 }finally{
  await database?.end()
 }
}

if(process.env.KIDBANK_INIT_ACCOUNTS==='1'||process.argv.includes('--apply'))await initialize()
