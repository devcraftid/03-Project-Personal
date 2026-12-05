import { IncomingItem, OutboundBagItem } from '../types';

const DB_NAME = 'numbag_outbound_db';
const DB_VERSION = 2;
const STORE_OUTBOUND = 'outbound_items';
const STORE_INCOMING = 'incoming_items';
const LEGACY_LOCALSTORAGE_ITEMS_KEY = 'numbag_outbound_items_v2';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_OUTBOUND)) {
        db.createObjectStore(STORE_OUTBOUND, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_INCOMING)) {
        db.createObjectStore(STORE_INCOMING, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Gagal membuka IndexedDB.'));
    };
  });

  return dbPromise;
}

function readLegacyLocalStorageItems(): OutboundBagItem[] {
  try {
    const raw = localStorage.getItem(LEGACY_LOCALSTORAGE_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OutboundBagItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function putInStore<T>(storeName: string, items: T[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage write errors
  }
}

async function deleteInStore(storeName: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage delete errors
  }
}

async function clearStore(storeName: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage clear errors
  }
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

function sortNewestFirst<T extends { scannedAt: string; sortOrder: number }>(list: T[]): T[] {
  list.sort((a, b) => {
    if (a.scannedAt === b.scannedAt) return b.sortOrder - a.sortOrder;
    return a.scannedAt > b.scannedAt ? -1 : 1;
  });
  return list;
}

export async function dbPutItems(items: OutboundBagItem[]): Promise<void> {
  return putInStore(STORE_OUTBOUND, items);
}

export async function dbDeleteItems(ids: string[]): Promise<void> {
  return deleteInStore(STORE_OUTBOUND, ids);
}

export async function dbClearAllItems(): Promise<void> {
  return clearStore(STORE_OUTBOUND);
}

export async function dbReplaceAllItems(items: OutboundBagItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_OUTBOUND, 'readwrite');
      const store = tx.objectStore(STORE_OUTBOUND);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage replace errors
  }
}

export async function loadAllItemsFromDb(): Promise<OutboundBagItem[]> {
  const legacyItems = readLegacyLocalStorageItems();

  try {
    const existing = await getAllFromStore<OutboundBagItem>(STORE_OUTBOUND);
    let combined = existing;

    // One-time migration from legacy localStorage key into IndexedDB
    if (legacyItems.length > 0) {
      const existingIds = new Set(existing.map((i) => i.id));
      const toMigrate = legacyItems.filter((i) => !existingIds.has(i.id));
      if (toMigrate.length > 0) {
        await dbPutItems(toMigrate);
        combined = [...toMigrate, ...existing];
      }
      try {
        localStorage.removeItem(LEGACY_LOCALSTORAGE_ITEMS_KEY);
      } catch {
        // Ignore cleanup errors
      }
    }

    return sortNewestFirst(combined);
  } catch {
    return sortNewestFirst(legacyItems);
  }
}

export async function dbPutIncomingItems(items: IncomingItem[]): Promise<void> {
  return putInStore(STORE_INCOMING, items);
}

export async function dbDeleteIncomingItems(ids: string[]): Promise<void> {
  return deleteInStore(STORE_INCOMING, ids);
}

export async function dbClearAllIncomingItems(): Promise<void> {
  return clearStore(STORE_INCOMING);
}

export async function dbReplaceAllIncomingItems(items: IncomingItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_INCOMING, 'readwrite');
      const store = tx.objectStore(STORE_INCOMING);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage replace errors
  }
}

export async function loadAllIncomingItemsFromDb(): Promise<IncomingItem[]> {
  try {
    const existing = await getAllFromStore<IncomingItem>(STORE_INCOMING);
    return sortNewestFirst(existing);
  } catch {
    return [];
  }
}
