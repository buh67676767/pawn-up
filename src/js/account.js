// Optional Google sign-in (Firebase) that keeps progress in step between devices.
// Firebase is only downloaded for people who open the account page or are signed in.
import { mergeProgress } from './logic.js';
import { el, onSave, replaceStore, adoptStore, store, validData } from './ui.js';

// Public by design: access is controlled by firestore.rules, not by hiding this.
const CONFIG = {
  apiKey: 'AIzaSyDkDtKpO-qU4YxX9G0hWiXfhFMeJcgvP6c',
  authDomain: 'pawn-up.firebaseapp.com',
  projectId: 'pawn-up',
  appId: '1:248615239546:web:d94a675919b9e106f660c3',
};
const SDK = 'https://www.gstatic.com/firebasejs/13.5.0';
const LINKED = 'pawn-up-account'; // uid whose progress this browser holds
const MAX_SIZE = 500_000; // matches firestore.rules

let loading;
let fb; // { auth, db, ...sdk functions }
let user = null;
let status = '';
let synced = false; // never upload before the cloud copy has been read
let timer;
let redraw = () => {};
let onPulled = () => {};

const show = (text) => { status = text; redraw(); };

function load() {
  return (loading ??= (async () => {
    const [app, auth, db] = await Promise.all(['app', 'auth', 'firestore-lite'].map((name) => import(`${SDK}/firebase-${name}.js`)));
    const instance = app.initializeApp(CONFIG);
    fb = { ...auth, ...db, auth: auth.getAuth(instance), db: db.getFirestore(instance) };
    await new Promise((resolve) => fb.onAuthStateChanged(fb.auth, async (next) => {
      user = next;
      synced = false;
      resolve();
      if (user) await pull();
      redraw();
    }));
  })().catch((error) => { loading = undefined; throw error; }));
}

const docRef = () => fb.doc(fb.db, 'users', user.uid);

async function pull() {
  show('Syncing…');
  try {
    const snapshot = await fb.getDoc(docRef());
    const cloud = snapshot.exists() ? JSON.parse(snapshot.data().data) : null;
    if (cloud && !validData(cloud)) throw new Error('The saved copy in your account is damaged.');
    const linked = localStorage.getItem(LINKED) === user.uid;
    synced = true;
    const before = JSON.stringify(store);
    // First time on this device: combine both. After that the most recently changed copy wins.
    if (cloud && !linked) replaceStore(mergeProgress(store, cloud));
    else if (cloud && cloud.updated > store.updated) adoptStore(cloud);
    localStorage.setItem(LINKED, user.uid);
    if (!cloud || store.updated > cloud.updated) await push();
    else show('Progress is up to date.');
    // Redrawing restarts the page, so only do it when something arrived.
    if (JSON.stringify(store) !== before) onPulled();
  } catch (error) {
    show(`Could not sync: ${error.message}`);
  }
}

async function push() {
  clearTimeout(timer);
  timer = undefined;
  if (!user || !synced) return false;
  try {
    const data = JSON.stringify(store);
    if (data.length > MAX_SIZE) throw new Error('progress is too large to upload');
    await fb.setDoc(docRef(), { data, updated: store.updated });
    show('Progress saved to your account.');
    return true;
  } catch (error) {
    show(`Not saved to your account yet: ${error.message}`);
    return false;
  }
}

export function startSync(refresh) {
  onPulled = refresh;
  onSave(() => {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(push, 2000);
  });
  // shortcut: newest copy wins, so two devices used at the same moment can overwrite each other; merge on push if that bites.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (user) pull(); } else if (timer) push();
  });
  if (localStorage.getItem(LINKED)) load().catch(() => { /* offline: keep working locally */ });
}

async function signIn() {
  try {
    await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider());
  } catch (error) {
    if (error.code !== 'auth/popup-closed-by-user') show(`Sign-in failed: ${error.message}`);
  }
}

async function signOut() {
  if (!(await push()) && !confirm('Your latest progress could not be saved to your account. Sign out and lose it?')) return;
  localStorage.removeItem(LINKED);
  await fb.signOut(fb.auth);
  // The next person at this computer should not inherit it.
  replaceStore({});
  show('Signed out.');
}

async function deleteAccount() {
  if (!confirm('Delete your account and the progress stored in it? This cannot be undone. This browser keeps its own copy.')) return;
  try {
    // Google asks for a fresh sign-in before an account can be deleted.
    await fb.reauthenticateWithPopup(user, new fb.GoogleAuthProvider());
    clearTimeout(timer);
    synced = false;
    await fb.deleteDoc(docRef());
    await fb.deleteUser(user);
    localStorage.removeItem(LINKED);
    show('Your account was deleted.');
  } catch (error) {
    if (error.code !== 'auth/popup-closed-by-user') show(`Could not delete the account: ${error.message}`);
  }
}

export function account(root) {
  const body = el('div', { class: 'panel' });
  redraw = () => {
    body.replaceChildren(
      ...(user
        ? [el('p', {}, 'Signed in as ', el('strong', {}, user.displayName || user.email || 'you')),
          el('div', { class: 'row' }, el('button', { class: 'primary', onclick: signOut }, 'Sign out'), el('button', { onclick: deleteAccount }, 'Delete account')),
          el('p', { class: 'dim small' }, 'Signing out clears progress from this browser. It stays in your account.')]
        : [el('p', {}, 'Sign in to keep your progress across devices. Everything works without an account too.'),
          el('button', { class: 'primary', onclick: signIn, disabled: !fb }, 'Sign in with Google'),
          el('p', { class: 'dim small' }, 'By signing in you agree to the ', el('a', { href: '#privacy' }, 'privacy notice'), '. You must be 13 or older.')]),
      el('p', { role: 'status' }, status),
    );
  };
  root.append(el('h1', {}, 'Your account'), body);
  redraw();
  // Loaded ahead of the click, or the browser would block the sign-in window.
  load().then(redraw, () => show('Sign-in is unavailable right now. Check your connection and reload.'));
  return () => { redraw = () => {}; };
}

export function privacy(root) {
  const section = (title, text) => [el('h2', {}, title), el('p', {}, text)];
  root.append(el('h1', {}, 'Privacy notice'), el('div', { class: 'panel' },
    section('Without an account', 'Your progress is stored only in this browser. The site has no adverts, analytics or tracking cookies. GitHub, which hosts the pages, may log visits, including your IP address.'),
    section('If you sign in', 'Google Firebase handles sign-in and receives your Google name, email address and profile picture link. Your chess progress (ratings, games, lessons and mistakes) is stored in a Firebase database. The site never sees your Google password.'),
    section('Who can see it', 'You. The person who runs this site can see it through Firebase, and Google processes it to provide the service. It is not sold or shared for advertising.'),
    section('Deleting it', 'Use "Delete account" on the Account page. That removes your sign-in record and your stored progress.'),
    section('Age', 'Accounts are for people aged 13 or older.'),
    el('h2', {}, 'Questions'),
    el('p', {}, el('a', { href: 'https://github.com/buh67676767/pawn-up/issues', rel: 'noopener' }, 'Open an issue on GitHub'), '. Issues are public, so do not include personal details.')));
}
