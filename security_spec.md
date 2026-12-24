# CleanCity Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A citizen can only read or update their own profile in `/users/{userId}` and can never modify their `role` field or escalate themselves to `admin` or `worker`.
2. A complaint created by a citizen must start with `status == 'Submitted'`, `userId == request.auth.uid`, valid bounded coordinates, and `createdAt == request.time`.
3. Only municipal admins (verified email or `/admins/{uid}` marker) can transition complaints through `Verified`, `Assigned`, and `Closed`, or create/delete worker records.
4. Sanitation workers can only view complaints where `assignedWorkerUserId == request.auth.uid` and can only update `status` (`In Progress` / `Resolved`), `afterCleaningImageUrl`, `completionRemarks`, `resolvedAt`, and `updatedAt`.
5. Citizens can only post feedback (`citizenFeedback`, `citizenRating`, `updatedAt`) on their own complaint after it reaches `Resolved` or `Closed`.
6. `/publicReports/{complaintId}` never contains citizen PII (`userId`, `citizenName`, `email`, `phone`).
7. `/complaintHistory/{historyId}` entries are append-only and cannot be edited or deleted by non-admins.
8. `/notifications/{notificationId}` can only be read or marked as read by the owning `userId` (or admin).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Self-Role Escalation**: Citizen creates `/users/{uid}` with `role: "admin"` -> DENIED.
2. **Profile Role Tampering**: Citizen updates `/users/{uid}` changing `role` from `"citizen"` to `"admin"` -> DENIED.
3. **Spoofed Admin Email**: Unverified account (`email_verified: false`) claims `parthnandyalkar2006@gmail.com` to read `/complaints` -> DENIED.
4. **Other User PII Read**: Citizen A executes `get /users/citizenB` -> DENIED.
5. **Blanket Complaint List**: Citizen executes unfiltered `list /complaints` -> DENIED (must filter by `userId == uid`).
6. **Status Shortcut on Create**: Citizen creates `/complaints/CC-1` with `status: "Closed"` -> DENIED.
7. **Shadow Field Injection**: Citizen updates `/complaints/CC-1` injecting `isVerified: true` -> DENIED.
8. **ID Poisoning**: Client writes `/complaints/` with a 1,500-char document ID -> DENIED (`isValidId`).
9. **Identity Spoofing**: Citizen A creates `/complaints/CC-2` with `userId: "citizenB"` -> DENIED.
10. **Worker Cross-Task Read**: Worker A reads complaint assigned to Worker B -> DENIED.
11. **Timestamp Forgery**: Client creates complaint with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED (`request.time`).
12. **Public Report PII Injection**: Client writes `/publicReports/CC-1` including `phone` or `email` -> DENIED (`hasOnly`).
