# Firebase API Key Error Fix Guide

# Firebase Configuration Error Fix Guide

## Current Status
- ✅ Email/Password authentication is enabled
- ✅ Android app is configured
- ⚠️ Need to verify Web app configuration

## Fix Steps

### Step 1: Register Web App in Firebase (IMPORTANT)

Since you're using Expo (which runs on web technologies), you need a **Web app** registered:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project **"smart-expense-tracker-df64d"**
3. Click the **gear icon** (⚙️) → **Project settings**
4. Scroll to **"Your apps"** section
5. Click the **Web icon** `</>` (if you don't see a web app already)
6. Register app:
   - App nickname: "Smart Expense Tracker Web"
   - Check "Also set up Firebase Hosting" (optional)
   - Click **"Register app"**
7. **Copy the firebaseConfig object** that appears
8. Click **"Continue to console"**

### Step 2: Update firebaseConfig.ts

After registering the web app, you'll get a config like this:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "smart-expense-tracker-df64d.firebaseapp.com",
  projectId: "smart-expense-tracker-df64d",
  storageBucket: "smart-expense-tracker-df64d.firebasestorage.app",
  messagingSenderId: "572020355050",
  appId: "YOUR_WEB_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

**Important:** The `appId` for web will be different from your Android app ID.

### Step 3: If Web App Already Exists

If you already have a web app registered:

1. Go to Project Settings → Your apps
2. Find your **Web app** (not Android)
3. Click **Config** under "Firebase SDK snippet"
4. Copy the entire config object
5. Replace the config in `firebaseConfig.ts`

### Current Config Issues

Your current `firebaseConfig.ts` uses:
- `appId: "1:572020355050:android:d0797fcf053e7ef7214c93"` ← This is an **Android** app ID

For React Native/Expo, you typically need a **Web** app ID that looks like:
- `appId: "1:572020355050:web:XXXXXXXXXX"` ← Notice "web" instead of "android"

### Solution 1: Verify and Update Firebase API Key

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: "smart-expense-tracker-b11f6"
3. **Go to Project Settings** (gear icon) → **General** tab
4. **Scroll to "Your apps"** section
5. **Find your Web app** and click the config icon
6. **Copy the EXACT configuration** (especially the `apiKey`)
7. **Replace the apiKey in `firebaseConfig.ts`**

### Solution 2: Check API Key Restrictions in Google Cloud

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Select your project**: "smart-expense-tracker-b11f6"
3. **Navigate to**: APIs & Services → Credentials
4. **Find your API key** (starts with "AIzaSy...")
5. **Click Edit** (pencil icon)
6. **Check "Application restrictions"**:
   - Should be set to "None" OR
   - If "HTTP referrers" is selected, add: `localhost:*` and `192.168.*.*:*`
7. **Check "API restrictions"**:
   - Should be "Don't restrict key" OR
   - Ensure these APIs are enabled:
     - Identity Toolkit API
     - Firebase Authentication API
     - Cloud Firestore API
8. **Save changes** and wait 5 minutes for propagation

### Solution 3: Enable Required Firebase Services

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: "smart-expense-tracker-b11f6"
3. **Go to Authentication** → **Sign-in method** tab
4. **Enable "Email/Password"** provider:
   - Click on "Email/Password"
   - Toggle "Enable" to ON
   - Click "Save"
5. **Go to Firestore Database** (left sidebar)
6. **If not created, click "Create database"**:
   - Choose "Start in test mode" (for development)
   - Select a location (asia-southeast1 recommended)
   - Click "Enable"

### IMPORTANT: Verify Your Firebase Project ID

Your config should match your actual Firebase project. To verify:
1. Go to Firebase Console → Project Settings
2. Check that "Project ID" is: **smart-expense-tracker-b11f6**
3. If different, update `projectId` in `firebaseConfig.ts` to match

The error `auth/configuration-not-found` means Firebase can't find the auth configuration for your project ID.

### Solution 4: Regenerate API Key

If the above doesn't work:
1. **Go to Google Cloud Console** → Credentials
2. **Create a new API key**
3. **Copy the new key**
4. **Update `firebaseConfig.ts`** with the new key
5. **Update Firebase Console** with the new key if needed

### Solution 5: Check for Typos/Formatting

Open `firebaseConfig.ts` and ensure:
- No extra spaces in the API key
- No line breaks in the API key string
- Quotes are properly closed
- No special characters accidentally added

## InternalBytecode.js Error

This is a **non-critical Metro bundler issue** related to error symbolication. It doesn't affect app functionality, just makes stack traces harder to read.

**To fix (optional)**:
```bash
# Clear all caches
npx expo start --clear
rm -rf node_modules
npm install
```

## Quick Test After Fix

After updating the API key, test with:
```bash
npx expo start --clear
```

Then try logging in with a test account.
