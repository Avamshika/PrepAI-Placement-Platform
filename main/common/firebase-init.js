
const firebaseConfig = window.prepaiFirebaseConfig;

if (
  window.firebase &&
  firebaseConfig?.apiKey &&
  firebaseConfig?.authDomain &&
  firebaseConfig?.projectId &&
  firebaseConfig?.appId
) {
  if (!window.firebase.apps.length) {
    window.firebase.initializeApp(firebaseConfig);
  }

  window.prepaiFirebaseAuth = window.firebase.auth();

  // Initialize Firestore only on pages that load its SDK.
  if (typeof window.firebase.firestore === "function") {
    window.prepaiFirestore = window.firebase.firestore();
  }
}
