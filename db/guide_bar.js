/* 훌쩍 v285: 안내 쪽 아래에 붙는 '계산하기' 줄. 본문의 큰 버튼(또는 출발지 고르기)이 화면에 있으면 숨고, 안 보이면 나옴 */
(function(){var b=document.getElementById("gobar"),t=document.querySelectorAll("main .cta,main .pick,main .opick");if(!b)return;if(!t.length||!("IntersectionObserver" in window)){b.hidden=false;return}
var n=0,on=[];var io=new IntersectionObserver(function(es){es.forEach(function(e){var i=on.indexOf(e.target);if(e.isIntersecting){if(i<0)on.push(e.target)}else if(i>=0)on.splice(i,1)});b.hidden=on.length>0});
t.forEach(function(x){io.observe(x)})})();
/* v289: 출발지 고르기(연휴·설·벚꽃 쪽). 화면은 그대로 두고 아래 줄의 주소와 금액만 바꿈 */
(function(){var bs=[].slice.call(document.querySelectorAll(".opick button"));if(!bs.length)return;var rows=[].slice.call(document.querySelectorAll("a[data-o]"));
function set(a,q,t){var e=a.querySelector(q);if(e&&t!=null)e.textContent=t}
function pick(b){bs.forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});var o=b.getAttribute("data-org");[].forEach.call(document.querySelectorAll("[data-from]"),function(e){e.textContent=b.getAttribute("data-n")});
rows.forEach(function(a){var v=null;a.getAttribute("data-o").split("|").forEach(function(s){var p=s.split(">");if(p[0]===o)v=p});var li=a.parentNode;if(!v||v[1]==="-"){li.hidden=true;return}li.hidden=false;
a.href=a.getAttribute("href").replace(/from=[^&]*/,"from="+o).replace(/([?&])to=[^&]*/,"$1to="+v[1]);set(a,"[data-to]",v[2]);set(a,"[data-w]",v[3]);set(a,"[data-c]",v[4])});
try{sessionStorage.setItem("hz_org",o)}catch(e){}}
bs.forEach(function(b){b.addEventListener("click",function(){pick(b)})});
try{var s=sessionStorage.getItem("hz_org"),b=s&&bs.filter(function(x){return x.getAttribute("data-org")===s})[0];if(b)pick(b)}catch(e){}})();
