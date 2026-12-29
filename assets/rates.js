/* Category, item and delivery pages. Everything here comes live from the dashboard:
   [data-rate="item-id"] gets the rate, [data-fee] gets the delivery charge, and on item pages (<body data-item="...">)
   the price is also given to Google as Product data. If it cannot load, the text already on the page stays: tools/bake-rates.js keeps that text at the latest rates. */
(function(){
  if(!window.PF||!PF.start)return;
  /* also used by tools/bake-rates.js, which writes the same data into the page source */
  window.PF_LD=function(s,id,url,B){
    var i=PF.ITEM[id],it=s.items[id];
    if(!i||!it||!(it.price>0))return '';
    return JSON.stringify({'@context':'https://schema.org','@type':'Product',name:i.name,description:i.note,image:B+i.img.split('?')[0],sku:id,brand:{'@type':'Brand',name:'Pakka Fresh'},
      offers:{'@type':'Offer',url:url,price:it.price,priceCurrency:'INR',itemCondition:'https://schema.org/NewCondition',
        availability:'https://schema.org/'+(PF.canSell(s,id)?'InStock':'OutOfStock'),
        priceSpecification:{'@type':'UnitPriceSpecification',price:it.price,priceCurrency:'INR',referenceQuantity:{'@type':'QuantitativeValue',value:1,unitCode:i.sell==='piece'?'C62':'KGM'}},
        shippingDetails:{'@type':'OfferShippingDetails',shippingRate:{'@type':'MonetaryAmount',value:PF.fees(s,1000).delivery,currency:'INR'},shippingDestination:{'@type':'DefinedRegion',addressCountry:'IN',addressRegion:'TG'}},
        seller:{'@id':B+'/#business'}}});
  };
  function product(s,id){
    var old=document.getElementById('ld-item'),t=PF_LD(s,id,(document.querySelector('link[rel=canonical]')||{}).href||location.href,location.origin),o;
    if(old)old.remove();
    if(!t)return;
    o=document.createElement('script');o.type='application/ld+json';o.id='ld-item';o.textContent=t;
    document.head.appendChild(o);
  }
  function show(s){
    if(!s||!(s.ready||s.quick))return;
    document.querySelectorAll('[data-rate]').forEach(function(el){
      var id=el.getAttribute('data-rate'),it=s.items[id];
      if(!it||!PF.ITEM[id])return;
      el.textContent=PF.canSell(s,id)?PF.rateTxt(id,it.price):(el.getAttribute('data-off')||'Not available today');
    });
    document.querySelectorAll('[data-fee]').forEach(function(el){el.textContent='₹'+PF.fees(s,1000).delivery});
    document.querySelectorAll('[data-day]').forEach(function(el){el.textContent=new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})});
    var id=document.body.getAttribute('data-item');if(id)product(s,id);
  }
  /* one small request is enough here. The full database library loads only if that fails */
  PF.quick().then(show,function(){PF.start('customer',show)});
})();
