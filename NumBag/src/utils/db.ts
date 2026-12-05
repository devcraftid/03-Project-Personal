import { IncomingItem, OutboundBagItem } from '../types';

const DB_VERSION = 1;
const STORE_OUTBOUND = 'outbound_items';
const STORE_INCOMING = 'incoming_items';
const LEGACY_LOCALSTORAGE_ITEMS_KEY = 'numbag_outbound_items_v2';

const dbPromises = new Map<string, Promise<IDBDatabase>>();

function getDbName(userId: string): string {
  return `numbag_db_${userId}`;
}

function openDatabase(userId: string): Promise<IDBDatabase> {
  const existing = dbPromises.get(userId);
  if (existing) return existing;

  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const request = indexedDB.open(getDbName(userId), DB_VERSION);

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
      dbPromises.delete(userId);
      reject(request.error ?? new Error('Gagal membuka IndexedDB.'));
    };
  });

  dbPromises.set(userId, promise);
  return promise;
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

async function putInStore<T>(userId: string, storeName: string, items: T[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const db = await openDatabase(userId);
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

async function deleteInStore(
  userId: string,
  storeName: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await openDatabase(userId);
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

async function clearStore(userId: string, storeName: string): Promise<void> {
  try {
    const db = await openDatabase(userId);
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

async function replaceStore<T>(userId: string, storeName: string, items: T[]): Promise<void> {
  try {
    const db = await openDatabase(userId);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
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

async function getAllFromStore<T>(userId: string, storeName: string): Promise<T[]> {
  const db = await openDatabase(userId);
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

export async function dbPutItems(userId: string, items: OutboundBagItem[]): Promise<void> {
  return putInStore(userId, STORE_OUTBOUND, items);
}

export async function dbDeleteItems(userId: string, ids: string[]): Promise<void> {
  return deleteInStore(userId, STORE_OUTBOUND, ids);
}

export async function dbClearAllItems(userId: string): Promise<void> {
  return clearStore(userId, STORE_OUTBOUND);
}

export async function dbReplaceAllItems(
  userId: string,
  items: OutboundBagItem[]
): Promise<void> {
  return replaceStore(userId, STORE_OUTBOUND, items);
}

export async function loadAllItemsFromDb(userId: string): Promise<OutboundBagItem[]> {
  const legacyItems = readLegacyLocalStorageItems();

  try {
    const existing = await getAllFromStore<OutboundBagItem>(userId, STORE_OUTBOUND);
    let combined = existing;

    if (legacyItems.length > 0) {
      const existingIds = new Set(existing.map((i) => i.id));
      const toMigrate = legacyItems.filter((i) => !existingIds.has(i.id));
      if (toMigrate.length > 0) {
        await dbPutItems(userId, toMigrate);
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

export async function dbPutIncomingItems(
  userId: string,
  items: IncomingItem[]
): Promise<void> {
  return putInStore(userId, STORE_INCOMING, items);
}

export async function dbDeleteIncomingItems(
  userId: string,
  ids: string[]
): Promise<void> {
  return deleteInStore(userId, STORE_INCOMING, ids);
}

export async function dbClearAllIncomingItems(userId: string): Promise<void> {
  return clearStore(userId, STORE_INCOMING);
}

export async function dbReplaceAllIncomingItems(
  userId: string,
  items: IncomingItem[]
): Promise<void> {
  return replaceStore(userId, STORE_INCOMING, items);
}

export async function loadAllIncomingItemsFromDb(userId: string): Promise<IncomingItem[]> {
  try {
    const existing = await getAllFromStore<IncomingItem>(userId, STORE_INCOMING);
    return sortNewestFirst(existing);
  } catch {
    return [];
  }
}
