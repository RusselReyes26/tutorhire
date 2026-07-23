# TutorHire

**Learn Today, Lead Tomorrow**

TutorHire is a capstone web application that connects students and parents with verified tutors in **Rosario, Batangas**. The platform supports tutor discovery, appointment booking with GCash payments, video and home sessions, assignments, messaging, progress tracking, and full admin oversight.

**Live site:** [tutorhire-98057.web.app](https://tutorhire-98057.web.app) (Firebase Hosting)

---

## Team

| Name | Role |
|------|------|
| **Rymar Jardin** | Developer |
| **Arsel Inandan** | Developer |
| **Gabriel Lontoc** | Developer |

Rosario, Batangas · BSIT Capstone Project · © 2026 TutorHire

---

## Features

### Students
- Dashboard with upcoming sessions and quick actions
- Find tutors by subject, rate, and barangay
- Book online or home sessions with GCash deposit flow
- Video sessions, assignments, progress tracking, and messaging
- Student eligibility setup and no-show policy enforcement

### Parents
- Link and manage children
- View appointments, billing, and child progress
- Parent identity verification (GCash + ID)
- Book on behalf of linked students

### Tutors
- Public profile with subjects, rates, and service area (Rosario barangays)
- Credential upload and paid verification workflow
- Appointment management, earnings, session history
- Assignments, student list, and messaging

### Admin
- User management (ban, suspend, role oversight)
- Tutor verification review
- Reports, announcements, revenue analytics, audit log
- Booking refund review and platform announcements

### Platform
- Role-based dashboards (student, parent, tutor, admin)
- Firebase Authentication + Cloud Firestore
- Cloudinary file uploads (profiles, credentials, payment proofs, assignments)
- Published legal policies (terms, privacy, booking, session safety, reviews, and more)
- Cloud Functions for notifications, appointment automation, and account cleanup

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, React Router |
| Styling | Tailwind CSS 4, custom CSS per role shell |
| Backend | Firebase (Auth, Firestore, Hosting, Cloud Functions) |
| Media | Cloudinary (unsigned upload preset) |
| Charts | Chart.js (admin analytics) |

---

## Prerequisites

- **Node.js** 20+ and npm
- **Firebase CLI** (`npm install -g firebase-tools` or use the project devDependency)
- A **Firebase project** with Authentication (Email/Password) and Firestore enabled
- A **Cloudinary** account (free tier is sufficient for capstone demos)

---

## Local Setup

### 1. Clone and install

```bash
git clone <repository-url>
cd tutorhire
npm install
cd functions && npm install && cd ..
```

### 2. Environment variables

Copy the example file and fill in your Firebase and Cloudinary values:

```bash
cp .env.example .env
```

Required in `.env`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

VITE_CLOUDINARY_CLOUD_NAME=...
VITE_CLOUDINARY_UPLOAD_PRESET=...
```

Optional:

```env
VITE_VERIFICATION_GCASH_NUMBER=09XX_XXX_XXXX
```

**Cloudinary setup (one time):**
1. Create a free account at [cloudinary.com](https://cloudinary.com/users/register_free)
2. Copy **Cloud name** from the dashboard
3. Settings → Upload → Add upload preset → **Signing mode: Unsigned**
4. Paste both values into `.env`

### 3. Firebase project link

```bash
npx firebase login
npx firebase use <your-project-id>
```

Ensure `src/services/firebase.ts` reads from the `VITE_FIREBASE_*` variables (default Vite setup).

### 4. Run locally

```bash
npm run dev
```

Open the URL shown in the terminal (typically `http://localhost:5173`).

### 5. Create an admin account

Register a normal account, then in the Firebase Console set `users/{uid}.role` to `admin` in Firestore. Only admins can access `/admin`.

---

## Deploy

Build and deploy the SPA to Firebase Hosting:

```bash
npm run firebase:deploy:hosting
```

Deploy Firestore security rules (required after rule changes):

```bash
npm run firebase:deploy:rules
```

Deploy Firestore indexes:

```bash
npm run firebase:deploy:indexes
```

Deploy Cloud Functions (notifications, automation, admin tools):

```bash
cd functions
npm run build
cd ..
npx firebase deploy --only functions
```

Deploy everything Firestore-related:

```bash
npm run firebase:deploy:firestore
```

---

## Project Structure

```
tutorhire/
├── src/                 # React application
│   ├── components/      # Shared UI and role-specific widgets
│   ├── constants/       # Policies, booking rules, location data
│   ├── layouts/         # Student, parent, tutor, admin shells
│   ├── pages/           # Route pages (landing, dashboards, legal)
│   ├── services/        # Firebase / Cloudinary API layer
│   └── types/           # TypeScript models
├── functions/           # Firebase Cloud Functions
├── public/              # Static assets
├── firestore.rules      # Firestore security rules
├── firestore.indexes.json
└── firebase.json        # Firebase project config
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check and production build |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
| `npm run firebase:deploy:hosting` | Build + deploy to Firebase Hosting |
| `npm run firebase:deploy:rules` | Deploy Firestore rules only |

---

## Notes for Reviewers

- **Service area** is limited to Rosario, Batangas barangays (see `src/constants/rosarioLocation.ts`).
- **Payments** use manual GCash proof upload — there is no payment gateway integration.
- **Landing page stats** describe platform capabilities honestly; they are not live user counts.
- 

---

## License

Academic capstone project. All rights reserved © 2026 TutorHire.
