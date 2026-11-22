export const esc = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const act = (action,label,attrs='',cls='secondary') => `<button type="button" data-action="${esc(action)}" class="${esc(cls)}" ${attrs}>${esc(label)}</button>`;
export const attr = (key,value) => `data-${key}="${esc(value)}"`;
export const fmtDate = (day,options={weekday:'long',day:'numeric',month:'long'}) => new Intl.DateTimeFormat('en-AU',options).format(new Date(day+'T12:00:00'));
export const field = (label,html) => `<label>${esc(label)}${html}</label>`;
export const input = (id,value='',type='text',extra='') => `<input id="${esc(id)}" type="${esc(type)}" value="${esc(value)}" ${extra}>`;
export const opt = (v,label,selected) => `<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(label)}</option>`;
export const duration = ms => {const sec=Math.max(0,Math.floor(ms/1000));return [Math.floor(sec/60),String(sec%60).padStart(2,'0')].join(':')};
export const value = id => document.getElementById(id)?.value??'';
export function show(title,html) {
  const d=document.querySelector('#dialog');
  d.innerHTML=`<div class="section-head"><h2>${esc(title)}</h2>${act('close','Close','','quiet')}</div>${html}`;
  if(!d.open)d.showModal();
}
export const close = () => document.querySelector('#dialog').close();
let to;
export function notify(msg) {const node=document.querySelector('#notice');node.textContent=msg;node.hidden=false;node.classList.add('visible','show');clearTimeout(to);to=setTimeout(()=>{node.hidden=true;node.textContent='';node.classList.remove('visible','show')},4500)}

