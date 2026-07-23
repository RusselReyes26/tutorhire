export const ROSARIO_MUNICIPALITY = 'Rosario, Batangas'

export const ROSARIO_BARANGAYS = [
  'Alupay',
  'Antipolo',
  'Bagong Pook',
  'Balibago',
  'Barangay A (Pob.)',
  'Barangay B (Pob.)',
  'Barangay C (Pob.)',
  'Barangay D (Pob.)',
  'Barangay E (Pob.)',
  'Bayawang',
  'Baybayin',
  'Bulihan',
  'Cahigam',
  'Calantas',
  'Colongan',
  'Itlugan',
  'Leviste',
  'Lumbangan',
  'Maalas-as',
  'Mabato',
  'Mabunga',
  'Macalamcam A',
  'Macalamcam B',
  'Malaya',
  'Maligaya',
  'Marilag',
  'Masaya',
  'Matamis',
  'Mavalor',
  'Mayuro',
  'Namuco',
  'Namunga',
  'Nasi',
  'Natu',
  'Palakpak',
  'Pinagsibaan',
  'Putingkahoy',
  'Quilib',
  'Salao',
  'San Carlos',
  'San Ignacio',
  'San Isidro',
  'San Jose',
  'San Roque',
  'Santa Cruz',
  'Timbugan',
  'Tiquiwan',
  'Tulos',
] as const

export type RosarioBarangay = (typeof ROSARIO_BARANGAYS)[number]

export const POPULAR_BARANGAYS: readonly RosarioBarangay[] = [
  'Bagong Pook',
  'Namuco',
  'Quilib',
  'Namunga',
  'Itlugan',
]

export type MeetingPlace = 'student_home' | 'tutor_home'

export const MEETING_PLACE_OPTIONS: { value: MeetingPlace; label: string }[] = [
  { value: 'student_home', label: "Student's Home" },
  { value: 'tutor_home', label: "Tutor's Home" },
]

export function isRosarioBarangay(value: string): value is RosarioBarangay {
  return (ROSARIO_BARANGAYS as readonly string[]).includes(value)
}

export function sortBarangaysForSelect(barangays: readonly string[] = ROSARIO_BARANGAYS): string[] {
  const popular = new Set<string>(POPULAR_BARANGAYS)
  const popularList = POPULAR_BARANGAYS.filter((b) => barangays.includes(b))
  const rest = barangays.filter((b) => !popular.has(b))
  return [...popularList, ...rest]
}

export const ROSARIO_ADDRESS_LINE_LABEL = 'Street address'

export const ROSARIO_ADDRESS_LINE_PLACEHOLDER = 'e.g. 12 Rizal St., near town plaza'

export const ROSARIO_ADDRESS_LINE_HINT =
  'Add house or unit number, street name, and a nearby landmark if needed.'

export const ROSARIO_ADDRESS_LINE_HINT_TUTOR_HOME =
  'Full home address for students attending sessions at your place.'

export const ROSARIO_ADDRESS_INCOMPLETE_MESSAGE =
  'Select a barangay and enter the street address.'
