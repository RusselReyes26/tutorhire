"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Wipe TutorHire production data for capstone re-testing.
 * Keeps every Firestore user with role === "admin" and their Auth accounts.
 *
 * Required env:
 *   FIREBASE_SERVICE_ACCOUNT_JSON — full service account JSON string
 *   CONFIRM_RESET=YES             — safety latch
 *
 * Optional env (Cloudinary wipe):
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_API_KEY
 *   CLOUDINARY_API_SECRET
 *
 * Run from repo root:
 *   npm run reset-platform --prefix functions
 */
const app_1 = require("firebase-admin/app");
const resetPlatformData_1 = require("./resetPlatformData");
function initFirebaseAdmin() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    if (!raw) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is required.');
    }
    const serviceAccount = JSON.parse(raw);
    (0, app_1.initializeApp)({
        credential: (0, app_1.cert)({
            projectId: serviceAccount.project_id,
            clientEmail: serviceAccount.client_email,
            privateKey: serviceAccount.private_key,
        }),
        projectId: serviceAccount.project_id,
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    });
}
async function main() {
    if (process.env.CONFIRM_RESET?.trim() !== 'YES') {
        throw new Error('Set CONFIRM_RESET=YES to run this destructive reset.');
    }
    initFirebaseAdmin();
    const wipeCloudinary = process.env.WIPE_CLOUDINARY?.trim() !== 'false';
    console.log('Starting TutorHire platform reset (admins preserved)...');
    const result = await (0, resetPlatformData_1.resetPlatformData)({
        wipeCloudinary,
        cloudinaryPrefix: process.env.CLOUDINARY_PREFIX?.trim() || 'tutorhire/',
        wipeFirebaseStorage: true,
    });
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
}
main().catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=runResetPlatformCli.js.map