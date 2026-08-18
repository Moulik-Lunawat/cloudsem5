import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

export type AdministratorRoleResult = {
  profileUpdated: boolean;
};

/**
 * Custom claims are the authorization source of truth. The Firestore role is
 * a profile display field only and cannot authorize a client request.
 */
export async function setAdministratorRole(
  uid: string,
  isAdmin: boolean,
): Promise<AdministratorRoleResult> {
  const auth = getAuth();
  const user = await auth.getUser(uid);
  const claims = { ...(user.customClaims ?? {}) };

  if (isAdmin) {
    claims.admin = true;
  } else {
    delete claims.admin;
  }
  await auth.setCustomUserClaims(uid, claims);

  const profile = getFirestore().collection("users").doc(uid);
  const snapshot = await profile.get();
  if (!snapshot.exists) {
    return { profileUpdated: false };
  }

  await profile.update({
    role: isAdmin ? "admin" : "student",
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { profileUpdated: true };
}
