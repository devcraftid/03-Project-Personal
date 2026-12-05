import { OutboundBagItem } from '../types';

const DB_NAME = 'numbag_outbound_db';
const DB_VERSION = 1;
const STORE_ITEMS = 'outbound_items';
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
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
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

export async function dbPutItems(items: OutboundBagItem[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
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

export async function dbDeleteItems(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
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

export async function dbClearAllItems(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readwrite');
      const store = tx.objectStore(STORE_ITEMS);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    // Ignore transient storage clear errors
  }
}

export async function loadAllItemsFromDb(): Promise<OutboundBagItem[]> {
  const legacyItems = readLegacyLocalStorageItems();

  try {
    const db = await openDatabase();
    const existing = await new Promise<OutboundBagItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ITEMS, 'readonly');
      const store = tx.objectStore(STORE_ITEMS);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });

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

    // Keep newest scans first so recent-list slicing stays O(1)
    combined.sort((a, b) => {
      if (a.scannedAt === b.scannedAt) return b.sortOrder - a.sortOrder;
      return a.scannedAt > b.scannedAt ? -1 : 1;
    });

    return combined;
  } catch {
    return legacyItems;
  }
}
