"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runAppointmentAutomation = exports.adminDeleteUser = exports.runAppointmentAutomationNow = exports.sessionReminderAutomation = exports.appointmentPaymentAutomation = void 0;
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const firebase_functions_1 = require("firebase-functions");
const deleteUserData_1 = require("./deleteUserData");
const appointmentAutomation_1 = require("./appointmentAutomation");
Object.defineProperty(exports, "runAppointmentAutomation", { enumerable: true, get: function () { return appointmentAutomation_1.runAppointmentAutomation; } });
const email_1 = require("./email");
(0, app_1.initializeApp)();
const scheduleOptions = {
    region: 'asia-southeast1',
    timeZone: 'Asia/Manila',
    secrets: [email_1.resendApiKey],
};
/** Every 15 minutes — auto-cancel unpaid bookings and send payment deadline reminders. */
exports.appointmentPaymentAutomation = (0, scheduler_1.onSchedule)({
    ...scheduleOptions,
    schedule: 'every 15 minutes',
}, async () => {
    await (0, appointmentAutomation_1.runExpireUnpaidAppointments)();
    await (0, appointmentAutomation_1.runPaymentReminders)();
});
/** Every 5 minutes — bell (+ optional email) ~10 min before online sessions. */
exports.sessionReminderAutomation = (0, scheduler_1.onSchedule)({
    ...scheduleOptions,
    schedule: 'every 5 minutes',
}, async () => {
    await (0, appointmentAutomation_1.runSessionReminders)();
});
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
//# sourceMappingURL=index.js.map