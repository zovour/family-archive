import {createHmac, createDecipheriv, randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
import {get, put, BlobPreconditionFailedError} from '@vercel/blob';

// The deployment build substitutes a second, server-only AES-GCM envelope.
const envelope = Buffer.from('SEALED_BYTES','base64');
const limit = 5, interval = 300_000;
const bucketStore = {
  async read(path) {
    const row = await get(path, {access:'private',useCache:false,abortSignal:AbortSignal.timeout(6000)});
    if (!row) return {attempts:[]};
    if (row.statusCode !== 200 || !row.blob.etag) throw Error('Limit store unavailable');
    return {etag:row.blob.etag, attempts:await new Response(row.stream).json()};
  },
  async write(path, attempts, etag) {
    await put(path, JSON.stringify(attempts), {
      access:'private', addRandomSuffix:false, contentType:'application/json',
      abortSignal:AbortSignal.timeout(6000),
      ...(etag ? {ifMatch:etag} : {allowOverwrite:false})
    });
  }
};

// Reserve before checking a proof. A race must never grant a free guess.
// A success refunds only its own slot, even when the same network is busy.
async function change(store, path, id, refund=false) {
  for (let retry=0; retry<6; retry++) {
    const {attempts,etag} = await store.read(path);
    const now = Date.now();
    const live = attempts.filter(a => a.until>now && a.id!==id);
    if (!refund && live.length>=limit)
      return Math.max(1,Math.ceil((Math.min(...live.map(a=>a.until))-now)/1000));
    if (!refund) live.push({id,until:now+interval});
    try {
      await store.write(path,live,etag);
      return 0;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError) && (etag || !/already exists/i.test(error.message))) throw error;
    }
  }
  throw Error('Counter busy');
}

function release(secret, proof) {
  const key=createHmac('sha256',secret).update('archive:'+proof).digest();
  const decipher=createDecipheriv('aes-256-gcm',key,envelope.subarray(0,12));
  decipher.setAuthTag(envelope.subarray(-16));
  try {
    return Buffer.concat([decipher.update(envelope.subarray(12,-16)),decipher.final()]).toString('base64');
  } catch { return null; }
}

export function handler(store=bucketStore, open=release) {
  return async (req,res) => {
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('Vercel-CDN-Cache-Control','no-store');
    res.setHeader('Content-Type','text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    const send=(status,data='')=>{res.statusCode=status;res.end(data)};
    if (req.method!=='POST') {res.setHeader('Allow','POST');return send(405)}
    if (req.headers.origin!=='https://'+req.headers.host ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return send(403);
    if (req.headers['content-type']!=='application/json' || Number(req.headers['content-length'])>256) return send(400);
    let proof;
    try {proof=req.body?.proof} catch {return send(400)}
    if (typeof proof!=='string' || !/^[a-f0-9]{64}$/.test(proof)) return send(400);
    const key=process.env.ARCHIVE_SERVER_KEY;
    // Vercel overwrites x-real-ip at its edge. Never accept an IP from request data.
    const ip=req.headers['x-real-ip'];
    if (!/^[a-f0-9]{64}$/.test(key||'') || !isIP(ip||'')) return send(503);
    const secret=Buffer.from(key,'hex');
    const address=isIP(ip)===6 ? new URL('http://['+ip+']/').hostname : ip;
    const path='limits/'+createHmac('sha256',secret).update('ip:'+address).digest('hex').slice(0,32)+'.json';
    const id=randomUUID();
    try {
      const wait=await change(store,path,id);
      if (wait) {res.setHeader('Retry-After',String(wait));return send(429)}
      const archive=open(secret,proof);
      if (!archive) return send(401);
      await change(store,path,id,true);
      return send(200,archive);
    } catch {
      console.error('Archive login limit unavailable');
      return send(503);
    }
  };
}
export default handler();
