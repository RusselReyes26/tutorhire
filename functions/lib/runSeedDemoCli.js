"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Seed defense demo accounts and walkthrough data on production.
 *
 * Required env:
 *   FIREBASE_SERVICE_ACCOUNT_JSON — full service account JSON string
 *   CONFIRM_SEED=YES              — safety latch
 *
 * Run from repo root:
 *   npm run seed-demo --prefix functions
 */
const app_1 = require("firebase-admin/app");
const seedDemoAccounts_1 = require("./seedDemoAccounts");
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
    if (process.env.CONFIRM_SEED?.trim() !== 'YES') {
        throw new Error('Set CONFIRM_SEED=YES to seed defense demo accounts.');
    }
    initFirebaseAdmin();
    const result = await (0, seedDemoAccounts_1.seedDemoAccounts)();
    console.log(JSON.stringify({
        ok: true,
        liveAppointmentId: result.liveAppointmentId,
        password: result.password,
        accounts: [
            { role: 'Admin', name: 'Lia Ramos', email: result.emails.admin },
            { role: 'Tutor', name: 'Paolo Hernandez', email: result.emails.tutor },
            { role: 'Parent', name: 'Maricel Mendoza', email: result.emails.parent },
            { role: 'Student', name: 'Kyle Andrei Mendoza', email: result.emails.student },
            { role: 'Pending tutor (admin queue)', name: 'Miguel Catilo', email: result.emails.tutorPending },
            { role: 'Pending parent (admin queue)', name: 'Rosa Villanueva', email: result.emails.parentPending },
        ],
    }, null, 2));
}
main().catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=runSeedDemoCli.js.map