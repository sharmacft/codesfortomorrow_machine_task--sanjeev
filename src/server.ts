import 'dotenv/config';
import { createDatabase } from './config/database';
import { createFirestore } from './config/firebase';
import { z } from 'zod';
import { createApp } from './app';
import { PostgresChats } from './model/chat.model';
import { FirestoreMessages } from './model/message.model';

const env = z.object({DATABASE_URL:z.string().min(1),FIREBASE_PROJECT_ID:z.string().min(1),PORT:z.coerce.number().int().min(1).max(65535).default(3000)}).parse(process.env);
const pool = createDatabase(env.DATABASE_URL);
const firestore = createFirestore(env.FIREBASE_PROJECT_ID);
const app = createApp(new PostgresChats(pool),new FirestoreMessages(firestore));
async function main() {
  await pool.query('SELECT 1');
  const server = app.listen(env.PORT,()=>console.log('Chat API listening on port '+env.PORT));
  function shutdown() { server.close(()=>{void pool.end();}); }
  process.on('SIGINT',shutdown);
  process.on('SIGTERM',shutdown);
}
main().catch(async error=>{console.error('Startup failed',error);await pool.end();process.exitCode=1;});
