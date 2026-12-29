export const ROLES = {
  STUDENT: 'STUDENT',
  VERIFICATION_OFFICER: 'VERIFICATION_OFFICER',
  SCHEME_ADMIN: 'SCHEME_ADMIN',
  SELECTION_COMMITTEE: 'SELECTION_COMMITTEE',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

export const OFFICIAL_ROLES = [
  ROLES.VERIFICATION_OFFICER,
  ROLES.SCHEME_ADMIN,
  ROLES.SELECTION_COMMITTEE,
  ROLES.SUPER_ADMIN,
];

export const ROLE_LABELS = {
  [ROLES.STUDENT]: 'Student Applicant',
  [ROLES.VERIFICATION_OFFICER]: 'Document Verification Officer',
  [ROLES.SCHEME_ADMIN]: 'Scheme Administrator',
  [ROLES.SELECTION_COMMITTEE]: 'Selection Committee Member',
  [ROLES.SUPER_ADMIN]: 'Super Administrator',
};

export const APPLICATION_STATUSES = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  AI_SCREENED: 'AI_SCREENED',
  UNDER_SCRUTINY: 'UNDER_SCRUTINY',
  DEFICIENCY_RAISED: 'DEFICIENCY_RAISED',
  VERIFIED: 'VERIFIED',
  SHORTLISTED: 'SHORTLISTED',
  SELECTED: 'SELECTED',
  WAITLISTED: 'WAITLISTED',
  REJECTED: 'REJECTED',
  FELLOWSHIP_ACTIVE: 'FELLOWSHIP_ACTIVE',
};

export const STATUS_META = {
  DRAFT: { label: 'Draft', style: 'bg-slate-100 text-slate-700 border-slate-300' },
  SUBMITTED: { label: 'Submitted', style: 'bg-blue-50 text-blue-800 border-blue-200' },
  AI_SCREENED: { label: 'AI Screened (Advisory)', style: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  UNDER_SCRUTINY: { label: 'Under Scrutiny', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  DEFICIENCY_RAISED: { label: 'Deficiency Raised', style: 'bg-orange-50 text-orange-800 border-orange-300' },
  VERIFIED: { label: 'Officer Verified', style: 'bg-teal-50 text-teal-800 border-teal-200' },
  SHORTLISTED: { label: 'Shortlisted', style: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  SELECTED: { label: 'Selected', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  WAITLISTED: { label: 'Waitlisted', style: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  REJECTED: { label: 'Rejected', style: 'bg-red-50 text-red-800 border-red-200' },
  FELLOWSHIP_ACTIVE: { label: 'Fellowship Active', style: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  PENDING: { label: 'Pending', style: 'bg-slate-100 text-slate-700 border-slate-300' },
  OPEN: { label: 'Open', style: 'bg-orange-50 text-orange-800 border-orange-300' },
  RESPONDED: { label: 'Student Responded', style: 'bg-blue-50 text-blue-800 border-blue-200' },
  RESOLVED: { label: 'Resolved', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PASS: { label: 'Pass (Advisory)', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  FAIL: { label: 'Flagged (Advisory)', style: 'bg-red-50 text-red-800 border-red-200' },
  DISBURSED: { label: 'Disbursed', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PROCESSING: { label: 'Processing', style: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Gujarat', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttarakhand', 'Uttar Pradesh', 'West Bengal',
];
