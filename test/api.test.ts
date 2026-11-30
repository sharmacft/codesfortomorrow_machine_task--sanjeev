import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app';
import { ChatRepository, MessageRepository, Message, HttpError } from '../src/types';

const A='11111111-1111-4111-8111-111111111111';
const B='22222222-2222-4222-8222-222222222222';
const C='33333333-3333-4333-8333-333333333333';
const ID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

test('chat API workflow with in-memory repository doubles', async ()=>{
  let created=false;
  const stored: Message[]=[];
  const reads=new Set<string>();
  const seen=new Map<string,string>();
  const chat={id:ID,user_a_id:A,user_b_id:B};
  const chats:ChatRepository={
    async create(a,b){if (![a,b].every(v=>[A,B].includes(v))) throw new HttpError(404,'User not found');created=true;return ID;},
    async get(id){return created && id===ID ? chat:null;},
    async list(user){return created && [A,B].includes(user)?[chat]:[];}
  };
  const messages:MessageRepository={
    async send(_id,senderId,text){const m={id:'m'+stored.length,senderId,text,timestamp:new Date(stored.length*1000).toISOString()};stored.push(m);return m;},
    async list(_id,limit){return stored.slice(-limit);},
    async read(_id,m,u){if(!stored.some(x=>x.id===m))throw new HttpError(404,'Message not found');reads.add(m+u);},
    async lastSeen(_id,m,u){if(!stored.some(x=>x.id===m))throw new HttpError(404,'Message not found');seen.set(u,m);}
  };
  const api=request(createApp(chats,messages));
  const create=await api.post('/chat/create').send({userAId:A,userBId:B}).expect(200);
  assert.equal(create.body.chatId,ID);
  assert.equal((await api.post('/chat/create').send({userAId:B,userBId:A}).expect(200)).body.chatId,ID);
  await api.post('/chat/create').send({userAId:A,userBId:A}).expect(400);
  await api.post('/chat/create').send({userAId:A,userBId:C}).expect(404);
  const base='/chat/'+ID;
  const first=await api.post(base+'/message/send').send({senderId:A,text:'Hello'}).expect(201);
  await api.post(base+'/message/send').send({senderId:B,text:'Hi'}).expect(201);
  await api.post(base+'/message/send').send({senderId:C,text:'No'}).expect(403);
  await api.post(base+'/message/send').send({senderId:A,text:'  '}).expect(400);
  const result=await api.get(base+'/messages').expect(200);
  assert.deepEqual(result.body.map((m:Message)=>m.text),['Hello','Hi']);
  assert.equal((await api.get(base+'/messages?limit=1').expect(200)).body.length,1);
  await api.get(base+'/messages?limit=0').expect(400);
  const read=base+'/message/'+first.body.id+'/read';
  await api.post(read).send({userId:B}).expect(200);
  await api.post(read).send({userId:B}).expect(200);
  assert.equal(reads.size,1);
  await api.post(read).send({userId:C}).expect(403);
  await api.post(base+'/message/missing/read').send({userId:B}).expect(404);
  await api.post(base+'/lastseen').send({userId:B,messageId:first.body.id}).expect(200);
  assert.equal(seen.get(B),first.body.id);
  await api.post(base+'/lastseen').send({userId:C,messageId:first.body.id}).expect(403);
  const list=await api.get('/user/'+A+'/chats').expect(200);
  assert.deepEqual(list.body,[{chatId:ID,memberIds:[A,B]}]);
  await api.get('/chat/'+C+'/messages').expect(404);
  await api.get('/user/invalid/chats').expect(400);
});
