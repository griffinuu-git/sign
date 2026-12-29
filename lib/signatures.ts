const DB_NAME = "astra-2k26-signatures";
const STORE_NAME = "signatures";
const DB_VERSION = 2;

export type SignaturePoint = { x: number; y: number };

export type SignatureRecord = {
  /** Original stroke point lists in canvas CSS-pixel coordinates. */
  strokes: SignaturePoint[][];
  /** One SVG path per stroke, in the same coordinate space. */
  paths: string[];
  /** Canvas CSS size; also the viewBox used by <Signature> on replay. */
  width: number;
  height: number;
  strokeWidth: number;
  /** Transparent PNG snapshot of the signature. */
  png: Blob;
};

function openSignatureDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      // v1 stored a bare PNG blob; v2 stores stroke paths + PNG together.
      if (event.oldVersion < 2 && db.objectStoreNames.contains(STORE_NAME)) {
        db.deleteObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Store a signature's strokes, SVG paths, canvas size and transparent PNG by staff id. */
export async function saveSignatureRecord(
  id: string,
  record: SignatureRecord,
): Promise<void> {
  const db = await openSignatureDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(record, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getSignatureRecord(
  id: string,
): Promise<SignatureRecord | null> {
  const db = await openSignatureDb();
  try {
    return await new Promise<SignatureRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () =>
        resolve((req.result as SignatureRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function getSignedIds(): Promise<string[]> {
  const db = await openSignatureDb();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(req.result.map((key) => String(key)));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteSignature(id: string): Promise<void> {
  const db = await openSignatureDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Remove every saved signature for a fresh start. */
export async function clearSignatures(): Promise<void> {
  const db = await openSignatureDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
