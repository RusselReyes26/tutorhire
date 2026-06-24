"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationExists = notificationExists;
exports.createNotification = createNotification;
const firestore_1 = require("firebase-admin/firestore");
async function notificationExists(notificationId) {
    const snap = await (0, firestore_1.getFirestore)().doc(`notifications/${notificationId}`).get();
    return snap.exists;
}
async function createNotification(input) {
    const ref = (0, firestore_1.getFirestore)().doc(`notifications/${input.id}`);
    const existing = await ref.get();
    if (existing.exists) {
        return false;
    }
    await ref.set({
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        read: false,
        link: input.link ?? null,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
    return true;
}
//# sourceMappingURL=notifications.js.map