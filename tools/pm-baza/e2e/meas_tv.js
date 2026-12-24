(() => { const list=document.querySelector('#tv .pmv-list'); if(!list) return ['no list']; const issues=[]; const body=list.closest('.np-body')||list.parentElement;
 const de=document.scrollingElement; if (de.scrollHeight > innerHeight+1) issues.push('page scroll'); if (de.scrollWidth>innerWidth+1) issues.push('hscroll');
 const lb=list.getBoundingClientRect(); if (lb.bottom>innerHeight+1) issues.push('list below screen '+Math.round(lb.bottom)); if (list.scrollHeight>list.clientHeight+1) issues.push('list overflow');
 [...list.querySelectorAll('.pmv-r')].forEach((row,k)=>{ const rb=row.getBoundingClientRect(); if (rb.bottom>lb.bottom+1) issues.push('row out '+k);
   const t=row.querySelector('.t'), p=row.querySelector('.p'), m=row.querySelector('.m'); const tb=t.getBoundingClientRect(), pb=p.getBoundingClientRect(), mb=m.getBoundingClientRect();
   if (tb.right>pb.left+0.5) issues.push('t over p '+k); if (mb.bottom>rb.bottom+1||tb.top<rb.top-1) issues.push('content overflow '+k+' '+(mb.bottom-rb.bottom).toFixed(1));
   if (t.scrollWidth>t.clientWidth+1) issues.push('t hscroll '+k); const lines=t.offsetHeight/parseFloat(getComputedStyle(t).lineHeight); if (lines>2.3) issues.push('lines '+k+' '+lines.toFixed(1)); });
 return issues; })()
