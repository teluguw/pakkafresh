/* Pakka Fresh catalogue and settings.
   Edit prices, products, areas and the WhatsApp number here. Every page reads this file. */
window.PF = {
  config: {
    whatsapp: '',            // business WhatsApp number with country code, digits only, e.g. 9198xxxxxxxx
    phone: '',               // call number shown in the footer, e.g. +91 98xxx xxxxx
    email: '',               // contact email, e.g. orders@pakkafresh.com
    instagram: '',           // full Instagram URL when the account is live
    deliveryFee: null,       // number in rupees once fixed; null shows "confirmed on WhatsApp"
    ratesNote: 'Launch rates. Rates change with the market and are confirmed on WhatsApp before we cut.'
  },
  coupons: {
    // 'WELCOME50': { type: 'flat', value: 50, min: 500, note: '₹50 off orders above ₹500' }
  },
  categories: [
    { id: 'chicken', name: 'Fresh Chicken', short: 'Chicken', te: 'కోడి మాంసం', img: 'cat-chicken', cut: 'h-chicken',
      line: 'Farm chicken, cleaned and cut the moment your slot starts.' },
    { id: 'natu', name: 'Country Chicken', short: 'Natu kodi', te: 'నాటు కోడి', img: 'cat-natu', cut: 'h-whole',
      line: 'Natu kodi with firmer meat and deeper taste, for pulusu, fry and Sunday biryani.' },
    { id: 'mutton', name: 'Mutton', short: 'Mutton', te: 'మటన్', img: 'cat-mutton', cut: 'h-mutton',
      line: 'Tender goat meat from the shop near you, cut fresh to order.' },
    { id: 'fish', name: 'Fish', short: 'Fish', te: 'చేపలు', img: 'cat-fish', cut: 'h-fish',
      line: 'River and sea fish, scaled, cleaned and cut the way you cook it.' },
    { id: 'prawns', name: 'Prawns', short: 'Prawns', te: 'రొయ్యలు', img: 'cat-prawns', cut: 'h-prawns',
      line: 'Cleaned and deveined, ready to go straight into the pan.' }
  ],
  products: [
    { id: 'chicken-curry-cut', cat: 'chicken', name: 'Chicken Curry Cut, with Skin', d: 'Bone-in pieces with skin. The everyday cut for curry and biryani.', price: 240, pick: true },
    { id: 'chicken-curry-skinless', cat: 'chicken', name: 'Chicken Curry Cut, Skinless', d: 'Bone-in pieces with the skin removed. Lighter, cleaner gravy.', price: 280 },
    { id: 'chicken-boneless', cat: 'chicken', name: 'Chicken Boneless', d: 'Breast and thigh cubes for fry, tikka, chilli chicken and kebabs.', price: 380, pick: true },
    { id: 'chicken-drumsticks', cat: 'chicken', name: 'Chicken Drumsticks', d: 'Skinless legs for tandoori, fry and roast.', price: 340 },
    { id: 'chicken-wings', cat: 'chicken', name: 'Chicken Wings', d: 'Whole wings for lollipops, wings fry and starters.', price: 260 },
    { id: 'chicken-keema', cat: 'chicken', name: 'Chicken Keema', d: 'Freshly minced. For kheema curry, cutlets and samosa.', price: 380 },
    { id: 'chicken-whole', cat: 'chicken', name: 'Whole Chicken', d: 'Cleaned whole bird. Cut into pieces on request in your notes.', price: 230 },
    { id: 'chicken-liver-gizzard', cat: 'chicken', name: 'Chicken Liver and Gizzard', d: 'Cleaned liver and gizzard for fry and curry.', price: 200 },
    { id: 'natu-curry-cut', cat: 'natu', name: 'Natu Kodi Curry Cut', te: 'నాటు కోడి', d: 'Country chicken, bone-in pieces, skin on, singed and cleaned.', price: 650, pick: true },
    { id: 'natu-whole', cat: 'natu', name: 'Natu Kodi, Whole Bird', te: 'నాటు కోడి', d: 'Singed, cleaned and kept whole. Cut to your liking on request.', price: 620 },
    { id: 'mutton-curry-cut', cat: 'mutton', name: 'Mutton Curry Cut', d: 'Bone-in pieces from leg and shoulder. The classic Sunday curry cut.', price: 950, pick: true },
    { id: 'mutton-boneless', cat: 'mutton', name: 'Mutton Boneless', d: 'Lean cubes for pepper fry, sukka and kebabs.', price: 1150, pick: true },
    { id: 'mutton-biryani-cut', cat: 'mutton', name: 'Mutton Biryani Cut', d: 'Larger bone-in pieces for dum biryani.', price: 980 },
    { id: 'mutton-keema', cat: 'mutton', name: 'Mutton Keema', d: 'Freshly minced for kheema, haleem and shami kebab.', price: 1000 },
    { id: 'mutton-chops', cat: 'mutton', name: 'Mutton Chops and Ribs', d: 'For fry, roast and grill.', price: 980 },
    { id: 'mutton-liver', cat: 'mutton', name: 'Mutton Liver', d: 'Cleaned and sliced, ready for fry.', price: 800 },
    { id: 'fish-rohu', cat: 'fish', name: 'Rohu', te: 'శీలావతి', d: 'Cleaned and cut into curry pieces or fry slices.', price: 240, pick: true },
    { id: 'fish-katla', cat: 'fish', name: 'Katla', te: 'బొచ్చె', d: 'Curry pieces. Head on request.', price: 260 },
    { id: 'fish-murrel', cat: 'fish', name: 'Murrel (Korameenu)', te: 'కొర్రమీను', d: 'Cleaned and cut for pulusu.', price: 650 },
    { id: 'fish-pomfret', cat: 'fish', name: 'Pomfret', te: 'చందువా', d: 'Whole, scaled and cleaned for fry.', price: 900 },
    { id: 'fish-seer', cat: 'fish', name: 'Seer Fish (Vanjaram)', te: 'వంజరం', d: 'Steaks for tawa fry.', price: 1100, pick: true },
    { id: 'prawns-medium', cat: 'prawns', name: 'Medium Prawns', d: 'Cleaned and deveined for curry and fry.', price: 520, pick: true },
    { id: 'prawns-tiger', cat: 'prawns', name: 'Tiger Prawns, Large', d: 'Shell on or off, for grill and roast.', price: 850 },
    { id: 'prawns-small', cat: 'prawns', name: 'Small Prawns', d: 'Cleaned, for pickle and podi fry.', price: 420 }
  ],
  weights: [0.5, 1, 1.5, 2, 3],
  areas: [
    { name: 'Madhapur', pins: ['500081'] },
    { name: 'Gachibowli', pins: ['500032'] },
    { name: 'Kondapur', pins: ['500084'] },
    { name: 'Manikonda', pins: ['500089'] },
    { name: 'Nanakramguda', pins: ['500032', '500008'] },
    { name: 'Pragathi Nagar', pins: ['500090'] },
    { name: 'Nizampet', pins: ['500090'] }
  ],
  slots: ['7 to 9 am', '9 to 11 am', '11 am to 1 pm', '5 to 7 pm', '7 to 9 pm']
};
