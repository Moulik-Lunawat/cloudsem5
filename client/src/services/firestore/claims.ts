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
  writeBatch,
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

export async function getAllClaims(
  db: Firestore,
): Promise<Claim[]> {
  const colRef = collection(db, COLLECTION_NAME);

  const q = query(
    colRef,
    orderBy("createdAt", "desc"),
  );

  const snap = await getDocs(q);

  return snap.docs.map(
    (docSnap) => docSnap.data() as Claim,
  );
}

export async function reviewClaim(
  db: Firestore,
  auth: Auth,
  claimId: string,
  status: Extract<
    ClaimStatus,
    "approved" | "rejected" | "more_proof_required"
  >,
  rejectionReason?: string,
): Promise<void> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const claimRef = doc(db, COLLECTION_NAME, claimId);
  const claimSnap = await getDoc(claimRef);

  if (!claimSnap.exists()) {
    throw new Error("Claim not found.");
  }

  const claim = claimSnap.data() as Claim;

  const trimmedReason = rejectionReason?.trim() || "";

  if (status === "rejected" && !trimmedReason) {
    throw new Error("A rejection reason is required.");
  }

  const notificationRef = doc(collection(db, "notifications"));
  const adminLogRef = doc(collection(db, "adminLogs"));

  const notificationType =
    status === "approved"
      ? "CLAIM_APPROVED"
      : status === "rejected"
        ? "CLAIM_REJECTED"
        : "MORE_PROOF_REQUIRED";

  const notificationTitle =
    status === "approved"
      ? "Claim approved"
      : status === "rejected"
        ? "Claim rejected"
        : "More proof required";

  const notificationMessage =
    status === "approved"
      ? "Your claim has been approved by an administrator."
      : status === "rejected"
        ? `Your claim was rejected. Reason: ${trimmedReason}`
        : "An administrator needs more proof before your claim can be approved.";

  const action =
    status === "approved"
      ? "CLAIM_APPROVED"
      : status === "rejected"
        ? "CLAIM_REJECTED"
        : "MORE_PROOF_REQUIRED";

  const batch = writeBatch(db);

  batch.update(claimRef, {
    status,
    reviewedBy: user.uid,
    reviewedAt: serverTimestamp(),
    rejectionReason:
      status === "rejected" ? trimmedReason : null,
    updatedAt: serverTimestamp(),
  });

  batch.set(notificationRef, {
    id: notificationRef.id,
    recipientId: claim.claimantId,
    type: notificationType,
    title: notificationTitle,
    message: notificationMessage,
    read: false,
    createdAt: serverTimestamp(),
    relatedItemId: claim.foundItemId,
    relatedMatchId: null,
    relatedClaimId: claimId,
  });

  batch.set(adminLogRef, {
    id: adminLogRef.id,
    adminId: user.uid,
    action,
    targetType: "claim",
    targetId: claimId,
    createdAt: serverTimestamp(),
    details: {
      claimantId: claim.claimantId,
      foundItemId: claim.foundItemId,
      rejectionReason:
        status === "rejected" ? trimmedReason : null,
    },
  });

  await batch.commit();
}