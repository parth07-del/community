import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import { dataUrlToBlob } from '../lib/media';
import { generateComplaintId, generateId } from '../lib/utils';
import {
  DEMO_USERS,
  SAMPLE_COMPLAINTS,
  SAMPLE_HISTORY,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_WORKERS,
} from '../data/sampleData';
import type {
  AppNotification,
  Complaint,
  ComplaintHistoryEntry,
  ComplaintPriority,
  ComplaintStatus,
  PublicReport,
  UserProfile,
  UserRole,
  WasteCategory,
  WorkerProfile,
} from '../types';

export type AuthMode = 'demo' | 'live' | null;

interface DemoStore {
  complaints: Complaint[];
  workers: WorkerProfile[];
  history: ComplaintHistoryEntry[];
  notifications: AppNotification[];
}

const DEMO_STORAGE_KEY = 'cleancity_demo_state_v1';
const DEMO_ROLE_KEY = 'cleancity_demo_role_v1';

function loadDemoStore(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStore;
      if (Array.isArray(parsed.complaints) && Array.isArray(parsed.workers)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    complaints: SAMPLE_COMPLAINTS,
    workers: SAMPLE_WORKERS,
    history: SAMPLE_HISTORY,
    notifications: SAMPLE_NOTIFICATIONS,
  };
}

function saveDemoStore(store: DemoStore) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota overflow
  }
}

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function mapDocToComplaint(data: Record<string, unknown>): Complaint {
  return {
    complaintId: String(data.complaintId || ''),
    userId: String(data.userId || ''),
    citizenName: String(data.citizenName || 'Citizen'),
    title: String(data.title || ''),
    description: String(data.description || ''),
    category: (data.category as WasteCategory) || 'Household Garbage',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
    afterCleaningImageUrl:
      typeof data.afterCleaningImageUrl === 'string' ? data.afterCleaningImageUrl : undefined,
    latitude: Number(data.latitude || 15.842),
    longitude: Number(data.longitude || 74.509),
    address: String(data.address || ''),
    locality: String(data.locality || 'Tilakwadi'),
    priority: (data.priority as ComplaintPriority) || 'Medium',
    status: (data.status as ComplaintStatus) || 'Submitted',
    assignedWorkerId:
      typeof data.assignedWorkerId === 'string' ? data.assignedWorkerId : undefined,
    assignedWorkerUserId:
      typeof data.assignedWorkerUserId === 'string' ? data.assignedWorkerUserId : undefined,
    assignedWorkerName:
      typeof data.assignedWorkerName === 'string' ? data.assignedWorkerName : undefined,
    department: typeof data.department === 'string' ? data.department : undefined,
    aiSummary: typeof data.aiSummary === 'string' ? data.aiSummary : undefined,
    completionRemarks:
      typeof data.completionRemarks === 'string' ? data.completionRemarks : undefined,
    citizenFeedback:
      typeof data.citizenFeedback === 'string' ? data.citizenFeedback : undefined,
    citizenRating: typeof data.citizenRating === 'number' ? data.citizenRating : undefined,
    isSample: Boolean(data.isSample),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    resolvedAt: data.resolvedAt ? toIsoString(data.resolvedAt) : undefined,
  };
}

export interface NewComplaintInput {
  title: string;
  category: WasteCategory;
  description: string;
  imageDataUrl?: string;
  latitude: number;
  longitude: number;
  address: string;
  locality: string;
  priority: ComplaintPriority;
  department: string;
  aiSummary?: string;
}

