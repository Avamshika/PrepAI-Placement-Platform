
const authForm = document.getElementById('authForm');
const googleSignIn = document.getElementById('googleSignIn');
const authStatus = document.getElementById('authStatus');
const isSignup = window.location.pathname.includes('/signup/');

const firebaseConfigured = Boolean(
  window.prepaiFirebaseConfig?.apiKey &&
  window.prepaiFirebaseConfig?.authDomain &&
  window.prepaiFirebaseConfig?.projectId &&
  window.prepaiFirebaseConfig?.appId
);

const auth = window.prepaiFirebaseAuth;

function showAuthStatus(message) {
  if (authStatus) authStatus.textContent = message;
}

function saveSignedInUser(user) {
  const profile = {
    uid: user.uid,
    email: user.email,
    fullName: user.displayName || user.email?.split('@')[0] || 'Learner',
    provider: user.providerData?.[0]?.providerId || 'password'
  };

  localStorage.setItem('prepAIAuth', JSON.stringify(profile));

  let existingProfile = {};
  try {
    existingProfile = JSON.parse(localStorage.getItem('prepAIUser') || '{}');
  } catch {
    existingProfile = {};
  }

  localStorage.setItem(
    'prepAIUser',
    JSON.stringify({
      ...existingProfile,
      ...profile,
      name: profile.fullName
    })
  );

  window.location.href = '../common/index.html';
}

function getFirebaseErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists for this email. Try logging in.',
    'auth/invalid-credential': 'Email or password was not recognized.',
    'auth/user-not-found': 'No account found for this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/weak-password': 'Choose a stronger password.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'auth/unauthorized-domain': 'This website domain is not authorized in Firebase.',
    'auth/popup-blocked': 'Allow popups and try again.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/operation-not-allowed': 'This sign-in method is disabled in Firebase.',
    'auth/account-exists-with-different-credential': 'This email already uses another sign-in method. Try that method first.'
  };

  return messages[error.code] || error.message || 'Authentication failed. Please try again.';
}

if (firebaseConfigured && !auth) {
  showAuthStatus('Firebase could not initialize. Please refresh or contact support.');
}

if (auth) {
  auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL)
    .catch((error) => {
      console.error('Firebase persistence error:', error);
      showAuthStatus('Could not establish a persistent login. Please try again.');
    });
}

authForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email')?.value.trim() || '';
  const password = document.getElementById('password')?.value || '';
  const submitButton = authForm.querySelector('button[type="submit"]');

  if (password.length < 8) {
    showAuthStatus('Use a password with at least 8 characters.');
    return;
  }

  if (!auth) {
    showAuthStatus(
      firebaseConfigured
        ? 'Firebase is unavailable. Please refresh and try again.'
        : 'Firebase is not configured. Authentication is currently unavailable.'
    );
    return;
  }

  if (submitButton) submitButton.disabled = true;
  showAuthStatus(isSignup ? 'Creating your account…' : 'Signing you in…');

  try {
    let credential;

    if (isSignup) {
      credential = await auth.createUserWithEmailAndPassword(email, password);

      const fullName = document.getElementById('fullName')?.value.trim();

      if (fullName) {
        await credential.user.updateProfile({ displayName: fullName });
      }
    } else {
      credential = await auth.signInWithEmailAndPassword(email, password);
    }

    saveSignedInUser(credential.user);
  } catch (error) {
    console.error('Email authentication error:', error);
    showAuthStatus(getFirebaseErrorMessage(error));
    if (submitButton) submitButton.disabled = false;
  }
});

googleSignIn?.addEventListener('click', async () => {
  if (!auth) {
    showAuthStatus('Firebase is unavailable. Please refresh and try again.');
    return;
  }

  googleSignIn.disabled = true;
  showAuthStatus('Redirecting to Google sign-in…');

  try {
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await auth.signInWithRedirect(provider);
  } catch (error) {
    console.error('Google sign-in error:', error);
    showAuthStatus(getFirebaseErrorMessage(error));
    googleSignIn.disabled = false;
  }
});

if (auth) {
  auth.getRedirectResult()
    .then((credential) => {
      if (credential.user) {
        saveSignedInUser(credential.user);
      }
    })
    .catch((error) => {
      console.error('Google redirect error:', error);
      showAuthStatus(getFirebaseErrorMessage(error));
      if (googleSignIn) googleSignIn.disabled = false;
    });
}
