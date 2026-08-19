"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshDemoDefenseData = refreshDemoDefenseData;
const firestore_1 = require("firebase-admin/firestore");
const firebase_functions_1 = require("firebase-functions");
const demoDefenseConstants_1 = require("./demoDefenseConstants");
/**
 * Keeps the defense video session looking like it is happening now.
 * Join still works without this (demoJoinAnytime), but dates stay current.
 */
async function refreshDemoDefenseData() {
    const db = (0, firestore_1.getFirestore)();
    const now = new Date();
    const scheduledAt = new Date(now.getTime() - 8 * 60 * 1000).toISOString();
    const updatedAt = now.toISOString();
    const liveRef = db.doc(`appointments/${demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID}`);
    const liveSnap = await liveRef.get();
    let liveSession = false;
    if (liveSnap.exists) {
        await liveRef.update({
            scheduledAt,
            status: 'confirmed',
            paymentStatus: 'paid',
            demoJoinAnytime: true,
            videoSessionClosedAt: null,
            videoSessionClosedBy: null,
            updatedAt,
        });
        liveSession = true;
    }
    const announcementRef = db.doc(`platformAnnouncements/${demoDefenseConstants_1.DEMO_ANNOUNCEMENT_ID}`);
    const announcementSnap = await announcementRef.get();
    let announcement = false;
    if (announcementSnap.exists) {
        await announcementRef.update({ createdAt: updatedAt });
        announcement = true;
    }
    if (liveSession || announcement) {
        firebase_functions_1.logger.info('Refreshed TutorHire defense demo data', { liveSession, announcement });
    }
    return { liveSession, announcement };
}
//# sourceMappingURL=refreshDemoDefense.js.map