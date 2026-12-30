/* Firebase web config for the pakka-fresh project. This is public by design; access is controlled by the Firestore rules. */
window.PF_FIREBASE = {
  apiKey: "AIzaSyDrsI9D8a-vT9Gxd9RuP_MpYa8_KUeeLAY",
  authDomain: "pakka-fresh.firebaseapp.com",
  projectId: "pakka-fresh",
  storageBucket: "pakka-fresh.firebasestorage.app",
  messagingSenderId: "1082903781328",
  appId: "1:1082903781328:web:d7db8458f7bed9457623d5"
};

/* Cashfree checkout. api = address of the payment server (cashfree-server/worker.js). Empty = checkout is off.
   mode 'sandbox': only a browser opened once with ?cftest=1 sees it, and no real money moves. mode 'production': every customer sees it.
   Never put the Cashfree secret key here: this file is public. */
window.PF_PAY = {api:"https://pakkafresh-pay.teluguvartha24.workers.dev", mode:"production",
  /* the owner's UPI ID. Checkout uses it only while Cashfree refuses orders. Remove it to stop that */
  backupUpi:"9010570537@kotakbank"};

/* Our own data server on Cloudflare (data-server/). api empty = everything stays on Firestore.
   mode 'test': only a browser opened once with ?newdb=1 uses it. mode 'live': everybody uses it. */
window.PF_DATA = {api:"https://pakkafresh-data.teluguvartha24.workers.dev", mode:"test"};
