import pg from 'pg'
import {accountHandler} from '../server/account-handler.js'

const connectionString=process.env.DATABASE_URL
const pool=connectionString?new pg.Pool({connectionString,max:2,idleTimeoutMillis:5000,connectionTimeoutMillis:8000}):undefined
pool?.on('error',()=>console.error('KidBank database connection closed unexpectedly.'))
const handle=accountHandler(pool?(sql,parameters)=>pool.query(sql,parameters):undefined,process.env.KIDBANK_RATE_SECRET)

export default {fetch:handle}
