import { useEffect, useState } from 'react';
import { localDatabase } from '../database/localDatabase.js';
export default function EstadoLocal(){ const [updated,setUpdated]=useState(()=>localDatabase.getAll().updatedAt); useEffect(()=>{const fn=e=>setUpdated(e.detail);window.addEventListener('duocode-db-updated',fn);return()=>window.removeEventListener('duocode-db-updated',fn)},[]); return <span title={`Base de dados local JSON · última gravação: ${updated}`}>● Base local activa</span>; }
