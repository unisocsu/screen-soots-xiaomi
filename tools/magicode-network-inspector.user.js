// ==UserScript==
// @name         Magicode Network Inspector
// @namespace    https://github.com/unisocsu/screen-soots-xiaomi
// @version      1.0.0
// @description  Capture Magicode upload network requests in a floating panel; sensitive values are redacted.
// @match        https://send.magicode.me/*
// @run-at       document-start
// @sandbox      raw
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.__magicodeInspectorInstalled) return;
  window.__magicodeInspectorInstalled = true;
  const MAX_ITEMS = 500, MAX_TEXT = 12000, records = [];
  let panel, output, countNode, copyBtn, collapsed = false;

  const isTarget = url => { try { return new URL(url, location.href).origin === location.origin; } catch (_) { return false; } };
  const redact = value => {
    if (value == null) return value;
    let s = String(value);
    s = s.replace(/((?:authorization|cookie|set-cookie|x-csrf-token|csrf(?:token)?|keyUpload|keyFile|token|access_token|refresh_token|api[_-]?key|signature|sig|password)\s*[:=]\s*)([^&\s,;"']+)/ig, '$1[REDACTED]');
    s = s.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/ig, '$1[REDACTED]');
    return s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) + '\n...[truncated]' : s;
  };
  const safeHeaders = headers => {
    const out = {};
    try {
      if (headers && typeof headers.forEach === 'function') headers.forEach((v,k) => out[k] = /authorization|cookie|token|csrf|api.?key/i.test(k) ? '[REDACTED]' : redact(v));
      else if (Array.isArray(headers)) headers.forEach(([k,v]) => out[k] = /authorization|cookie|token|csrf|api.?key/i.test(k) ? '[REDACTED]' : redact(v));
      else if (headers && typeof headers === 'object') Object.entries(headers).forEach(([k,v]) => out[k] = /authorization|cookie|token|csrf|api.?key/i.test(k) ? '[REDACTED]' : redact(v));
    } catch (_) {}
    return out;
  };
  const describeBody = body => {
    if (body == null) return null;
    try {
      if (typeof FormData !== 'undefined' && body instanceof FormData) return { type:'FormData', fields:[...body.entries()].map(([k,v]) => [k, v instanceof File ? {type:'File',name:v.name,size:v.size,mime:v.type} : redact(v)]) };
      if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return {type:'URLSearchParams',value:redact(body.toString())};
      if (typeof Blob !== 'undefined' && body instanceof Blob) return {type:'Blob',size:body.size,mime:body.type};
      if (body instanceof ArrayBuffer) return {type:'ArrayBuffer',byteLength:body.byteLength};
      if (ArrayBuffer.isView(body)) return {type:body.constructor.name,byteLength:body.byteLength};
      if (typeof body === 'string') return {type:'text',value:redact(body)};
      return {type:Object.prototype.toString.call(body),note:'Body not serialized to avoid exposing binary data.'};
    } catch (e) { return {type:'unknown',error:String(e)}; }
  };
  const add = entry => {
    entry.time = new Date().toISOString(); records.push(entry);
    if (records.length > MAX_ITEMS) records.shift();
    render();
  };
  const render = () => {
    if (!panel) return;
    countNode.textContent = records.length + ' בקשות';
    output.textContent = records.slice().reverse().map((r,i) =>
      (i+1) + '. ' + (r.method || 'RESOURCE') + ' ' + r.url + '\n' +
      '   ' + (r.status ? 'HTTP ' + r.status : '') + ' ' + (r.durationMs != null ? r.durationMs + 'ms' : '') + '\n' +
      (r.requestBody ? '   Request: ' + JSON.stringify(r.requestBody) + '\n' : '') +
      (r.responseBody ? '   Response: ' + JSON.stringify(r.responseBody) + '\n' : '') +
      (r.requestHeaders && Object.keys(r.requestHeaders).length ? '   Request headers: ' + JSON.stringify(r.requestHeaders) + '\n' : '') +
      (r.responseHeaders && Object.keys(r.responseHeaders).length ? '   Response headers: ' + JSON.stringify(r.responseHeaders) + '\n' : '')
    ).join('\n');
  };
  const exportData = () => JSON.stringify({page:location.href,capturedAt:new Date().toISOString(),note:'Sensitive header values and upload keys are redacted automatically.',requests:records},null,2);
  const copy = async () => {
    const data = exportData();
    try { await navigator.clipboard.writeText(data); }
    catch (_) { const ta=document.createElement('textarea'); ta.value=data; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    copyBtn.textContent='הועתק!'; setTimeout(()=>copyBtn.textContent='העתק הכול',1400);
  };
  const mount = () => {
    if (panel || !document.documentElement) return;
    panel=document.createElement('section'); panel.id='magicode-network-inspector';
    panel.style.cssText='position:fixed;z-index:2147483647;top:16px;right:16px;width:min(680px,calc(100vw - 32px));max-height:70vh;background:#111827;color:#f9fafb;border:1px solid #64748b;border-radius:10px;box-shadow:0 12px 40px #0008;font:13px/1.45 system-ui,sans-serif;direction:rtl;display:flex;flex-direction:column;overflow:hidden';
    const bar=document.createElement('div'); bar.style.cssText='display:flex;align-items:center;gap:8px;padding:10px;background:#1f2937;cursor:move';
    const title=document.createElement('strong'); title.textContent='Magicode · Network Inspector';
    countNode=document.createElement('span'); countNode.style.cssText='opacity:.75;margin-inline-start:auto';
    const style='border:0;border-radius:6px;padding:6px 10px;cursor:pointer;background:#2563eb;color:white;font:inherit';
    copyBtn=document.createElement('button'); copyBtn.textContent='העתק הכול'; copyBtn.style.cssText=style; copyBtn.onclick=copy;
    const toggle=document.createElement('button'); toggle.textContent='מזער'; toggle.style.cssText=style+';background:#475569';
    const clear=document.createElement('button'); clear.textContent='נקה'; clear.style.cssText=style+';background:#475569'; clear.onclick=()=>{records.length=0;render();};
    toggle.onclick=()=>{collapsed=!collapsed;output.style.display=collapsed?'none':'block';toggle.textContent=collapsed?'פתח':'מזער';};
    bar.append(title,countNode,copyBtn,clear,toggle);
    output=document.createElement('pre'); output.style.cssText='margin:0;padding:12px;overflow:auto;white-space:pre-wrap;word-break:break-word;max-height:calc(70vh - 48px);font:11px/1.5 ui-monospace,monospace;direction:ltr;text-align:left'; output.textContent='ממתין לקריאות רשת...';
    panel.append(bar,output); document.documentElement.appendChild(panel);
    let drag=null;
    bar.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;drag={x:e.clientX,y:e.clientY,right:parseInt(panel.style.right),top:parseInt(panel.style.top)};bar.setPointerCapture(e.pointerId);});
    bar.addEventListener('pointermove',e=>{if(!drag)return;panel.style.right=Math.max(0,drag.right-(e.clientX-drag.x))+'px';panel.style.top=Math.max(0,drag.top+(e.clientY-drag.y))+'px';});
    bar.addEventListener('pointerup',()=>drag=null);
    render();
  };
  const ensurePanel=()=>{if(document.documentElement)mount();else setTimeout(ensurePanel,20);}; ensurePanel();

  const originalFetch=window.fetch;
  window.fetch=async function(input,init) {
    const url=typeof input==='string'?input:(input&&input.url)||String(input);
    if(!isTarget(url))return originalFetch.apply(this,arguments);
    const started=performance.now(), method=(init&&init.method)||(input&&input.method)||'GET', headers=(init&&init.headers)||(input&&input.headers);
    const rec={source:'fetch',method:String(method).toUpperCase(),url:redact(new URL(url,location.href).href),requestHeaders:safeHeaders(headers),requestBody:describeBody(init&&init.body)};
    try {
      const response=await originalFetch.apply(this,arguments);
      rec.status=response.status; rec.durationMs=Math.round(performance.now()-started); rec.responseHeaders=safeHeaders(response.headers);
      try { rec.responseBody={type:'text',value:redact(await response.clone().text())}; } catch (_) { rec.responseBody={note:'Response body unavailable or binary.'}; }
      add(rec); return response;
    } catch(e) { rec.error=String(e); rec.durationMs=Math.round(performance.now()-started); add(rec); throw e; }
  };

  const X=window.XMLHttpRequest, oldOpen=X.prototype.open, oldSend=X.prototype.send, oldSet=X.prototype.setRequestHeader;
  X.prototype.open=function(method,url){this.__mi={method:String(method).toUpperCase(),url:String(url),headers:{}};return oldOpen.apply(this,arguments);};
  X.prototype.setRequestHeader=function(k,v){if(this.__mi)this.__mi.headers[k]=/authorization|cookie|token|csrf|api.?key/i.test(k)?'[REDACTED]':redact(v);return oldSet.apply(this,arguments);};
  X.prototype.send=function(body) {
    const meta=this.__mi; if(!meta||!isTarget(meta.url))return oldSend.apply(this,arguments);
    const started=performance.now(), rec={source:'xhr',method:meta.method,url:redact(new URL(meta.url,location.href).href),requestHeaders:meta.headers,requestBody:describeBody(body)};
    this.addEventListener('loadend',()=>{
      rec.status=this.status;rec.durationMs=Math.round(performance.now()-started);
      try {rec.responseHeaders={};this.getAllResponseHeaders().trim().split(/[\r\n]+/).filter(Boolean).forEach(line=>{const i=line.indexOf(':');if(i>0){const k=line.slice(0,i).trim(),v=line.slice(i+1).trim();rec.responseHeaders[k]=/set-cookie|authorization|token|csrf/i.test(k)?'[REDACTED]':redact(v);}});}catch(_){}
      try {if(typeof this.responseText==='string')rec.responseBody={type:'text',value:redact(this.responseText)};else rec.responseBody={type:this.responseType||'binary',note:'Non-text response not copied.'};}catch(_){rec.responseBody={note:'Response body unavailable or binary.'};}
      add(rec);
    },{once:true});
    return oldSend.apply(this,arguments);
  };

  try {
    const observer=new PerformanceObserver(list=>{for(const e of list.getEntries())if(isTarget(e.name))add({source:'resource-timing',method:'RESOURCE',url:redact(e.name),durationMs:Math.round(e.duration),transferSize:e.transferSize||0});});
    observer.observe({type:'resource',buffered:true});
  } catch (_) {}
})();