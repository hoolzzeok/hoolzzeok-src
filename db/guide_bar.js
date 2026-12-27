/* 훌쩍 v285: 안내 쪽 아래에 붙는 '계산하기' 줄. 본문의 큰 버튼(또는 출발지 고르기)이 화면에 있으면 숨고, 안 보이면 나옴 */
(function(){var b=document.getElementById("gobar"),t=document.querySelectorAll("main .cta,main .pick");if(!b)return;if(!t.length||!("IntersectionObserver" in window)){b.hidden=false;return}
var n=0,on=[];var io=new IntersectionObserver(function(es){es.forEach(function(e){var i=on.indexOf(e.target);if(e.isIntersecting){if(i<0)on.push(e.target)}else if(i>=0)on.splice(i,1)});b.hidden=on.length>0});
t.forEach(function(x){io.observe(x)})})();
