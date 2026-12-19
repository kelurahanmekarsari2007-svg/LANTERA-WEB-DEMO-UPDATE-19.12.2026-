import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_OFFICE_SETTINGS,
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_FRONT_OFFICE_EMAIL,
} from '../config/officialData';
import {
  OperationType,
  auth,
  computeInviteId,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  OfficeSettings,
  OfficialInviteDoc,
  StaffRoleDoc,
  UserProfile,
  UserRole,
} from '../types';

interface PendingActivation {
  username: string;
  password: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  roleLoading: boolean;
  role: UserRole;
  isPrimaryAdmin: boolean;
  staffRole: StaffRoleDoc | null;
  userProfile: UserProfile | null;
  officeSettings: OfficeSettings;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  activateOfficialWithGoogle: (username: string, password: string) => Promise<StaffRoleDoc>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshOfficeSettings: () => Promise<void>;
  saveUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);
  const [role, setRole] = useState<UserRole>('warga');
  const [staffRole, setStaffRole] = useState<StaffRoleDoc | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings>(DEFAULT_OFFICE_SETTINGS);
  const [authError, setAuthError] = useState<string | null>(null);

  const isPrimaryAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();

  const loadOfficeSettings = useCallback(async () => {
    try {
      const ref = doc(db, 'settings', 'office');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setOfficeSettings({
          ...DEFAULT_OFFICE_SETTINGS,
          ...(snap.data() as Partial<OfficeSettings>),
        });
      } else {
        setOfficeSettings(DEFAULT_OFFICE_SETTINGS);
      }
    } catch {
      setOfficeSettings(DEFAULT_OFFICE_SETTINGS);
    }
  }, []);

  const ensureUserProfile = useCallback(async (user: User): Promise<UserProfile> => {
    const ref = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        return snap.data() as UserProfile;
      }
      const newProfile: UserProfile = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Warga Mekarsari',
        photoURL: user.photoURL || '',
        soundEnabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, newProfile);
      return newProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  }, []);

  const resolveRole = useCallback(async (user: User) => {
    const email = (user.email || '').toLowerCase();
    setStaffRole(null);

    if (user.emailVerified && email === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      setRole('admin');
      return;
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        setRole('admin');
        return;
      }
    } catch {
      // Non-admin or denied
    }

    try {
      const supSnap = await getDoc(doc(db, 'supervisors', user.uid));
      if (supSnap.exists()) {
        setRole('supervisor');
        return;
      }
    } catch {
      // Ignored
    }

    if (user.emailVerified && email === PRIMARY_FRONT_OFFICE_EMAIL.toLowerCase()) {
      setRole('front_office');
      return;
    }

    try {
      const foSnap = await getDoc(doc(db, 'frontOffices', user.uid));
      if (foSnap.exists()) {
        setRole('front_office');
        return;
      }
    } catch {
      // Ignored
    }

    try {
      const staffSnap = await getDoc(doc(db, 'staffRoles', user.uid));
      if (staffSnap.exists()) {
        const data = staffSnap.data() as StaffRoleDoc;
        setStaffRole(data);
        setRole(data.role);
        // Update login telemetry once per sign-in load
        const telemetryKey = `lantera_tel_${user.uid}`;
        if (!sessionStorage.getItem(telemetryKey)) {
          sessionStorage.setItem(telemetryKey, '1');
          try {
            await updateDoc(doc(db, 'staffRoles', user.uid), {
              lastLoginAt: serverTimestamp(),
              loginCount: increment(1),
              displayName: user.displayName || data.displayName,
              email: user.email || data.email,
            });
          } catch {
            // Keep session active even if telemetry write is skipped
          }
        }
        return;
      }
    } catch {
      // Ignored
    }

    setRole('warga');
  }, []);

  useEffect(() => {
    testConnection().catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setRoleLoading(true);
        try {
          const [prof] = await Promise.all([
            ensureUserProfile(user),
            resolveRole(user),
            loadOfficeSettings(),
          ]);
          setUserProfile(prof);
        } catch (err) {
          console.error('Auth hydrate error:', err);
          setAuthError('Gagal memuat profil akun. Silakan coba masuk kembali.');
        } finally {
          setRoleLoading(false);
          setAuthReady(true);
        }
      } else {
        setUserProfile(null);
        setStaffRole(null);
        setRole('warga');
        setRoleLoading(false);
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, [ensureUserProfile, loadOfficeSettings, resolveRole]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup login diblokir browser. Izinkan popup untuk situs ini.');
      } else {
        setAuthError('Gagal masuk dengan Akun Google. Silakan coba kembali.');
      }
      throw err;
    }
  }, []);

  const claimInviteForCurrentUser = useCallback(
    async (user: User, pending: PendingActivation): Promise<StaffRoleDoc> => {
      const inviteId = await computeInviteId(pending.username, pending.password);
      const inviteRef = doc(db, 'officialInvites', inviteId);
      const inviteSnap = await getDoc(inviteRef);

      if (!inviteSnap.exists()) {
        throw new Error(
          'Username atau password pejabat RT/RW tidak ditemukan. Hubungi Admin Kelurahan bila lupa sandi.'
        );
      }

      const invite = inviteSnap.data() as OfficialInviteDoc;
      if (invite.used) {
        // Check if this exact user already claimed this invite
        const existingStaff = await getDoc(doc(db, 'staffRoles', user.uid));
        if (existingStaff.exists()) {
          const sd = existingStaff.data() as StaffRoleDoc;
          if (sd.kodeWilayah === invite.kodeWilayah) {
            setStaffRole(sd);
            setRole(sd.role);
            return sd;
          }
        }
        throw new Error(
          'Kode aktivasi ini sudah pernah digunakan. Untuk login berikutnya, silakan klik tombol "Masuk dengan Akun Google".'
        );
      }

      const newStaffRole: StaffRoleDoc = {
        uid: user.uid,
        role: invite.jenis,
        kodeWilayah: invite.kodeWilayah,
        lingkungan: invite.lingkungan,
        rw: invite.rw,
        rt: invite.rt,
        username: invite.username,
        inviteId: invite.inviteId,
        email: user.email || '',
        displayName: user.displayName || invite.kodeWilayah,
        firstLoginAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        loginCount: 1,
      };

      const batch = writeBatch(db);
      batch.update(inviteRef, {
        used: true,
        usedByUid: user.uid,
        usedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'staffRoles', user.uid), newStaffRole);
      await batch.commit();

      setStaffRole(newStaffRole);
      setRole(newStaffRole.role);
      return newStaffRole;
    },
    []
  );

  const activateOfficialWithGoogle = useCallback(
    async (username: string, password: string): Promise<StaffRoleDoc> => {
      setAuthError(null);
      const cleanUser = username.trim().toUpperCase();
      if (!cleanUser || !password) {
        const msg = 'Masukkan Username Kode Wilayah dan Password dari Admin Kelurahan.';
        setAuthError(msg);
        throw new Error(msg);
      }

      let currentUser = auth.currentUser;
      if (!currentUser) {
        const result = await signInWithPopup(auth, googleProvider);
        currentUser = result.user;
      }

      if (!currentUser) {
        throw new Error('Autentikasi Google tidak berhasil.');
      }

      setRoleLoading(true);
      try {
        const claimed = await claimInviteForCurrentUser(currentUser, {
          username: cleanUser,
          password,
        });
        await ensureUserProfile(currentUser);
        return claimed;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengaktifkan akun pejabat RT/RW.';
        setAuthError(msg);
        throw err;
      } finally {
        setRoleLoading(false);
      }
    },
    [claimInviteForCurrentUser, ensureUserProfile]
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    if (firebaseUser) {
      sessionStorage.removeItem(`lantera_tel_${firebaseUser.uid}`);
    }
    await firebaseSignOut(auth);
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (snap.exists()) {
      setUserProfile(snap.data() as UserProfile);
    }
  }, [firebaseUser]);

  const saveUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!firebaseUser) return;
      const ref = doc(db, 'users', firebaseUser.uid);
      try {
        const current = userProfile || {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || 'Warga Mekarsari',
        };
        const sanitized: Partial<UserProfile> = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || current.email,
          displayName: (patch.displayName ?? current.displayName ?? '').slice(0, 120),
          photoURL: (patch.photoURL ?? current.photoURL ?? '').slice(0, 500),
          nik: (patch.nik ?? current.nik ?? '').slice(0, 20),
          noKk: (patch.noKk ?? current.noKk ?? '').slice(0, 20),
          tempatLahir: (patch.tempatLahir ?? current.tempatLahir ?? '').slice(0, 80),
          tanggalLahir: (patch.tanggalLahir ?? current.tanggalLahir ?? '').slice(0, 20),
          jenisKelamin: (patch.jenisKelamin ?? current.jenisKelamin ?? '').slice(0, 20),
          agama: (patch.agama ?? current.agama ?? '').slice(0, 30),
          pekerjaan: (patch.pekerjaan ?? current.pekerjaan ?? '').slice(0, 80),
          statusPerkawinan: (patch.statusPerkawinan ?? current.statusPerkawinan ?? '').slice(0, 40),
          alamat: (patch.alamat ?? current.alamat ?? '').slice(0, 240),
          lingkungan: (patch.lingkungan ?? current.lingkungan ?? '').slice(0, 40),
          rw: (patch.rw ?? current.rw ?? '').slice(0, 10),
          rt: (patch.rt ?? current.rt ?? '').slice(0, 10),
          noHp: (patch.noHp ?? current.noHp ?? '').slice(0, 25),
          soundEnabled: patch.soundEnabled ?? current.soundEnabled ?? true,
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, { ...sanitized, createdAt: current.createdAt || serverTimestamp() }, { merge: true });
        await refreshProfile();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, refreshProfile, userProfile]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        roleLoading,
        role,
        isPrimaryAdmin,
        staffRole,
        userProfile,
        officeSettings,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        activateOfficialWithGoogle,
        signOut,
        refreshProfile,
        refreshOfficeSettings: loadOfficeSettings,
        saveUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
