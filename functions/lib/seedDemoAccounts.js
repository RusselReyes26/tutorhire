"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_PASSWORD = void 0;
exports.seedDemoAccounts = seedDemoAccounts;
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const demoDefenseConstants_1 = require("./demoDefenseConstants");
exports.DEMO_PASSWORD = 'TutorHire2026!';
function makeDb(write) {
    return {
        doc(path) {
            return {
                path,
                set: (data) => write(path, data),
            };
        },
        batch() {
            const ops = [];
            return {
                set(ref, data) {
                    ops.push({ path: ref.path, data });
                },
                async commit() {
                    for (const op of ops)
                        await write(op.path, op.data);
                },
            };
        },
    };
}
async function adminWrite(path, data) {
    await (0, firestore_1.getFirestore)().doc(path).set(data);
}
const HOST = 'https://tutorhire-98057.web.app';
const ASSET = {
    male: `${HOST}/avatars/default-male.svg`,
    female: `${HOST}/avatars/default-female.svg`,
    gcash: `${HOST}/demo/gcash-receipt.svg`,
    idFront: `${HOST}/demo/id-front.svg`,
    idBack: `${HOST}/demo/id-back.svg`,
    diploma: `${HOST}/demo/diploma.svg`,
};
const NOTIF_PREFS = {
    pushBooking: true,
    pushMessage: true,
    pushAssignment: true,
    pushReminder: true,
};
const DAYS = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
];
function iso(msFromNow = 0) {
    return new Date(Date.now() + msFromNow).toISOString();
}
function days(n) {
    return iso(n * 24 * 60 * 60 * 1000);
}
function conversationId(a, b) {
    return [a, b].sort().join('_');
}
async function upsertAuthUser(input) {
    const auth = (0, auth_1.getAuth)();
    const payload = {
        email: input.email,
        password: exports.DEMO_PASSWORD,
        displayName: input.displayName,
        emailVerified: true,
        disabled: false,
    };
    try {
        await auth.getUser(input.uid);
        await auth.updateUser(input.uid, payload);
        return;
    }
    catch (error) {
        const code = error.code;
        if (code && code !== 'auth/user-not-found') {
            throw error;
        }
    }
    try {
        await auth.createUser({ uid: input.uid, ...payload });
    }
    catch (error) {
        const code = error.code;
        if (code !== 'auth/email-already-exists')
            throw error;
        const existing = await auth.getUserByEmail(input.email);
        await auth.updateUser(existing.uid, payload);
        if (existing.uid !== input.uid) {
            throw new Error(`Email ${input.email} already belongs to uid ${existing.uid}, expected ${input.uid}. Delete that Auth user and re-run seed.`);
        }
    }
}
function appointmentBase(overrides) {
    return {
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        parentId: demoDefenseConstants_1.DEMO_UID.parent,
        durationMinutes: 60,
        notes: '',
        hourlyRate: 250,
        sessionFee: 250,
        amountRequiredNow: 250,
        balanceDue: 0,
        paymentStatus: 'paid',
        paymentMethod: 'gcash',
        paymentProofUrl: ASSET.gcash,
        paymentReference: 'TH-GCASH-88421',
        paymentDueAt: days(-20),
        paymentSubmittedAt: days(-20),
        termsAcceptedAt: days(-20),
        termsAcceptedBy: demoDefenseConstants_1.DEMO_UID.parent,
        termsVersion: '2026-06-01',
        meetingPlace: null,
        sessionBarangay: null,
        sessionAddressLine: null,
        sessionAddress: null,
        sessionHomeAddress: null,
        hasSessionLocation: false,
        balancePaidAt: days(-20),
        cancellationReason: null,
        refundStatus: null,
        refundRequestedAt: null,
        refundRequestedBy: null,
        refundDeadlineAt: null,
        refundConfirmDeadlineAt: null,
        refundProofUrl: null,
        refundProofReference: null,
        refundProofMethod: null,
        refundProofSubmittedAt: null,
        refundConfirmedAt: null,
        refundConfirmedBy: null,
        refundDisputedAt: null,
        refundDisputeNote: null,
        refundMarkedAt: null,
        refundMarkedBy: null,
        refundDismissedAt: null,
        refundDismissedBy: null,
        videoSessionClosedAt: null,
        videoSessionClosedBy: null,
        demoJoinAnytime: false,
        demoSeed: true,
        createdAt: days(-21),
        updatedAt: iso(),
        ...overrides,
    };
}
async function seedDemoAccounts(writer) {
    const upsert = writer?.upsertAuth ?? upsertAuthUser;
    const db = makeDb(writer?.write ?? adminWrite);
    const now = iso();
    const liveStart = iso(-8 * 60 * 1000);
    await Promise.all([
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.admin,
            email: demoDefenseConstants_1.DEMO_EMAIL.admin,
            displayName: 'Lia Ramos',
        }),
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.tutor,
            email: demoDefenseConstants_1.DEMO_EMAIL.tutor,
            displayName: 'Paolo Hernandez',
        }),
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.parent,
            email: demoDefenseConstants_1.DEMO_EMAIL.parent,
            displayName: 'Maricel Mendoza',
        }),
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.student,
            email: demoDefenseConstants_1.DEMO_EMAIL.student,
            displayName: 'Kyle Andrei Mendoza',
        }),
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.tutorPending,
            email: demoDefenseConstants_1.DEMO_EMAIL.tutorPending,
            displayName: 'Miguel Catilo',
        }),
        upsert({
            uid: demoDefenseConstants_1.DEMO_UID.parentPending,
            email: demoDefenseConstants_1.DEMO_EMAIL.parentPending,
            displayName: 'Rosa Villanueva',
        }),
    ]);
    const users = {
        [demoDefenseConstants_1.DEMO_UID.admin]: {
            uid: demoDefenseConstants_1.DEMO_UID.admin,
            email: demoDefenseConstants_1.DEMO_EMAIL.admin,
            displayName: 'Lia Ramos',
            role: 'admin',
            photoURL: ASSET.female,
            createdAt: days(-90),
            lastLoginAt: now,
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-90),
            workplaceTutorialCompletedAt: days(-90),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
        [demoDefenseConstants_1.DEMO_UID.tutor]: {
            uid: demoDefenseConstants_1.DEMO_UID.tutor,
            email: demoDefenseConstants_1.DEMO_EMAIL.tutor,
            displayName: 'Paolo Hernandez',
            role: 'tutor',
            createdAt: days(-80),
            lastLoginAt: now,
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-80),
            workplaceTutorialCompletedAt: days(-70),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
        [demoDefenseConstants_1.DEMO_UID.parent]: {
            uid: demoDefenseConstants_1.DEMO_UID.parent,
            email: demoDefenseConstants_1.DEMO_EMAIL.parent,
            displayName: 'Maricel Mendoza',
            role: 'parent',
            photoURL: ASSET.female,
            linkedStudentIds: [demoDefenseConstants_1.DEMO_UID.student],
            parentVerificationStatus: 'approved',
            parentBookingPolicyAcknowledgedAt: days(-40),
            createdAt: days(-70),
            lastLoginAt: now,
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-70),
            workplaceTutorialCompletedAt: days(-65),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
        [demoDefenseConstants_1.DEMO_UID.student]: {
            uid: demoDefenseConstants_1.DEMO_UID.student,
            email: demoDefenseConstants_1.DEMO_EMAIL.student,
            displayName: 'Kyle Andrei Mendoza',
            role: 'student',
            linkedParentIds: [demoDefenseConstants_1.DEMO_UID.parent],
            birthdate: '2010-03-18',
            createdAt: days(-68),
            lastLoginAt: now,
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-68),
            workplaceTutorialCompletedAt: days(-60),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
        [demoDefenseConstants_1.DEMO_UID.tutorPending]: {
            uid: demoDefenseConstants_1.DEMO_UID.tutorPending,
            email: demoDefenseConstants_1.DEMO_EMAIL.tutorPending,
            displayName: 'Miguel Catilo',
            role: 'tutor',
            createdAt: days(-4),
            lastLoginAt: days(-1),
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-4),
            workplaceTutorialCompletedAt: days(-4),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
        [demoDefenseConstants_1.DEMO_UID.parentPending]: {
            uid: demoDefenseConstants_1.DEMO_UID.parentPending,
            email: demoDefenseConstants_1.DEMO_EMAIL.parentPending,
            displayName: 'Rosa Villanueva',
            role: 'parent',
            photoURL: ASSET.female,
            linkedStudentIds: [],
            parentVerificationStatus: 'pending_review',
            createdAt: days(-3),
            lastLoginAt: days(-1),
            platformTermsVersion: '2026-06-01',
            platformTermsAcceptedAt: days(-3),
            workplaceTutorialCompletedAt: days(-3),
            workplaceTutorialVersion: 2,
            showOnlineStatus: true,
            notificationPreferences: NOTIF_PREFS,
            demoSeed: true,
        },
    };
    const batch1 = db.batch();
    for (const [uid, data] of Object.entries(users)) {
        batch1.set(db.doc(`users/${uid}`), data);
    }
    await batch1.commit();
    await db.doc(`tutors/${demoDefenseConstants_1.DEMO_UID.tutor}`).set({
        uid: demoDefenseConstants_1.DEMO_UID.tutor,
        displayName: 'Paolo Hernandez',
        email: demoDefenseConstants_1.DEMO_EMAIL.tutor,
        gender: 'male',
        birthdate: '1996-07-12',
        profilePhotoUrl: ASSET.male,
        profilePhotoPending: null,
        professionalTitle: 'Licensed Math & Science Tutor',
        educationalAttainment: 'bachelors',
        school: 'Batangas State University',
        degreeProgram: 'Bachelor of Secondary Education — Mathematics',
        yearsOfExperience: 5,
        certificationTags: ['Licensed Teacher', 'STEM', 'DepEd'],
        subjects: ['Mathematics', 'Science', 'Chemistry', 'English'],
        hourlyRate: 250,
        mode: 'both',
        bio: 'I help Rosario high school students build confidence in math and science with clear examples, weekly practice, and calm online or home sessions.',
        phone: '09171234567',
        location: 'Namunga, Rosario, Batangas',
        barangay: 'Namunga',
        addressLine: '142 Mabini Street',
        serviceBarangays: ['Namunga', 'Quilib', 'Namuco', 'Itlugan', 'Bagong Pook'],
        meetingPlaces: ['student_home', 'tutor_home'],
        verified: true,
        verificationStatus: 'approved',
        averageRating: 4.8,
        ratingCount: 6,
        availability: DAYS.map((day) => ({ day, startTime: '08:00', endTime: '21:00' })),
        credentials: [
            {
                id: 'demo-cred-prc',
                title: 'Professional Teacher License',
                issuingBody: 'Professional Regulation Commission',
                yearIssued: 2021,
                fileUrl: ASSET.diploma,
                fileName: 'prc-license.pdf',
                mimeType: 'image/svg+xml',
                status: 'approved',
                rejectionReason: null,
                submittedAt: days(-75),
                reviewedAt: days(-74),
                reviewedBy: demoDefenseConstants_1.DEMO_UID.admin,
            },
        ],
        profileViewCount: 86,
        paymentGcash: '09171234567',
        paymentMaya: '09179876543',
        bookingTermsAcceptedAt: days(-74),
        notificationPreferences: NOTIF_PREFS,
        suspendedUntilMs: null,
        noShowSuspensionCount: 0,
        createdAt: days(-80),
        updatedAt: now,
        demoAccount: true,
        demoSeed: true,
    });
    await db.doc(`tutors/${demoDefenseConstants_1.DEMO_UID.tutorPending}`).set({
        uid: demoDefenseConstants_1.DEMO_UID.tutorPending,
        displayName: 'Miguel Catilo',
        email: demoDefenseConstants_1.DEMO_EMAIL.tutorPending,
        gender: 'male',
        birthdate: '1998-11-03',
        profilePhotoUrl: ASSET.male,
        profilePhotoPending: null,
        professionalTitle: 'English Tutor',
        educationalAttainment: 'bachelors',
        school: 'University of Batangas',
        degreeProgram: 'Bachelor of Arts in English',
        yearsOfExperience: 2,
        certificationTags: ['TESOL'],
        subjects: ['English', 'Reading & Literacy', 'Filipino'],
        hourlyRate: 200,
        mode: 'online',
        bio: 'Patient English tutor for junior and senior high students in Rosario. I focus on reading comprehension and writing.',
        phone: '09175551234',
        location: 'Namuco, Rosario, Batangas',
        barangay: 'Namuco',
        addressLine: '18 San Jose Road',
        serviceBarangays: [],
        meetingPlaces: [],
        verified: false,
        verificationStatus: 'pending_review',
        averageRating: 0,
        ratingCount: 0,
        availability: DAYS.map((day) => ({ day, startTime: '09:00', endTime: '18:00' })),
        credentials: [],
        profileViewCount: 4,
        paymentGcash: '09175551234',
        paymentMaya: '',
        bookingTermsAcceptedAt: days(-4),
        notificationPreferences: NOTIF_PREFS,
        suspendedUntilMs: null,
        noShowSuspensionCount: 0,
        createdAt: days(-4),
        updatedAt: now,
        demoAccount: false,
        demoSeed: true,
    });
    await db.doc(`students/${demoDefenseConstants_1.DEMO_UID.student}`).set({
        uid: demoDefenseConstants_1.DEMO_UID.student,
        email: demoDefenseConstants_1.DEMO_EMAIL.student,
        firstName: 'Kyle',
        middleName: 'Andrei',
        lastName: 'Mendoza',
        phone: '09180001122',
        address: '27 Luna Street, Quilib, Rosario, Batangas',
        barangay: 'Quilib',
        addressLine: '27 Luna Street',
        grade: 'Grade 10',
        school: 'Rosario National High School',
        gender: 'Male',
        birthdate: '2010-03-18',
        birthYear: 2010,
        requiresParentGuardian: false,
        requiresTeenParentConsent: true,
        parentConsentAcceptedAt: days(-60),
        bio: 'Grade 10 student from Quilib. I want to get stronger in Algebra and Chemistry before exams.',
        avatarUrl: ASSET.male,
        location: 'Quilib, Rosario, Batangas',
        notificationPreferences: NOTIF_PREFS,
        createdAt: days(-68),
        updatedAt: now,
    });
    await db.doc(`studentSettings/${demoDefenseConstants_1.DEMO_UID.student}`).set({
        fontSize: 'default',
        profileVisibility: 'tutors',
        showProgressToTutors: true,
        showOnlineStatus: true,
        showRatings: true,
        theme: 'dark',
        sidebarCollapsed: false,
        updatedAt: now,
    });
    await db.doc(`parentStudentLinks/${demoDefenseConstants_1.DEMO_UID.parent}_${demoDefenseConstants_1.DEMO_UID.student}`).set({
        parentId: demoDefenseConstants_1.DEMO_UID.parent,
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        status: 'confirmed',
        initiatedBy: 'parent',
        relationship: 'mother',
        parentDisplayName: 'Maricel Mendoza',
        parentEmail: demoDefenseConstants_1.DEMO_EMAIL.parent,
        studentDisplayName: 'Kyle Andrei Mendoza',
        studentEmail: demoDefenseConstants_1.DEMO_EMAIL.student,
        createdAt: days(-62),
        confirmedAt: days(-61),
        demoSeed: true,
    });
    const appointments = {
        [demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID]: appointmentBase({
            subject: 'Mathematics',
            mode: 'online',
            scheduledAt: liveStart,
            status: 'confirmed',
            notes: 'Defense demo — live online session. Join anytime from tutor and student laptops.',
            paymentReference: 'TH-GCASH-LIVE01',
            demoJoinAnytime: true,
            createdAt: days(-2),
            paymentSubmittedAt: days(-2),
            termsAcceptedAt: days(-2),
            balancePaidAt: days(-2),
        }),
        'demo-upcoming-home': appointmentBase({
            subject: 'Science',
            mode: 'home',
            scheduledAt: days(5),
            status: 'confirmed',
            durationMinutes: 90,
            sessionFee: 375,
            amountRequiredNow: 75,
            balanceDue: 300,
            paymentStatus: 'balance_due',
            paymentReference: 'TH-GCASH-HOME02',
            meetingPlace: 'student_home',
            notes: 'Review for the quarterly exam. Please prepare the science notebook.',
            createdAt: days(-6),
        }),
        'demo-upcoming-online': appointmentBase({
            subject: 'English',
            mode: 'online',
            scheduledAt: days(3),
            status: 'confirmed',
            paymentReference: 'TH-GCASH-ENG03',
            notes: 'Essay structure and transition words.',
            createdAt: days(-5),
        }),
        'demo-pending-confirm': appointmentBase({
            subject: 'Chemistry',
            mode: 'online',
            scheduledAt: days(2),
            status: 'pending',
            paymentStatus: 'proof_submitted',
            paymentReference: 'TH-GCASH-CHEM04',
            paymentDueAt: days(1),
            notes: 'Waiting for tutor to confirm GCash proof.',
            createdAt: days(-1),
            balancePaidAt: null,
        }),
        'demo-completed-math-1': appointmentBase({
            subject: 'Mathematics',
            mode: 'online',
            scheduledAt: days(-28),
            status: 'completed',
            paymentReference: 'TH-GCASH-MATH1',
            notes: 'Linear equations and word problems.',
            createdAt: days(-30),
        }),
        'demo-completed-math-2': appointmentBase({
            subject: 'Mathematics',
            mode: 'online',
            scheduledAt: days(-21),
            status: 'completed',
            paymentReference: 'TH-GCASH-MATH2',
            notes: 'Factoring polynomials.',
            createdAt: days(-23),
        }),
        'demo-completed-math-3': appointmentBase({
            subject: 'Mathematics',
            mode: 'online',
            scheduledAt: days(-14),
            status: 'completed',
            paymentReference: 'TH-GCASH-MATH3',
            notes: 'Quadratic equations drill.',
            createdAt: days(-16),
        }),
        'demo-completed-english': appointmentBase({
            subject: 'English',
            mode: 'online',
            scheduledAt: days(-10),
            status: 'completed',
            paymentReference: 'TH-GCASH-ENG1',
            notes: 'Reading comprehension practice.',
            createdAt: days(-12),
        }),
        'demo-completed-science-home': appointmentBase({
            subject: 'Science',
            mode: 'home',
            scheduledAt: days(-7),
            status: 'completed',
            durationMinutes: 90,
            sessionFee: 375,
            amountRequiredNow: 75,
            balanceDue: 0,
            paymentStatus: 'paid',
            paymentReference: 'TH-GCASH-SCI1',
            meetingPlace: 'student_home',
            notes: 'Matter and changes of state.',
            createdAt: days(-9),
        }),
        'demo-cancelled': appointmentBase({
            subject: 'Chemistry',
            mode: 'online',
            scheduledAt: days(-4),
            status: 'cancelled',
            paymentStatus: 'refunded',
            paymentReference: 'TH-GCASH-CXL1',
            cancellationReason: 'student_cancelled',
            notes: 'Family emergency — cancelled with notice.',
            createdAt: days(-8),
        }),
    };
    const batch2 = db.batch();
    for (const [id, data] of Object.entries(appointments)) {
        batch2.set(db.doc(`appointments/${id}`), data);
    }
    batch2.set(db.doc(`appointmentSessionLocations/demo-upcoming-home`), {
        meetingPlace: 'student_home',
        sessionBarangay: 'Quilib',
        sessionAddressLine: '27 Luna Street',
        sessionAddress: '27 Luna Street, Quilib, Rosario, Batangas',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        parentId: demoDefenseConstants_1.DEMO_UID.parent,
        updatedAt: now,
    });
    batch2.set(db.doc(`appointmentSessionLocations/demo-completed-science-home`), {
        meetingPlace: 'student_home',
        sessionBarangay: 'Quilib',
        sessionAddressLine: '27 Luna Street',
        sessionAddress: '27 Luna Street, Quilib, Rosario, Batangas',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        parentId: demoDefenseConstants_1.DEMO_UID.parent,
        updatedAt: now,
    });
    await batch2.commit();
    const tutorStudentChat = conversationId(demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.student);
    const tutorParentChat = conversationId(demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.parent);
    await db.doc(`messagingEligibility/${tutorStudentChat}`).set({
        participants: [demoDefenseConstants_1.DEMO_UID.student, demoDefenseConstants_1.DEMO_UID.tutor].sort(),
        participantLow: [demoDefenseConstants_1.DEMO_UID.student, demoDefenseConstants_1.DEMO_UID.tutor].sort()[0],
        participantHigh: [demoDefenseConstants_1.DEMO_UID.student, demoDefenseConstants_1.DEMO_UID.tutor].sort()[1],
        appointmentId: demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID,
        updatedAt: now,
    });
    await db.doc(`messagingEligibility/${tutorParentChat}`).set({
        participants: [demoDefenseConstants_1.DEMO_UID.parent, demoDefenseConstants_1.DEMO_UID.tutor].sort(),
        participantLow: [demoDefenseConstants_1.DEMO_UID.parent, demoDefenseConstants_1.DEMO_UID.tutor].sort()[0],
        participantHigh: [demoDefenseConstants_1.DEMO_UID.parent, demoDefenseConstants_1.DEMO_UID.tutor].sort()[1],
        appointmentId: 'demo-upcoming-home',
        updatedAt: now,
    });
    await db.doc(`tutorReviewEligibility/${demoDefenseConstants_1.DEMO_UID.tutor}_${demoDefenseConstants_1.DEMO_UID.student}`).set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        updatedAt: now,
    });
    await db.doc(`conversations/${tutorStudentChat}`).set({
        participants: [demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.student],
        participantData: {
            [demoDefenseConstants_1.DEMO_UID.tutor]: { name: 'Paolo Hernandez', role: 'tutor' },
            [demoDefenseConstants_1.DEMO_UID.student]: { name: 'Kyle Andrei Mendoza', role: 'student' },
        },
        lastMessage: 'See you in the online session — join from Appointments when you are ready.',
        lastMessageAt: days(-1),
        updatedAt: now,
    });
    await db.doc(`conversations/${tutorParentChat}`).set({
        participants: [demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.parent],
        participantData: {
            [demoDefenseConstants_1.DEMO_UID.tutor]: { name: 'Paolo Hernandez', role: 'tutor' },
            [demoDefenseConstants_1.DEMO_UID.parent]: { name: 'Maricel Mendoza', role: 'parent' },
        },
        lastMessage: 'Thank you, Ma’am. Kyle is doing well in Algebra.',
        lastMessageAt: days(-2),
        updatedAt: now,
    });
    const studentMessages = [
        { id: 'm1', senderId: demoDefenseConstants_1.DEMO_UID.parent, text: 'Good evening Sir Paolo. Kyle is ready for math this week.', at: days(-12) },
        { id: 'm2', senderId: demoDefenseConstants_1.DEMO_UID.tutor, text: 'Noted po. We will continue quadratic equations and then a short quiz.', at: days(-12) },
        { id: 'm3', senderId: demoDefenseConstants_1.DEMO_UID.student, text: 'Sir, I already finished the worksheet. I got stuck on number 7.', at: days(-11) },
        { id: 'm4', senderId: demoDefenseConstants_1.DEMO_UID.tutor, text: 'Bring that item tomorrow. We will solve it together on the whiteboard.', at: days(-11) },
        { id: 'm5', senderId: demoDefenseConstants_1.DEMO_UID.student, text: 'Thank you Sir. See you in the online session.', at: days(-1) },
        {
            id: 'm6',
            senderId: demoDefenseConstants_1.DEMO_UID.tutor,
            text: 'See you in the online session — join from Appointments when you are ready.',
            at: days(-1),
        },
    ];
    const parentMessages = [
        { id: 'm1', senderId: demoDefenseConstants_1.DEMO_UID.parent, text: 'Sir, Kyle will be at home this Saturday for Science.', at: days(-6) },
        { id: 'm2', senderId: demoDefenseConstants_1.DEMO_UID.tutor, text: 'Yes Ma’am. I will arrive in Quilib after 3 PM. Deposit is already confirmed.', at: days(-6) },
        { id: 'm3', senderId: demoDefenseConstants_1.DEMO_UID.parent, text: 'Thank you, Ma’am. Kyle is doing well in Algebra.', at: days(-2) },
    ];
    for (const message of studentMessages) {
        await db.doc(`conversations/${tutorStudentChat}/messages/${message.id}`).set({
            senderId: message.senderId,
            text: message.text,
            createdAt: message.at,
            readBy: [demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.student],
        });
    }
    for (const message of parentMessages) {
        await db.doc(`conversations/${tutorParentChat}/messages/${message.id}`).set({
            senderId: message.senderId,
            text: message.text,
            createdAt: message.at,
            readBy: [demoDefenseConstants_1.DEMO_UID.tutor, demoDefenseConstants_1.DEMO_UID.parent],
        });
    }
    await db.doc('assignments/demo-assign-graded').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        title: 'Algebra worksheet — linear equations',
        description: 'Solve all items. Show complete solutions for word problems 8–10.',
        subject: 'Mathematics',
        dueDate: days(-20),
        status: 'graded',
        points: 100,
        materialFileUrl: null,
        materialFileName: null,
        submissionFileUrl: ASSET.diploma,
        submissionFileName: 'kyle-algebra-worksheet.pdf',
        submissionNotes: 'Sir, I tried all items. Number 9 was hard.',
        submittedAt: days(-21),
        score: 92,
        maxScore: 100,
        grade: '92/100',
        feedback: 'Excellent work. Recheck the units on item 9, then this is exam-ready.',
        gradedAt: days(-20),
        returnedAt: null,
        createdAt: days(-25),
        updatedAt: days(-20),
        demoSeed: true,
    });
    await db.doc('assignments/demo-assign-submitted').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        title: 'Science: states of matter recap',
        description: 'Short written recap plus 5 examples from home.',
        subject: 'Science',
        dueDate: days(-1),
        status: 'submitted',
        points: 50,
        materialFileUrl: null,
        materialFileName: null,
        submissionFileUrl: ASSET.diploma,
        submissionFileName: 'kyle-science-recap.pdf',
        submissionNotes: 'I used ice, kettle steam, and cooking oil as examples.',
        submittedAt: days(-1),
        score: null,
        maxScore: null,
        grade: null,
        feedback: null,
        gradedAt: null,
        returnedAt: null,
        createdAt: days(-8),
        updatedAt: days(-1),
        demoSeed: true,
    });
    await db.doc('assignments/demo-assign-open').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        title: 'English: opinion essay outline',
        description: 'Write a 3-paragraph outline on a local Rosario issue you care about.',
        subject: 'English',
        dueDate: days(4),
        status: 'assigned',
        points: 40,
        materialFileUrl: null,
        materialFileName: null,
        submissionFileUrl: null,
        submissionFileName: null,
        submissionNotes: null,
        submittedAt: null,
        score: null,
        maxScore: null,
        grade: null,
        feedback: null,
        gradedAt: null,
        returnedAt: null,
        createdAt: days(-3),
        updatedAt: days(-3),
        demoSeed: true,
    });
    await db.doc('assignments/demo-assign-returned').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        title: 'Chemistry: balancing equations',
        description: 'Balance the 8 equations. Box the final coefficients.',
        subject: 'Chemistry',
        dueDate: days(-12),
        status: 'returned',
        points: 80,
        materialFileUrl: null,
        materialFileName: null,
        submissionFileUrl: ASSET.diploma,
        submissionFileName: 'kyle-balancing.pdf',
        submissionNotes: 'Resubmitted after your notes.',
        submittedAt: days(-13),
        score: 70,
        maxScore: 80,
        grade: '70/80',
        feedback: 'Much better. Keep the atoms on both sides equal before boxing the answer.',
        gradedAt: days(-12),
        returnedAt: days(-12),
        createdAt: days(-18),
        updatedAt: days(-12),
        demoSeed: true,
    });
    const ratings = [
        { id: 'demo-completed-math-1', rating: 5, comment: 'Sir Paolo explains slowly and I finally got word problems.', at: days(-27) },
        { id: 'demo-completed-math-2', rating: 5, comment: 'Clear examples. The practice set helped a lot.', at: days(-20) },
        { id: 'demo-completed-math-3', rating: 4, comment: 'Good session. I still need more quadratic practice.', at: days(-13) },
        { id: 'demo-completed-english', rating: 5, comment: 'The reading strategies were easy to follow.', at: days(-9) },
        { id: 'demo-completed-science-home', rating: 5, comment: 'Home session was organized and Kyle stayed focused.', at: days(-6), role: 'parent', rater: demoDefenseConstants_1.DEMO_UID.parent, name: 'Maricel Mendoza' },
    ];
    for (const item of ratings) {
        const raterId = 'rater' in item ? item.rater : demoDefenseConstants_1.DEMO_UID.student;
        const raterName = 'name' in item ? item.name : 'Kyle Andrei Mendoza';
        const raterRole = 'role' in item ? item.role : 'student';
        await db.doc(`ratings/${item.id}_${raterId}`).set({
            appointmentId: item.id,
            tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
            tutorName: 'Paolo Hernandez',
            raterId,
            raterName,
            raterRole,
            rating: item.rating,
            comment: item.comment,
            createdAt: item.at,
        });
    }
    await db.doc(`tutorProfileReviews/${demoDefenseConstants_1.DEMO_UID.tutor}_${demoDefenseConstants_1.DEMO_UID.student}`).set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        studentId: demoDefenseConstants_1.DEMO_UID.student,
        studentName: 'Kyle Andrei Mendoza',
        studentGrade: 'Grade 10',
        showStudentIdentity: true,
        rating: 5,
        comment: 'Very patient and always prepared. Math feels less scary now.',
        createdAt: days(-13),
        updatedAt: days(-13),
    });
    await db.doc('verificationApplications/demo-tutor-approved').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutor,
        tutorName: 'Paolo Hernandez',
        email: demoDefenseConstants_1.DEMO_EMAIL.tutor,
        legalName: 'Paolo Reyes Hernandez',
        phone: '09171234567',
        address: '142 Mabini Street, Namunga, Rosario, Batangas',
        education: 'Bachelor of Secondary Education — Mathematics, Batangas State University',
        experienceYears: 5,
        teachingStatement: 'I want Rosario students to see math as a skill they can practice, not a subject to fear.',
        idType: 'national_id',
        documents: {
            idFrontUrl: ASSET.idFront,
            idBackUrl: ASSET.idBack,
            diplomaUrl: ASSET.diploma,
            certificateUrls: [ASSET.diploma],
            resumeUrl: null,
        },
        paymentScreenshotUrl: ASSET.gcash,
        paymentAmount: 399,
        termsAcceptedAt: days(-76),
        status: 'approved',
        rejectionReason: null,
        reviewedBy: demoDefenseConstants_1.DEMO_UID.admin,
        submittedAt: days(-76),
        reviewedAt: days(-74),
        credentialId: 'TH-VER-0100',
        demoSeed: true,
    });
    await db.doc('verificationApplications/demo-tutor-pending').set({
        tutorId: demoDefenseConstants_1.DEMO_UID.tutorPending,
        tutorName: 'Miguel Catilo',
        email: demoDefenseConstants_1.DEMO_EMAIL.tutorPending,
        legalName: 'Miguel Santos Catilo',
        phone: '09175551234',
        address: '18 San Jose Road, Namuco, Rosario, Batangas',
        education: 'Bachelor of Arts in English, University of Batangas',
        experienceYears: 2,
        teachingStatement: 'I help students write clearly and read with confidence for school and senior high.',
        idType: 'national_id',
        documents: {
            idFrontUrl: ASSET.idFront,
            idBackUrl: ASSET.idBack,
            diplomaUrl: ASSET.diploma,
            certificateUrls: [],
            resumeUrl: null,
        },
        paymentScreenshotUrl: ASSET.gcash,
        paymentAmount: 399,
        termsAcceptedAt: days(-2),
        status: 'pending_review',
        rejectionReason: null,
        reviewedBy: null,
        submittedAt: days(-2),
        reviewedAt: null,
        credentialId: null,
        demoSeed: true,
    });
    await db.doc('parentVerificationApplications/demo-parent-approved').set({
        parentId: demoDefenseConstants_1.DEMO_UID.parent,
        parentName: 'Maricel Mendoza',
        email: demoDefenseConstants_1.DEMO_EMAIL.parent,
        legalName: 'Maricel Cruz Mendoza',
        phone: '09184445566',
        address: '27 Luna Street, Quilib, Rosario, Batangas',
        idType: 'national_id',
        documents: {
            idFrontUrl: ASSET.idFront,
            idBackUrl: ASSET.idBack,
        },
        status: 'approved',
        rejectionReason: null,
        reviewedBy: demoDefenseConstants_1.DEMO_UID.admin,
        submittedAt: days(-64),
        reviewedAt: days(-63),
        demoSeed: true,
    });
    await db.doc('parentVerificationApplications/demo-parent-pending').set({
        parentId: demoDefenseConstants_1.DEMO_UID.parentPending,
        parentName: 'Rosa Villanueva',
        email: demoDefenseConstants_1.DEMO_EMAIL.parentPending,
        legalName: 'Rosa Dimaculangan Villanueva',
        phone: '09183334455',
        address: '9 Mabini Extension, Namuco, Rosario, Batangas',
        idType: 'national_id',
        documents: {
            idFrontUrl: ASSET.idFront,
            idBackUrl: ASSET.idBack,
        },
        status: 'pending_review',
        rejectionReason: null,
        reviewedBy: null,
        submittedAt: days(-1),
        reviewedAt: null,
        demoSeed: true,
    });
    await db.doc('userReports/demo-report-pending').set({
        reporterId: demoDefenseConstants_1.DEMO_UID.parentPending,
        reporterName: 'Rosa Villanueva',
        reporterRole: 'parent',
        reportedUserId: demoDefenseConstants_1.DEMO_UID.tutorPending,
        reportedUserName: 'Miguel Catilo',
        reportedUserRole: 'tutor',
        category: 'false_credentials',
        description: 'Please review this tutor application. I want to confirm the diploma and ID match before my child books.',
        status: 'pending',
        contextType: 'profile',
        createdAt: days(-1),
        updatedAt: days(-1),
        demoSeed: true,
    });
    await db.doc('userReports/demo-support-ticket').set({
        reporterId: demoDefenseConstants_1.DEMO_UID.student,
        reporterName: 'Kyle Andrei Mendoza',
        reporterRole: 'student',
        reportedUserId: '_platform',
        reportedUserName: 'TutorHire Support',
        reportedUserRole: 'admin',
        category: 'platform_issue',
        description: 'The video join button on my last completed session is gone, which is expected — just confirming how Join works for live sessions.',
        status: 'pending',
        contextType: 'support',
        createdAt: days(-1),
        updatedAt: days(-1),
        demoSeed: true,
    });
    await db.doc(`platformAnnouncements/${demoDefenseConstants_1.DEMO_ANNOUNCEMENT_ID}`).set({
        title: 'Welcome to TutorHire',
        body: 'Book verified tutors in Rosario, send GCash proof, join online sessions, and track assignments from your dashboard.',
        audience: 'all',
        createdAt: now,
        createdBy: demoDefenseConstants_1.DEMO_UID.admin,
        createdByName: 'Lia Ramos',
        demoSeed: true,
    });
    await db.doc('adminAuditEvents/demo-audit-tutor-verify').set({
        action: 'tutor_verification_approved',
        actionLabel: 'Approved tutor verification',
        actionCategory: 'tutor',
        severity: 'medium',
        target: 'Paolo Hernandez',
        detail: 'Issued credential TH-VER-0100 after document review.',
        referenceId: 'demo-tutor-approved',
        adminId: demoDefenseConstants_1.DEMO_UID.admin,
        occurredAt: days(-74),
        demoSeed: true,
    });
    await db.doc('adminAuditEvents/demo-audit-parent-verify').set({
        action: 'parent_verification_approved',
        actionLabel: 'Approved parent verification',
        actionCategory: 'parent',
        severity: 'low',
        target: 'Maricel Mendoza',
        detail: 'Parent ID verified and child link confirmed.',
        referenceId: 'demo-parent-approved',
        adminId: demoDefenseConstants_1.DEMO_UID.admin,
        occurredAt: days(-63),
        demoSeed: true,
    });
    const notifications = [
        {
            id: 'demo-notif-student-live',
            userId: demoDefenseConstants_1.DEMO_UID.student,
            type: 'session_reminder',
            title: 'Upcoming online session',
            body: 'Mathematics with Paolo Hernandez is ready to join.',
            link: `/session/${demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID}?from=${encodeURIComponent('/student/appointments')}`,
        },
        {
            id: 'demo-notif-tutor-live',
            userId: demoDefenseConstants_1.DEMO_UID.tutor,
            type: 'session_reminder',
            title: 'Upcoming online session',
            body: 'Mathematics with Kyle Andrei Mendoza is ready to join.',
            link: `/session/${demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID}?from=${encodeURIComponent('/tutor/appointments')}`,
        },
        {
            id: 'demo-notif-parent-pay',
            userId: demoDefenseConstants_1.DEMO_UID.parent,
            type: 'booking_confirmed',
            title: 'Booking confirmed',
            body: 'Science home session with Paolo Hernandez is confirmed. Balance is due at the door.',
            link: '/parent/appointments',
        },
        {
            id: 'demo-notif-admin-verify',
            userId: demoDefenseConstants_1.DEMO_UID.admin,
            type: 'system',
            title: 'Verification in review',
            body: 'Miguel Catilo submitted a tutor verification application.',
            link: '/admin/verification',
        },
        {
            id: 'demo-notif-student-grade',
            userId: demoDefenseConstants_1.DEMO_UID.student,
            type: 'assignment_graded',
            title: 'Assignment graded',
            body: 'Algebra worksheet — linear equations scored 92/100.',
            link: '/student/assignments',
        },
    ];
    for (const item of notifications) {
        await db.doc(`notifications/${item.id}`).set({
            ...item,
            read: false,
            createdAt: now,
            demoSeed: true,
        });
    }
    return {
        uids: demoDefenseConstants_1.DEMO_UID,
        emails: demoDefenseConstants_1.DEMO_EMAIL,
        password: exports.DEMO_PASSWORD,
        liveAppointmentId: demoDefenseConstants_1.DEMO_LIVE_APPOINTMENT_ID,
    };
}
//# sourceMappingURL=seedDemoAccounts.js.map