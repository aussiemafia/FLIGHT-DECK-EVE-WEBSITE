// World-space keys and the accessible close-up operate the same door reader.
(() => {
 const layout=['1','2','3','4','5','6','7','8','9','⌫','0','Enter'];
 let digits='',message='SCREENING ACCESS',accepted=false;
 function refresh(){
   for(const reader of document.querySelectorAll('station-keypad'))reader.paint();
   window.dispatchEvent(new CustomEvent('readerchange',{detail:{digits,message}}));
 }
 function press(key){
   if(key==='Enter'){
     if(digits!=='113'){digits='';message='CODE DECLINED';refresh();return}
     accepted=true;message='ACCESS GRANTED';refresh();
     document.querySelector('#reader-closeup')?.close();
     document.querySelector('main[tabindex],#viewport[tabindex]')?.focus({preventScroll:true});
     if(window.openFamilyScreen)window.openFamilyScreen('admit');
     else window.dispatchEvent(new Event('theatre-admitted'));
     return;
   }
   if(accepted||message==='CODE DECLINED')digits='';
   accepted=false;message='ENTER CODE';digits=key==='⌫'?digits.slice(0,-1):(digits+key).slice(0,3);refresh();
 }
 class Reader extends HTMLElement{
   connectedCallback(){
     if(this.shadowRoot)return;const sh=this.attachShadow({mode:'open'});
     sh.innerHTML='<style>:host{display:block;container-type:inline-size;color:#d8e0de;font:500 16px system-ui}section{box-sizing:border-box;padding:7% 8% 8%;border:2px solid #555e63;border-radius:7%;background:linear-gradient(115deg,#737e80 0%,#424c51 7%,#263036 50%,#4c575b 96%,#222c32);box-shadow:inset 0 2px 1px #bcc4c0,inset 0 -4px 3px #111a20,0 4px 14px #071219;position:relative}section:before,section:after{content:"⊖";position:absolute;top:1%;color:#20292d;font:bold 4cqw monospace}section:before{left:3%}section:after{right:3%}small{display:block;letter-spacing:.13em;font:600 4cqw system-ui;color:#c9d1cf;margin:2% 0 4%}output{display:block;background:#081718;color:#a9eee0;border:2px solid #20282c;border-radius:4px;padding:5% 7%;box-shadow:inset 1px 2px 5px #030a0c;font:600 8cqw monospace;letter-spacing:.2em}output span{display:block;font:600 3cqw monospace;letter-spacing:.12em;margin-bottom:3%}.keys{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:6%;background:#1d282d;padding:4%;border-radius:6px}button{font:600 8cqw system-ui;color:#eef2ed;background:linear-gradient(#53616a,#344049);border:1px solid #728087;border-bottom:3px solid #152027;border-radius:5px;padding:4% 0;cursor:pointer;touch-action:manipulation}button:active{transform:translateY(2px);background:#35464d}button:last-child{font-size:4.8cqw;color:#cef2dc;border-top:2px solid #78bd9a}button:focus-visible{outline:2px solid #b6f7df}</style><section><small>THEATRE ACCESS</small><output aria-live="polite"><span></span><b></b></output><div class="keys"></div></section>';
     for(const key of layout){const b=document.createElement('button');b.type='button';b.textContent=key;b.onclick=e=>{e.stopPropagation();press(key)};sh.querySelector('.keys').append(b)}
     for(const event of ['pointerdown','pointerup','click'])this.addEventListener(event,e=>e.stopPropagation());
     this.paint();
   }
   paint(){this.shadowRoot.querySelector('output span').textContent=message;this.shadowRoot.querySelector('output b').textContent=(digits+'–––').slice(0,3)}
 }
 customElements.define('station-keypad',Reader);
 function inspect(){
   let d=document.querySelector('#reader-closeup');
   if(!d){d=document.createElement('dialog');d.id='reader-closeup';d.setAttribute('aria-label','Theatre access keypad');
     d.style.cssText='position:fixed;width:min(290px,85vw);box-sizing:border-box;background:#101c22;border:1px solid #657378;border-radius:18px;padding:12px;color:white';
     const keypad=document.createElement('station-keypad'),close=document.createElement('button');close.textContent='Step back';close.style.cssText='display:block;margin:12px auto 0;padding:7px 14px';close.onclick=()=>d.close();d.append(keypad,close);document.body.append(d);
   }
   if(document.pointerLockElement)document.exitPointerLock();if(!d.open)d.showModal();
 }
 window.stationDoor={layout,press,inspect,get digits(){return digits},get message(){return message}};
})();
