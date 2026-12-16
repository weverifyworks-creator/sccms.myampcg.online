
// Mock Storage and Auth using backend API
// This replaces the external SDK to ensure data persistence using PostgreSQL

// Mock Auth
export const auth: any = {
  get currentUser() {
    const adminAuth = localStorage.getItem('wv_admin_auth') === 'true';
    const userAuth = localStorage.getItem('wv_auth') === 'true';
    const email = localStorage.getItem('wv_admin_email') || localStorage.getItem('wv_user_email');
    
    if (adminAuth || userAuth) {
      return {
        uid: 'local-user-id',
        email: email,
        displayName: localStorage.getItem('wv_admin_name') || 'User'
      };
    }
    const pendingUserStr = localStorage.getItem('wv_pending_user');
    if (pendingUserStr) {
      try {
        const pending = JSON.parse(pendingUserStr);
        if (pending && pending.email) {
          return {
            uid: 'local-user-id',
            email: pending.email,
            displayName: pending.username || 'User',
            isPending: true
          };
        }
      } catch (e) {}
    }
    return null;
  },
  onAuthStateChanged: (callback: any) => {
    const checkAuth = () => {
      const email = localStorage.getItem('wv_admin_email') || localStorage.getItem('wv_user_email');
      if (email) {
        callback({ email, uid: 'local-user-id', displayName: localStorage.getItem('wv_admin_name') || 'User' });
      } else {
        callback(null);
      }
    };
    checkAuth();
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }
};

// Mock Database
export const db: any = {};

// Mock Database functions
export const collection = (db: any, name: string) => ({ name, type: 'collection' });
export const doc = (db: any, name: string, id?: string) => ({ name, id, type: 'doc' });
export const query = (col: any, ...args: any[]) => col;
export const where = (...args: any[]) => ({ type: 'where', args });
export const orderBy = (...args: any[]) => ({ type: 'orderBy', args });
export const limit = (n: number) => ({ type: 'limit', n });
export const serverTimestamp = () => new Date().toISOString();
export const arrayUnion = (item: any) => ({ type: 'arrayUnion', item });
export const increment = (n: number) => ({ type: 'increment', n });

export const onSnapshot = (ref: any, callback: any, errorCallback?: any) => {
  let isCancelled = false;
  
  const fetchAndEmit = async () => {
    if (isCancelled) return;
    try {
      const response = await fetch('/api/db/getDocs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: ref.name })
      });
      const result = await response.json();
      if (isCancelled) return;
      
      const snapshot = {
        docs: (result.docs || []).map((item: any) => ({
          id: item.id || item.uid,
          data: () => item,
          exists: () => true
        }))
      };
      callback(snapshot);
    } catch (error) {
      if (errorCallback) errorCallback(error);
    }
  };

  fetchAndEmit();
  const interval = setInterval(fetchAndEmit, 5000);
  
  return () => {
    isCancelled = true;
    clearInterval(interval);
  };
};

export const getDoc = async (docRef: any) => {
  const response = await fetch('/api/db/getDoc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: docRef.name, id: docRef.id })
  });
  const result = await response.json();
  return {
    exists: () => result.exists,
    data: () => result.data
  };
};

export const getDocs = async (queryRef: any) => {
  const response = await fetch('/api/db/getDocs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: queryRef.name })
  });
  const result = await response.json();
  return {
    docs: (result.docs || []).map((item: any) => ({
      id: item.id || item.uid,
      data: () => item
    }))
  };
};

export const setDoc = async (docRef: any, data: any, options?: any) => {
  await fetch('/api/db/setDoc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: docRef.name, id: docRef.id, data, options })
  });
};

export const updateDoc = async (docRef: any, data: any) => {
  await fetch('/api/db/updateDoc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: docRef.name, id: docRef.id, data })
  });
};

export const addDoc = async (colRef: any, data: any) => {
  const id = Math.random().toString(36).substring(2, 15);
  const newItem = { ...data, id, createdAt: new Date().toISOString() };
  await fetch('/api/db/setDoc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: colRef.name, id, data: newItem })
  });
  return { id };
};

export const deleteDoc = async (docRef: any) => {
  await fetch('/api/db/deleteDoc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection: docRef.name, id: docRef.id })
  });
};

export const writeBatch = (db: any) => {
  const operations: any[] = [];
  return {
    set: (docRef: any, data: any) => operations.push({ type: 'set', collection: docRef.name, id: docRef.id, data }),
    update: (docRef: any, data: any) => operations.push({ type: 'update', collection: docRef.name, id: docRef.id, data }),
    delete: (docRef: any) => operations.push({ type: 'delete', collection: docRef.name, id: docRef.id }),
    commit: async () => {
      if (operations.length === 0) return;
      await fetch('/api/db/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operations })
      });
    }
  };
};

// Auth functions
export const signOut = async (authInstance: any) => {
  localStorage.removeItem('wv_auth');
  localStorage.removeItem('wv_admin_auth');
  localStorage.removeItem('wv_user_email');
  localStorage.removeItem('wv_admin_email');
  localStorage.removeItem('wv_local_admin');
  localStorage.removeItem('wv_admin_name');
  window.dispatchEvent(new Event('storage'));
};

export const signInWithEmailAndPassword = async (authInstance: any, email: string, pass: string) => {
  return { user: { email, uid: 'local-user-id' } };
};

export const createUserWithEmailAndPassword = async (authInstance: any, email: string, pass: string) => {
  return { user: { email, uid: 'local-user-id' } };
};

export const getDocFromServer = async (docRef: any) => {
  return getDoc(docRef);
};
