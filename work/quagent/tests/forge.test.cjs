const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const core=require('../js/forge-core.js'),guard=require('../js/guard.js'),init=require('../vendor/sql-wasm.js');
test('CSV preserves IDs, escaped quotes, commas and multiline cells',()=>{assert.deepEqual(core.csv('id,note\r\n001,"a,b"\r\n002,"a""b\nc"'),{columns:['id','note'],rows:[['001','a,b'],['002','a"b\nc']]});});
test('CSV rejects broken columns and quotes',()=>{for(const s of ['a,A\n1,2','a,b\n1','a\n"bad','a\n"x"z'])assert.throws(()=>core.csv(s));});
test('project validates format',()=>{assert.throws(()=>core.project({}));});
test('worker: import, query, write guard, export/reopen, failed replacement',async()=>{
 const SQL=await init({locateFile:f=>path.join(__dirname,'../vendor',f)});let response;
 const c={importScripts(){},initSqlJs:()=>Promise.resolve(SQL),URL,Uint8Array,performance,QuagentGuard:guard,self:{location:{href:'http://localhost/js/forge-worker.js'},postMessage:m=>response=m}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/forge-worker.js'),'utf8'),c);
 const call=async(cmd,args={})=>{await c.self.onmessage({data:{id:1,cmd,...args}});return JSON.parse(JSON.stringify(response));};
 assert.equal((await call('open',{tables:[{name:'sales',columns:['id','qty'],rows:[['001','3'],['002','4']]}]})).out[0].name,'sales');
 assert.deepEqual((await call('run',{sql:'SELECT id,qty FROM sales ORDER BY id'})).out.rows,[['001','3'],['002','4']]);
 assert.ok((await call('run',{sql:'DELETE FROM sales'})).error);
 const bytes=(await call('export')).out;await call('open',{buffer:bytes});
 assert.equal((await call('run',{sql:'SELECT SUM(CAST(qty AS INTEGER)) FROM sales'})).out.rows[0][0],7);
 assert.ok((await call('open',{tables:[{name:'bad',columns:['a','a'],rows:[]}]})).error);
 assert.equal((await call('run',{sql:'SELECT COUNT(*) FROM sales'})).out.rows[0][0],2);
 assert.equal((await call('run',{sql:'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<1100) SELECT * FROM n'})).out.truncated,true);
});
