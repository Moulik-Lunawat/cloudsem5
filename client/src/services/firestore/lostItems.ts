import type { Auth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type QueryConstraint,
} from "firebase/firestore";
import type {
  CreateLostItemInput,
  LostItem,
  LostItemStatus,
  UpdateLostItemInput,
} from "../../types/lostItem.js";

const COLLECTION_NAME = "lostItems";

export async function createLostItem(
  db: Firestore,
  auth: Auth,
  input: CreateLostItemInput,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const newRef = doc(collection(db, COLLECTION_NAME));
  const timestamp = serverTimestamp();

  const itemData = {
    ...input,
    id: newRef.id,
    ownerId: user.uid,
    status: "active" as const,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(newRef, itemData);
  return newRef.id;
}

export async function getLostItem(
  db: Firestore,
  itemId: string,
): Promise<LostItem | null> {
  const docRef = doc(db, COLLECTION_NAME, itemId);
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    return null;
  }

  return snap.data() as LostItem;
}

export async function updateLostItem(
  db: Firestore,
  itemId: string,
  input: UpdateLostItemInput,
): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, itemId);

  // Omit immutable fields even if supplied in input
  const { ownerId, status, createdAt, id, ...allowedUpdates } = input as Record<
    string,
    unknown
  >;

  await updateDoc(docRef, {
    ...allowedUpdates,
    updatedAt: serverTimestamp(),
  });
}

export async function getMyLostItems(
  db: Firestore,
  auth: Auth,
  statusFilter?: LostItemStatus,
): Promise<LostItem[]> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const colRef = collection(db, COLLECTION_NAME);
  const constraints: QueryConstraint[] = [where("ownerId", "==", user.uid)];

  if (statusFilter) {
    constraints.push(where("status", "==", statusFilter));
  }

  constraints.push(orderBy("createdAt", "desc"));

  const q = query(colRef, ...constraints);
  const snap = await getDocs(q);

  return snap.docs.map((docSnap) => docSnap.data() as LostItem);
}
