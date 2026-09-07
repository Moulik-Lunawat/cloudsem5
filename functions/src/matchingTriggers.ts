import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import {
  calculateMatch,
  type ComparableFoundItem,
  type ComparableLostItem,
} from "./matching.js";

async function createMatchIfEligible(
  lostItemId: string,
  lostItem: ComparableLostItem,
  foundItemId: string,
  foundItem: ComparableFoundItem,
): Promise<void> {
  const matchResult = calculateMatch(lostItem, foundItem);
  if (matchResult.score < 50) {
    return;
  }

  const matchId = `match_${lostItemId}_${foundItemId}`;
  const db = getFirestore();
  const matchRef = db.collection("matches").doc(matchId);

  try {
    await matchRef.create({
      id: matchId,
      lostItemId,
      foundItemId,
      score: matchResult.score,
      matchingFactors: matchResult.matchingFactors,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } catch (err: unknown) {
    const isAlreadyExists =
      err !== null &&
      typeof err === "object" &&
      (("code" in err && (err as { code: unknown }).code === 6) ||
        ("code" in err && (err as { code: unknown }).code === "already-exists") ||
        ("message" in err &&
          typeof (err as { message: unknown }).message === "string" &&
          (err as { message: string }).message.includes("ALREADY_EXISTS")));

    if (isAlreadyExists) {
      return;
    }

    throw err;
  }
}

export const onLostItemCreated = onDocumentCreated(
  "lostItems/{lostItemId}",
  async (event) => {
    const snap = event.data;
    if (!snap) {
      return;
    }

    const data = snap.data();
    if (!data || data.status !== "active") {
      return;
    }

    const lostItemId = snap.id;
    const lostItem: ComparableLostItem = {
      category: typeof data.category === "string" ? data.category : "",
      locationLost:
        typeof data.locationLost === "string" ? data.locationLost : "",
      keywords: Array.isArray(data.keywords) ? data.keywords : [],
    };

    const db = getFirestore();
    const candidateSnapshots = await db
      .collection("foundItems")
      .where("status", "==", "active")
      .get();

    for (const candidateDoc of candidateSnapshots.docs) {
      const candidateData = candidateDoc.data();
      const foundItem: ComparableFoundItem = {
        category:
          typeof candidateData.category === "string"
            ? candidateData.category
            : "",
        locationFound:
          typeof candidateData.locationFound === "string"
            ? candidateData.locationFound
            : "",
        keywords: Array.isArray(candidateData.keywords)
          ? candidateData.keywords
          : [],
      };

      await createMatchIfEligible(
        lostItemId,
        lostItem,
        candidateDoc.id,
        foundItem,
      );
    }
  },
);

export const onFoundItemCreated = onDocumentCreated(
  "foundItems/{foundItemId}",
  async (event) => {
    const snap = event.data;
    if (!snap) {
      return;
    }

    const data = snap.data();
    if (!data || data.status !== "active") {
      return;
    }

    const foundItemId = snap.id;
    const foundItem: ComparableFoundItem = {
      category: typeof data.category === "string" ? data.category : "",
      locationFound:
        typeof data.locationFound === "string" ? data.locationFound : "",
      keywords: Array.isArray(data.keywords) ? data.keywords : [],
    };

    const db = getFirestore();
    const candidateSnapshots = await db
      .collection("lostItems")
      .where("status", "==", "active")
      .get();

    for (const candidateDoc of candidateSnapshots.docs) {
      const candidateData = candidateDoc.data();
      const lostItem: ComparableLostItem = {
        category:
          typeof candidateData.category === "string"
            ? candidateData.category
            : "",
        locationLost:
          typeof candidateData.locationLost === "string"
            ? candidateData.locationLost
            : "",
        keywords: Array.isArray(candidateData.keywords)
          ? candidateData.keywords
          : [],
      };

      await createMatchIfEligible(
        candidateDoc.id,
        lostItem,
        foundItemId,
        foundItem,
      );
    }
  },
);
