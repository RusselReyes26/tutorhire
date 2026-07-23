"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminResetPlatformData = exports.adminDeleteUser = exports.runAppointmentAutomationNow = void 0;
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const firebase_functions_1 = require("firebase-functions");
const deleteUserData_1 = require("./deleteUserData");
const resetPlatformData_1 = require("./resetPlatformData");
const appointmentAutomation_1 = require("./appointmentAutomation");
const email_1 = require("./email");
(0, app_1.initializeApp)();
/**
 * Scheduled automation (payment expiry, reminders, session alerts) runs via
 * GitHub Actions — see .github/workflows/appointment-automation.yml
 * Blaze / Cloud Scheduler is not required.
 */
/** Manual trigger for admins / debugging (requires signed-in admin). */
exports.runAppointmentAutomationNow = (0, https_1.onCall)({ region: 'asia-southeast1', secrets: [email_1.resendApiKey] }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'You must be signed in.');
    }
    const callerSnap = await (0, firestore_1.getFirestore)().doc(`users/${request.auth.uid}`).get();
    if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Admin access required.');
    }
    const [expired, paymentReminders, sessionReminders] = await Promise.all([
        (0, appointmentAutomation_1.runExpireUnpaidAppointments)(),
        (0, appointmentAutomation_1.runPaymentReminders)(),
        (0, appointmentAutomation_1.runSessionReminders)(),
    ]);
    firebase_functions_1.logger.info('Manual appointment automation run', {
        expired,
        paymentReminders,
        sessionReminders,
    });
    return { expired, paymentReminders, sessionReminders };
});
exports.adminDeleteUser = (0, https_1.onCall)({ region: 'asia-southeast1' }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'You must be signed in.');
    }
    const callerUid = request.auth.uid;
    const targetUid = request.data?.targetUid;
    if (typeof targetUid !== 'string' || !targetUid.trim()) {
        throw new https_1.HttpsError('invalid-argument', 'A valid targetUid is required.');
    }
    const db = (0, firestore_1.getFirestore)();
    const callerSnap = await db.doc(`users/${callerUid}`).get();
    if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Admin access required.');
    }
    const targetSnap = await db.doc(`users/${targetUid}`).get();
    if (!targetSnap.exists) {
        throw new https_1.HttpsError('not-found', 'User not found.');
    }
    const targetRole = targetSnap.data()?.role;
    if (targetRole === 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Admin accounts cannot be deleted.');
    }
    if (targetRole !== 'student' && targetRole !== 'parent' && targetRole !== 'tutor') {
        throw new https_1.HttpsError('failed-precondition', 'This account cannot be deleted.');
    }
    await (0, deleteUserData_1.deleteUserFirestoreData)(targetUid, targetRole);
    try {
        await (0, auth_1.getAuth)().deleteUser(targetUid);
    }
    catch (err) {
        const code = err.code;
        if (code !== 'auth/user-not-found') {
            throw new https_1.HttpsError('internal', 'Account data was removed but sign-in could not be deleted.');
        }
    }
    return { success: true };
});
exports.adminResetPlatformData = (0, https_1.onCall)({ region: 'asia-southeast1' }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'You must be signed in.');
    }
    const confirm = request.data?.confirm === true;
    if (!confirm) {
        throw new https_1.HttpsError('invalid-argument', 'Pass { confirm: true } to run a full platform reset.');
    }
    const db = (0, firestore_1.getFirestore)();
    const callerSnap = await db.doc(`users/${request.auth.uid}`).get();
    if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Admin access required.');
    }
    const wipeCloudinary = request.data?.wipeCloudinary !== false;
    firebase_functions_1.logger.warn('Admin platform reset started', { adminUid: request.auth.uid, wipeCloudinary });
    const result = await (0, resetPlatformData_1.resetPlatformData)({
        wipeCloudinary,
        cloudinaryPrefix: 'tutorhire/',
        wipeFirebaseStorage: true,
    });
    firebase_functions_1.logger.warn('Admin platform reset completed', result);
    return result;
});
//# sourceMappingURL=index.js.map