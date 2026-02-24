import { create } from 'zustand';
import { auth, db } from '../firebase';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';

const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  role: null,
  loading: true,
  error: null,
  profileReady: false, // NEW: prevents blank screen by tracking profile load
  _unsubProfile: null,

  init: () => {
    return onAuthStateChanged(auth, (firebaseUser) => {
      const prevUnsub = get()._unsubProfile;
      if (prevUnsub) prevUnsub();

      if (firebaseUser) {
        // Keep loading=true until profile snapshot resolves
        set({ user: firebaseUser, loading: true, profileReady: false, error: null });

        const unsubProfile = onSnapshot(
          doc(db, 'users', firebaseUser.uid),
          (snapshot) => {
            if (snapshot.exists()) {
              const profile = { id: snapshot.id, ...snapshot.data() };
              set({
                profile,
                role: profile.role || 'aprendiz',
                loading: false,
                profileReady: true,
                error: null,
              });
            } else {
              // User doc doesn't exist yet — still allow access with default role
              set({
                profile: { id: firebaseUser.uid, displayName: firebaseUser.displayName || firebaseUser.email },
                role: 'aprendiz',
                loading: false,
                profileReady: true,
                error: null,
              });
            }
          },
          (err) => {
            console.error('Profile listener error:', err);
            // BLANK SCREEN FIX: on error, still resolve loading so the user
            // sees something (login redirect or fallback), not a spinner forever
            set({
              profile: { id: firebaseUser.uid, displayName: firebaseUser.email },
              role: 'aprendiz',
              loading: false,
              profileReady: true,
              error: err.message,
            });
          }
        );

        set({ _unsubProfile: unsubProfile });
      } else {
        set({
          user: null, profile: null, role: null,
          loading: false, profileReady: false, _unsubProfile: null,
        });
      }
    });
  },

  login: async (email, password) => {
    set({ error: null, loading: true });
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // onAuthStateChanged handles the rest — loading stays true until profile resolves
    } catch (e) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },

  logout: async () => {
    const unsub = get()._unsubProfile;
    if (unsub) unsub();
    await signOut(auth);
    set({ user: null, profile: null, role: null, profileReady: false, _unsubProfile: null });
  },

  updateConsent: async (consent) => {
    const user = auth.currentUser;
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      dataConsent: consent,
      dataConsentDate: serverTimestamp(),
    });
  },

  isAdmin: () => get().role === 'admin',
  isStaff: () => ['admin', 'instructor'].includes(get().role),
}));

export default useAuthStore;
