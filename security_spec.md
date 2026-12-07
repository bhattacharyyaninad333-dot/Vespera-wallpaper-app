# Vespera Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`favorites`, `collections`, `collections/{collectionId}/items`, `history`) belongs strictly to the authenticated verified user matching `userId == request.auth.uid`.
2. A `CollectionItem` under `/users/{userId}/collections/{collectionId}/items/{itemId}` cannot exist without a valid parent `UserCollection` document at `/users/{userId}/collections/{collectionId}`.
3. Client-submitted writes cannot forge `createdAt` or `updatedAt` timestamps; all timestamps must equal `request.time`.
4. Immutable ownership fields (`uid`, `userId`, `collectionId`, `reporterId`, `createdAt`) cannot be modified after creation.
5. `ContentReport` documents can only be created with `status == 'pending'` by a verified signed-in user matching `reporterId == request.auth.uid`, and only an authenticated, email-verified administrator can update report status or list all reports.
6. All document IDs (`userId`, `favoriteId`, `collectionId`, `itemId`, `historyId`, `reportId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Favorite Read**: User A attempts `get(/users/userB/favorites/fav1)` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Favorite Create**: User A attempts `set(/users/userB/favorites/fav1, { userId: "userB", ... })` -> `PERMISSION_DENIED`.
3. **UID Spoofing in Payload**: User A writes `/users/userA/favorites/fav1` with `userId: "userB"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: User A creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: User A creates a collection with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
6. **Unverified Email Write**: User with `email_verified: false` attempts to create a favorite or report -> `PERMISSION_DENIED`.
7. **Orphan Collection Item**: User A creates `/users/userA/collections/nonexistent/items/item1` without parent collection -> `PERMISSION_DENIED`.
8. **Immutable Ownership Mutation**: User A updates `/users/userA/collections/col1` trying to change `userId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Oversized Title / Resource Poisoning**: User A writes a favorite with a 10KB `title` string (> 240 chars) -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: User A writes `/users/userA/favorites/bad..slash` or 200-char ID -> `PERMISSION_DENIED`.
11. **Report Status Escalation**: Non-admin user creates a report with `status: "removed"` or updates an existing report's status -> `PERMISSION_DENIED`.
12. **Unfiltered Reports List Scraping**: Non-admin user runs `list(/reports)` without `reporterId == request.auth.uid` constraint -> `PERMISSION_DENIED`.
