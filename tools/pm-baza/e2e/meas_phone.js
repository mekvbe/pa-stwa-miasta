(() => { const card=document.querySelector('.pmv-ph'); if(!card) return ['no card']; const list=card.querySelector('.pmv-list'); const r=[...list.querySelectorAll('.pmv-r')]; const issues=[];
 const de=document.scrollingElement; if (de.scrollHeight > innerHeight+1) issues.push('page scroll '+de.scrollHeight+'>'+innerHeight);
 if (de.scrollWidth > innerWidth+1) issues.push('hscroll '+de.scrollWidth);
 const cb=card.getBoundingClientRect(); if (cb.bottom > innerHeight+1) issues.push('card bottom '+Math.round(cb.bottom));
 const bar=card.querySelector('.pm-actbar').getBoundingClientRect(); if (bar.bottom>innerHeight+1) issues.push('bar bottom');
 const lb=list.getBoundingClientRect(); if (list.scrollHeight>list.clientHeight+1) issues.push('list scroll');
 r.forEach((row,k)=>{ const rb=row.getBoundingClientRect(); if (rb.bottom>lb.bottom+1||rb.top<lb.top-1) issues.push('row out '+k);
   const t=row.querySelector('.t'), p=row.querySelector('.p'), m=row.querySelector('.m'), v=row.querySelector('.v');
   const tb=t.getBoundingClientRect(), pb=p.getBoundingClientRect(), mb=m.getBoundingClientRect();
   if (tb.right>pb.left+0.5) issues.push('t over p '+k);
   if (pb.right>v.getBoundingClientRect().left+0.5) issues.push('p over v '+k);
   if (tb.top<rb.top-1||mb.bottom>rb.bottom+1) issues.push('row content overflow '+k+' '+(mb.bottom-rb.bottom).toFixed(1));
   if (t.scrollWidth>t.clientWidth+1) issues.push('t hscroll '+k);
   const lh=parseFloat(getComputedStyle(t).lineHeight); const lines=t.offsetHeight/lh; if (lines>2.3) issues.push('lines '+k+' '+lines.toFixed(1));
   const fs=parseFloat(getComputedStyle(t).fontSize); if (fs<11) issues.push('tiny font '+k+' '+fs);
   const b=row.querySelector('.pmv-x'); if (b && !b.hidden){const bb=b.getBoundingClientRect(); if (bb.width<44||bb.height<40) issues.push('btn small '+k+' '+Math.round(bb.width)+'x'+Math.round(bb.height)); if (bb.right>rb.right+1) issues.push('btn out '+k);}
 });
 return issues; })()
