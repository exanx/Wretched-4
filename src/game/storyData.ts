import {
  ChapterCardData,
  DifficultyMode,
  GameSettings,
  NoteRecord,
  TouchControlMode,
  ZoneId,
} from './types';

export const TOUCH_MODE_ORDER: TouchControlMode[] = ['auto', 'on', 'off'];

export function normalizeTouchControls(value: unknown): TouchControlMode {
  return value === 'on' || value === 'off' ? value : 'auto';
}

export const DIFFICULTY_ORDER: DifficultyMode[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_CONFIG: Record<
  DifficultyMode,
  {
    label: string;
    shortDesc: string;
    batteryDrainMult: number;
  }
> = {
  easy: {
    label: 'Relaxed',
    shortDesc: '0.6x gentle camcorder battery drain',
    batteryDrainMult: 0.6,
  },
  normal: {
    label: 'Standard',
    shortDesc: '1.0x realistic Betamovie battery drain',
    batteryDrainMult: 1.0,
  },
  hard: {
    label: 'Extended',
    shortDesc: '1.5x brisk battery drain',
    batteryDrainMult: 1.5,
  },
};

export function normalizeDifficulty(value: unknown): DifficultyMode {
  return value === 'normal' || value === 'hard' ? value : 'easy';
}

export const STARTING_NOTE_IDS = ['note_alvaro_diary_1', 'note_alvaro_diary_2'] as const;
export const EXORCISM_NOTE_IDS = ['note_alvaro_exorcism_1', 'note_alvaro_exorcism_2'] as const;

export const EXORCISM_RITE_STANZAS = [
  {
    step: 'VERSE I // REJECT THE MIMICRY',
    latin: 'Exorcizo te, spiritus mendax Marbas, per nomen Creatoris: non es Elizabeth, cuius anima in caelo quiescit.',
    english: 'I adjure thee, lying spirit Marbas, by the Creator’s name: you are not Elizabeth, whose soul rests in heaven.',
    cue: 'Strike the Brass Crucifix forward into the black mist.',
  },
  {
    step: 'VERSE II // EXPOSE THE CRIME',
    latin: 'Crux sacra sit mihi lux: non draco sit mihi dux. Cedant tenebrae et falsae effigies sanguinis.',
    english: 'Let the Holy Cross be my light; never let the deceiver lead me. Let darkness and false images of blood yield.',
    cue: 'Hold the Crucifix steady while Marbas recoils toward the bricked-up wall.',
  },
  {
    step: 'VERSE III // BIND AND BANISH',
    latin: 'Vade retro, Marbas! In nomine Patris et Filii, obmutesce et descende in abyssum.',
    english: 'Begone, Marbas! In the name of the Father and the Son, fall silent and be cast back into the abyss.',
    cue: 'Seal the Latin rite and force Marbas behind the mortar.',
  },
] as const;

export const ZONE_METADATA: Record<
  ZoneId,
  { title: string; subtitle: string; tapeMarker: string }
> = {
  first_floor: {
    title: 'Wretchwood State Hospital — First Floor (1F)',
    subtitle: 'Grand Lobby, Triage & Admissions, Outpatient Clinics, Doctors 1–4 & Utility Plant',
    tapeMarker: 'WSH-1984 // FLOOR 1F',
  },
  inpatient_wing: {
    title: 'Wretchwood State Hospital — Inpatient & Nursing Wing',
    subtitle: 'Standalone NW Wing · Rooms 1–12, Private Suites, Rehab, Family Lounge & Isolation',
    tapeMarker: 'WSH-1984 // INPATIENT',
  },
  forensic_wing: {
    title: 'Wretchwood State Hospital — Restricted Forensic Wing',
    subtitle: 'Standalone Pavilion · Airlock, B1-East Freight Lift, Coroner, Vault, Detention & Suite Z',
    tapeMarker: 'WSH-1984 // FORENSIC',
  },
  second_floor: {
    title: 'Wretchwood State Hospital — Second Floor (2F)',
    subtitle: 'Admin Archive, Room 204 (Dr. Thorne’s Private Ward) & Supt. Suite',
    tapeMarker: 'WSH-1984 // FLOOR 2F',
  },
  mental_ward: {
    title: 'Wretchwood State Hospital — Mental & Maternity Psych Wing (2A/2B)',
    subtitle: 'Dayroom, ECT Suite, Ward 2A, Padded Seclusion 2B & Hydrotherapy',
    tapeMarker: 'WSH-1984 // PSYCH 2A/2B',
  },
  ward_01: {
    title: 'Wretchwood State Hospital — Ward 01 Male',
    subtitle: 'South-West Wing · 8-Bed Patient Bay & Tiled Washroom',
    tapeMarker: 'WSH-1984 // WARD 01',
  },
  ward_02: {
    title: 'Wretchwood State Hospital — Ward 02 Female & Bay 7',
    subtitle: 'South-East Wing · Female Inpatient Bay & Tampered Stall 2',
    tapeMarker: 'WSH-1984 // WARD 02',
  },
  prison: {
    title: 'Wretchwood State Hospital — Detention Block',
    subtitle: 'North-West Wing · Cells 1–8, Control Booth & Main Relay Fuse',
    tapeMarker: 'WSH-1984 // DETENTION',
  },
  autopsy: {
    title: 'Wretchwood State Hospital — Private OR, Autopsy & Room Z',
    subtitle: 'North-East Surgical Suite · Observation Glass & Craniotomy Table',
    tapeMarker: 'WSH-1984 // OR & ROOM Z',
  },
  mortuary: {
    title: 'Wretchwood State Hospital — Basement Mortuary & Ash Pit',
    subtitle: 'Cadaver Drawers, Sealed Incinerator Ash Pit Crawlspace & Cold Storage',
    tapeMarker: 'WSH-1984 // MORTUARY',
  },
  basement: {
    title: 'Wretchwood State Hospital — Sub-Level Boiler & Thorne’s Lab',
    subtitle: 'Bricked-Up Boiler Wall, Dr. Thorne’s Hidden Lab & Sump Tunnels',
    tapeMarker: 'WSH-1984 // BASEMENT',
  },
  basement_service: {
    title: 'Wretchwood State Hospital — Sub-Level B1-East Service Annex',
    subtitle: 'Staff Freight Elevator · Central Supply, Sealed Archives & Loading Dock',
    tapeMarker: 'WSH-1984 // B1-EAST',
  },
};

export const CHAPTER_CARDS: Record<ZoneId, ChapterCardData> = {
  first_floor: {
    number: '1984 // FLOOR 1F',
    title: 'Grand Lobby & Clinical Core',
    subtitle: 'PI Blake Williams · Elizabeth Franklin Missing Since Feb 1978',
  },
  inpatient_wing: {
    number: '1984 // INPATIENT',
    title: 'Inpatient & Private Nursing Wing',
    subtitle: 'Rooms 1–12, Private Suites, Rehab Therapy, Family Lounge & Isolation',
  },
  forensic_wing: {
    number: '1984 // RESTRICTED',
    title: 'Forensic & Detention Wing',
    subtitle: 'Standalone Pavilion · Freight Lift to B1-East, Coroner, Cold Storage & Suite Z',
  },
  second_floor: {
    number: 'Floor 2F',
    title: 'Admin & Room 204',
    subtitle: 'Superintendent Dr. Aris Thorne’s Private Ward & Transfer Ledgers',
  },
  mental_ward: {
    number: 'Psych 2A/2B',
    title: 'Maternity & Seclusion Wing',
    subtitle: 'Faint Newborn Cries, Bloody Padded Walls & Observation Glass',
  },
  ward_01: {
    number: 'Ward 01',
    title: 'Ward 01 Male',
    subtitle: '8-Bed Clinical Bay & South-West Washroom',
  },
  ward_02: {
    number: 'Ward 02',
    title: 'Ward 02 Female',
    subtitle: 'Bay 7 Curtains, Suppressed Logs & 1976-Delta Echoes',
  },
  prison: {
    number: 'Detention',
    title: 'Detention Block',
    subtitle: 'Guard Control Booth, 30A Main Fuse & Heavy Inspection Torch',
  },
  autopsy: {
    number: 'Suite Z',
    title: 'Private OR & Room Z',
    subtitle: 'Wired Observation Glass · February 1978 Unauthorized Surgery Site',
  },
  mortuary: {
    number: 'Sub-Mortuary',
    title: 'Basement Mortuary & Ash Pit',
    subtitle: 'Sealed Incinerator Ash Pit Crawlspace & Cold Storage Vault',
  },
  basement: {
    number: 'Sub-Level',
    title: 'Boiler Room & Thorne’s Lab',
    subtitle: 'Bricked-Up False Wall, Hidden Surgical Ledger & Marbas’s Lair',
  },
  basement_service: {
    number: 'Sub-Level B1-E',
    title: 'Central Supply & Freight Annex',
    subtitle: 'Isolated Staff Basement · Sealed 1974 Bulkhead & Archive Vault',
  },
};

export const NOTES: NoteRecord[] = [
  {
    id: 'note_alvaro_diary_1',
    code: 'DIARY-I',
    title: 'Father Alvaro Mendez’s Diary — Elizabeth (Feb 1978)',
    author: 'Father Alvaro Mendez (Carried by PI Blake Williams)',
    date: 'February 1978',
    zone: 'first_floor',
    body: [
      'Blake—if you are reading this inside Wretchwood State Hospital, then the state records lied to your family just as Superintendent Dr. Aris Thorne lied to me in February 1978.',
      'Your 13-year-old relative Elizabeth Franklin did not wander off during a storm blackout. A repentant scrub nurse confessed to me before vanishing: Thorne cut power to the east wing himself after Elizabeth woke up mid-procedure during an unauthorized brain surgery—her scalp opened, eyes bleeding—and died on his operating table.',
      'Thorne staged her body behind the Room Z observation glass until the night crew left, then carried her down into the Basement Boiler Room and sealed her behind fresh brickwork. Find the surgical records and expose what he built over.',
    ],
    clueHighlight: 'Investigate Room Z Observation Surgery (1F) & the Bricked-Up Wall in Basement Boiler Room',
  },
  {
    id: 'note_alvaro_diary_2',
    code: 'DIARY-II',
    title: 'Father Alvaro Mendez’s Diary — Beware Marbas the Deceiver',
    author: 'Father Alvaro Mendez (Margin Notes, 1979)',
    date: 'October 1979',
    zone: 'first_floor',
    body: [
      'Hear me carefully, Blake: Elizabeth’s soul is safe in heaven. Do NOT believe the small shadow that calls your name through the dark halls of Wretchwood.',
      'The demon Marbas feeds on unconfessed bloodshed and surgical cruelty. It wears Elizabeth’s mutilated child silhouette—split brow and bleeding eyes—and mimics her frightened voice to break your resolve with guilt.',
      'When I fled the hospital, I left a blessed Brass Crucifix inside Staff Lockers Room B-12 off the East Lobby Alcove, and scattered two pages of my Latin Exorcism Rite inside Room Z and the upper Private Ward (Room 204). Recover the Crucifix and both Latin pages before entering the Basement Boiler Room.',
    ],
    clueHighlight: 'Staff Lockers (1F East Lobby Alcove) hold Crucifix | Gather 2 Latin Exorcism Pages (Room Z & 2F)',
  },
  {
    id: 'note_reception',
    code: 'CASE-01',
    title: 'Triage & Admissions — February 1978 Staged Blackout Log',
    author: 'Night Admission Clerk · Wretchwood State Hospital',
    date: 'Feb 14, 1978 · 02:14',
    zone: 'first_floor',
    body: [
      'Mains grid cut abruptly at 02:14 under a manual master-switch trip ordered from Dr. Aris Thorne’s executive phone. Clerks locked the glass teller windows facing the Main Waiting Hall and bolted out the north staff door, leaving the OPD Exam Suite brass key on the admissions desk.',
      'The Auxiliary Diesel Generator sits inside the East Power & Utility Plant along with the 2F Service Elevator Override Key and the stairwell down to the Sub-Level Basement. Staff Lockers Room B-12 stands south of the Patient Elevator off the East Lobby.',
    ],
    clueHighlight: 'OPD Key in Walled Triage Room | Crucifix in East Lobby Staff Lockers | Generator & 2F Key in East Utility Plant',
  },
  {
    id: 'note_opd',
    code: 'CASE-02',
    title: 'OPD Exam Suite — Patient Transfer Slip (E. Franklin)',
    author: 'Outpatient Intake · Wretchwood State Hospital',
    date: 'Feb 12, 1978',
    zone: 'first_floor',
    body: [
      'Patient Elizabeth Franklin (Age 13) checked into Outpatient Exam Bays A & B for acute migraines; family told she was assigned to observation bedding under General Wards. Actual routing stamped "NOCTURNAL NEUROLOGY — PRIVATE OR / ROOM Z" in Dr. Aris Thorne’s ink.',
      'Take the Ward 01 Male Key from this intake desk to search the south-west ward for the Nurses’ Station Keycard.',
    ],
    clueHighlight: 'Ward 01 Key -> Unlock Ward 01 Male (South-West Wing)',
  },
  {
    id: 'note_ward1',
    code: 'CASE-03',
    title: 'Ward 01 Male — Maintenance & Fuses Handover',
    author: 'Orderly Shift Log · Wretchwood State Hospital',
    date: 'Feb 15, 1978',
    zone: 'ward_01',
    body: [
      'Someone pulled both the 30A Main Relay Fuse and the 20A Boiler Fuse the night Elizabeth Franklin disappeared. Pharmacy staff locked the spare 30A and 20A fuses inside Medicine Storage Room 01 off the north-west cross-corridor.',
      'The Rear Doctor Foyer behind Consultation Rooms 1–4 isolates the Restricted Forensic Spine (Coroner, Specimen Vault, Mortuary, Autopsy, and Detention Block) behind heavy steel double doors, well clear of the north-west Inpatient & Private Nursing wings. Bring the Nurses’ Station Keycard east to Nurses’ Station Records.',
    ],
    clueHighlight: 'Nurses’ Station Keycard -> Unlock Nurses’ Station Records (East Outpatient Wing)',
  },
  {
    id: 'note_nurses',
    code: 'CASE-04',
    title: 'Nurses’ Station Records — Restricted Wing Keys',
    author: 'Head Nurse · Wretchwood State Hospital',
    date: 'Records Binder',
    zone: 'first_floor',
    body: [
      'Dr. Aris Thorne instructed records staff to lock away all charts referencing "1976-Delta" and "February 1978" transfers before state inspectors arrived, and double-locked the Restricted Forensic Double Doors behind Doctor Rooms 1–4.',
      'Both the Ward 02 Female Key and the Restricted Wing Key sit on the central desk. Check Ward 02 Female for the Medicine Storage Keycard so you can restore breaker power at the Rear Doctor Foyer.',
    ],
    clueHighlight: 'Ward 02 Key (East Wing) & Restricted Wing Key (Rear Doctor Foyer Forensic Doors)',
  },
  {
    id: 'note_ward2',
    code: 'CASE-05',
    title: 'Ward 02 Female — Maternity Transfers & Pharmacy Card',
    author: 'Ward 02 Nursing Desk',
    date: 'Nov 1976',
    zone: 'ward_02',
    body: [
      'Pregnant patients and distressed female admissions from Bay 7 were moved quietly upstairs to Room 204 after midnight on Dr. Thorne’s personal authority. Staff who questioned the crying heard through the vents were silenced or reassigned.',
      'The Medicine Storage Room 01 Keycard was moved here after inventory.',
    ],
    clueHighlight: 'Medicine Storage Keycard -> Unlock Medicine Storage Room 01 (North-West Cross-Corridor)',
  },
  {
    id: 'note_ward2_redacted',
    code: '1976-D1',
    title: 'Ward 02 Night Incident — Bay 7 & Stall 2 [1976-DELTA]',
    author: 'Night Shift Charge Nurse · Wretchwood State Hospital',
    date: 'Oct 1976 · Suppressed',
    zone: 'ward_02',
    body: [
      'Fourth unlogged entry at 01:40 by Superintendent Dr. Aris Thorne using his sub-master key. Privacy curtains around Bay 7 were drawn from inside; patient Elena V. ("1976-Delta") was escorted upstairs to Private Ward Room 204.',
      'In Ward 2 Bathrooms, the latch on Stall 2 was sheared off and bloodstained cloth recovered behind the vanity bench. Maintenance work order stamped "DENIED — DR. A. THORNE."',
    ],
    clueHighlight: 'Elena V. ("1976-Delta") escorted from Ward 02 Bay 7 to Room 204 by Dr. Aris Thorne',
  },
  {
    id: 'note_guards',
    code: 'CASE-06',
    title: 'Detention Control — Blackout Lockdown & Heavy Torch',
    author: 'Night Guard Desk · Wretchwood Detention Block',
    date: 'Feb 14, 1978',
    zone: 'prison',
    body: [
      'When the power died at 02:14, guards were ordered to lock down Cells 1–8 behind the Restricted Corridor and never look east down the North Forensic Spine toward Autopsy / Room Z.',
      'Take the Heavy Inspection Torch [Q] from this control booth before heading east into the dark Mortuary and Room Z surgical suite.',
    ],
    clueHighlight: 'Heavy Inspection Torch [Q] -> Light dark Forensic & Sub-Level Basement rooms',
  },
  {
    id: 'note_medicine',
    code: 'CASE-07',
    title: 'Medicine Storage — Breaker Schedule, 30A Relay & 20A Fuses',
    author: 'Chief Pharmacist · Wretchwood State Hospital',
    date: 'Maintenance Slip',
    zone: 'first_floor',
    body: [
      'To unseal the Restricted Forensic Wing Double Doors behind Doctor Consultation Rooms 1–4 and power the North Forensic Spine: turn on the East Diesel Generator, install the 30A Relay Fuse in the Rear Doctor Foyer Breaker Cabinet (set Breakers to I UP · II DN · III UP), and turn the Restricted Wing Key.',
      'Doctor Room 3 (Neurology) holds the Autopsy keypad code (4812). In the separate NW Inpatient Wing (reached via the NW Access Corridor), Patient Room 7 holds the Detention Block Key on its nightstand for the Security Vestibule off the Forensic Spine. Take the Autopsy Wing Passkey, 30A Main Relay Fuse, and 20A Boiler Circuit Fuse from this desk.',
    ],
    clueHighlight: 'Breaker: I UP · II DN · III UP + Restricted Key -> Forensic Spine | NW Room 7: Prison Key | Keypad: 4812',
  },
  {
    id: 'note_autopsy',
    code: '1978-OR',
    title: 'Private OR & Room Z — Craniotomy Death & Staging',
    author: 'Surgical Scrub Confession (Unsigned)',
    date: 'Feb 14, 1978',
    zone: 'autopsy',
    body: [
      'Dr. Aris Thorne began an unauthorized brain procedure on 13-year-old Elizabeth Franklin under light anesthesia. Midway through the craniotomy, her eyes snapped open—hemorrhaging red as her scalp lay exposed—and she died screaming on the table.',
      'Thorne cut the wing power to stage a blackout, wheeled her behind this wired observation glass so nobody could verify her pulse, then ordered her corpse carried down to the Basement Boiler Room to be bricked behind a false masonry wall.',
      'Collect Elizabeth’s Surgical Records on this table as undeniable proof before you leave Wretchwood.',
    ],
    clueHighlight: 'Collect Elizabeth’s Surgical Records (Table) & Mortuary Key (Room Z Desk)',
  },
  {
    id: 'note_alvaro_exorcism_1',
    code: 'RITE-I',
    title: 'Alvaro’s Latin Exorcism Notes — Part I (Adjuration)',
    author: 'Father Alvaro Mendez',
    date: 'Latin Rite Fragment I',
    zone: 'autopsy',
    body: [
      '"Exorcizo te, spiritus mendax Marbas, per nomen Creatoris: non es Elizabeth, cuius anima in caelo quiescit."',
      'Margin Note: Do not flinch when Marbas shows you her opened scalp or bleeding eyes behind glass. That is the demon’s lie. Hold the Brass Crucifix high [C] and speak this first adjuration aloud once both halves of the rite are assembled.',
    ],
    clueHighlight: 'Latin Exorcism Note 1 of 2 recovered — Find Part II upstairs on Floor 2F (Room 204)',
  },
  {
    id: 'note_mortuary',
    code: '1976-D2',
    title: 'Mortuary 01 — Unlogged Ash Pit & Drainage Crawlspace',
    author: 'Mortuary Attendant · Wretchwood State Hospital',
    date: 'Nov 1976',
    zone: 'mortuary',
    body: [
      'No autopsy drawer was ever opened for "Patient 1976-Delta" (Elena V.). Dr. Thorne logged her death as a self-inflicted sedative overdose and barred staff from the south-east alcove.',
      'Inspect the Sealed Incinerator Ash Pit & Drainage Crawlspace against the south-east Mortuary wall—ash seepage and small medical tags still protrude beneath the bolted grate.',
    ],
    clueHighlight: 'Inspect Sealed Incinerator Ash Pit Crawlspace (SE Mortuary) & use Cold Storage Key',
  },
  {
    id: 'note_cold_storage',
    code: 'CASE-10',
    title: 'Cold Storage — Final Facility Seal & Entrance Exit Key',
    author: 'Superintendent Dr. Aris Thorne',
    date: 'Feb 1978',
    zone: 'mortuary',
    body: [
      'East wing cold vaults sealed indefinitely. Retrieve the Main Entrance Exit Key from this desk—yet no investigator leaves Wretchwood cleanly without exposing both sealed graves below: Elizabeth’s bricked-up Boiler Room wall and Elena V.’s Mortuary ash pit.',
    ],
    clueHighlight: 'Main Entrance Exit Key collected — Escape requires uncovering BOTH Elizabeth (1978) & Elena V. (1976-Delta)',
  },
  {
    id: 'note_basement',
    code: 'CASE-11',
    title: 'Basement Engineering — Fresh Brickwork & Hidden Lab',
    author: 'Chief Stationary Engineer',
    date: 'Feb 1978',
    zone: 'basement',
    body: [
      'A masonry crew under private contract laid fresh red brick against the west Boiler Room wall between Boilers 1 and 2 on February 15, 1978—mortar still damp and reeking of bleach.',
      'Inside the maintenance alcove north of here, Dr. Thorne keeps a locked-off private laboratory housing his personal diary and 1976 surgical ledger. Install the 20A Boiler Fuse at the Pipe Spine box if you need overhead light in the tunnels.',
    ],
    clueHighlight: 'Inspect Bricked-Up Boiler Wall (West) & Dr. Thorne’s Hidden Basement Lab (North-East)',
  },
  {
    id: 'note_thorne_diary',
    code: 'THORNE-I',
    title: 'Dr. Aris Thorne’s Hidden Diary — Room 204 & 1976-Delta',
    author: 'Superintendent Dr. Aris Thorne',
    date: 'October–November 1976',
    zone: 'basement',
    body: [
      'Elena V. ("1976-Delta") threatened to tell the state board about my after-hours visits to Room 204 once she realized she was carrying my child. A scandal would have ended thirty years of clinical authority overnight.',
      'After the sedatives failed to quiet her in Ward 02, I brought her down to my Basement Lab after midnight. The crude termination procedure tore deeper than anticipated—she bled out before I could clamp the vessel.',
      'I forged an overdose slip and fed the waste chute into the Basement Mortuary’s incinerator ash pit and drainage crawlspace. Only the brick walls remember.',
    ],
    clueHighlight: 'Confirms Dr. Thorne abused Elena V. in Room 204 & killed her in Basement Lab forced termination',
  },
  {
    id: 'note_thorne_ledger',
    code: 'THORNE-II',
    title: 'Dr. Thorne’s 1976-Delta Surgical Ledger',
    author: 'Private Operating Ledger · Basement Lab',
    date: 'Nov 3, 1976',
    zone: 'basement',
    body: [
      'CASE ID: 1976-DELTA // PATIENT: ELENA V. (AGE 21, TRANSFERRED FROM WARD 02 BAY 7).',
      'PROCEDURE: UNRECORDED LATE-TERM TERMINATION — PERFORMED IN SUB-LEVEL PRIVATE LAB. OUTCOME: MASSIVE HEMORRHAGE, CARDIAC ARREST AT 02:48.',
      'DISPOSITION: CAUSE OF DEATH FALSIFIED AS BARBITURATE OVERDOSE. MATERNAL & FETAL REMAINS SEALED IN BASEMENT MORTUARY INCINERATOR ASH PIT / DRAINAGE CRAWLSPACE.',
    ],
    clueHighlight: 'Inspect Basement Mortuary Ash Pit Crawlspace to verify Elena V. & fetal remains disposal',
  },
  {
    id: 'note_2f_lobby',
    code: 'CASE-12',
    title: '2F Reception — Midnight Lift Lockout Order',
    author: 'Floor 2F Night Desk',
    date: 'Feb 14, 1978',
    zone: 'second_floor',
    body: [
      'Patient service lift halted at 02:14 during Dr. Thorne’s blackout. Check Central Records Archive for suppressed 1976-Delta files and inspect Room 204 in the East Wing—Dr. Aris Thorne’s private ward.',
    ],
    clueHighlight: 'Inspect Room 204 (East Wing) & Mental Ward (West Airlock)',
  },
  {
    id: 'note_2f_records',
    code: 'CASE-13',
    title: 'Records Archive — Suppressed 1976-Delta Grievances',
    author: 'Administrative Clerk',
    date: 'Nov 1976',
    zone: 'second_floor',
    body: [
      'Every complaint filed by female patients in Ward 02 regarding nocturnal visits by Dr. Aris Thorne was reclassified as "hysterical delusion" and erased from public billing ledgers.',
      'Dr. Mercer in Office 206 confiscated the Brass Key to the Superintendent’s Executive Suite after finding anomalous EEG spikes during Thorne’s unauthorized Room 204 sessions.',
    ],
    clueHighlight: 'Superintendent’s Suite Key -> Inside Dr. Mercer’s Office (206)',
  },
  {
    id: 'note_204_visitation',
    code: 'LOG-204',
    title: 'Room 204 — After-Hours Visitation Log (Dr. Aris Thorne)',
    author: 'Private Ward 204 Binder',
    date: 'Aug–Nov 1976',
    zone: 'second_floor',
    body: [
      '00:55 // SUPT. DR. A. THORNE — PRIVATE WARD ROOM 204 // PATIENT: ELENA V. ("1976-DELTA") // LOCKED FROM INSIDE.',
      '01:40 // SUPT. DR. A. THORNE — PRIVATE WARD ROOM 204 // ESCORTED PATIENT ELENA V. VIA SERVICE STAIRS TO SUB-LEVEL BASEMENT LAB. NO NURSING ESCORT PERMITTED.',
      '03:15 // ENTRY SCRUBBED — RETURN TO 2F LONE OCCUPANCY. RECLASSIFY CHART 1976-DELTA AS OVERDOSE.',
    ],
    clueHighlight: 'Room 204 After-Hours Visitation Log verified — trace Dr. Thorne to his Basement Lab',
  },
  {
    id: 'note_alvaro_exorcism_2',
    code: 'RITE-II',
    title: 'Alvaro’s Latin Exorcism Notes — Part II (Binding Cross)',
    author: 'Father Alvaro Mendez',
    date: 'Latin Rite Fragment II',
    zone: 'second_floor',
    body: [
      '"Crux sacra sit mihi lux: non draco sit mihi dux. Vade retro, Marbas! In nomine Patris et Filii, obmutesce et descende in abyssum."',
      'Margin Note: Both fragments of the Rite are now yours. With the Brass Crucifix from the 1F Staff Lockers, enter the Basement Boiler Room, confront the bricked-up wall, and press [C] when Marbas steps out of the dark.',
    ],
    clueHighlight: 'Complete Latin Exorcism Rite assembled! Pair with Staff Locker Crucifix in Basement Boiler Room',
  },
  {
    id: 'note_2f_psychiatry',
    code: 'CASE-14',
    title: 'Dr. Mercer’s EEG Tape — February 14 Awakening',
    author: 'Dr. A. Mercer · Chief Psychiatrist',
    date: 'Feb 14, 1978',
    zone: 'second_floor',
    body: [
      'The corridor EEG monitors spiked off the scale at 02:11—three minutes before Dr. Thorne killed the hospital mains. Someone woke up under the cranial saw downstairs. I heard a child’s scream echo up the ventilation ducts.',
      'Take the Superintendent’s Suite key from my desk and expose what Thorne sealed behind locked oak doors.',
    ],
    clueHighlight: 'Superintendent’s Suite Key collected -> Unlock Dr. Aris Thorne’s Executive Suite (North)',
  },
  {
    id: 'note_2f_director',
    code: 'CASE-15',
    title: 'Superintendent Dr. Aris Thorne — 1978 Blackout Order',
    author: 'Dr. Aris Thorne · Superintendent',
    date: 'Feb 14, 1978 · Sealed',
    zone: 'second_floor',
    body: [
      'OFFICIAL MEMORANDUM: Electrical failure reported across Wretchwood State Hospital at 02:14. Minor patient Elizabeth Franklin presumed to have wandered off grounds during evacuation.',
      'Private Addendum (Unsent): Ensure the Basement Boiler Room brick wall is plastered over before sunrise. No one enters the Boiler Alcove or Mortuary Ash Pit again.',
    ],
    clueHighlight: 'Descend to the Basement Boiler Room & Basement Mortuary to uncover both sealed graves',
  },
  {
    id: 'note_2f_ward2b',
    code: 'CASE-16',
    title: 'Mental Ward Observation — Cries Through the Vents',
    author: 'Psychiatric Night Nurse',
    date: '1976–1978 Shift Book',
    zone: 'mental_ward',
    body: [
      'Night nurses in the Mental & Maternity Psych Wing keep hearing faint newborn cries drifting through the floor grates—and twice saw the shadow of an infant reflected inside the observation glass when the hall was empty.',
      'Bloody handprints keep reappearing on the padded walls inside Seclusion Row 2B.',
    ],
    clueHighlight: '1976-Delta trauma manifests in newborn cries, glass reflections & bloody padded walls',
  },
  {
    id: 'note_mw_segregation',
    code: 'CASE-17',
    title: 'Ward 2A/2B Night Audit — Vulnerable Transfers',
    author: 'Psychiatric Night Orderly',
    date: 'Internal Carbon',
    zone: 'mental_ward',
    body: [
      'Vulnerable female patients brought from Ward 02 were held here in unsegregated cells with broken latches so Dr. Thorne’s sub-master key worked on every door after midnight.',
      'Those who struggled left bloody smears across the padded walls of Cells 2B-2 and 2B-4 before vanishing upstairs to Room 204.',
    ],
    clueHighlight: 'Padded wall smears & unsegregated locks trace Thorne’s pattern of abuse to Room 204',
  },
  {
    id: 'note_b1e_bulkhead',
    code: 'ENG-74',
    title: 'Sub-Level Bulkhead Seal Order (No. 74-09)',
    author: 'Chief Facilities Engineer R. Halvorsen',
    date: 'October 1974',
    zone: 'basement_service',
    body: [
      'Per Superintendent Dr. Aris Thorne’s direct memorandum, the west service tunnel linking Central Supply (B1-East) to the Boiler Plant has been poured solid with reinforced concrete.',
      'Supply orderlies and night receiving crews are strictly forbidden from using the Utility Plant stairs. All bulk linen, microfilm crates, and chemical drums travel exclusively via the Forensic Airlock Freight Elevator.',
    ],
    clueHighlight: 'B1-East Supply Annex was sealed off from the Boiler Plant in 1974 to isolate Dr. Thorne’s west tunnels',
  },
  {
    id: 'note_b1e_manifest',
    code: 'INV-78',
    title: 'Microfilm Vault Transfer Manifest (Feb 1978)',
    author: 'Records Clerk M. DeVries',
    date: 'February 1978',
    zone: 'basement_service',
    body: [
      'Two steel banker boxes labeled "WARD 02 / OB-76-DELTA" and one unnumbered lime-sack pallet arrived on the staff freight lift after 02:00 without a receiving signature.',
      'By morning the lime sacks were gone—signed out by Thorne personally to the Utility Plant side—and the Microfilm Vault padlock had been changed twice.',
    ],
    clueHighlight: 'Unlogged February 1978 lime & OB-76-Delta transfers passed through the B1-East Freight Lift',
  },
  {
    id: 'note_inpatient_isolation',
    code: 'ISO-12',
    title: 'Negative-Pressure Isolation Chart — North Wing',
    author: 'Charge Nurse H. Lindqvist · Inpatient Care',
    date: 'February 1978',
    zone: 'inpatient_wing',
    body: [
      'Rooms 9 through 12 were quiet all evening, yet the negative-pressure alarm on the North Isolation Suite tripped twice after midnight while the airlock seal remained intact.',
      'Maintenance logged an unusual low-frequency hum carried straight up from the forensic wing’s east freight shaft whenever the sub-level hoist moved. Families waiting in the West Lounge were escorted out before dawn.',
    ],
    clueHighlight: 'Expanded Inpatient Wing isolation suite logged after-hours vibration from the Forensic Airlock freight lift',
  },
];

export const SAVE_STORAGE_KEY = 'wretchwood_state_hospital_save_v1';
export const SETTINGS_STORAGE_KEY = 'wretchwood_state_hospital_settings_v1';
export const DIRECTORS_PASS_STORAGE_KEY = 'wretchwood_directors_pass_v1';
export const DIRECTORS_PASS_CODE = 'paranormal';

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'easy',
  touchControls: 'auto',
  masterVolume: 0.85,
  mouseSensitivity: 1.0,
  vhsGrain: 0.55,
  reducedFlash: false,
  showControlsHint: true,
  rawVisuals: false,
};
