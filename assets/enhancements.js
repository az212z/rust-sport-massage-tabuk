'use strict';
const ITEMS = SITE.items;
const WHATSAPP_NUMBER = SITE.whatsapp || '';
const BRAND_NAME = SITE.name;
let cart = [], activeCategory = 'all', returnFocus = null;
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = value => new Intl.NumberFormat('ar-SA',{maximumFractionDigits:2}).format(value);
function renderItems(filter = activeCategory) {
  activeCategory = filter;
  const term = $('catalogSearch').value.trim().toLocaleLowerCase('ar');
  const list = ITEMS.filter(i => (filter === 'all' || i.cat === filter) && (i.name+' '+i.desc).toLocaleLowerCase('ar').includes(term));
  for (const card of document.querySelectorAll('[data-item-id]')) card.hidden = !list.some(i => String(i.id) === card.dataset.itemId);
  $('emptyResults').hidden = list.length > 0;
  $('catalogCount').textContent = list.length + ' من ' + ITEMS.length + ' خيارات';
}
function filterItems(cat, btn) {
  document.querySelectorAll('.cat-btn').forEach(b => {const active=b===btn;b.classList.toggle('active-cat',active);b.setAttribute('aria-pressed',String(active));});
  renderItems(cat);
}
function addToCart(id) {
  const found=ITEMS.find(i=>i.id===id);if(!found)return;
  const existing=cart.find(c=>c.id===id);if(existing)existing.qty=Math.min(99,existing.qty+1);else cart.push({...found,qty:1});
  updateCartUI();toggleCart(true);
}
function quickOrderPackage(title,price) {
  const id='package:'+title,existing=cart.find(c=>c.id===id);
  if(existing)existing.qty=Math.min(99,existing.qty+1);else cart.push({id,name:title,price,qty:1});
  updateCartUI();toggleCart(true);
}
function removeFromCart(idx){cart.splice(idx,1);updateCartUI();}
function changeQuantity(idx,change){if(!cart[idx])return;cart[idx].qty=Math.min(99,cart[idx].qty+change);if(cart[idx].qty<1)cart.splice(idx,1);updateCartUI();}
function updateCartUI(){
  $('cartCount').textContent=cart.reduce((n,i)=>n+i.qty,0);
  $('cartTotal').textContent=money(cart.reduce((n,i)=>n+i.price*i.qty,0));
  $('cartItemsList').innerHTML=cart.length?cart.map((item,idx)=>`<article class="cart-row"><h3>${escapeHTML(item.name)}</h3><div class="muted">${money(item.price)} ر.س للواحدة</div><div class="qty"><button type="button" onclick="changeQuantity(${idx},-1)" aria-label="تقليل كمية ${escapeHTML(item.name)}">−</button><span aria-label="الكمية">${item.qty}</span><button type="button" onclick="changeQuantity(${idx},1)" aria-label="زيادة كمية ${escapeHTML(item.name)}" ${item.qty===99?'disabled':''}>+</button><button type="button" class="remove" onclick="removeFromCart(${idx})">حذف</button></div></article>`).join(''):'<p class="muted">لم تضف أي خيارات بعد. تصفّح الخدمات وأضف ما ترغب بالاستفسار عنه.</p>';
  $('prepareRequest').disabled=!cart.length;
  $('requestPreview').hidden=true;
  $('formStatus').textContent='';
}
function toggleCart(forceOpen=null){
  const dialog=$('cartDrawer'),open=forceOpen===null?!dialog.open:forceOpen;
  if(open&&!dialog.open){returnFocus=document.activeElement;closeMenu();dialog.showModal();document.body.style.overflow='hidden';$('closeCart').focus();}
  else if(!open&&dialog.open)dialog.close();
}
$('cartDrawer').addEventListener('close',()=>{document.body.style.overflow='';if(returnFocus?.isConnected)returnFocus.focus();});
$('cartDrawer').addEventListener('click',e=>{if(e.target===$('cartDrawer')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)toggleCart(false);}});
function buildMessage(){
  const name=$('custName').value.trim(),details=$('custDistrict').value.trim(),notes=$('custNotes').value.trim();
  const lines=cart.map(i=>`${i.name} — الكمية: ${i.qty} — السعر المعروض: ${i.price*i.qty} ر.س`);
  return [`السلام عليكم، ${BRAND_NAME}.`,`أرغب بالاستفسار عن توفر الخيارات التالية وأسعارها:`,...lines,'',`المجموع المعروض في التصور: ${cart.reduce((n,i)=>n+i.price*i.qty,0)} ر.س`,name?`الاسم: ${name}`:'',details?`تفاصيل الزيارة أو الاستلام: ${details}`:'',notes?`ملاحظات: ${notes}`:'','أرجو تأكيد الأسعار والتوفر والموعد المناسب.'].filter(Boolean).join('\n');
}
function prepareRequest(){
  if(!cart.length)return;
  const msg=buildMessage();$('messagePreview').value=msg;
  if(WHATSAPP_NUMBER)$('openWhatsApp').href='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(msg);
  $('requestPreview').hidden=false;$('messagePreview').focus();
  $('requestPreview').scrollIntoView({block:'nearest',behavior:'auto'});
}
async function copyRequest(){try{await navigator.clipboard.writeText($('messagePreview').value);$('copyStatus').textContent='تم نسخ نص الاستفسار.';}catch{$('messagePreview').focus();$('messagePreview').select();$('copyStatus').textContent='حدد النص ثم انسخه من خيارات المتصفح.';}}
for(const id of ['custName','custDistrict','custNotes'])$(id).addEventListener('input',()=>{$('requestPreview').hidden=true;});
$('catalogSearch').addEventListener('input',()=>renderItems());
function closeMenu(){$('siteNav').classList.remove('is-open');$('menuToggle').setAttribute('aria-expanded','false');}
$('menuToggle').addEventListener('click',()=>{const open=$('menuToggle').getAttribute('aria-expanded')!=='true';$('menuToggle').setAttribute('aria-expanded',String(open));$('siteNav').classList.toggle('is-open',open);});
$('siteNav').addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('siteNav').classList.contains('is-open')){closeMenu();$('menuToggle').focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
window.matchMedia('(min-width:901px)').addEventListener('change',closeMenu);
renderItems();updateCartUI();
