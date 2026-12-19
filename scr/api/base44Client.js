const PREFIX = "obeco_local_";
const read = (key, fallback) => { if (typeof window === "undefined") return fallback; try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { if (typeof window !== "undefined") localStorage.setItem(PREFIX + key, JSON.stringify(value)); };
const passwordRecord = async (password, saltHex) => { const salt=saltHex?Uint8Array.from(saltHex.match(/.{1,2}/g).map(x=>parseInt(x,16))):crypto.getRandomValues(new Uint8Array(16)); const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]); const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:150000,hash:"SHA-256"},key,256); return {salt:Array.from(salt).map(x=>x.toString(16).padStart(2,"0")).join(""),hash:Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,"0")).join("")}; };
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const entity = (name) => ({
  async list(opts={}) { let rows=read(`entity_${name}`,[]); if(opts.sort){const k=opts.sort.replace(/^-/,""); rows.sort((a,b)=>String(a[k]??"").localeCompare(String(b[k]??""))*(opts.sort.startsWith("-")?-1:1));} return rows.slice(0,opts.limit||rows.length); },
  async filter(criteria={},opts={}) { const rows=await this.list(opts); return rows.filter(row=>Object.entries(criteria).every(([k,v])=>v&&typeof v==="object"&&!Array.isArray(v)?Object.entries(v).every(([op,n])=>op==="$gte"?row[k]>=n:op==="$lte"?row[k]<=n:row[k]===n):row[k]===v)); },
  async get(id) { return (await this.list()).find(x=>x.id===id)||null; },
  async create(data) { const rows=read(`entity_${name}`,[]); const item={...data,id:data.id||uid(),created_date:new Date().toISOString()}; rows.push(item); write(`entity_${name}`,rows); return item; },
  async update(id,data) { const rows=read(`entity_${name}`,[]); const i=rows.findIndex(x=>x.id===id); if(i<0) throw new Error("Registro não encontrado"); rows[i]={...rows[i],...data,updated_date:new Date().toISOString()}; write(`entity_${name}`,rows); if(name==="User"){const users=read("users",[]).map(u=>u.id===id?{...u,...data}:u);write("users",users);const session=read("session",null);if(session?.id===id)write("session",{...session,...data});} return rows[i]; },
  async delete(id) { write(`entity_${name}`,read(`entity_${name}`,[]).filter(x=>x.id!==id)); return true; },
  async deleteMany(criteria={}) { const rows=read(`entity_${name}`,[]); const keep=rows.filter(row=>!Object.entries(criteria).every(([k,v])=>row[k]===v)); write(`entity_${name}`,keep); return true; },
  async bulkCreate(items) { return Promise.all(items.map(x=>this.create(x))); },
});
const entities=new Proxy({}, {get:(_,name)=>entity(name)});
const auth={
 hasToken:()=>!!read("session",null), isAuthenticated:async()=>!!read("session",null), me:async()=>read("session",null),
 async login(username,password){const users=read("users",[]); const u=users.find(x=>x.username===username.trim().toLowerCase()); if(!u) throw new Error("Usuário ou senha inválidos."); const check=await passwordRecord(password,u.salt); if(check.hash!==u.password_hash) throw new Error("Usuário ou senha inválidos."); const safe={id:u.id,username:u.username,full_name:u.full_name,role:u.role,team_access:u.team_access}; write("session",safe); return safe;},
 async register({username,password,full_name}){username=username.trim().toLowerCase(); if(!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error("Usuário deve ter 3 a 30 caracteres (letras, números, ponto, _ ou -)."); const users=read("users",[]); if(users.some(x=>x.username===username)) throw new Error("Este usuário já existe."); const hashed=await passwordRecord(password); const u={id:uid(),username,salt:hashed.salt,password_hash:hashed.hash,full_name:full_name||username,role:users.length?"user":"admin",team_access:false}; users.push(u); write("users",users); const stored=read("entity_User",[]); stored.push({id:u.id,username:u.username,full_name:u.full_name,role:u.role,team_access:u.team_access}); write("entity_User",stored); const safe={id:u.id,username:u.username,full_name:u.full_name,role:u.role,team_access:u.team_access}; write("session",safe); return safe;},
 logout(){if(typeof window!=="undefined")localStorage.removeItem(PREFIX+"session");}, setToken(){}, redirectToLogin(){if(typeof window!=="undefined")window.location.href="/login";},
};
const db={auth,entities,integrations:{Core:{UploadFile:async()=>({file_url:""})}}}; export const base44=db; export {db}; export default db;
