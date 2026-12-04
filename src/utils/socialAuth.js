import firebase from '../components/firebase';

/**
 * Google sign-in for the web app. Only Google (and email/phone) is supported on web;
 * Facebook was removed and is rejected by the backend.
 *
 * The backend verifies `id_token` (Google ID token, audience = Firebase web OAuth client)
 * and takes `login_id`/`email` from it, never from the request body.
 * See ../../../SocialSignInHardening.md
 */

const CANCEL_CODES = new Set([
    'auth/popup-closed-by-user',
    'auth/cancelled-popup-request',
    'auth/user-cancelled',
]);

export function isSocialCancel(error) {
    return Boolean(error && CANCEL_CODES.has(error.code));
}

/**
 * Opens the Google popup. Resolves to
 * `{ loginType: 'google', loginId, idToken, email, name, photoURL }`.
 * Rejects when Google returns no ID token (the backend would reject the request anyway).
 */
export async function signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope('email');
    const result = await firebase.auth().signInWithPopup(provider);
    const credential = result.credential;
    const idToken = credential && credential.idToken;
    if (!idToken) {
        throw new Error('Google sign-in returned no ID token');
    }
    const profile = (result.user && result.user.providerData
        .find((item) => item && item.providerId === 'google.com')) || {};
    // Firebase session is not used by the app; the backend issues its own JWT.
    firebase.auth().signOut().catch((error) => console.warn('firebase signOut failed', error));
    return {
        loginType: 'google',
        loginId: profile.uid || '',
        idToken,
        email: profile.email || '',
        name: profile.displayName || '',
        photoURL: profile.photoURL || '',
    };
}

/** Builds the x-www-form-urlencoded body for the socialsignin endpoints. */
export function buildSocialParams(identity, deviceToken, extra = {}) {
    const params = new URLSearchParams();
    params.append('name', identity.name);
    params.append('email', identity.email);
    params.append('login_id', identity.loginId);
    params.append('login_type', identity.loginType);
    params.append('id_token', identity.idToken);
    params.append('device_token', String(deviceToken));
    params.append('device_mode', '0');
    params.append('device_platform', 'web');
    params.append('language_type', localStorage.getItem('lang') || 'en');
    Object.keys(extra).forEach((key) => {
        if (extra[key] !== undefined && extra[key] !== null) {
            params.append(key, extra[key]);
        }
    });
    return params;
}

/** Downloads the provider photo as a File for profile upload. Resolves to null on failure. */
export async function fetchProfilePhoto(url) {
    if (!url) {
        return null;
    }
    try {
        const response = await fetch(url);
        if (!response.ok) {
            return null;
        }
        const blob = await response.blob();
        return new File([blob], 'imageName.jpg', { type: blob.type || 'image/jpeg' });
    } catch (error) {
        console.warn('profile photo download failed', error);
        return null;
    }
}

/** Device token used by the web socialsignin requests (FCM token when available). */
export function webDeviceToken() {
    return localStorage.getItem('device_token')
        || localStorage.getItem('ip_address')
        || `web-${Date.now()}`;
}

const SOCIAL_PATHS = {
    user: '/web/api/v1/user/socialsignin',
    tasker: '/web/api/v1/tasker/socialsignin',
};

// Uses fetch (not axios) so the global Authorization header is not sent to the media server,
// matching the previous behaviour that deleted it before this call.
async function uploadUserPhoto(session, file) {
    if (!file) {
        return session;
    }
    const formData = new FormData();
    formData.append('image', file);
    formData.append('user_id', session.user_id);
    try {
        const response = await fetch(`${process.env.REACT_APP_MEDIA_URL}/api/v1/user/profileupload`, {
            method: 'POST',
            body: formData,
        });
        const data = await response.json();
        if (data && data.status_code === 200) {
            return { ...session, user_image: data.image };
        }
    } catch (error) {
        console.warn('profile photo upload failed', error);
    }
    return session;
}

/**
 * Full Google sign-in: popup, backend socialsignin, session persistence.
 * `role` is 'user' or 'tasker'. Resolves to `{ ok: true, session }` or `{ ok: false, message, error_code }`.
 * Rejects on popup errors (check `isSocialCancel`).
 */
export async function googleSocialSignin(axios, role, extra = {}) {
    const identity = await signInWithGoogle();
    const params = buildSocialParams(identity, webDeviceToken(), extra);
    const response = await axios.post(`${process.env.REACT_APP_BASE_URL}${SOCIAL_PATHS[role]}`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const data = response.data || {};
    if (data.status_code !== 200) {
        return { ok: false, message: data.message || '', error_code: data.error_code, cedula: data.cedula };
    }
    let session = data;
    if (role === 'user' && !data.user_image) {
        session = await uploadUserPhoto(data, await fetchProfilePhoto(identity.photoURL));
    }
    localStorage.setItem('user', JSON.stringify(session));
    localStorage.setItem('access_token', session.access_token);
    axios.defaults.headers.common['Authorization'] = session.access_token;
    return { ok: true, session };
}
