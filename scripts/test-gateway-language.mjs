// Deterministic Strict Mode replay of the actual gateway language state/effects.
// Extracts only locale-related operations; React itself is exercised separately in the browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const dir = path.dirname(fileURLToPath(import.meta.url));
const filename = process.argv[2] || path.join(dir, '../src/gateway-kit/components/GatewayShell.tsx');
const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const gateway = source.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'GatewayShell');
assert(gateway?.body, 'GatewayShell must be present');
const locale = gateway.body.statements.filter(s => {
  const t = s.getText(source);
  return (ts.isVariableStatement(s) && /\[(lang|langRestored),\s*set/.test(t)) ||
    (ts.isExpressionStatement(s) && t.startsWith('useEffect(') && t.includes('"sp-lang"'));
});
assert.equal(locale.filter(s => ts.isExpressionStatement(s)).length, 2, 'Expected restore and persistence effects');
const code = ts.transpileModule('function render(useState, useEffect) {\n' +
  locale.map(s => s.getText(source)).join('\n') + '\nreturn {lang, setLang};\n}', {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

function run({saved, query = '', unavailable = false, expected}) {
  let stored = saved;
  const writes = [];
  const doc = {documentElement:{lang:'en'}};
  const storage = {
    getItem(key) { assert.equal(key,'sp-lang'); if(unavailable) throw Error('unavailable'); return stored ?? null; },
    setItem(key,v) { assert.equal(key,'sp-lang'); if(unavailable) throw Error('unavailable'); writes.push(v); stored=v; },
  };
  const render = vm.runInNewContext(code+'\nrender', {
    URLSearchParams, window:{location:{search:query}}, document:doc, localStorage:storage
  });
  const state = [], queued = new Map();
  let previousDeps = [];
  const cleanups = [];
  function cleanup(i) { if (typeof cleanups[i]==='function') cleanups[i](); cleanups[i]=undefined; }
  function unmount() { cleanups.forEach((_,i)=>cleanup(i)); }
  function frame() {
    let si=0;
    const effects=[];
    const result=render((initial)=>{
      const i=si++;
      if(!(i in state)) state[i]=initial;
      return [state[i], next=>queued.set(i,typeof next==='function'?next(queued.get(i)??state[i]):next)];
    }, (callback,deps)=>effects.push({callback,deps}));
    return {result,effects};
  }
  function commit() { for(const [i,v] of queued) state[i]=v; queued.clear(); }
  // Strict Mode mount setup → cleanup → setup executes the very same closures.
  // State queued in the first setup is not visible in either setup.
  const mount=frame();
  for(let replay=0; replay<2; replay++) {
    if(replay) unmount();
    mount.effects.forEach((effect,i)=>{cleanups[i]=effect.callback();});
  }
  assert.deepEqual(writes, [], 'Server default must not persist before restore commits');
  previousDeps=mount.effects.map(e=>e.deps);
  commit();
  function changedFrame() {
    const f=frame();
    f.effects.forEach((e,i)=>{
      const old=previousDeps[i];
      if(!old||e.deps.length!==old.length||e.deps.some((v,j)=>!Object.is(v,old[j]))) { cleanup(i); cleanups[i]=e.callback(); }
    });
    previousDeps=f.effects.map(e=>e.deps);
    return f;
  }
  const restored=changedFrame();
  assert.equal(restored.result.lang, expected, 'Restored locale');
  assert.equal(doc.documentElement.lang,expected,'HTML lang follows committed locale');
  if(!unavailable) assert.equal(stored,expected,'Persisted locale follows committed locale');
  const next=expected==='es'?'en':'es';
  restored.result.setLang(next);commit();changedFrame();
  assert.equal(doc.documentElement.lang,next);
  if(!unavailable) assert.equal(stored,next);
  // Unmount must return English routes to the root layout language, while keeping the visitor preference.
  unmount();
  assert.equal(doc.documentElement.lang,'en','Gateway unmount restores the original document language');
  if(!unavailable) assert.equal(stored,next,'Gateway unmount retains the selected language');
}
const cases=[
  {name:'saved Spanish survives replay',saved:'es',expected:'es'},
  {name:'Spanish URL precedence',saved:'en',query:'?lang=es',expected:'es'},
  {name:'English URL precedence',saved:'es',query:'?lang=en',expected:'en'},
  {name:'invalid URL falls back to saved',saved:'es',query:'?lang=xx',expected:'es'},
  {name:'fresh browser default',expected:'en'},
  {name:'storage denied with explicit Spanish',query:'?lang=es',unavailable:true,expected:'es'},
  {name:'storage denied default',unavailable:true,expected:'en'},
];
for(const test of cases){run(test);console.log('PASS',test.name);}
console.log(cases.length+'/'+cases.length+' locale effect replay tests PASS');
