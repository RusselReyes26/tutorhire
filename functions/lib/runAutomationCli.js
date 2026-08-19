"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Run appointment automation from CI (GitHub Actions) or locally.
 * Does not require Blaze — no Cloud Scheduler needed.
 *
 * Env: FIREBASE_SERVICE_ACCOUNT_JSON — full service account JSON string
 */
const app_1 = require("firebase-admin/app");
const appointmentAutomation_1 = require("./appointmentAutomation");
const refreshDemoDefense_1 = require("./refreshDemoDefense");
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
    });
}
async function main() {
    initFirebaseAdmin();
    const [expired, paymentReminders, sessionReminders, demo] = await Promise.all([
        (0, appointmentAutomation_1.runExpireUnpaidAppointments)(),
        (0, appointmentAutomation_1.runPaymentReminders)(),
        (0, appointmentAutomation_1.runSessionReminders)(),
        (0, refreshDemoDefense_1.refreshDemoDefenseData)(),
    ]);
    console.log(JSON.stringify({
        ok: true,
        expired,
        paymentReminders,
        sessionReminders,
        demo,
        at: new Date().toISOString(),
    }));
}
main().catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=runAutomationCli.js.map