import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";

const projectId = process.env.GCLOUD_PROJECT;
if (!projectId || !process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error("Run this test through Firebase Emulator Suite.");
}

const suffix = randomUUID();

const environment = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: "127.0.0.1",
    port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(":")[1]),
    rules: await readFile(new URL("../../firestore.rules", import.meta.url), "utf8"),
  },
});

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

async function runTestCase(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failedTests++;
    console.error(`  ✕ ${name}: ${error.message}`);
    throw error;
  }
}

async function waitForMatchDoc(matchId, maxWaitMs = 15000) {
  const startTime = Date.now();
  while (Date.now() - startTime < maxWaitMs) {
    let snapshot = null;
    await environment.withSecurityRulesDisabled(async (adminContext) => {
      snapshot = await getDoc(doc(adminContext.firestore(), `matches/${matchId}`));
    });
    if (snapshot && snapshot.exists()) {
      return snapshot;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return null;
}

const studentUid = `student-${suffix}`;
const studentDb = environment.authenticatedContext(studentUid).firestore();

console.log("\n--- STARTING AUTOMATED MATCHING TRIGGER INTEGRATION TESTS ---");

try {
  // TEST 1 — Lost Item Creation Generates Match
  await runTestCase("TEST 1: Lost Item Creation Generates Match", async () => {
    const foundId = `found-1-${suffix}`;
    const lostId = `lost-1-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Blue Hydro Flask",
      category: "Accessories",
      description: "Blue water bottle",
      color: "Blue",
      brand: "Hydro Flask",
      dateFound: "2026-08-20",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["blue", "bottle"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Blue Hydro Flask",
      category: "Accessories",
      description: "Lost blue bottle",
      color: "Blue",
      brand: "Hydro Flask",
      dateLost: "2026-08-19",
      locationLost: "Library",
      imageUrl: null,
      keywords: ["blue", "bottle"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should be created");
    const data = matchSnap.data();
    assert.equal(data.id, matchId);
    assert.equal(data.lostItemId, lostId);
    assert.equal(data.foundItemId, foundId);
    assert.equal(data.status, "pending");
    assert.ok(data.score >= 50);
    assert.ok(data.matchingFactors !== undefined);
    assert.ok(data.createdAt !== undefined);
    assert.ok(data.updatedAt !== undefined);
  });

  // TEST 2 — Found Item Creation Generates Match
  await runTestCase("TEST 2: Found Item Creation Generates Match", async () => {
    const lostId = `lost-2-${suffix}`;
    const foundId = `found-2-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "MacBook Charger",
      category: "Electronics",
      description: "White USB-C charger",
      color: "White",
      brand: "Apple",
      dateLost: "2026-08-21",
      locationLost: "Cafeteria",
      imageUrl: null,
      keywords: ["charger", "macbook"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "MacBook Charger",
      category: "Electronics",
      description: "Found white charger",
      color: "White",
      brand: "Apple",
      dateFound: "2026-08-22",
      locationFound: "Cafeteria",
      imageUrl: null,
      keywords: ["charger", "macbook"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should be created");
    const data = matchSnap.data();
    assert.equal(data.id, matchId);
    assert.equal(data.lostItemId, lostId);
    assert.equal(data.foundItemId, foundId);
    assert.equal(data.status, "pending");
    assert.equal(data.score, 100);
  });

  // TEST 3 — Score Below Threshold Creates No Match
  await runTestCase("TEST 3: Score Below Threshold Creates No Match (< 50)", async () => {
    const foundId = `found-3-${suffix}`;
    const lostId = `lost-3-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Red Jacket",
      category: "Clothing",
      description: "Red denim jacket",
      color: "Red",
      brand: "Levi's",
      dateFound: "2026-08-23",
      locationFound: "Gym",
      imageUrl: null,
      keywords: ["red", "jacket"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Black Headphones",
      category: "Electronics",
      description: "Sony headphones",
      color: "Black",
      brand: "Sony",
      dateLost: "2026-08-23",
      locationLost: "Library",
      imageUrl: null,
      keywords: ["headphones", "black"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId, 1500);
    assert.equal(matchSnap, null, "Match document should NOT be created when score < 50");
  });

  // TEST 4 — Score Exactly Equal to 50 Creates Match
  await runTestCase("TEST 4: Score Exactly Equal to 50 Creates Match", async () => {
    const lostId = `lost-4-${suffix}`;
    const foundId = `found-4-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Item 4",
      category: "Clothing", // Category: 0
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateLost: "2026-08-24",
      locationLost: "Cafeteria", // Location: 0
      imageUrl: null,
      keywords: ["keychain", "metal"], // Keywords: 50
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Item 4",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateFound: "2026-08-24",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["keychain", "metal"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should be created for score 50");
    const data = matchSnap.data();
    assert.equal(data.score, 50);
    assert.equal(data.status, "pending");
  });

  // TEST 5 — Score Above 50 Creates Match
  await runTestCase("TEST 5: Score Above 50 Creates Match", async () => {
    const lostId = `lost-5-${suffix}`;
    const foundId = `found-5-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Item 5",
      category: "Electronics", // Category: 30
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateLost: "2026-08-25",
      locationLost: "Library", // Location: 20
      imageUrl: null,
      keywords: ["blue", "bottle"], // Keywords: 1 of 2 common = 25
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Item 5",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateFound: "2026-08-25",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["blue", "phone"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should be created for score 75");
    const data = matchSnap.data();
    assert.equal(data.score, 75);
    assert.equal(data.status, "pending");
  });

  // TEST 6 — Matching Factors Are Stored Correctly
  await runTestCase("TEST 6: Matching Factors Are Stored Correctly", async () => {
    const lostId = `lost-6-${suffix}`;
    const foundId = `found-6-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Item 6",
      category: "Electronics", // Category: 30
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateLost: "2026-08-26",
      locationLost: "Cafeteria", // Location: 0
      imageUrl: null,
      keywords: ["blue", "bottle"], // Keywords: 25
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Item 6",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateFound: "2026-08-26",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["blue", "keychain"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should be created");
    const data = matchSnap.data();
    assert.deepEqual(data.matchingFactors, {
      category: 30,
      keywords: 25,
      location: 0,
    });
  });

  // TEST 7 — Inactive Created Item Is Ignored
  await runTestCase("TEST 7: Inactive Created Item Is Ignored", async () => {
    const foundId = `found-7-${suffix}`;
    const lostId = `lost-7-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Item 7",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateFound: "2026-08-27",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["wallet"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await environment.withSecurityRulesDisabled(async (adminContext) => {
      await setDoc(doc(adminContext.firestore(), `lostItems/${lostId}`), {
        id: lostId,
        ownerId: studentUid,
        itemName: "Item 7",
        category: "Electronics",
        description: "Desc",
        color: "Blue",
        brand: "Brand",
        dateLost: "2026-08-27",
        locationLost: "Library",
        imageUrl: null,
        keywords: ["wallet"],
        status: "archived", // Inactive status
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    const matchSnap = await waitForMatchDoc(matchId, 1500);
    assert.equal(matchSnap, null, "Match document should NOT be created for inactive items");
  });

  // TEST 8 — Duplicate Prevention
  await runTestCase("TEST 8: Duplicate Prevention", async () => {
    const lostId = `lost-8-${suffix}`;
    const foundId = `found-8-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Item 8",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateLost: "2026-08-28",
      locationLost: "Library",
      imageUrl: null,
      keywords: ["notebook"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(studentDb, `foundItems/${foundId}`), {
      id: foundId,
      finderId: studentUid,
      itemName: "Item 8",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateFound: "2026-08-28",
      locationFound: "Library",
      imageUrl: null,
      keywords: ["notebook"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null, "Match document should exist");
    const initialData = matchSnap.data();
    assert.equal(initialData.status, "pending");

    // Attempting update on existing lostItem
    await updateDoc(doc(studentDb, `lostItems/${lostId}`), {
      itemName: "Item 8 Updated",
      updatedAt: serverTimestamp(),
    });

    await new Promise((res) => setTimeout(res, 500));
    const recheckedSnap = await waitForMatchDoc(matchId);
    assert.ok(recheckedSnap !== null);
    assert.equal(recheckedSnap.data().id, matchId);
    assert.equal(recheckedSnap.data().status, "pending");
  });

  // TEST 9 — Existing Terminal Match Is Protected
  await runTestCase("TEST 9: Existing Terminal Match Is Protected", async () => {
    const lostId = `lost-9-${suffix}`;
    const foundId = `found-9-${suffix}`;
    const matchId = `match_${lostId}_${foundId}`;

    // Pre-create resolved match doc directly
    await environment.withSecurityRulesDisabled(async (adminContext) => {
      await setDoc(doc(adminContext.firestore(), `matches/${matchId}`), {
        id: matchId,
        lostItemId: lostId,
        foundItemId: foundId,
        score: 100,
        matchingFactors: { category: 30, keywords: 50, location: 20 },
        status: "resolved",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    // Create active Lost Item
    await setDoc(doc(studentDb, `lostItems/${lostId}`), {
      id: lostId,
      ownerId: studentUid,
      itemName: "Item 9",
      category: "Electronics",
      description: "Desc",
      color: "Blue",
      brand: "Brand",
      dateLost: "2026-08-29",
      locationLost: "Library",
      imageUrl: null,
      keywords: ["pen"],
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await new Promise((res) => setTimeout(res, 800));
    const matchSnap = await waitForMatchDoc(matchId);
    assert.ok(matchSnap !== null);
    assert.equal(matchSnap.data().status, "resolved", "Existing resolved match status must be preserved");
  });
} finally {
  console.log(`\n--- TRIGGER INTEGRATION RESULTS: ${passedTests}/${totalTests} PASSED ---`);
  await environment.cleanup();
}
