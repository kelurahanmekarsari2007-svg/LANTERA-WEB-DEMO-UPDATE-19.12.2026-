# Security Spec — LANTERA MEKARSARI

## 1. Data Invariants
1. **Default-Deny & Verified Email**: Every read/write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Primary Admin Lock**: `kelurahan.mekarsari2007@gmail.com` is Primary Admin; `front.officemekarsari@gmail.com` is Primary Front Office. Delegated grants live in `/admins/{uid}`, `/frontOffices/{uid}`, and `/supervisors/{uid}` (managed strictly by Primary Admin).
3. **Mutual Exclusivity**: A user cannot self-assign staff roles. Claiming an RT/RW invite fails if the UID already holds an Admin, Front Office, or Supervisor grant.
4. **Single-Use SHA-256 Invites**: `/officialInvites/{inviteId}` is non-listable by non-admins. Claiming requires an atomic batch marking `used = true` and creating `/staffRoles/{uid}` with matching `kodeWilayah`, `role`, `rw`, `rt`, and `lingkungan`.
5. **Jurisdiction Isolation**:
   - Warga reads/lists/creates strictly where `createdByUid == request.auth.uid`.
   - Ketua RT reads/lists/verifies strictly matching their `/staffRoles/{uid}` `rw` and `rt`.
   - Ketua RW reads/lists/verifies strictly matching their `rw` where `rtVerified == true`.
   - Front Office processes warga submissions (`createdByRole == 'warga'`) after RT & RW verification (or admin bypass), and creates submissions starting at `MENUNGGU_SUPERVISOR` (cannot self-approve).
   - Supervisor processes strictly `createdByRole == 'front_office'`.
6. **Master Gate on Subcollections**: `/submissions/{submissionId}/attachments/{slotId}` verifies parent `/submissions/{submissionId}` ownership/role before allowing read or write.
7. **Temporal & Structural Integrity**: `createdAt` and `updatedAt` use `request.time`; all string/array fields have explicit bounds; IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read on `/submissions/abc`.
2. Spoofed email matching `kelurahan.mekarsari2007@gmail.com` with `email_verified: false`.
3. Warga listing `/submissions` without `where('createdByUid', '==', uid)`.
4. Warga creating submission with `status: 'DISETUJUI'` or `rtVerified: true`.
5. Warga adding shadow field `isVerified: true` to `/users/{uid}`.
6. Non-admin attempting `list` on `/officialInvites`.
7. Non-admin attempting `create` on `/admins/{uid}`.
8. Ketua RT attempting to verify a submission from a different `rw`/`rt`.
9. Ketua RW attempting to verify a submission where `rtVerified == false`.
10. Front Office attempting to approve their own `createdByRole == 'front_office'` submission.
11. Re-claiming an already-used `/officialInvites/{inviteId}` (`used == true`).
12. Uploading an attachment with oversized `dataUrl` (> 750,000 chars) or spoofed `uploadedByUid`.
