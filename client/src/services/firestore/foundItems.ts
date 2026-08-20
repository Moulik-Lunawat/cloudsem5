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
  CreateFoundItemInput,
  FoundItem,
  FoundItemStatus,
  UpdateFoundItemInput,
} from "../../types/foundItem.js";

const COLLECTION_NAME = "foundItems";

export async function createFoundItem(
  db: Firestore,
  auth: Auth,
  input: CreateFoundItemInput,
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
    finderId: user.uid,
    status: "active" as const,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(newRef, itemData);
  return newRef.id;
}

export async function getFoundItem(
  db: Firestore,
  itemId: string,
): Promise<FoundItem | null> {
  const docRef = doc(db, COLLECTION_NAME, itemId);
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    return null;
  }

  return snap.data() as FoundItem;
}

export async function updateFoundItem(
  db: Firestore,
  itemId: string,
  input: UpdateFoundItemInput,
): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, itemId);

  // Omit immutable fields even if supplied in input
  const { finderId, status, createdAt, id, ...allowedUpdates } = input as Record<
    string,
    unknown
  >;

  await updateDoc(docRef, {
    ...allowedUpdates,
    updatedAt: serverTimestamp(),
  });
}

export async function getMyFoundItems(
  db: Firestore,
  auth: Auth,
  statusFilter?: FoundItemStatus,
): Promise<FoundItem[]> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const colRef = collection(db, COLLECTION_NAME);
  const constraints: QueryConstraint[] = [where("finderId", "==", user.uid)];

  if (statusFilter) {
    constraints.push(where("status", "==", statusFilter));
  }

  constraints.push(orderBy("createdAt", "desc"));

  const q = query(colRef, ...constraints);
  const snap = await getDocs(q);

  return snap.docs.map((docSnap) => docSnap.data() as FoundItem);
}
