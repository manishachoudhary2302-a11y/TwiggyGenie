import fs from "node:fs";
import path from "node:path";
const file=path.resolve("data/runtime.json");
export function load(){ if(!fs.existsSync(file)) return {users:[],carts:{},orders:[],confirmations:{}}; return JSON.parse(fs.readFileSync(file,"utf8")); }
export function save(db){ fs.mkdirSync(path.dirname(file),{recursive:true}); fs.writeFileSync(file,JSON.stringify(db,null,2)); }
