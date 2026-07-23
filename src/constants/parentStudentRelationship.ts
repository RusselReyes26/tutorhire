export const PARENT_STUDENT_RELATIONSHIPS = [
  'mother',
  'father',
  'legal_guardian',
  'stepmother',
  'stepfather',
  'grandparent',
  'aunt_uncle',
  'other',
] as const

export type ParentStudentRelationship = (typeof PARENT_STUDENT_RELATIONSHIPS)[number]

export interface ParentStudentRelationshipOption {
  id: ParentStudentRelationship
  label: string
  shortLabel: string
  /** How the student sees this person, e.g. "your mother" */
  studentPhrase: string
  icon: string
  color: string
  tint: string
}

export const PARENT_STUDENT_RELATIONSHIP_OPTIONS: ParentStudentRelationshipOption[] = [
  {
    id: 'mother',
    label: 'Mother',
    shortLabel: 'Mom',
    studentPhrase: 'your mother',
    icon: 'ph:heart-fill',
    color: '#e11d48',
    tint: 'rgba(225, 29, 72, 0.1)',
  },
  {
    id: 'father',
    label: 'Father',
    shortLabel: 'Dad',
    studentPhrase: 'your father',
    icon: 'ph:shield-fill',
    color: '#2563eb',
    tint: 'rgba(37, 99, 235, 0.1)',
  },
  {
    id: 'legal_guardian',
    label: 'Legal guardian',
    shortLabel: 'Guardian',
    studentPhrase: 'your legal guardian',
    icon: 'ph:scales-fill',
    color: '#0d9488',
    tint: 'rgba(13, 148, 136, 0.1)',
  },
  {
    id: 'stepmother',
    label: 'Stepmother',
    shortLabel: 'Stepmom',
    studentPhrase: 'your stepmother',
    icon: 'ph:flower-lotus-fill',
    color: '#db2777',
    tint: 'rgba(219, 39, 119, 0.1)',
  },
  {
    id: 'stepfather',
    label: 'Stepfather',
    shortLabel: 'Stepdad',
    studentPhrase: 'your stepfather',
    icon: 'ph:tree-evergreen-fill',
    color: '#4f46e5',
    tint: 'rgba(79, 70, 229, 0.1)',
  },
  {
    id: 'grandparent',
    label: 'Grandparent',
    shortLabel: 'Grandparent',
    studentPhrase: 'your grandparent',
    icon: 'ph:house-line-fill',
    color: '#d97706',
    tint: 'rgba(217, 119, 6, 0.1)',
  },
  {
    id: 'aunt_uncle',
    label: 'Aunt / Uncle',
    shortLabel: 'Aunt/Uncle',
    studentPhrase: 'your aunt or uncle',
    icon: 'ph:users-three-fill',
    color: '#0891b2',
    tint: 'rgba(8, 145, 178, 0.1)',
  },
  {
    id: 'other',
    label: 'Other family',
    shortLabel: 'Family',
    studentPhrase: 'your family guardian',
    icon: 'ph:handshake-fill',
    color: '#64748b',
    tint: 'rgba(100, 116, 139, 0.12)',
  },
]

const OPTION_BY_ID = Object.fromEntries(
  PARENT_STUDENT_RELATIONSHIP_OPTIONS.map((option) => [option.id, option]),
) as Record<ParentStudentRelationship, ParentStudentRelationshipOption>

export function isParentStudentRelationship(value: unknown): value is ParentStudentRelationship {
  return (
    typeof value === 'string' &&
    (PARENT_STUDENT_RELATIONSHIPS as readonly string[]).includes(value)
  )
}

export function getParentStudentRelationshipOption(
  relationship: ParentStudentRelationship | null | undefined,
): ParentStudentRelationshipOption {
  if (relationship && isParentStudentRelationship(relationship)) {
    return OPTION_BY_ID[relationship]
  }
  return OPTION_BY_ID.legal_guardian
}

export function formatParentStudentRelationship(
  relationship: ParentStudentRelationship | null | undefined,
): string {
  return getParentStudentRelationshipOption(relationship).label
}
