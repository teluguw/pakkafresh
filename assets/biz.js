/* Pakka Fresh business details, shown on the legal pages and in the site footer.
   Fill in a value and every page updates. A blank value hides its line. */
window.PF_BIZ = {
  tradeName: "Pakka Fresh",
  legalName: "",              // registered name of the firm or company, e.g. "Pakka Fresh Foods LLP"
  address: "",                // full outlet / office address with PIN code
  city: "Hyderabad, Telangana, India",
  email: "info@pakkafresh.com",
  phone: "+91 90597 99938",                  // customer care mobile, e.g. "+91 90000 00000"
  whatsapp: "",               // WhatsApp number in digits with country code, e.g. "919000000000"
  hours: "",                  // customer care hours, e.g. "7 days, 6:00 AM to 8:00 PM"
  grievanceName: "",          // name of the Grievance Officer
  grievanceTitle: "Grievance Officer",
  grievanceEmail: "info@pakkafresh.com",
  fssai: "",                  // 14-digit FSSAI licence / registration number
  gstin: "",                  // GSTIN, if registered
  updated: "20 December 2026"
};
(function () {
  var B = window.PF_BIZ, fill = function () {
    document.querySelectorAll('[data-biz]').forEach(function (el) {
      var k = el.getAttribute('data-biz'), v = B[k] || (k === 'legalName' ? B.tradeName : '');
      if (!v) return;
      if (el.tagName === 'A') {
        if (k === 'phone') el.href = 'tel:' + v.replace(/[^\d+]/g, '');
        else if (k === 'whatsapp') el.href = 'https://wa.me/' + v.replace(/\D/g, '');
        else if (/mail/i.test(k)) el.href = 'mailto:' + v;
        el.textContent = k === 'whatsapp' ? '+' + v.replace(/\D/g, '') : v;
      } else el.textContent = v;
    });
    document.querySelectorAll('[data-biz-if]').forEach(function (el) {
      el.hidden = !el.getAttribute('data-biz-if').split(' ').every(function (k) { return !!B[k]; });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
