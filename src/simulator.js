import {load,save} from "./db.js";
const next={PLACED:"ACCEPTED",ACCEPTED:"PREPARING",PREPARING:"OUT_FOR_DELIVERY",OUT_FOR_DELIVERY:"DELIVERED"};
export function startSimulator(){setInterval(()=>{const db=load();let changed=false;for(const o of db.orders){if(next[o.status]){o.status=next[o.status];o.history.push({status:o.status,at:new Date().toISOString()});changed=true;}}if(changed)save(db);},45000).unref();}
