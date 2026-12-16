import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Canonical authoritative bytes for the study. Numbers are integers, little
// endian, signed 64 bits including accumulators. Keys are sorted by codepoint.
// No measured browser or wall time, presentation, or legacy floats in here.
export function digest(value){
  const hash=createHash('sha256');
  let storage=Buffer.allocUnsafe(65536),cursor=0;
  const flush=()=>{hash.update(storage.subarray(0,cursor));cursor=0;};
  function write(v){
    if(storage.length-cursor<16)flush();
    if(v===null){storage[cursor++]=0;return;}
    if(typeof v==='number'){
      assert(Number.isSafeInteger(v));
      storage[cursor++]=1;
      storage.writeBigInt64LE(BigInt(v),cursor);cursor+=8;
    }else if(typeof v==='string'){
      storage[cursor++]=2;
      const n=Buffer.byteLength(v);
      assert(n<=65536);
      storage.writeUInt32LE(n,cursor);cursor+=4;
      if(storage.length-cursor<n)flush();
      cursor+=storage.write(v,cursor,n);
    }else if(typeof v==='boolean'){
      storage[cursor++]=v?3:4;
    }else if(Array.isArray(v)){
      storage[cursor++]=5;
      storage.writeUInt32LE(v.length,cursor);cursor+=4;
      for(const a of v)write(a);
    }else{
      assert(v&&Object.getPrototypeOf(v)===Object.prototype);
      const keys=Object.keys(v).sort();
      storage[cursor++]=6;
      storage.writeUInt32LE(keys.length,cursor);cursor+=4;
      for(const k of keys){write(k);write(v[k]);}
    }
  }
  write(value);flush();
  return hash.digest('hex');
}

// Derive the ledger without nursery.totals(), G.contents or the incoming
// balance kept by the game. A reserved resource share cannot be counted twice.
export function audit(s,expected){
  const ids=new Set(),tickets=new Set();
  const count=3+s.census.births-s.census.retired-s.census.deaths;
  const pool=[0,0,0],sum=s.out.map((v,i)=>v+s.spent[i]);
  for(const a of s.reserved.concat(s.active)){
    assert(!ids.has(a.id));ids.add(a.id);
    assert(!tickets.has(a.reservation));tickets.add(a.reservation);
    assert.equal(a.id,3*a.generation+a.slot+1);
    assert.equal(a.identity,JSON.stringify([s.world,s.region,a.generation,a.slot]));
    const b=a.body??a.saved;
    if(a.share)a.share.forEach((x,i)=>pool[i]+=x);
    if(b){
      const tissue=b.zones.flatMap(z=>z.tissue).reduce((u,v)=>u+v,0);
      assert.equal(b.dead,false);
      assert(b.zones.length>0&&b.zones.length<=128);
      assert.equal(b.capHits,0);
      const balances=[b.stock+b.debris+tissue,b.energy+b.construction+b.heat+b.upkeep,b.water+b.vapour];
      assert([b.stock,b.energy,b.water,...balances].every(v=>Number.isSafeInteger(v)&&v>=0));
      if(a.share)assert.deepEqual(a.share,balances);
      else balances.forEach((x,i)=>sum[i]+=x);
    }else{
      assert.deepEqual(a.share,a.generation?[384,2600*65536,2*65536]:[2048,30000*65536,12*65536]);
    }
  }
  assert.equal(ids.size,count);
  assert(count>=0&&count<=6);
  assert.deepEqual(s.pool,pool);
  assert.deepEqual(s.input,expected);
  assert.deepEqual(sum.map((v,i)=>v+pool[i]),expected);
}
