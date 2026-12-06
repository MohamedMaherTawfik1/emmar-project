import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/functions';
import { useEffect, useState } from 'react';
import { App } from './App';
(window as unknown as { firebase: typeof firebase }).firebase = firebase;
let configLoad:Promise<void>|undefined;
function loadConfig() { return configLoad ||= new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='/firebase-config.js';script.onload=()=>resolve();script.onerror=()=>reject(new Error('Firebase configuration unavailable'));document.head.appendChild(script);}); }
export default function LegacyEntry() { const [state,setState]=useState<'loading'|'ready'|'error'>('loading'); useEffect(()=>{loadConfig().then(()=>setState('ready'),()=>setState('error'));},[]); if(state==='ready') return <App/>;return <div className="auth"><div className="auth-card">{state==='error'?'تعذر تحميل إعدادات الوضع القديم.':'جارٍ التحميل…'}</div></div>; }
