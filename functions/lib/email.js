"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resendApiKey = void 0;
exports.sendOptionalEmail = sendOptionalEmail;
const params_1 = require("firebase-functions/params");
const firebase_functions_1 = require("firebase-functions");
exports.resendApiKey = (0, params_1.defineSecret)('RESEND_API_KEY');
const DEFAULT_FROM = 'TutorHire <notifications@tutorhire.ph>';
async function sendOptionalEmail(input) {
    let apiKey;
    try {
        apiKey = exports.resendApiKey.value();
    }
    catch {
        apiKey = process.env.RESEND_API_KEY;
    }
    if (!apiKey?.trim()) {
        return false;
    }
    const to = input.to.trim().toLowerCase();
    if (!to)
        return false;
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM,
                to: [to],
                subject: input.subject,
                html: input.html,
            }),
        });
        if (!response.ok) {
            const body = await response.text();
            firebase_functions_1.logger.warn('Resend email failed', { status: response.status, body });
            return false;
        }
        return true;
    }
    catch (error) {
        firebase_functions_1.logger.warn('Resend email error', error);
        return false;
    }
}
//# sourceMappingURL=email.js.map