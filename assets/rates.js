/* Category pages: fills [data-rate="item-id"] with the live dashboard rate. If it cannot load, the "See today's rate" text stays. */
(function(){
  if(!window.PF||!PF.start)return;
  PF.start('customer',function(s){
    if(!s||!s.ready||s.error)return;
    document.querySelectorAll('[data-rate]').forEach(function(el){
      var id=el.getAttribute('data-rate'),it=s.items[id];
      if(!it||!PF.ITEM[id])return;
      el.textContent=PF.canSell(s,id)?PF.rateTxt(id,it.price):(el.getAttribute('data-off')||'Not available today');
    });
  });
})();
