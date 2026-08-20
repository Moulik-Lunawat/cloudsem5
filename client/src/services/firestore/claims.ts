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
  where,
  type Firestore,
  type QueryConstraint,
} from "firebase/firestore";
import type {
  Claim,
  ClaimStatus,
  CreateClaimInput,
} from "../../types/claim.js";

const COLLECTION_NAME = "claims";

export async function createClaim(
  db: Firestore,
  auth: Auth,
  input: CreateClaimInput,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const newRef = doc(collection(db, COLLECTION_NAME));
  const timestamp = serverTimestamp();

  const claimData = {
    ...input,
    id: newRef.id,
    claimantId: user.uid,
    status: "pending" as const,
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(newRef, claimData);
  return newRef.id;
}

export async function getClaim(
  db: Firestore,
  claimId: string,
): Promise<Claim | null> {
  const docRef = doc(db, COLLECTION_NAME, claimId);
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    return null;
  }

  return snap.data() as Claim;
}

export async function getMyClaims(
  db: Firestore,
  auth: Auth,
  statusFilter?: ClaimStatus,
): Promise<Claim[]> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const colRef = collection(db, COLLECTION_NAME);
  const constraints: QueryConstraint[] = [where("claimantId", "==", user.uid)];

  if (statusFilter) {
    constraints.push(where("status", "==", statusFilter));
  }

  constraints.push(orderBy("createdAt", "desc"));

  const q = query(colRef, ...constraints);
  const snap = await getDocs(q);

  return snap.docs.map((docSnap) => docSnap.data() as Claim);
}
