"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Local-only seed runner using the Firebase CLI user OAuth token + REST APIs.
 * Firestore Admin SDK requires a service-account file; REST works with CLI login.
 */
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const seedDemoAccounts_1 = require("./seedDemoAccounts");
const FIREBASE_CLI_CLIENT_ID = '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com';
const FIREBASE_CLI_CLIENT_SECRET = 'FAKESECRET_c3d4e5f6g7h8i9j0k1l2';
const PROJECT_ID = 'tutorhire-98057';
const FIRESTORE_ROOT = `projects/${PROJECT_ID}/databases/(default)/documents`;
async function getAccessToken() {
    const configPath = (0, node_path_1.join)((0, node_os_1.homedir)(), '.config', 'configstore', 'firebase-tools.json');
    const raw = JSON.parse((0, node_fs_1.readFileSync)(configPath, 'utf8'));
    const tokens = raw.tokens;
    if (!tokens?.refresh_token && !tokens?.access_token) {
        throw new Error('Firebase CLI is not logged in.');
    }
    const stillValid = tokens.access_token &&
        typeof tokens.expires_at === 'number' &&
        tokens.expires_at - 60_000 > Date.now();
    if (stillValid && tokens.access_token)
        return tokens.access_token;
    if (!tokens.refresh_token) {
        throw new Error('Firebase CLI access token expired and no refresh token is stored.');
    }
    const body = new URLSearchParams({
        client_id: FIREBASE_CLI_CLIENT_ID,
        client_secret: FIREBASE_CLI_CLIENT_SECRET,
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
    });
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
    });
    if (!response.ok) {
        throw new Error(`Failed to refresh Firebase CLI token (${response.status}).`);
    }
    const json = (await response.json());
    if (!json.access_token)
        throw new Error('Token refresh returned no access_token.');
    return json.access_token;
}
function encodeValue(value) {
    if (value === null || value === undefined)
        return { nullValue: 'NULL_VALUE' };
    if (typeof value === 'boolean')
        return { booleanValue: value };
    if (typeof value === 'number') {
        return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    }
    if (typeof value === 'string')
        return { stringValue: value };
    if (Array.isArray(value)) {
        return { arrayValue: { values: value.map((item) => encodeValue(item)) } };
    }
    if (typeof value === 'object') {
        const fields = {};
        for (const [key, nested] of Object.entries(value)) {
            fields[key] = encodeValue(nested);
        }
        return { mapValue: { fields } };
    }
    return { stringValue: String(value) };
}
function encodeDocument(data) {
    const fields = {};
    for (const [key, value] of Object.entries(data)) {
        fields[key] = encodeValue(value);
    }
    return fields;
}
function createRestWriter(accessToken) {
    const authHeader = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
    const pending = [];
    async function flush() {
        while (pending.length > 0) {
            const chunk = pending.splice(0, 20);
            const response = await fetch(`https://firestore.googleapis.com/v1/${FIRESTORE_ROOT}:commit`, {
                method: 'POST',
                headers: authHeader,
                body: JSON.stringify({
                    writes: chunk.map((item) => ({
                        update: {
                            name: `${FIRESTORE_ROOT}/${item.path}`,
                            fields: encodeDocument(item.data),
                        },
                    })),
                }),
            });
            if (!response.ok) {
                const text = await response.text();
                throw new Error(`Firestore commit failed (${response.status}): ${text}`);
            }
        }
    }
    return {
        async upsertAuth(input) {
            const createResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`, {
                method: 'POST',
                headers: authHeader,
                body: JSON.stringify({
                    localId: input.uid,
                    email: input.email,
                    password: seedDemoAccounts_1.DEMO_PASSWORD,
                    displayName: input.displayName,
                    emailVerified: true,
                    disabled: false,
                }),
            });
            if (createResponse.ok)
                return;
            const createText = await createResponse.text();
            const alreadyExists = createResponse.status === 409 ||
                createText.includes('EMAIL_EXISTS') ||
                createText.includes('DUPLICATE_LOCAL_ID') ||
                createText.includes('ALREADY_EXISTS');
            if (!alreadyExists) {
                throw new Error(`Auth create failed for ${input.email} (${createResponse.status}): ${createText}`);
            }
            const lookupResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:lookup`, {
                method: 'POST',
                headers: authHeader,
                body: JSON.stringify({ localId: [input.uid] }),
            });
            const lookupJson = (await lookupResponse.json());
            const localId = lookupJson.users?.[0]?.localId ?? input.uid;
            const updateResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:update`, {
                method: 'POST',
                headers: authHeader,
                body: JSON.stringify({
                    localId,
                    email: input.email,
                    password: seedDemoAccounts_1.DEMO_PASSWORD,
                    displayName: input.displayName,
                    emailVerified: true,
                    disableUser: false,
                }),
            });
            if (!updateResponse.ok) {
                const updateText = await updateResponse.text();
                throw new Error(`Auth update failed for ${input.email} (${updateResponse.status}): ${updateText}`);
            }
        },
        async write(path, data) {
            pending.push({ path, data });
            if (pending.length >= 20)
                await flush();
        },
        // Used after seed to flush leftover writes
        async flushAll() {
            await flush();
        },
    };
}
async function main() {
    const accessToken = await getAccessToken();
    const writer = createRestWriter(accessToken);
    const result = await (0, seedDemoAccounts_1.seedDemoAccounts)(writer);
    await writer.flushAll();
    console.log(JSON.stringify({
        ok: true,
        liveAppointmentId: result.liveAppointmentId,
        password: result.password,
        accounts: [
            { role: 'Admin', name: 'Lia Ramos', email: result.emails.admin },
            { role: 'Tutor', name: 'Paolo Hernandez', email: result.emails.tutor },
            { role: 'Parent', name: 'Maricel Mendoza', email: result.emails.parent },
            { role: 'Student', name: 'Kyle Andrei Mendoza', email: result.emails.student },
            { role: 'Pending tutor', name: 'Miguel Catilo', email: result.emails.tutorPending },
            { role: 'Pending parent', name: 'Rosa Villanueva', email: result.emails.parentPending },
        ],
    }, null, 2));
}
main().catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=runSeedDemoCliAuth.js.map