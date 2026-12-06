import React, { useEffect, useState } from 'react';
import { Check, Compass, FileText, MapPin, X } from 'lucide-react';
import { FloorWingWarpId } from '../game/GameEngine';
import { NOTES, ZONE_METADATA } from '../game/storyData';
import { HudSnapshot, ZoneId } from '../game/types';

interface ArchiveModalProps {
  collectedNoteIds: string[];
  currentZone: ZoneId;
  areaLabel: string;
  hud?: HudSnapshot;
  initialNoteId?: string;
  initialTab?: 'blueprint' | 'records';
  directorsPass?: boolean;
  onWarpWing?: (wingId: FloorWingWarpId) => void;
  onClose: () => void;
}

const WING_WARPS: Array<{ id: FloorWingWarpId; label: string }> = [
  { id: 'entrance', label: 'Grand Lobby' },
  { id: 'doctor_rooms', label: 'Clinical Hub' },
  { id: 'patient_wing', label: 'Patients 1-12' },
  { id: 'private_nursing', label: 'Priv Suites' },
  { id: 'forensic_spine', label: 'Forensics' },
  { id: 'ward1', label: 'Ward 01' },
  { id: 'ward2', label: 'Ward 02' },
  { id: 'prison', label: 'Detention' },
  { id: 'medicine', label: 'Med Stor' },
  { id: 'autopsy', label: 'OR & Rm Z' },
  { id: 'cold_storage', label: 'Cold Stor' },
  { id: 'basement', label: 'Basement' },
  { id: 'basement_service', label: 'Service B1' },
  { id: 'second_floor', label: '2F Admin' },
  { id: 'second_floor_psych', label: '2F Rm 204' },
  { id: 'second_floor_wards', label: 'Psych Wing' },
  { id: 'mental_ward_cells', label: 'Ward 2B' },
];

