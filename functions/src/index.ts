import { onRequest } from "firebase-functions/v2/https";

/**
 * A deliberately small endpoint used only to verify the local Functions setup.
 * Application behaviour begins in a later phase.
 */
export const healthCheck = onRequest({ cors: false }, (_request, response) => {
  response.status(200).json({ status: "ok", service: "cloud-functions" });
});
