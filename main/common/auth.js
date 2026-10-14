const authForm = document.getElementById('authForm');
const googleSignIn = document.getElementById('googleSignIn');
const authStatus = document.getElementById('authStatus');
const isSignup = window.location.pathname.includes('/signup/');

function showAuthStatus(message) {
  if (authStatus) authStatus.textContent = message;
}

function saveSignedInUser(user) {
  const profile = {
    uid: user.uid || '',
    email: user.email,
    fullName: user.displayName || user.email?.split('@')[0] || 'Learner',
    provider: user.providerData?.[0]?.providerId || 'password'
  };
  localStorage.setItem('prepAIAuth', JSON.stringify(profile));
  const existingProfile = JSON.parse(localStorage.getItem('prepAIUser') || '{}');
  localStorage.setItem('prepAIUser', JSON.stringify({ ...existingProfile, ...profile, name: profile.fullName }));
  window.location.href = '../common/index.html';
}

function getLocalAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem('prepAIAccounts') || '{}');
    return accounts && typeof accounts === 'object' ? accounts : {};
  } catch {
    return {};
  }
}

async function hashPassword(password, salt) {
  if (!window.crypto?.subtle) throw new Error('Secure password storage is unavailable. Open this site through localhost or configure Firebase Authentication.');
  const saltBytes = salt ? Uint8Array.from(salt.match(/.{2}/g), (byte) => parseInt(byte, 16)) : window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations: 150000, hash: 'SHA-256' }, key, 256);
  return {
    salt: [...saltBytes].map((byte) => byte.toString(16).padStart(2, '0')).join(''),
    hash: [...new Uint8Array(derived)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  };
}

async function handleLocalEmailAuth(email, password) {
  const accounts = getLocalAccounts();
  const accountKey = email.toLowerCase();
  const savedAccount = accounts[accountKey];
  if (isSignup) {
    if (savedAccount) throw new Error('An account for this email already exists in this browser.');
    const credentials = await hashPassword(password);
    const fullName = document.getElementById('fullName')?.value.trim() || email.split('@')[0];
    accounts[accountKey] = { email, fullName, ...credentials };
    localStorage.setItem('prepAIAccounts', JSON.stringify(accounts));
    saveSignedInUser({ email, displayName: fullName, uid: '', providerData: [{ providerId: 'local-demo' }] });
    return;
  }
  if (!savedAccount) throw new Error('No local account found. Create an account in this browser or configure Firebase Authentication.');
  const credentials = await hashPassword(password, savedAccount.salt);
  if (credentials.hash !== savedAccount.hash) throw new Error('Invalid email or password.');
  saveSignedInUser({ email: savedAccount.email, displayName: savedAccount.fullName, uid: '', providerData: [{ providerId: 'local-demo' }] });
}

authForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('email')?.value.trim() || '';
  const password = document.getElementById('password')?.value || '';
  if (password.length < 8) {
    showAuthStatus('Use a password with at least 8 characters.');
    return;
  }
  const submitButton = authForm.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  showAuthStatus('Signing you in…');
  try {
    const auth = window.prepaiFirebaseAuth;
    if (auth) {
      const credential = isSignup
        ? await auth.createUserWithEmailAndPassword(email, password)
        : await auth.signInWithEmailAndPassword(email, password);
      if (isSignup) {
        const fullName = document.getElementById('fullName')?.value.trim();
        if (fullName) await credential.user.updateProfile({ displayName: fullName });
      }
      saveSignedInUser(credential.user);
    } else {
      await handleLocalEmailAuth(email, password);
    }
  } catch (error) {
    const messages = {
      'auth/email-already-in-use': 'An account already exists for this email. Try logging in.',
      'auth/invalid-credential': 'Email or password was not recognized.',
      'auth/weak-password': 'Choose a stronger password.',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/network-request-failed': 'Could not reach Firebase. Check your connection and project configuration.'
    };
    showAuthStatus(messages[error.code] || error.message || 'Sign-in failed. Please try again.');
    if (submitButton) submitButton.disabled = false;
  }
});

googleSignIn?.addEventListener('click', async () => {
  const auth = window.prepaiFirebaseAuth;
  if (!auth) {
    showAuthStatus('Google sign-in needs Firebase configured. Add the web app values in common/firebase-config.js and enable Google in Firebase Authentication.');
    return;
  }
  googleSignIn.disabled = true;
  showAuthStatus('Opening Google sign-in…');
  try {
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await auth.signInWithRedirect(provider);
  } catch (error) {
    const messages = {
      'auth/popup-closed-by-user': 'The Google sign-in window was closed before completion.',
      'auth/unauthorized-domain': 'Add this site\'s host to Firebase Authentication authorized domains.',
      'auth/popup-blocked': 'Allow popups for this site and try Google sign-in again.'
    };
    showAuthStatus(messages[error.code] || error.message || 'Google sign-in failed.');
    googleSignIn.disabled = false;
  }
});

if (window.prepaiFirebaseAuth) {
  window.prepaiFirebaseAuth.getRedirectResult().then((credential) => {
    if (credential.user) saveSignedInUser(credential.user);
  }).catch((error) => {
    const messages = {
      'auth/unauthorized-domain': 'Add this site\'s host to Firebase Authentication authorized domains.',
      'auth/account-exists-with-different-credential': 'This email already uses another sign-in method. Log in with that method first.'
    };
    showAuthStatus(messages[error.code] || error.message || 'Google sign-in could not be completed.');
  });
}

if (!window.prepaiFirebaseAuth && authStatus) {
  authStatus.textContent = 'Local demo accounts stay in this browser. Configure Firebase to enable Google and cloud authentication.';
}
