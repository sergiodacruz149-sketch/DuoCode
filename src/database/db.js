// Compatibilidade com a versão anterior + espelho na base de dados JSON local.
import { localDatabase } from './localDatabase.js';
const USERS_KEY = 'duocode_db';
const SESSION_KEY = 'duocode_user_logado';
export function getUsuarios(){try{return JSON.parse(localStorage.getItem(USERS_KEY)||'[]')}catch{return []}}
export function salvarUsuario(usuario){const users=getUsuarios();const idx=users.findIndex(u=>u.nome.toLowerCase()===usuario.nome.toLowerCase());if(idx>=0)users[idx]=usuario;else users.push(usuario);localStorage.setItem(USERS_KEY,JSON.stringify(users));localDatabase.set('users',users);localDatabase.addActivity('user_created',{name:usuario.nome});}
export function buscarUsuario(nome){return getUsuarios().find(u=>u.nome.toLowerCase()===nome.toLowerCase())}
export function setLogado(usuario){localStorage.setItem(SESSION_KEY,JSON.stringify(usuario));localDatabase.set('settings','lastUser',usuario?.nome||'')}
export function getLogado(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}}
export function logout(){localStorage.removeItem(SESSION_KEY)}
export const fazerLogout = logout;
