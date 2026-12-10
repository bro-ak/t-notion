# Growth Media Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/pages/{pageId}`, and `/users/{userId}/tasks/{taskId}` is readable and writable exclusively by the authenticated, email-verified owner (`request.auth.uid == userId`).
2. **Identity Integrity**: `uid` (on `/users/{userId}`) and `ownerId` (on pages/tasks) must equal `request.auth.uid` on create and remain immutable on update.
3. **Referential Integrity**: A task created under `/users/{userId}/tasks/{taskId}` must reference an existing (or atomically batch-created) `pageId` belonging to the same user (`existsAfter(/databases/$(database)/documents/users/$(userId)/pages/$(incoming().pageId))`).
4. **Temporal Integrity**: `createdAt` must equal `request.time` on create and stay immutable on update; `updatedAt` must equal `request.time` on create and update.
5. **Path & Value Boundaries**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings have explicit `.size()` caps, `blocks` is capped at `<= 100` items, and `tags` is capped at `<= 10` items.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/u1`
2. Unverified email (`email_verified: false`) writing to `/users/u1/pages/p1`
3. Cross-user read/list on `/users/otherUser/tasks`
4. Cross-user write attempting to create `/users/u1/tasks/t1` with `ownerId: "u2"`
5. Shadow field injection (`isAdmin: true` or `role: "admin"`) in `/users/u1`
6. Path ID poisoning (`/users/u1/pages/` with 300-character invalid ID)
7. String exhaustion (`title` > 240 chars or `notes` > 4000 chars)
8. Array exhaustion (`tags` > 10 items or `blocks` > 100 items)
9. Orphaned task creation referencing a non-existent `pageId`
10. Client-forged `createdAt` or `updatedAt` timestamp != `request.time`
11. Mutating immutable `ownerId` or `createdAt` during an update
12. Invalid enum status (`status: "bypassed"`) or priority (`priority: "critical"`)