interface AppContextValue {
  authReady: boolean;
  authMode: AuthMode;
  firebaseUser: User | null;
  profile: UserProfile | null;
  complaints: Complaint[];
  publicReports: PublicReport[];
  workers: WorkerProfile[];
  history: ComplaintHistoryEntry[];
  notifications: AppNotification[];
  loadingData: boolean;
  unreadCount: number;
  signInWithGoogle: () => Promise<UserProfile>;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phone: string;
    area: string;
    password: string;
  }) => Promise<UserProfile>;
  enterDemoMode: (role: UserRole) => void;
  logout: () => Promise<void>;
  updateOwnProfile: (updates: { fullName: string; phone: string; area: string }) => Promise<void>;
  submitComplaint: (input: NewComplaintInput) => Promise<Complaint>;
  updateComplaintStatus: (
    complaintId: string,
    newStatus: ComplaintStatus,
    remarks: string,
    extra?: { priority?: ComplaintPriority; afterCleaningImageDataUrl?: string }
  ) => Promise<void>;
  assignWorkerToComplaint: (
    complaintId: string,
    worker: WorkerProfile,
    remarks?: string
  ) => Promise<void>;
  submitCitizenFeedback: (complaintId: string, rating: number, feedback: string) => Promise<void>;
  createWorker: (input: {
    name: string;
    phone: string;
    locality: string;
    availability: 'Available' | 'On Duty' | 'Off Duty';
    userId?: string;
  }) => Promise<WorkerProfile>;
  updateWorker: (
    workerId: string,
    updates: Partial<Pick<WorkerProfile, 'name' | 'phone' | 'locality' | 'availability'>>
  ) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  getHistoryForComplaint: (complaintId: string) => ComplaintHistoryEntry[];
  findPublicReportById: (complaintId: string) => Promise<PublicReport | null>;
  refreshData: () => Promise<void>;
  seedSampleDatasetToFirestore: () => Promise<number>;
  resetDemoDataset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [demoStore, setDemoStore] = useState<DemoStore>(() => loadDemoStore());
  const [liveComplaints, setLiveComplaints] = useState<Complaint[]>([]);
  const [livePublicReports, setLivePublicReports] = useState<PublicReport[]>([]);
  const [liveWorkers, setLiveWorkers] = useState<WorkerProfile[]>([]);
  const [liveHistory, setLiveHistory] = useState<ComplaintHistoryEntry[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<AppNotification[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const updateDemoStore = useCallback((updater: (prev: DemoStore) => DemoStore) => {
    setDemoStore((prev) => {
      const next = updater(prev);
      saveDemoStore(next);
      return next;
    });
  }, []);

  const ensureLiveUserProfile = useCallback(
    async (user: User, defaults?: Partial<UserProfile>): Promise<UserProfile> => {
      const userRef = doc(db, 'users', user.uid);
      const isBootstrappedAdmin =
        user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          const role: UserRole =
            isBootstrappedAdmin ? 'admin' : ((data.role as UserRole) || 'citizen');
          if (isBootstrappedAdmin) {
            const adminRef = doc(db, 'admins', user.uid);
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid: user.uid,
                email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
                createdAt: serverTimestamp(),
              });
            }
          }
          return {
            uid: user.uid,
            fullName: String(data.fullName || user.displayName || 'Citizen'),
            email: String(data.email || user.email || ''),
            phone: String(data.phone || ''),
            area: String(data.area || 'Tilakwadi'),
            role,
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        }

        const role: UserRole = isBootstrappedAdmin ? 'admin' : 'citizen';
        const nowIso = new Date().toISOString();
        const newProfile = {
          uid: user.uid,
          fullName: (defaults?.fullName || user.displayName || 'CleanCity Citizen').slice(0, 120),
          email: (user.email || defaults?.email || '').slice(0, 180),
          phone: (defaults?.phone || '').slice(0, 24),
          area: (defaults?.area || 'Tilakwadi').slice(0, 80),
          role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(userRef, newProfile);
        if (isBootstrappedAdmin) {
          await setDoc(doc(db, 'admins', user.uid), {
            uid: user.uid,
            email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
            createdAt: serverTimestamp(),
          });
        }

        return {
          uid: user.uid,
          fullName: newProfile.fullName,
          email: newProfile.email,
          phone: newProfile.phone,
          area: newProfile.area,
          role,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    []
  );

  const loadPublicReports = useCallback(async () => {
    try {
      const q = query(collection(db, 'publicReports'), limit(100));
      const snap = await getDocs(q);
      const rows: PublicReport[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          complaintId: String(data.complaintId || d.id),
          title: String(data.title || ''),
          category: (data.category as WasteCategory) || 'Household Garbage',
          locality: String(data.locality || 'Tilakwadi'),
          address: String(data.address || ''),
          latitude: Number(data.latitude || 15.842),
          longitude: Number(data.longitude || 74.509),
          priority: (data.priority as ComplaintPriority) || 'Medium',
          status: (data.status as ComplaintStatus) || 'Submitted',
          department: typeof data.department === 'string' ? data.department : undefined,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          afterCleaningImageUrl:
            typeof data.afterCleaningImageUrl === 'string'
              ? data.afterCleaningImageUrl
              : undefined,
          isSample: Boolean(data.isSample),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });
      setLivePublicReports(rows);
    } catch {
      // Keep empty live list cleanly if rules/network deny
    }
  }, []);

  const loadLiveRoleData = useCallback(async (activeProfile: UserProfile) => {
    setLoadingData(true);
    try {
      // Scoped complaints query based on role
      let complaintsQuery;
      if (activeProfile.role === 'admin') {
        complaintsQuery = query(collection(db, 'complaints'), limit(150));
      } else if (activeProfile.role === 'worker') {
        complaintsQuery = query(
          collection(db, 'complaints'),
          where('assignedWorkerUserId', '==', activeProfile.uid),
          limit(100)
        );
      } else {
        complaintsQuery = query(
          collection(db, 'complaints'),
          where('userId', '==', activeProfile.uid),
          limit(100)
        );
      }

      const compSnap = await getDocs(complaintsQuery);
      const compRows = compSnap.docs
        .map((d) => mapDocToComplaint(d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setLiveComplaints(compRows);

      // Workers query
      if (activeProfile.role === 'admin') {
        const workersSnap = await getDocs(query(collection(db, 'workers'), limit(50)));
        setLiveWorkers(
          workersSnap.docs.map((d) => {
            const data = d.data();
            return {
              workerId: String(data.workerId || d.id),
              userId: typeof data.userId === 'string' ? data.userId : undefined,
              name: String(data.name || ''),
              phone: String(data.phone || ''),
              locality: String(data.locality || ''),
              availability: (data.availability as WorkerProfile['availability']) || 'Available',
              activeTasks: Number(data.activeTasks || 0),
              completedTasks: Number(data.completedTasks || 0),
              createdAt: toIsoString(data.createdAt),
              updatedAt: toIsoString(data.updatedAt),
            };
          })
        );
      } else {
        setLiveWorkers([]);
      }

      // Notifications query
      const notifQuery =
        activeProfile.role === 'admin'
          ? query(collection(db, 'notifications'), limit(50))
          : query(
              collection(db, 'notifications'),
              where('userId', '==', activeProfile.uid),
              limit(50)
            );
      const notifSnap = await getDocs(notifQuery);
      setLiveNotifications(
        notifSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              notificationId: String(data.notificationId || d.id),
              userId: String(data.userId || ''),
              complaintId: String(data.complaintId || ''),
              message: String(data.message || ''),
              isRead: Boolean(data.isRead),
              createdAt: toIsoString(data.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      );

      // History query
      const histSnap = await getDocs(query(collection(db, 'complaintHistory'), limit(200)));
      setLiveHistory(
        histSnap.docs.map((d) => {
          const data = d.data();
          return {
            historyId: String(data.historyId || d.id),
            complaintId: String(data.complaintId || ''),
            previousStatus: String(data.previousStatus || ''),
            newStatus: String(data.newStatus || ''),
            updatedBy: String(data.updatedBy || ''),
            updatedByRole:
              (data.updatedByRole as ComplaintHistoryEntry['updatedByRole']) || 'system',
            remarks: typeof data.remarks === 'string' ? data.remarks : undefined,
            timestamp: toIsoString(data.timestamp),
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'complaints');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicReports();

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        setAuthMode('live');
        localStorage.removeItem(DEMO_ROLE_KEY);
        try {
          const prof = await ensureLiveUserProfile(user);
          setProfile(prof);
          await loadLiveRoleData(prof);
        } catch (err) {
          console.error('Failed to load live profile:', err);
        }
      } else {
        setFirebaseUser(null);
        const savedDemoRole = localStorage.getItem(DEMO_ROLE_KEY) as UserRole | null;
        if (savedDemoRole && DEMO_USERS[savedDemoRole]) {
          setAuthMode('demo');
          setProfile(DEMO_USERS[savedDemoRole]);
        } else {
          setAuthMode(null);
          setProfile(null);
        }
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, [ensureLiveUserProfile, loadLiveRoleData, loadPublicReports]);

  const signInWithGoogle = useCallback(async (): Promise<UserProfile> => {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    localStorage.removeItem(DEMO_ROLE_KEY);
    const prof = await ensureLiveUserProfile(cred.user);
    setFirebaseUser(cred.user);
    setAuthMode('live');
    setProfile(prof);
    await loadLiveRoleData(prof);
    return prof;
  }, [ensureLiveUserProfile, loadLiveRoleData]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      localStorage.removeItem(DEMO_ROLE_KEY);
      const prof = await ensureLiveUserProfile(cred.user);
      setFirebaseUser(cred.user);
      setAuthMode('live');
      setProfile(prof);
      await loadLiveRoleData(prof);
      return prof;
    },
    [ensureLiveUserProfile, loadLiveRoleData]
  );

  const registerWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      area: string;
      password: string;
    }): Promise<UserProfile> => {
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      localStorage.removeItem(DEMO_ROLE_KEY);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // non-fatal
      }
      const prof = await ensureLiveUserProfile(cred.user, {
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        area: input.area,
      });
      setFirebaseUser(cred.user);
      setAuthMode('live');
      setProfile(prof);
      await loadLiveRoleData(prof);
      return prof;
    },
    [ensureLiveUserProfile, loadLiveRoleData]
  );

  const enterDemoMode = useCallback((role: UserRole) => {
    void signOut(auth).catch(() => {});
    localStorage.setItem(DEMO_ROLE_KEY, role);
    setFirebaseUser(null);
    setAuthMode('demo');
    setProfile(DEMO_USERS[role]);
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_ROLE_KEY);
    if (authMode === 'live') {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setAuthMode(null);
    setProfile(null);
    setLiveComplaints([]);
    setLiveNotifications([]);
    setLiveHistory([]);
    setLiveWorkers([]);
  }, [authMode]);

  const updateOwnProfile = useCallback(
    async (updates: { fullName: string; phone: string; area: string }) => {
      if (!profile) return;
      if (authMode === 'demo') {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                fullName: updates.fullName.trim(),
                phone: updates.phone.trim(),
                area: updates.area,
                updatedAt: new Date().toISOString(),
              }
            : prev
        );
        return;
      }
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          fullName: updates.fullName.trim().slice(0, 120),
          phone: updates.phone.trim().slice(0, 24),
          area: updates.area.slice(0, 80),
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                fullName: updates.fullName.trim(),
                phone: updates.phone.trim(),
                area: updates.area,
                updatedAt: new Date().toISOString(),
              }
            : prev
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    },
    [authMode, profile]
  );

  const uploadPhotoIfLive = useCallback(
    async (complaintId: string, dataUrl: string, kind: 'before' | 'after'): Promise<string> => {
      if (authMode !== 'live') return dataUrl;
      try {
        const blob = dataUrlToBlob(dataUrl);
        const path = `complaints/${complaintId}/${kind}-${Date.now()}.jpg`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/jpeg' });
        return await getDownloadURL(storageRef);
      } catch {
        // Fallback to compact compressed data URL only if under Firestore rule cap (200KB)
        if (dataUrl.length <= 195_000) {
          return dataUrl;
        }
        throw new Error(
          'Firebase Storage upload failed and the image is too large to inline. Please enable Firebase Storage or select a smaller photo.'
        );
      }
    },
    [authMode]
  );

  const submitComplaint = useCallback(
    async (input: NewComplaintInput): Promise<Complaint> => {
      if (!profile) {
        throw new Error('Please sign in before submitting a complaint.');
      }
      const complaintId = generateComplaintId();
      const nowIso = new Date().toISOString();
      const imageUrl = input.imageDataUrl
        ? await uploadPhotoIfLive(complaintId, input.imageDataUrl, 'before')
        : undefined;

      const complaintObj: Complaint = {
        complaintId,
        userId: profile.uid,
        citizenName: profile.fullName,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        imageUrl,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address.trim(),
        locality: input.locality,
        priority: input.priority,
        status: 'Submitted',
        department: input.department,
        aiSummary: input.aiSummary,
        isSample: authMode === 'demo',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const historyEntry: ComplaintHistoryEntry = {
        historyId: generateId('HIS'),
        complaintId,
        previousStatus: 'New',
        newStatus: 'Submitted',
        updatedBy: profile.fullName,
        updatedByRole: 'citizen',
        remarks: 'Complaint registered with location details.',
        timestamp: nowIso,
      };

      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          complaints: [complaintObj, ...prev.complaints],
          history: [historyEntry, ...prev.history],
          notifications: [
            {
              notificationId: generateId('NTF'),
              userId: profile.uid,
              complaintId,
              message: `Your complaint ${complaintId} was submitted successfully.`,
              isRead: false,
              createdAt: nowIso,
            },
            ...prev.notifications,
          ],
        }));
        return complaintObj;
      }

      if (!firebaseUser?.emailVerified) {
        throw new Error(
          'Please verify your email address (check your inbox or sign in with Google) before submitting live complaints.'
        );
      }

      try {
        const batch = writeBatch(db);
        const complaintPayload: Record<string, unknown> = {
          complaintId,
          userId: profile.uid,
          citizenName: profile.fullName.slice(0, 120),
          title: input.title.trim().slice(0, 140),
          description: input.description.trim().slice(0, 1500),
          category: input.category,
          latitude: input.latitude,
          longitude: input.longitude,
          address: input.address.trim().slice(0, 280),
          locality: input.locality.slice(0, 80),
          priority: input.priority,
          status: 'Submitted',
          department: input.department.slice(0, 120),
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (imageUrl) complaintPayload.imageUrl = imageUrl;
        if (input.aiSummary) complaintPayload.aiSummary = input.aiSummary.slice(0, 600);

        const publicPayload: Record<string, unknown> = {
          complaintId,
          title: input.title.trim().slice(0, 140),
          category: input.category,
          locality: input.locality.slice(0, 80),
          address: input.address.trim().slice(0, 280),
          latitude: input.latitude,
          longitude: input.longitude,
          priority: input.priority,
          status: 'Submitted',
          department: input.department.slice(0, 120),
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (imageUrl) publicPayload.imageUrl = imageUrl;

        batch.set(doc(db, 'complaints', complaintId), complaintPayload);
        batch.set(doc(db, 'publicReports', complaintId), publicPayload);
        batch.set(doc(db, 'complaintHistory', historyEntry.historyId), {
          historyId: historyEntry.historyId,
          complaintId,
          previousStatus: 'New',
          newStatus: 'Submitted',
          updatedBy: profile.fullName.slice(0, 120),
          updatedByRole: 'citizen',
          remarks: 'Complaint registered with location details.',
          timestamp: serverTimestamp(),
        });

        await batch.commit();
        setLiveComplaints((prev) => [complaintObj, ...prev]);
        setLiveHistory((prev) => [historyEntry, ...prev]);
        await loadPublicReports();
        return complaintObj;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `complaints/${complaintId}`);
      }
    },
    [authMode, firebaseUser, loadPublicReports, profile, updateDemoStore, uploadPhotoIfLive]
  );

  const updateComplaintStatus = useCallback(
    async (
      complaintId: string,
      newStatus: ComplaintStatus,
      remarks: string,
      extra?: { priority?: ComplaintPriority; afterCleaningImageDataUrl?: string }
    ) => {
      if (!profile) throw new Error('Authentication required.');
      const target =
        (authMode === 'demo' ? demoStore.complaints : liveComplaints).find(
          (c) => c.complaintId === complaintId
        );
      if (!target) throw new Error('Complaint not found.');

      const nowIso = new Date().toISOString();
      const afterUrl = extra?.afterCleaningImageDataUrl
        ? await uploadPhotoIfLive(complaintId, extra.afterCleaningImageDataUrl, 'after')
        : undefined;

      const historyEntry: ComplaintHistoryEntry = {
        historyId: generateId('HIS'),
        complaintId,
        previousStatus: target.status,
        newStatus,
        updatedBy: profile.fullName,
        updatedByRole: profile.role,
        remarks: remarks.trim() || `Status updated to ${newStatus}.`,
        timestamp: nowIso,
      };

      const notificationMsg = `Complaint ${complaintId} is now ${newStatus}${
        remarks.trim() ? `: ${remarks.trim()}` : '.'
      }`.slice(0, 400);

      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          complaints: prev.complaints.map((c) => {
            if (c.complaintId !== complaintId) return c;
            return {
              ...c,
              status: newStatus,
              priority: extra?.priority || c.priority,
              afterCleaningImageUrl: afterUrl || c.afterCleaningImageUrl,
              completionRemarks:
                newStatus === 'Resolved' || newStatus === 'Closed'
                  ? remarks.trim() || c.completionRemarks
                  : c.completionRemarks,
              updatedAt: nowIso,
              resolvedAt:
                newStatus === 'Resolved' && !c.resolvedAt ? nowIso : c.resolvedAt,
            };
          }),
          workers:
            newStatus === 'Resolved' && target.assignedWorkerId
              ? prev.workers.map((w) =>
                  w.workerId === target.assignedWorkerId
                    ? {
                        ...w,
                        activeTasks: Math.max(0, w.activeTasks - 1),
                        completedTasks: w.completedTasks + 1,
                        updatedAt: nowIso,
                      }
                    : w
                )
              : prev.workers,
          history: [historyEntry, ...prev.history],
          notifications: [
            {
              notificationId: generateId('NTF'),
              userId: target.userId,
              complaintId,
              message: notificationMsg,
              isRead: false,
              createdAt: nowIso,
            },
            ...prev.notifications,
          ],
        }));
        return;
      }

      try {
        const batch = writeBatch(db);
        const updates: Record<string, unknown> = {
          status: newStatus,
          updatedAt: serverTimestamp(),
        };
        if (extra?.priority && profile.role === 'admin') {
          updates.priority = extra.priority;
        }
        if (afterUrl) {
          updates.afterCleaningImageUrl = afterUrl;
        }
        if (remarks.trim() && (newStatus === 'Resolved' || newStatus === 'Closed')) {
          updates.completionRemarks = remarks.trim().slice(0, 600);
        }
        if (newStatus === 'Resolved' && !target.resolvedAt) {
          updates.resolvedAt = serverTimestamp();
        }
        batch.update(doc(db, 'complaints', complaintId), updates);

        const publicUpdates: Record<string, unknown> = {
          status: newStatus,
          updatedAt: serverTimestamp(),
        };
        if (extra?.priority && profile.role === 'admin') {
          publicUpdates.priority = extra.priority;
        }
        if (afterUrl) {
          publicUpdates.afterCleaningImageUrl = afterUrl;
        }
        batch.update(doc(db, 'publicReports', complaintId), publicUpdates);

        batch.set(doc(db, 'complaintHistory', historyEntry.historyId), {
          historyId: historyEntry.historyId,
          complaintId,
          previousStatus: target.status,
          newStatus,
          updatedBy: profile.fullName.slice(0, 120),
          updatedByRole: profile.role,
          remarks: historyEntry.remarks,
          timestamp: serverTimestamp(),
        });

        if (profile.role === 'admin') {
          const notifId = generateId('NTF');
          batch.set(doc(db, 'notifications', notifId), {
            notificationId: notifId,
            userId: target.userId,
            complaintId,
            message: notificationMsg,
            isRead: false,
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
        await loadLiveRoleData(profile);
        await loadPublicReports();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaintId}`);
      }
    },
    [
      authMode,
      demoStore.complaints,
      liveComplaints,
      loadLiveRoleData,
      loadPublicReports,
      profile,
      updateDemoStore,
      uploadPhotoIfLive,
    ]
  );

  const assignWorkerToComplaint = useCallback(
    async (complaintId: string, worker: WorkerProfile, remarks?: string) => {
      if (!profile || profile.role !== 'admin') {
        throw new Error('Only municipal administrators can assign workers.');
      }
      const target = (authMode === 'demo' ? demoStore.complaints : liveComplaints).find(
        (c) => c.complaintId === complaintId
      );
      if (!target) throw new Error('Complaint not found.');

      const nowIso = new Date().toISOString();
      const note = remarks?.trim() || `Assigned to ${worker.name} (${worker.workerId}).`;
      const historyEntry: ComplaintHistoryEntry = {
        historyId: generateId('HIS'),
        complaintId,
        previousStatus: target.status,
        newStatus: 'Assigned',
        updatedBy: profile.fullName,
        updatedByRole: 'admin',
        remarks: note,
        timestamp: nowIso,
      };

      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          complaints: prev.complaints.map((c) =>
            c.complaintId === complaintId
              ? {
                  ...c,
                  status: 'Assigned',
                  assignedWorkerId: worker.workerId,
                  assignedWorkerUserId: worker.userId || worker.workerId,
                  assignedWorkerName: worker.name,
                  updatedAt: nowIso,
                }
              : c
          ),
          workers: prev.workers.map((w) => {
            if (w.workerId === worker.workerId && target.assignedWorkerId !== worker.workerId) {
              return { ...w, activeTasks: w.activeTasks + 1, availability: 'On Duty', updatedAt: nowIso };
            }
            if (w.workerId === target.assignedWorkerId && worker.workerId !== target.assignedWorkerId) {
              return { ...w, activeTasks: Math.max(0, w.activeTasks - 1), updatedAt: nowIso };
            }
            return w;
          }),
          history: [historyEntry, ...prev.history],
          notifications: [
            {
              notificationId: generateId('NTF'),
              userId: target.userId,
              complaintId,
              message: `Complaint ${complaintId} has been assigned to ${worker.name} (${worker.workerId}).`,
              isRead: false,
              createdAt: nowIso,
            },
            ...prev.notifications,
          ],
        }));
        return;
      }

      try {
        const batch = writeBatch(db);
        const compUpdates: Record<string, unknown> = {
          status: 'Assigned',
          assignedWorkerId: worker.workerId,
          assignedWorkerName: worker.name.slice(0, 120),
          updatedAt: serverTimestamp(),
        };
        if (worker.userId) {
          compUpdates.assignedWorkerUserId = worker.userId;
        }
        batch.update(doc(db, 'complaints', complaintId), compUpdates);
        batch.update(doc(db, 'publicReports', complaintId), {
          status: 'Assigned',
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'workers', worker.workerId), {
          activeTasks: worker.activeTasks + (target.assignedWorkerId === worker.workerId ? 0 : 1),
          availability: 'On Duty',
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'complaintHistory', historyEntry.historyId), {
          historyId: historyEntry.historyId,
          complaintId,
          previousStatus: target.status,
          newStatus: 'Assigned',
          updatedBy: profile.fullName.slice(0, 120),
          updatedByRole: 'admin',
          remarks: note.slice(0, 600),
          timestamp: serverTimestamp(),
        });
        const notifId = generateId('NTF');
        batch.set(doc(db, 'notifications', notifId), {
          notificationId: notifId,
          userId: target.userId,
          complaintId,
          message: `Complaint ${complaintId} has been assigned to ${worker.name} (${worker.workerId}).`,
          isRead: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveRoleData(profile);
        await loadPublicReports();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaintId}`);
      }
    },
    [authMode, demoStore.complaints, liveComplaints, loadLiveRoleData, loadPublicReports, profile, updateDemoStore]
  );

  const submitCitizenFeedback = useCallback(
    async (complaintId: string, rating: number, feedback: string) => {
      if (!profile) return;
      const nowIso = new Date().toISOString();
      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          complaints: prev.complaints.map((c) =>
            c.complaintId === complaintId
              ? {
                  ...c,
                  citizenRating: rating,
                  citizenFeedback: feedback.trim(),
                  updatedAt: nowIso,
                }
              : c
          ),
        }));
        return;
      }

      try {
        await updateDoc(doc(db, 'complaints', complaintId), {
          citizenRating: rating,
          citizenFeedback: feedback.trim().slice(0, 600),
          updatedAt: serverTimestamp(),
        });
        await loadLiveRoleData(profile);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaintId}`);
      }
    },
    [authMode, loadLiveRoleData, profile, updateDemoStore]
  );

  const createWorker = useCallback(
    async (input: {
      name: string;
      phone: string;
      locality: string;
      availability: 'Available' | 'On Duty' | 'Off Duty';
      userId?: string;
    }): Promise<WorkerProfile> => {
      if (!profile || profile.role !== 'admin') {
        throw new Error('Only administrators can create worker profiles.');
      }
      const workerId = `WRK-${Math.floor(200 + Math.random() * 799)}`;
      const nowIso = new Date().toISOString();
      const worker: WorkerProfile = {
        workerId,
        userId: input.userId?.trim() || undefined,
        name: input.name.trim(),
        phone: input.phone.trim(),
        locality: input.locality,
        availability: input.availability,
        activeTasks: 0,
        completedTasks: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          workers: [worker, ...prev.workers],
        }));
        return worker;
      }

      try {
        const payload: Record<string, unknown> = {
          workerId,
          name: worker.name.slice(0, 120),
          phone: worker.phone.slice(0, 24),
          locality: worker.locality.slice(0, 80),
          availability: worker.availability,
          activeTasks: 0,
          completedTasks: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (worker.userId) payload.userId = worker.userId;
        await setDoc(doc(db, 'workers', workerId), payload);
        setLiveWorkers((prev) => [worker, ...prev]);
        return worker;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `workers/${workerId}`);
      }
    },
    [authMode, profile, updateDemoStore]
  );

  const updateWorker = useCallback(
    async (
      workerId: string,
      updates: Partial<Pick<WorkerProfile, 'name' | 'phone' | 'locality' | 'availability'>>
    ) => {
      if (!profile || profile.role !== 'admin') return;
      const nowIso = new Date().toISOString();
      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          workers: prev.workers.map((w) =>
            w.workerId === workerId ? { ...w, ...updates, updatedAt: nowIso } : w
          ),
        }));
        return;
      }
      try {
        await updateDoc(doc(db, 'workers', workerId), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
        setLiveWorkers((prev) =>
          prev.map((w) => (w.workerId === workerId ? { ...w, ...updates, updatedAt: nowIso } : w))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `workers/${workerId}`);
      }
    },
    [authMode, profile, updateDemoStore]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (authMode === 'demo') {
        updateDemoStore((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.notificationId === notificationId ? { ...n, isRead: true } : n
          ),
        }));
        return;
      }
      try {
        await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
        setLiveNotifications((prev) =>
          prev.map((n) => (n.notificationId === notificationId ? { ...n, isRead: true } : n))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
      }
    },
    [authMode, updateDemoStore]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!profile) return;
    if (authMode === 'demo') {
      updateDemoStore((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.userId === profile.uid ? { ...n, isRead: true } : n
        ),
      }));
      return;
    }
    const unread = liveNotifications.filter((n) => !n.isRead && n.userId === profile.uid);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.notificationId), { isRead: true });
      });
      await batch.commit();
      setLiveNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  }, [authMode, liveNotifications, profile, updateDemoStore]);

  const seedSampleDatasetToFirestore = useCallback(async (): Promise<number> => {
    if (authMode !== 'live' || !profile || profile.role !== 'admin') {
      throw new Error('Sign in as a live administrator to seed sample records into Firestore.');
    }
    try {
      const batch = writeBatch(db);
      SAMPLE_WORKERS.forEach((w) => {
        batch.set(doc(db, 'workers', w.workerId), {
          workerId: w.workerId,
          name: w.name,
          phone: w.phone,
          locality: w.locality,
          availability: w.availability,
          activeTasks: w.activeTasks,
          completedTasks: w.completedTasks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      // Seed 10 representative sample complaints (quota-efficient batch)
      const subset = SAMPLE_COMPLAINTS.slice(0, 10);
      subset.forEach((c) => {
        batch.set(doc(db, 'complaints', c.complaintId), {
          complaintId: c.complaintId,
          userId: profile.uid,
          citizenName: c.citizenName,
          title: c.title,
          description: c.description,
          category: c.category,
          imageUrl: c.imageUrl || '',
          latitude: c.latitude,
          longitude: c.longitude,
          address: c.address,
          locality: c.locality,
          priority: c.priority,
          status: c.status,
          department: c.department || 'Solid Waste Management',
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'publicReports', c.complaintId), {
          complaintId: c.complaintId,
          title: c.title,
          category: c.category,
          locality: c.locality,
          address: c.address,
          latitude: c.latitude,
          longitude: c.longitude,
          priority: c.priority,
          status: c.status,
          department: c.department || 'Solid Waste Management',
          imageUrl: c.imageUrl || '',
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await loadLiveRoleData(profile);
      await loadPublicReports();
      return subset.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'complaints');
    }
  }, [authMode, loadLiveRoleData, loadPublicReports, profile]);

  const resetDemoDataset = useCallback(() => {
    const fresh: DemoStore = {
      complaints: SAMPLE_COMPLAINTS,
      workers: SAMPLE_WORKERS,
      history: SAMPLE_HISTORY,
      notifications: SAMPLE_NOTIFICATIONS,
    };
    setDemoStore(fresh);
    saveDemoStore(fresh);
  }, []);

  const refreshData = useCallback(async () => {
    await loadPublicReports();
    if (authMode === 'live' && profile) {
      await loadLiveRoleData(profile);
    }
  }, [authMode, loadLiveRoleData, loadPublicReports, profile]);

  const effectiveComplaints = useMemo(() => {
    if (authMode === 'live') return liveComplaints;
    if (!profile) return [];
    if (profile.role === 'admin') return demoStore.complaints;
    if (profile.role === 'worker') {
      return demoStore.complaints.filter((c) => c.assignedWorkerUserId === profile.uid);
    }
    return demoStore.complaints.filter((c) => c.userId === profile.uid);
  }, [authMode, demoStore.complaints, liveComplaints, profile]);

  const effectivePublicReports = useMemo<PublicReport[]>(() => {
    if (authMode === 'live') return livePublicReports;
    // Public map/tracker shows sample Belagavi dataset clearly labeled when not in live mode
    return demoStore.complaints.map((c) => ({
      complaintId: c.complaintId,
      title: c.title,
      category: c.category,
      locality: c.locality,
      address: c.address,
      latitude: c.latitude,
      longitude: c.longitude,
      priority: c.priority,
      status: c.status,
      department: c.department,
      imageUrl: c.imageUrl,
      afterCleaningImageUrl: c.afterCleaningImageUrl,
      isSample: c.isSample,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
  }, [authMode, demoStore.complaints, livePublicReports]);

  const effectiveWorkers = authMode === 'live' ? liveWorkers : demoStore.workers;
  const effectiveHistory = authMode === 'live' ? liveHistory : demoStore.history;
  const effectiveNotifications = useMemo(() => {
    if (authMode === 'live') return liveNotifications;
    if (!profile) return [];
    return demoStore.notifications.filter((n) => n.userId === profile.uid);
  }, [authMode, demoStore.notifications, liveNotifications, profile]);

  const unreadCount = useMemo(
    () => effectiveNotifications.filter((n) => !n.isRead).length,
    [effectiveNotifications]
  );

  const getHistoryForComplaint = useCallback(
    (complaintId: string) =>
      effectiveHistory.filter((h) => h.complaintId === complaintId),
    [effectiveHistory]
  );

  const findPublicReportById = useCallback(
    async (complaintId: string): Promise<PublicReport | null> => {
      const cleaned = complaintId.trim().toUpperCase();
      if (!cleaned) return null;
      const inCurrent = effectivePublicReports.find(
        (r) => r.complaintId.toUpperCase() === cleaned
      );
      if (inCurrent) return inCurrent;

      try {
        const snap = await getDoc(doc(db, 'publicReports', cleaned));
        if (snap.exists()) {
          const data = snap.data();
          return {
            complaintId: String(data.complaintId || snap.id),
            title: String(data.title || ''),
            category: (data.category as WasteCategory) || 'Household Garbage',
            locality: String(data.locality || ''),
            address: String(data.address || ''),
            latitude: Number(data.latitude || 15.842),
            longitude: Number(data.longitude || 74.509),
            priority: (data.priority as ComplaintPriority) || 'Medium',
            status: (data.status as ComplaintStatus) || 'Submitted',
            department: typeof data.department === 'string' ? data.department : undefined,
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
            afterCleaningImageUrl:
              typeof data.afterCleaningImageUrl === 'string'
                ? data.afterCleaningImageUrl
                : undefined,
            isSample: Boolean(data.isSample),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        }
      } catch {
        // ignore invalid ID format errors
      }
      return null;
    },
    [effectivePublicReports]
  );

  const value: AppContextValue = {
    authReady,
    authMode,
    firebaseUser,
    profile,
    complaints: effectiveComplaints,
    publicReports: effectivePublicReports,
    workers: effectiveWorkers,
    history: effectiveHistory,
    notifications: effectiveNotifications,
    loadingData,
    unreadCount,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    enterDemoMode,
    logout,
    updateOwnProfile,
    submitComplaint,
    updateComplaintStatus,
    assignWorkerToComplaint,
    submitCitizenFeedback,
    createWorker,
    updateWorker,
    markNotificationRead,
    markAllNotificationsRead,
    getHistoryForComplaint,
    findPublicReportById,
    refreshData,
    seedSampleDatasetToFirestore,
    resetDemoDataset,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
