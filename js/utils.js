/* Утилиты: DOM-хелпер, математика, цвета, base64, ползунки. */
(function (PL) {
'use strict';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hexRgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
const rgbHex = (r,g,b) => '#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const hexRgba = h => { const [r,g,b] = hexRgb(h); return [r,g,b,255]; };
const darken = (h,f) => { const [r,g,b] = hexRgb(h); return rgbHex(r*f,g*f,b*f); };

function b64(bytes){
  let s='';
  for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return btoa(s);
}
function unb64(str){
  const s=atob(str),a=new Uint8ClampedArray(s.length);
  for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
  return a;
}

/* закраска трека input[type=range] */
function syncRange(el){ el.style.setProperty('--p',((el.value-el.min)/(el.max-el.min)*100)+'%'); }

PL.util = { $, clamp, hexRgb, rgbHex, hexRgba, darken, b64, unb64, syncRange };
})(window.PL = window.PL || {});
