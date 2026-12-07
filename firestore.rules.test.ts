/**
 * Security Rule Verification Suite Specification (Phase 0 / Phase 5)
 * Validates all 12 Dirty Dozen payloads against firestore.rules invariants.
 * Designed for execution against the Firebase Local Emulator (@firebase/rules-unit-testing).
 */

export const dirtyDozenSecurityCases = [
  {
    name: '01. Cross-tenant favorite read must be denied',
    operation: 'get',
    path: '/users/userB/favorites/fav1',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Cross-tenant favorite create must be denied',
    operation: 'create',
    path: '/users/userB/favorites/fav1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'fav1', userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. UID spoofing inside own favorite payload must be denied',
    operation: 'create',
    path: '/users/userA/favorites/fav1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'fav1', userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Shadow field injection on profile must be denied',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { uid: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Forged client timestamp on collection create must be denied',
    operation: 'create',
    path: '/users/userA/collections/col1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'col1', userId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Unverified email write must be denied',
    operation: 'create',
    path: '/users/userA/favorites/fav1',
    auth: { uid: 'userA', email_verified: false },
    payload: { id: 'fav1', userId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Orphan collection item without parent collection must be denied',
    operation: 'create',
    path: '/users/userA/collections/missing_col/items/item1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'item1', userId: 'userA', collectionId: 'missing_col' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Immutable ownership mutation on collection update must be denied',
    operation: 'update',
    path: '/users/userA/collections/col1',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Oversized title string (>240 chars) must be denied',
    operation: 'create',
    path: '/users/userA/favorites/fav1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'fav1', userId: 'userA', title: 'x'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Invalid path ID poisoning must be denied',
    operation: 'create',
    path: '/users/userA/favorites/bad..id',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'bad..id', userId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Non-admin report status escalation must be denied',
    operation: 'create',
    path: '/reports/rep1',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'rep1', reporterId: 'userA', status: 'removed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unscoped reports list query by non-admin must be denied',
    operation: 'list',
    path: '/reports',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
