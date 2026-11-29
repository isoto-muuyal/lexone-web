import { buildSocialParams, isSocialCancel } from './socialAuth';

// babel-jest hoists jest.mock above the import, so firebase is never initialised.
jest.mock('../components/firebase', () => ({}));

describe('buildSocialParams', () => {
    it('sends the Google id_token and never a facebook login_type', () => {
        const params = buildSocialParams(
            { loginType: 'google', loginId: 'sub-1', idToken: 'tok', email: 'a@b.c', name: 'Ana' },
            'device-1',
            { location: 'CDMX', skipped: undefined },
        );
        expect(params.get('login_type')).toBe('google');
        expect(params.get('id_token')).toBe('tok');
        expect(params.get('login_id')).toBe('sub-1');
        expect(params.get('device_platform')).toBe('web');
        expect(params.get('location')).toBe('CDMX');
        expect(params.has('skipped')).toBe(false);
    });
});

describe('isSocialCancel', () => {
    it('recognises popup cancellation', () => {
        expect(isSocialCancel({ code: 'auth/popup-closed-by-user' })).toBe(true);
        expect(isSocialCancel({ code: 'auth/network-request-failed' })).toBe(false);
        expect(isSocialCancel(null)).toBe(false);
    });
});
