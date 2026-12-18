/**
 * Security Rules Specification Verification Suite
 * Maps each attack vector from security_spec.md to the enforcing gate in firestore.rules.
 */

export interface SecurityAssertionCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityAssertionCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Work Create (foreign ownerUid)',
    targetPath: '/works/wrk-spoof',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidWork(incoming()) && incoming().ownerUid == request.auth.uid',
  },
  {
    id: 2,
    name: 'Self-Feature Bypass on Work Create',
    targetPath: '/works/wrk-featured',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: "incoming().status == 'published' && incoming().featured == false",
  },
  {
    id: 3,
    name: 'Shadow Field / PII Injection on Public Profile Create',
    targetPath: '/participantProfiles/uid-student',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidParticipantProfile(incoming()) && incoming().keys().hasOnly([...])',
  },
  {
    id: 4,
    name: 'Self-Assigned Admin Role on User Registration',
    targetPath: '/users/uid-student',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: "incoming().role == 'student'",
  },
  {
    id: 5,
    name: 'Privilege Escalation via User Update',
    targetPath: '/users/uid-student',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().role == existing().role && affectedKeys().hasOnly([...])',
  },
  {
    id: 6,
    name: 'Cross-User PII Read on /users/{userId}',
    targetPath: '/users/uid-other',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId)',
  },
  {
    id: 7,
    name: 'Unverified Email Write on Participant Profile',
    targetPath: '/participantProfiles/uid-student',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isVerified() && request.auth.token.email_verified == true',
  },
  {
    id: 8,
    name: 'Foreign Participant Profile Hijack',
    targetPath: '/participantProfiles/uid-other',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) && incoming().uid == existing().uid',
  },
  {
    id: 9,
    name: 'Path Variable Poisoning & String Overflow',
    targetPath: '/works/invalid..id',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: "isValidId(workId) && id.matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 10,
    name: 'Unbounded Array Flood on skills or technologies',
    targetPath: '/participantProfiles/uid-student',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidStringArray(data.skills, 1, 15)',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery on createdAt/updatedAt',
    targetPath: '/participantProfiles/uid-student',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 12,
    name: 'Unscoped List Query on Private Participant Profiles',
    targetPath: '/participantProfiles',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'existing().isPublic == true || (isSignedIn() && existing().uid == request.auth.uid)',
  },
];
