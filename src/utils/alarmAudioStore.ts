/**
 * Persistent browser IndexedDB storage for user-uploaded custom alarm audio files.
 * Stores raw audio Blobs + tone metadata in IndexedDB so large MP3/WAV/M4A/AAC phone files
 * save quickly, play reliably at maximum volume, and persist permanently across app restarts.
 */

import { CustomAlarmTone } from '../types';

const DB_NAME = 'shiv_shakti_jap_alarm_audio_v1';
const DB_VERSION = 2;
const STORE_NAME = 'tones';
const META_STORE_NAME = 'tone_meta';

const memoryUrlCache = new Map<string, string>();
const createdObjectUrls = new Set<string>();

function openAudioDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
        if (!db.objectStoreNames.contains(META_STORE_NAME)) {
          db.createObjectStore(META_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function cacheBlobUrl(id: string, blob: Blob): string {
  const existing = memoryUrlCache.get(id);
  if (existing && createdObjectUrls.has(existing)) {
    try {
      URL.revokeObjectURL(existing);
    } catch {
      // ignore
    }
    createdObjectUrls.delete(existing);
  }
  const url = URL.createObjectURL(blob);
  createdObjectUrls.add(url);
  memoryUrlCache.set(id, url);
  return url;
}

/**
 * Permanently save a phone audio File (Blob) and its CustomAlarmTone metadata in IndexedDB.
 */
export async function saveCustomAlarmFile(
  tone: CustomAlarmTone,
  file: File
): Promise<void> {
  const blob = new Blob([await file.arrayBuffer()], {
    type: file.type || 'audio/mpeg',
  });
  cacheBlobUrl(tone.id, blob);

  const db = await openAudioDB();
  if (!db) return;

  return new Promise((resolve, reject) => {
    try {
      const stores = db.objectStoreNames.contains(META_STORE_NAME)
        ? [STORE_NAME, META_STORE_NAME]
        : [STORE_NAME];
      const tx = db.transaction(stores, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, tone.id);
      if (db.objectStoreNames.contains(META_STORE_NAME)) {
        tx.objectStore(META_STORE_NAME).put(tone);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    } catch (err) {
      reject(err);
    }
  });
}

export async function saveCustomAlarmAudio(id: string, dataUrl: string): Promise<void> {
  memoryUrlCache.set(id, dataUrl);
  const db = await openAudioDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Retrieve a playable URL (Object URL from Blob or legacy Data URL) from IndexedDB.
 */
export async function getCustomAlarmAudio(id: string): Promise<string | null> {
  const cached = memoryUrlCache.get(id);
  if (cached) return cached;

  const db = await openAudioDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const result = req.result;
        if (result instanceof Blob) {
          resolve(cacheBlobUrl(id, result));
        } else if (typeof result === 'string' && result.length > 0) {
          memoryUrlCache.set(id, result);
          resolve(result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Load all saved CustomAlarmTone metadata records from IndexedDB so tones never disappear on restart.
 */
export async function getAllCustomAlarmToneMeta(): Promise<CustomAlarmTone[]> {
  const db = await openAudioDB();
  if (!db || !db.objectStoreNames.contains(META_STORE_NAME)) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(META_STORE_NAME, 'readonly');
      const req = tx.objectStore(META_STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as CustomAlarmTone[]) : [];
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteCustomAlarmAudio(id: string): Promise<void> {
  const existing = memoryUrlCache.get(id);
  if (existing && createdObjectUrls.has(existing)) {
    try {
      URL.revokeObjectURL(existing);
    } catch {
      // ignore
    }
    createdObjectUrls.delete(existing);
  }
  memoryUrlCache.delete(id);

  const db = await openAudioDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const stores = db.objectStoreNames.contains(META_STORE_NAME)
        ? [STORE_NAME, META_STORE_NAME]
        : [STORE_NAME];
      const tx = db.transaction(stores, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      if (db.objectStoreNames.contains(META_STORE_NAME)) {
        tx.objectStore(META_STORE_NAME).delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid audio file'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsDataURL(file);
  });
}