const WING_DIRECTORY = [
  {
    name: 'Standalone First Floor Core — Grand Lobby & Clinical Hub',
    sector: 'Standalone Hub Zone · Floor 1F',
    detail: 'Unified open-plan 1F hub connecting the 3×2 Waiting Hall, Public Restrooms, Security, Staff Lockers B-12 (Crucifix), and 2F Elevator directly to clear-glass Triage & Admissions (OPD Key), OPD Exam Suite, Nurses’ Station (Restricted Wing Key), Pharmacy, Medicine Storage 01, Blood & X-Ray Lab, Doctor Rooms 1–4, Cast & Vitals, Doctors’ Lounge, Rear Foyer, and Power & Utility Plant (Basement stairs).',
  },
  {
    name: 'Standalone Expanded Inpatient & Nursing Care Wing',
    sector: 'Standalone Zone · North-West Care Complex (Ivory Plaster)',
    detail: 'Entered via the NW Access Vestibule double doors: Clean Linen, Soiled Utility, Central Inpatient Nursing Station, Shared Bath, General Patient Rooms 1–12 (Prisoner Key in Room 7), Private Nursing Suites 1–4 with En-Suite Baths, Physical Therapy & Rehab, Family Visiting Lounge, and Respiratory Isolation Suite.',
  },
  {
    name: 'Standalone Restricted Forensic & Detention Wing',
    sector: 'Standalone Zone · Via Rear Foyer Portal (Lab Tile)',
    detail: 'Independent steel-gray tiled pavilion reached through the locked Rear Foyer portal (Breaker + Restricted Wing Key): Airlock & Security Vestibule housing the large Staff Service / Freight Elevator to Sub-Level B1-East, Forensic Spine, Coroner’s Office, Evidence Vault, Body Intake Bay, Detention Vestibule, Mortuary 01, and Private OR / Room Z (Keypad 4812).',
  },
  {
    name: 'Floor 2F · Room 204 & Supt. Executive Suite',
    sector: 'Floor 2F · Admin & Psychiatry',
    detail: 'Dr. Aris Thorne’s Executive Suite (North), Psychiatry Corridor housing Private Ward Room 204 (Visitation Log & Alvaro Rite Part II), plus EEG Observation.',
  },
  {
    name: 'Mental & Maternity Psych Wing (2A/2B)',
    sector: 'Floor 2F · West Airlock',
    detail: 'Dayroom, ECT Suite, Ward 2A, bloody padded Seclusion Cells 2B-1..6 & Hydrotherapy Bay where 1976-Delta trauma manifests.',
  },
  {
    name: 'Basement Boiler Wall, Thorne Lab & Mortuary Ash Pit',
    sector: 'Sub-Level B1-West & Restricted Mortuary',
    detail: 'Entered via the metal staff doors into the East Power & Utility Plant: 16-step stairs descend to the Boiler Room bricked-up 1978 wall (Marbas climax) & Dr. Thorne’s Hidden Lab; Mortuary 01 holds Cold Storage (Exit Key) and the Sealed Ash Pit Crawlspace.',
  },
  {
    name: 'Sub-Level B1-East · Central Supply & Freight Annex',
    sector: 'Sub-Level B1-East · Isolated Staff Annex',
    detail: 'Reached exclusively via the large Staff Service / Freight Elevator inside the Forensic Wing Airlock (requires Backup Generator power). Completely isolated from the Boiler Plant by the sealed 1974 concrete bulkhead; houses Bulk Supply, Microfilm Vault, Street Dock, Switchgear, Break Alcove, and Flooded Sump.',
  },
];

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  collectedNoteIds,
  currentZone,
  areaLabel,
  hud,
  initialNoteId,
  initialTab,
  directorsPass = false,
  onWarpWing,
  onClose,
}) => {
  const available = NOTES.filter((n) => collectedNoteIds.includes(n.id));
  const [activeTab, setActiveTab] = useState<'blueprint' | 'records'>(
    initialNoteId ? 'records' : initialTab ?? 'blueprint'
  );
  const [selectedId, setSelectedId] = useState<string>(
    initialNoteId && collectedNoteIds.includes(initialNoteId)
      ? initialNoteId
      : available[0]?.id ?? ''
  );
  const [blueprintError, setBlueprintError] = useState(false);

  const selectedNote = available.find((n) => n.id === selectedId) ?? null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/90 p-2.5 sm:p-4 md:p-8 text-[#E8E6E1]">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-[#2C3540] bg-[#090B0E]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E242B] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Compass className="h-4 w-4 text-[#F59E0B] shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Wretchwood State Hospital — Case Blueprint &amp; Diary
            </h2>
            <span className="font-mono-osd text-[11px] sm:text-xs text-[#9CA3AF] tabular-nums">
              {available.length} of {NOTES.length} Records
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-[#232A33] bg-[#0E1217]">
              <button
                type="button"
                onClick={() => setActiveTab('blueprint')}
                className={`px-3 py-1.5 font-mono-osd text-xs transition-colors whitespace-nowrap ${
                  activeTab === 'blueprint'
                    ? 'bg-[#F59E0B] font-semibold text-black'
                    : 'text-[#D1D5DB] hover:text-white'
                }`}
              >
                Case Map &amp; Board
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('records')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono-osd text-xs transition-colors whitespace-nowrap ${
                  activeTab === 'records'
                    ? 'bg-[#F59E0B] font-semibold text-black'
                    : 'text-[#D1D5DB] hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Diary &amp; Logs
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#14181F] px-3 py-1.5 font-mono-osd text-xs text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
        </div>

        {/* Current Location Strip (+ Wing Warp when Director's Pass active) */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-[#1E242B] bg-[#0E1217] px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 font-mono-osd text-xs">
            <MapPin className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
            <span className="text-[#F59E0B]">{ZONE_METADATA[currentZone].title.toUpperCase()}</span>
            <span className="text-[#4B5563]">·</span>
            <span className="text-white">{areaLabel}</span>
          </div>

          {directorsPass && onWarpWing && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-osd text-[10px] text-[#F59E0B] mr-1">WARP:</span>
              {WING_WARPS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onWarpWing(w.id)}
                  className="border border-[#2C3540] bg-[#14181F] px-2 py-1 font-mono-osd text-[10px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white whitespace-nowrap shrink-0"
                >
                  {w.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === 'blueprint' ? (
          <div className="vhs-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {hud && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border border-[#2C3540] bg-[#0E1217] p-3.5 space-y-2">
                  <div className="flex items-center justify-between font-mono-osd text-xs">
                    <span className="font-semibold text-[#F59E0B]">MAIN CASE // ELIZABETH FRANKLIN (1978)</span>
                    <span className={hud.elizabethTruthSolved ? 'text-[#10B981]' : 'text-[#9CA3AF]'}>
                      {hud.elizabethTruthSolved ? 'EXPOSED' : 'ACTIVE'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono-osd text-[11px]">
                    {[
                      { label: 'Brass Crucifix (1F Lockers)', ok: hud.hasCrucifix },
                      { label: `Alvaro Exorcism Notes (${hud.exorcismNotesCount}/2)`, ok: hud.exorcismNotesCount >= 2 },
                      { label: 'Surgical Records (OR)', ok: hud.hasSurgicalRecords },
                      { label: 'Boiler Wall & Banish Marbas', ok: hud.elizabethWallInspected && hud.marbasExorcised },
                    ].map((row) => (
                      <div key={row.label} className={`flex items-center gap-1.5 ${row.ok ? 'text-[#10B981]' : 'text-[#9CA3AF]'}`}>
                        <Check className={`h-3 w-3 shrink-0 ${row.ok ? 'text-[#10B981]' : 'text-[#2C3540]'}`} />
                        <span className="truncate">{row.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-[#2C3540] bg-[#0E1217] p-3.5 space-y-2">
                  <div className="flex items-center justify-between font-mono-osd text-xs">
                    <span className="font-semibold text-[#F59E0B]">SUBPLOT // PATIENT 1976-DELTA (ELENA V.)</span>
                    <span className={hud.elenaTruthSolved ? 'text-[#10B981]' : 'text-[#9CA3AF]'}>
                      {hud.elenaTruthSolved ? 'EXPOSED' : 'ACTIVE'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono-osd text-[11px]">
                    {[
                      { label: 'Room 204 Visitation Log (2F)', ok: hud.room204Investigated },
                      { label: '20A Fuse (Boiler / Lab Light)', ok: hud.boilerPowerOn },
                      { label: 'Thorne Basement Diary & Ledger', ok: hud.thorneLabInspected },
                      { label: 'Mortuary Ash Pit Crawlspace', ok: hud.ashPitInspected },
                    ].map((row) => (
                      <div key={row.label} className={`flex items-center gap-1.5 ${row.ok ? 'text-[#10B981]' : 'text-[#9CA3AF]'}`}>
                        <Check className={`h-3 w-3 shrink-0 ${row.ok ? 'text-[#10B981]' : 'text-[#2C3540]'}`} />
                        <span className="truncate">{row.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="border border-[#2C3540] bg-[#050608] p-2 sm:p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono-osd text-[11px] text-[#9CA3AF]">
                <span className="text-[#F59E0B]">WRETCHWOOD STATE HOSPITAL — FLOOR 1F ARCHITECTURAL PLAN</span>
                <span>CONNECTS TO 2F PATIENT LIFT &amp; SUB-LEVEL BASEMENT</span>
              </div>
              {blueprintError ? (
                <div className="flex min-h-[220px] items-center justify-center border border-[#1E242B] bg-[#0E1217] p-6 text-center font-mono-osd text-xs text-[#9CA3AF]">
                  Architectural blueprint sheet unavailable. Use the wing directory below for navigation.
                </div>
              ) : (
                <img
                  src="/assets/aistudio/elevatorx_abc3235c.jpg"
                  alt="Wretchwood State Hospital First Floor Blueprint"
                  referrerPolicy="no-referrer"
                  onError={() => setBlueprintError(true)}
                  className="mx-auto max-h-[46dvh] w-full object-contain bg-[#EAE5D9]"
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {WING_DIRECTORY.map((wing) => (
                <div key={wing.name} className="border border-[#232A33] bg-[#0E1217] p-3 space-y-1">
                  <div className="font-mono-osd text-[10px] tracking-wider text-[#F59E0B] uppercase">
                    {wing.sector}
                  </div>
                  <div className="text-xs font-semibold text-white">{wing.name}</div>
                  <p className="text-[11px] leading-relaxed text-[#9CA3AF]">{wing.detail}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-3">
            <div className="vhs-scroll max-h-[24dvh] shrink-0 overflow-y-auto border-b border-[#1E242B] md:max-h-none md:border-b-0 md:border-r">
              {NOTES.map((note) => {
                const owned = collectedNoteIds.includes(note.id);
                const active = note.id === selectedId;
                return (
                  <button
                    key={note.id}
                    type="button"
                    disabled={!owned}
                    onClick={() => owned && setSelectedId(note.id)}
                    className={`flex w-full flex-col items-start gap-1 border-b border-[#1E242B] px-4 py-3 sm:px-5 sm:py-3.5 text-left transition-colors ${
                      !owned
                        ? 'cursor-not-allowed opacity-35'
                        : active
                          ? 'bg-[#14181F] text-white'
                          : 'hover:bg-[#0E1217] text-[#D1D5DB]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between font-mono-osd text-[11px]">
                      <span className={active ? 'text-[#F59E0B]' : 'text-[#9CA3AF]'}>{note.code}</span>
                      <span>{owned ? note.date : 'UNREAD'}</span>
                    </div>
                    <div className="text-sm font-medium">{owned ? note.title : 'Uncollected Facility Log'}</div>
                  </button>
                );
              })}
            </div>

            <div className="vhs-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:col-span-2">
              {selectedNote ? (
                <div className="space-y-4 sm:space-y-5 bg-[#EAE5D9] p-4 sm:p-6 text-[#181614]">
                  <div className="border-b border-black/20 pb-3">
                    <div className="flex items-center justify-between font-mono-osd text-xs text-[#6B2D24]">
                      <span>{selectedNote.code}</span>
                      <span>{selectedNote.date}</span>
                    </div>
                    <h3 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-[#11100E]">
                      {selectedNote.title}
                    </h3>
                    <div className="mt-1 text-xs font-medium text-[#4A4640]">
                      Source: {selectedNote.author}
                    </div>
                  </div>

                  <div className="space-y-3 text-sm leading-relaxed text-[#22201D]">
                    {selectedNote.body.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>

                  {selectedNote.clueHighlight && (
                    <div className="border border-[#B45309]/40 bg-[#F59E0B]/15 p-3 font-mono-osd text-xs font-semibold text-[#181614]">
                      Note: {selectedNote.clueHighlight}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#9CA3AF]">
                  No facility logs collected yet. Inspect folders and clipboards on desks as you explore.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
