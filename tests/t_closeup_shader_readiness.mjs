import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShaderReadiness } from '../vis3d-shader-readiness.js';

test('parallel strategy awaits all variants, including new programs sharing a material', () => {
  const existing = {isReady:()=>true};
  let secondReady = false;
  const second = {isReady:()=>secondReady};
  const renderer = {
    info:{programs:[existing]},
    extensions:{has:name=>name==='KHR_parallel_shader_compile'},
    properties:{get:()=>({currentProgram:existing})},
    compile(){this.info.programs.push(second); return new Set([{}]);}
  };
  const shaders = createShaderReadiness();
  shaders.begin(renderer, {}, {});
  assert.equal(shaders.info().state,'pending');
  assert.equal(shaders.info().programCount,2);
  assert.equal(shaders.poll(),false);
  secondReady=true;
  assert.equal(shaders.poll(),true);
  assert.equal(shaders.info().state,'ready');
});

test('unsupported extension and missing polling hooks take the explicit fallback', () => {
  for (const parallel of [true,false]) {
    const shaders=createShaderReadiness();
    shaders.begin({extensions:{has:()=>parallel},compile:()=>new Set()}, {}, {});
    assert.equal(shaders.info().strategy,'synchronous');
    assert.equal(shaders.info().reason,parallel?'program-readiness-unavailable':'extension-unavailable');
    assert.equal(shaders.poll(),true);
  }
});

test('deadline failure and cancellation prevent stale polls', () => {
  for(const cancelled of [false,true]){
    let clock=0, polls=0;
    const shaders=createShaderReadiness({now:()=>clock,timeoutMs:50});
    shaders.begin({
      extensions:{has:()=>true},
      properties:{get:()=>({currentProgram:{isReady(){polls++;return false;}}})},
      compile:()=>new Set([{}])
    },{},{});
    assert.equal(shaders.poll(),false);
    clock=50;
    if(cancelled) shaders.cancel('context-lost');
    else assert.throws(()=>shaders.poll(),/deadline exceeded/);
    assert.equal(shaders.poll(),false);
    assert.equal(polls,1);
    assert.equal(shaders.info().state,cancelled?'cancelled':'failed');
    assert.equal(shaders.info().elapsedMs,50);
  }
});

test('compile and poll errors remain visible', () => {
  const renderer={compile(){throw new Error('compile error');}};
  const compilation=createShaderReadiness();
  assert.throws(()=>compilation.begin(renderer,{},{}),/compile error/);
  assert.equal(compilation.info().reason,'compile error');

  const waiting=createShaderReadiness();
  waiting.begin({extensions:{has:()=>true},properties:{get:()=>({currentProgram:{
    isReady(){throw new Error('poll error');}
  }})},compile:()=>new Set([{}])},{},{});
  assert.throws(()=>waiting.poll(),/poll error/);
  assert.equal(waiting.info().state,'failed');
});

test('a blocking compile that overruns the deadline fails even without the extension', () => {
  let clock = 0;
  const shaders = createShaderReadiness({now:()=>clock,timeoutMs:20});
  assert.throws(()=>shaders.begin({compile(){clock=22;return new Set();}}, {}, {}),/deadline exceeded/);
  assert.equal(shaders.info().state,'failed');
});

test('reused variants are polled even if the last material pointer is already ready', () => {
  let firstReady=false;
  const first={isReady:()=>firstReady};
  const last={isReady:()=>true};
  const renderer={
    info:{programs:[first,last]},
    extensions:{has:()=>true},
    properties:{get:()=>({currentProgram:last,programs:new Map([['plain',first],['instanced',last]])})},
    compile:()=>new Set([{}])
  };
  const pending=createShaderReadiness();
  pending.begin(renderer,{},{});
  assert.equal(pending.info().programCount,2);
  assert.equal(pending.poll(),false);
  firstReady=true;
  assert.equal(pending.poll(),true);
});
