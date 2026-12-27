import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateFxSnapshot,indicativeAmount,loadFxSnapshot,FX_URL} from '../src/lib/indicativeFx.ts';

const now=Date.parse('2026-12-26T12:00:00Z');
const fixture={base:'BRL',kind:'indicative_midpoint',asOf:'2026-12-24',source:'Banco Central do Brasil · câmbio de fechamento',sourceUrl:'https://www4.bcb.gov.br/Download/fechamento/20261224.csv',rates:{BRL:1,EUR:0.16,USD:0.17,AOA:160}};
test('only valid dated BCB reference may produce estimates',()=>{
  const rate=validateFxSnapshot(fixture,now);
  assert.ok(rate);
  assert.equal(indicativeAmount(39.90,rate!,'USD'),'$6.78');
  const invalid=[{...fixture,base:'USD'},{...fixture,asOf:'2026-12-30'},{...fixture,asOf:'2026-12-01'},{...fixture,asOf:'2026-02-30'},{...fixture,sourceUrl:'https://example.invalid/'},{...fixture,rates:{...fixture.rates,AOA:0}},{...fixture,rates:{...fixture.rates,EUR:Infinity}},{...fixture,rates:{...fixture.rates,USD:'0.17'}}];
  for(const row of invalid)assert.equal(validateFxSnapshot(row,now),null);
});
test('network error / unavailable service must remain BRL only',async()=>{
  let called=0;
  const fetcher=(async(url,options)=>{called++;assert.equal(String(url),FX_URL);assert.equal(options?.credentials,'omit');return new Response('{}',{status:503});}) as typeof fetch;
  assert.equal(await loadFxSnapshot(new AbortController().signal,fetcher),null);
  assert.equal(called,1);
  assert.equal(await loadFxSnapshot(new AbortController().signal,(async()=>{throw Error('offline')}) as typeof fetch),null);
});
