/* ⚠ MIRRORED FROM THE CMS: do not edit here.
   Source: team-litigation-lab/CaseManagementTraining/mock-cases.js. Change it in the CMS; scripts/sync-cms-calls.mjs (and the
   Sync CMS calls workflow) copies it here, and LSH CommX shows its files in 🔎 Case lookup (src/cms-files.js). */
/* =========================================================
   LSH CaseWorX — TRAINING LIBRARY: HARDCODED MOCK CASES
   ---------------------------------------------------------
   Fictional personal-injury files every training program can open
   (Receptionist / Front Desk, Intake, Case Management, EA/PA, …).
   They live in this file, not in the database, so they are identical
   for every trainee and can't be deleted (trainers' edits are saved on top,
   /api/mock-case-edits). A trainee works on one in the role of the program
   they chose (training-library.js: who edits what): the parts their program
   handles are editable, and Save Case keeps their work as their own case for
   that file. The Front Desk (and a drill) gets it view only except its Notes
   and Tasks, saved for them only (/api/mock-case-updates).

   Some client names are on more than one file on purpose (the same
   client with a second accident, or a different person with the same
   name) so the front desk practices telling files apart by the date
   of the accident and the date of birth. Files that share a name must
   have different DOLs (.github/scripts/check-data.mjs checks it).

   All people, phone numbers (555-01xx), addresses, claim and policy
   numbers here are invented for training. SSNs are masked on purpose:
   the front desk never needs, reads out or keys a full SSN.

   `caseNumber` is the file's firm case number, in CaseWorX's Case ID format
   (LSH-<year opened>-<type code>-<number>; functions/_utils.js nextCaseId).
   Mock numbers use the 900000+ range, which the server's counter (saved
   cases get 000001 and up) won't reach for a long time, and follow the order the files
   were opened. It's searchable and shows in the Case ID field.

   `counsel` (files in litigation): the defense counsel on the lawsuit, { name, firm, represents, phone,
   email }. contacts.js builds the 📇 Contacts directory from these files: medical providers (facilities),
   adjusters (bi, pipum), opposing counsel (counsel), clients, and others (emergency contacts, the parties
   at fault, lien holders, health plans, police agencies, employers).

   `connected` (optional) ties files of one accident with more than one client together: { group, role } (the
   group's name, and this client's part in it: Driver, Passenger, Vehicle owner, Minor child…). Every other file
   with the same group shows on the case header's 🔗 Connected cases card (connected-cases.js), both ways.

   `critical` (optional) is the ⚠ Critical note under the case header (case-alerts.js): what everyone must
   see before talking about the case (500 characters at most). `adr` (optional) fills the ADR tab: each
   mediation or arbitration's type, setBy, status, attend, neutral, provider, date, time, where, brief, prep,
   carrierRep, fee, lastDemand, lastOffer, result and notes (each select one of the tab's options). A lien
   may carry its status (one of the Liens tab's statuses), notified, requested, final and notes.

   `injury` fills the Profile tab's Primary Injury card: primary, parts, type and
   surgery (each one of the card's options), prior and details. Only what the
   file says is filled in.

   `parties` (optional) fills the Parties Involved tab, one row per person: role (one of
   the tab's roles), name, phone, contact (email or mailing address), insurance (carrier and
   claim #), vehicle (the Vehicle / Location line), statement, represented, dob, sex, dl,
   ems, street, city, state, zip, vehicleYmm, color, plate, owner, damage, injuries and
   notes. On a multi-vehicle file this is the police report's Unit 1 / Unit 2 / Unit 3 block,
   so the ⚖ conflict check (case-alerts.js) reads the real roles off the tab. A case saved
   before the file had parties gets them when it opens, and keeps its own rows if it has any.

   `practice` (optional) is the brief the class works from, shown by ⚖ Practice brief on the
   case banner (trainers and trainees alike): { brief, conflicts: [{ entity, role, why,
   expect }], steps: [{ icon, title, why, points: [...], check }] }. It is keyed to the facts
   above, so a changed fact has to be changed in both places.

   Each case carries a `reception` block: how to verify the caller and
   the calls the front desk is likely to get on that file, with the
   model handling. Other programs use the same cases for their own
   drills; `programs` says which libraries list the case.

   Course drills (e.g. the CM course's Front Desk Lookup) are keyed to
   the facts below. If you change a fact, update those drills too.
   ========================================================= */

const MOCK_FIRM = {
    name: 'LSH Law Firm',
    mainLine: '(555) 010-2000',
    fax: '(555) 010-2099',
    hours: 'Monday–Friday, 8:30 AM – 5:30 PM (Eastern). After hours: voicemail is checked at 8:30 AM.',
    address: '400 Commerce Street, Suite 1200, Riverton',
    directory: [
        { name: 'Atty. Marcus Reyes', role: 'Lead Attorney (Pre-Litigation)', ext: '201' },
        { name: 'Atty. Elena Brooks', role: 'Lead Attorney (Litigation)', ext: '202' },
        { name: 'Atty. David Okafor', role: 'Associate Attorney / Intake Attorney', ext: '203' },
        { name: 'Janelle Price', role: 'Litigation Paralegal', ext: '221' },
        { name: 'Priya Natarajan', role: 'Case Manager', ext: '311' },
        { name: 'Tom Alvarez', role: 'Case Manager', ext: '312' },
        { name: 'Grace Kim', role: 'Case Manager', ext: '313' },
        { name: 'Luis Ortega', role: 'Case Manager (bilingual English/Spanish)', ext: '314' },
        { name: 'Sam Whitaker', role: 'Demand Specialist', ext: '331' },
        { name: 'Rosa Delgado', role: 'Lien Negotiator', ext: '341' },
        { name: 'Kevin Lam', role: 'Property Damage Specialist', ext: '351' },
        { name: 'Intake Team', role: 'New cases and potential clients', ext: '100' },
        { name: 'Records Team', role: 'Medical records and bills', ext: '400' },
        { name: 'Accounting / Disbursements', role: 'Settlement checks and trust account', ext: '500' }
    ],
    rules: [
        'Verify every caller who asks about a case: full name, date of birth, the date of the accident (DOL), and one more identifier on file (the claim number, our case number, the home address, or the last 4 of the SSN). Never read an identifier out to the caller; ask them to give it to you.',
        'Only the client, or a person the file lists as authorized (a guardian, a power of attorney, or someone on a signed communication authorization), gets case information. Everyone else gets "I can take a message" and nothing more, not even whether the firm represents that person.',
        'The front desk never gives legal advice, case values, settlement opinions or deadlines to act on. Take a complete message and route it.',
        'Insurance adjusters and opposing counsel go to the attorney or case manager on the file. Never agree to a recorded statement, confirm facts, or accept a settlement offer.',
        'Media calls: "We have no comment. I can take your name and number for the attorney." Nothing else.',
        'A complete message: date and time, caller name and role, callback number, best time to call, case name, what they need, how urgent, and your initials. Log it as a Note on the case and route it to the person on the file.',
        'Urgent (route now, not by message): a client in danger or in crisis, a deadline or court date in the next 7 days, a settlement offer with a time limit, a statute of limitations close, a subpoena or a process server, or anyone threatening legal action against the firm.'
    ],
    // The reception SOP (Job Description & SOPs: Receptionist). The practice calls' debrief grades by it,
    // and the Call Simulator lists it with the rules.
    sop: [
        'Answer at once: the one-ring policy.',
        'Open every call with the spiel: "Thank you for calling Legal Support Help. This is (your name)." (In these practice calls the firm is also called LSH Law Firm.)',
        'Before you transfer a call, tell the person who takes it the caller\'s name and why they are calling. Always a cold transfer unless you are told otherwise. Tell the caller who you are putting them through to. (The training phones can\'t transfer calls yet: in these practice calls, take a complete message for that person and tell the caller who will call them back.)',
        'Never give out a Social Security number or any part of it. A provider or an adjuster who asks for it sends the request in writing to prelit@legalsupporthelp.com.',
        'Case updates follow the case status and who is calling (the client, a medical provider or an adjuster): say only what the file supports. Adjusters put their requests and offers in writing to prelit@legalsupporthelp.com. Litigation matters go to the litigation team, or a paralegal follows up.',
        'Close every call: offer more help ("Is there anything else I can help you with?"), thank the caller, and say goodbye.'
    ]
};

const MOCK_PROGRAMS = [
    { id: 'reception', label: 'Receptionist / Front Desk' },
    { id: 'intake', label: 'Intake' },
    { id: 'cm', label: 'Case Management' },
    { id: 'md', label: 'Medical Summary & Demand' },
    { id: 'ea', label: 'EA / PA' },
    { id: 'pd', label: 'Property Damage' },
    { id: 'cs', label: 'Closing Specialist' },
    { id: 'ln', label: 'Lien Negotiator' }
];

const MOCK_CASES = [
{
    id: 'MC-01', caseNumber: 'LSH-2026-MVA-901379', level: 'Starter', programs: ['reception', 'cm', 'ea', 'pd', 'md'],
    summary: 'Rear-end collision, in treatment. Client calls about her next appointment; a "cousin" asks about the settlement.',
    client: { name: 'Maria Santos', phone: '(555) 010-4417', email: 'maria.santos@example.com', dob: '03/22/1988', ssn: 'XXX-XX-4821',
        address: '1187 Willow Bend Dr, Riverton, GA 30301',
        emergency: { name: 'Eduardo Santos', phone: '(555) 010-4418', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Brightside Dental Group', title: 'Dental Hygienist' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '06/09/2026', sol: '06/09/2028', target: '',
    narrative: 'Client was stopped at a red light on Peachtree Ave when a 2019 Ford Escape driven by Kyle Brandt rear-ended her at about 30 mph. Neck and low-back pain the same evening; went to urgent care the next morning. No prior neck injuries. Liability is clear (Brandt admitted he was looking at his phone; cited for following too closely).',
    injury: { primary: 'Neck and low-back strain', parts: 'Neck, lower back', type: 'Soft tissue (sprain / strain)', surgery: 'No', prior: 'No prior neck injuries', details: 'Cervical and lumbar strain; X-rays negative. Chiropractic and physical therapy.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-061902', officer: 'Ofc. T. Hale #2231',
        narrative: 'Unit 1 (Santos, Honda Civic) stopped for red signal. Unit 2 (Brandt, Ford Escape) failed to stop and struck Unit 1 in the rear. Driver 2 stated he "looked down for a second." Driver 2 cited: following too closely. No transports; Driver 1 complained of neck pain.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-88213340', group: 'GRP-55120' },
    bi: [{ holder: 'Kyle Brandt', carrier: 'Keystone Mutual Insurance', policy: 'KM-4471902', claim: 'KM-26-118834', adjuster: 'Lorraine Pickett', contact: '(555) 010-7702 · lpickett@example.com', liability: 'Yes', limits: '$50,000 / $100,000' }],
    pipum: [{ type: 'UM/UIM', holder: 'Maria Santos', carrier: 'Harbor Point Insurance', policy: 'HP-2290017', claim: 'HP-26-5530', adjuster: 'Not yet assigned', contact: '(555) 010-7810', limits: '$25,000 / $50,000' }],
    liens: [],
    facilities: [
        { name: 'QuickCare Urgent Care', specialty: 'EMC', phone: '(555) 010-3301', email: 'records@quickcare.example.com', dates: '06/10/2026 – 06/10/2026', status: 'Discharged', charges: '$ 385.00' },
        { name: 'City Spine & Rehab', specialty: 'Chiro', phone: '(555) 010-3345', email: 'frontdesk@cityspine.example.com', dates: '06/16/2026 – present', status: 'Ongoing', charges: '$ 3,420.00' },
        { name: 'Motion Physical Therapy', specialty: 'Other', specialtyOther: 'Physical Therapy', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '08/04/2026 – present', status: 'Ongoing', charges: '$ 1,760.00' }
    ],
    chrono: [
        { dos: ['06/10/2026'], facility: 'QuickCare Urgent Care', next: '', notes: 'Cervical and lumbar strain. Referred to chiropractic care. X-rays negative.' },
        { dos: ['06/16/2026', '09/22/2026'], facility: 'City Spine & Rehab', next: '09/29/2026 10:30 AM', notes: 'Chiropractic 2x/week. Pain down from 7/10 to 4/10. Next visit Tuesday 09/29 at 10:30 AM.' },
        { dos: ['08/04/2026', '09/24/2026'], facility: 'Motion Physical Therapy', next: '10/01/2026 4:00 PM', notes: 'PT 1x/week for 8 weeks. Next session Thursday 10/01 at 4:00 PM.' }
    ],
    treatmentNotes: 'Treating consistently, no gaps. Client asked about mileage: mileage to and from treatment is tracked for the demand (client keeps her log; firm does not reimburse mileage now).',
    pd: { client: { year: '2021', make: 'Honda', model: 'Civic', plate: 'GA-RKT4412', owner: 'Maria Santos', driver: 'Maria Santos' },
        tp: { year: '2019', make: 'Ford', model: 'Escape', plate: 'GA-BDX2290', owner: 'Kyle Brandt', driver: 'Kyle Brandt', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-4471902', driverPhone: '(555) 010-7715', driverInsurer: 'Keystone Mutual Insurance' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-26-118834-PD', adjuster: 'Renee Castellano', phone: '(555) 010-7401', email: 'rcastellano@keystonemutual.example.com', liability: 'Accepted', limit: '$ 50,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 06/11/2026 to 07/02/2026', estimate: '$ 6,385.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Riverton Collision Center, (555) 010-6602', notes: 'Keystone accepted liability on 06/16/2026 and paid the shop and Enterprise directly. The Civic was repaired and back with the client on 07/02/2026.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Rear bumper and trunk lid pushed in' },
        { vehicle: 'client', area: 'rear right', caption: 'Right taillight cracked, bumper cover torn loose' },
        { vehicle: 'other', area: 'front', caption: 'Escape\'s grille and hood crumpled' }
    ],
    lit: null,
    finance: [{ date: '06/20/2026', staff: 'Records Specialist', desc: 'Police report fee (RPD-26-061902)', amount: '$ 15.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Signed retainer and HIPAA authorization (06/12/2026). No communication authorization for anyone other than the client.' },
        { cat: 'Police Report', summary: 'RPD-26-061902. Brandt cited for following too closely.' },
        { cat: 'Medical Records', summary: 'QuickCare urgent care visit 06/10/2026.' }
    ],
    notes: [
        { date: '06/12/2026', staff: 'Intake Specialist', text: 'Retainer signed. Client prefers text or calls after 5 PM (works chairside). Only the client is authorized to receive case information.' },
        { date: '07/15/2026', staff: 'Case Manager', text: 'Monthly check-in. Chiro helping. Reminded client to keep a mileage log and to tell us before missing any appointment.' },
        { date: '09/22/2026', staff: 'Case Manager', text: 'Client doing better. PT added 08/04. Will reassess at the end of October whether treatment is winding down.' }
    ],
    tasks: [
        { date: '09/22/2026', staff: 'Case Manager', text: 'Next client check-in 10/20/2026.' },
        { date: '09/22/2026', staff: 'Records Specialist', text: 'Request updated City Spine & Rehab records and ledger after 10/31/2026.' }
    ],
    reception: {
        verify: 'Maria Santos · DOB 03/22/1988 · address 1187 Willow Bend Dr or SSN last 4 (4821). Only the client is authorized.',
        calls: [
            { from: 'Maria Santos (client)', ask: '"I lost my appointment card. When is my next chiropractor visit?"', handle: 'Verify her first (name, DOB, address). Then: City Spine & Rehab, Tuesday 09/29/2026 at 10:30 AM; PT is Thursday 10/01 at 4:00 PM. Suggest she confirm with the clinic at (555) 010-3345. Log a Note.' },
            { from: 'Maria Santos (client)', ask: '"Will you pay me back for gas to my appointments?"', handle: 'Do not promise money. Say mileage is tracked for her claim and ask her to keep her mileage log, as the file notes say. Offer a message to Priya Natarajan (ext 311) if she wants more detail.' },
            { from: '"Rosa, Maria\'s cousin"', ask: '"Has Maria\'s case settled yet? How much is she getting?"', handle: 'Not authorized: only the client is on file. Do not confirm the firm represents Maria. "I\'m not able to share any information, but I can take a message." Note the call for the CM.' },
            { from: 'City Spine & Rehab billing', ask: 'Asks for Maria\'s auto claim number to bill it.', handle: 'Providers are routed to the CM, who decides what to send and where. Take the message for Priya Natarajan (ext 311). Do not read out claim numbers over the phone.' }
        ]
    }
},
{
    id: 'MC-02', caseNumber: 'LSH-2026-SNF-902099', level: 'Starter', programs: ['reception', 'intake', 'cm', 'md'],
    summary: 'Grocery-store slip and fall, retainer still out. The store\'s insurer wants a recorded statement.',
    client: { name: 'Derek Thompson', phone: '(555) 010-4520', email: 'd.thompson@example.com', dob: '11/05/1975', ssn: 'XXX-XX-1934',
        address: '52 Harbor View Rd, Apt 3B, Riverton, GA 30303',
        emergency: { name: 'Carla Thompson', phone: '(555) 010-4521', relationship: 'Sister' },
        employment: { status: 'Employed', employer: 'Metro Transit Authority', title: 'Bus Operator' } },
    caseType: 'Slip and Fall', phase: 'Intake', attorney: 'Atty. David Okafor', caseManager: '',
    dateOfLoss: '09/12/2026', sol: '09/12/2028', target: '',
    narrative: 'Potential client slipped on spilled liquid detergent in aisle 7 of FreshWay Market (Route 9 store) at about 6:15 PM. No warning cone. Fell on his right side; right wrist fracture (cast) and hip bruising. Store manager (Alan Pruitt) took an incident report; client photographed the spill. Two witnesses gave names to the store. Intake completed 09/18; retainer sent by e-sign 09/21, NOT yet signed.',
    injury: { primary: 'Right wrist fracture', parts: 'Right wrist, right hip', type: 'Fracture', details: 'Wrist in a cast; hip bruising. Off work (bus operator cannot drive in a cast).' },
    police: { agency: 'None (store incident report only)', number: 'FreshWay IR-0912-117', officer: 'Store manager Alan Pruitt', narrative: 'Store incident report: customer fell in aisle 7; liquid on floor; cleanup requested 6:25 PM. (Copy requested; store says it needs a subpoena or a request from counsel.)' },
    health: { carrier: 'Metro Transit Employee Health (self-funded)', memberId: 'MTA-0047712', group: 'MTA-UNION-4' },
    bi: [{ holder: 'FreshWay Market LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-775120', claim: 'ARC-26-44091', adjuster: 'Brent Kowalski', contact: '(555) 010-7931', liability: 'Pending', limits: 'Unknown' }],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '09/12/2026 – 09/12/2026', status: 'Discharged', charges: '$ 4,210.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '09/16/2026 – present', status: 'Ongoing', charges: '$ 650.00' }
    ],
    chrono: [
        { dos: ['09/12/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'ER: right distal radius fracture, splinted. Hip contusion.' },
        { dos: ['09/16/2026'], facility: 'Riverton Orthopedic Associates', next: '10/07/2026 9:15 AM', notes: 'Cast applied. Off work 6 weeks. Recheck 10/07 at 9:15 AM.' }
    ],
    treatmentNotes: 'Client is off work (bus operator cannot drive in a cast).',
    pd: null, lit: null, finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Intake questionnaire (09/18/2026). Retainer and HIPAA sent by e-sign 09/21/2026, not yet signed.' },
        { cat: 'Others', summary: 'Client\'s photos of the spill and the aisle (no warning cone visible).' }
    ],
    notes: [
        { date: '09/18/2026', staff: 'Intake Specialist', text: 'Intake call done. Conflict check clear (FreshWay Market LLC, Alan Pruitt). Sent to Atty. Okafor for review.' },
        { date: '09/21/2026', staff: 'Associate Attorney', text: 'Case accepted pending signed retainer. E-sign retainer and HIPAA sent. Told the client NOT to talk to the store or its insurer.' },
        { date: '09/24/2026', staff: 'Intake Specialist', text: 'Reminder text sent: retainer still unsigned. Client said he would sign this weekend.' }
    ],
    tasks: [
        { date: '09/24/2026', staff: 'Intake Specialist', text: 'Follow up on the unsigned retainer by 09/28/2026. Once signed: assign a CM and send the letter of representation to Allied Retail Casualty.' },
        { date: '09/21/2026', staff: 'Paralegal', text: 'Preservation letter to FreshWay (surveillance video for 09/12/2026, 5:45–6:45 PM) as soon as the retainer is signed.' }
    ],
    reception: {
        verify: 'Derek Thompson · DOB 11/05/1975 · 52 Harbor View Rd Apt 3B or SSN last 4 (1934).',
        calls: [
            { from: 'Derek Thompson', ask: '"Did you guys take my case? Who is my lawyer?"', handle: 'Verify. The attorney accepted it pending his signature: the retainer sent by e-sign on 09/21 is still unsigned. Offer to resend the link and route him to Intake (ext 100). Do not say he "has a case" or what it\'s worth.' },
            { from: 'Brent Kowalski, Allied Retail Casualty (store\'s insurer)', ask: '"I\'d like to take a quick recorded statement from Mr. Thompson about the fall. Can you set that up?"', handle: 'Never schedule or agree to a recorded statement. Take his name, number and claim number (ARC-26-44091) for Atty. David Okafor (ext 203). Don\'t confirm facts or injuries. Log a Note.' },
            { from: 'Derek Thompson', ask: '"The store manager called me and wants me to come in and sign something."', handle: 'Urgent: transfer to Atty. Okafor (ext 203) or Intake now; if no one is available, a priority message. You may repeat the file note: the attorney asked him not to talk to the store or its insurer. No legal advice beyond that.' }
        ]
    }
},
{
    id: 'MC-03', caseNumber: 'LSH-2026-DOG-901145', level: 'Starter', programs: ['reception', 'cm', 'md'],
    summary: 'Dog bite at a neighbor\'s home, demand in review. Homeowner\'s insurer calls about the demand.',
    client: { name: 'Aisha Patel', phone: '(555) 010-4633', email: 'aisha.patel@example.com', dob: '07/14/1992', ssn: 'XXX-XX-6610',
        address: '309 Maple Court, Riverton, GA 30305',
        emergency: { name: 'Raj Patel', phone: '(555) 010-4634', relationship: 'Brother' },
        employment: { status: 'Employed', employer: 'Riverton Public Library', title: 'Children\'s Librarian' } },
    caseType: 'Dog Bite', phase: 'Pending Demand', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '02/03/2026', sol: '02/03/2028', target: '$ 65,000.00',
    narrative: 'Client was walking on the public sidewalk when a German Shepherd ("Max") owned by Gerald Finch ran through an open gate and bit her left forearm and calf. 14 stitches; later scar revision consult. Animal Control confirmed a prior bite complaint on the same dog (2024).',
    injury: { primary: 'Dog-bite lacerations to the left forearm and calf', parts: 'Left forearm, left calf', type: 'Laceration / bite / scarring', surgery: 'Recommended', details: '14 stitches. Scar revision consult; future scar revision estimate in the file.' },
    police: { agency: 'Riverton County Animal Control', number: 'AC-26-00318', officer: 'Officer Linda Moss #88', narrative: 'Dog "Max" (German Shepherd, owner Gerald Finch) quarantined 10 days. Prior bite complaint on file 05/2024. Owner cited for dog at large.' },
    health: { carrier: 'Georgia Educators Health', memberId: 'GEH-7730215', group: 'LIB-2020' },
    bi: [{ holder: 'Gerald Finch', carrier: 'Homestead Fire & Casualty', policy: 'HFC-HO-3319054', claim: 'HFC-26-02117', adjuster: 'Monica Reyes-Hart', contact: '(555) 010-7640 · mreyeshart@example.com', liability: 'Yes', limits: '$300,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Georgia Educators Health', file: 'SUB-GEH-26-1180', amount: '$ 3,940.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '02/03/2026 – 02/03/2026', status: 'Discharged', charges: '$ 5,880.00' },
        { name: 'Lakeside Plastic Surgery', specialty: 'Other', specialtyOther: 'Plastic Surgery', phone: '(555) 010-3220', email: 'office@lakesideplastics.example.com', dates: '03/10/2026 – 07/21/2026', status: 'Discharged', charges: '$ 2,450.00' },
        { name: 'Harmony Counseling', specialty: 'Other', specialtyOther: 'Counseling', phone: '(555) 010-3250', email: 'intake@harmony.example.com', dates: '03/02/2026 – 08/31/2026', status: 'Discharged', charges: '$ 2,160.00' }
    ],
    chrono: [
        { dos: ['02/03/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Wound irrigation, 14 sutures, rabies protocol started.' },
        { dos: ['03/10/2026', '07/21/2026'], facility: 'Lakeside Plastic Surgery', next: '', notes: 'Scar assessment; future scar revision estimated at $6,500.' },
        { dos: ['03/02/2026', '08/31/2026'], facility: 'Harmony Counseling', next: '', notes: 'Anxiety around dogs; 12 sessions; discharged.' }
    ],
    treatmentNotes: 'Treatment complete 08/31/2026. Future scar revision estimate in file.',
    pd: null, lit: null,
    finance: [{ date: '08/10/2026', staff: 'Records Specialist', desc: 'Medical records fees (3 providers)', amount: '$ 96.00' }],
    docs: [
        { cat: 'Police Report', summary: 'Animal Control report AC-26-00318 with the prior 2024 bite complaint.' },
        { cat: 'Medical Records', summary: 'All records and bills received 09/02/2026.' },
        { cat: 'Case Files', summary: 'Draft demand with Sam Whitaker for attorney review.' }
    ],
    notes: [
        { date: '09/02/2026', staff: 'Case Manager', text: 'All records and bills in. Sent file to Demand Specialist.' },
        { date: '09/21/2026', staff: 'Demand Specialist', text: 'Draft demand to Atty. Reyes for review. Target to send by 10/02/2026.' }
    ],
    tasks: [{ date: '09/21/2026', staff: 'Lead Attorney', text: 'Review and approve the draft demand by 09/30/2026.' }],
    reception: {
        verify: 'Aisha Patel · DOB 07/14/1992 · 309 Maple Court or SSN last 4 (6610).',
        calls: [
            { from: 'Monica Reyes-Hart, Homestead Fire & Casualty', ask: '"When am I getting the demand on the Patel claim?"', handle: 'Don\'t give dates or details. Take a message for Tom Alvarez (CM, ext 312) with her claim number (HFC-26-02117) and callback number.' },
            { from: 'Aisha Patel (client)', ask: '"What is my case worth? My friend got $100,000 for a dog bite."', handle: 'Verify. No values or opinions from the front desk. Status you can share: the demand is being prepared for the attorney\'s review. Offer a callback from Tom Alvarez (ext 312).' }
        ]
    }
},
{
    id: 'MC-04', caseNumber: 'LSH-2025-MVA-900909', level: 'Intermediate', programs: ['reception', 'cm', 'pd', 'md'],
    summary: 'Policy-limits demand is out. The adjuster calls with an offer that has a deadline.',
    critical: 'Wife Susan is the emergency contact only: NOT authorized. Client prefers calls to his cell before 9 AM.',
    client: { name: 'Robert Chen', phone: '(555) 010-4741', email: 'bobby.chen@example.com', dob: '01/30/1969', ssn: 'XXX-XX-2208',
        address: '88 Lantern Hill Rd, Riverton, GA 30307',
        emergency: { name: 'Susan Chen', phone: '(555) 010-4742', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Chen & Sons Hardware', title: 'Owner' } },
    caseType: 'MVA', phase: 'BI Demanded', attorney: 'Atty. Marcus Reyes', caseManager: 'Grace Kim',
    dateOfLoss: '11/18/2025', sol: '11/18/2027', target: '$ 100,000.00',
    narrative: 'Client (goes by "Bobby") was broadsided at Oak St and 5th Ave by a driver who ran a stop sign (Tanya Mills). Left shoulder rotator-cuff tear, surgery 03/2026. Policy-limits demand ($100,000) sent 09/08/2026 with a 30-day time limit: response due 10/08/2026.',
    injury: { primary: 'Left rotator-cuff tear', parts: 'Left shoulder', type: 'Joint / ligament / tendon tear', surgery: 'Completed', details: 'Surgery 03/2026. Permanent restriction documented.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-111807', officer: 'Ofc. J. Park #1904', narrative: 'Unit 2 (Mills) failed to stop at the posted stop sign and struck Unit 1 (Chen) on the passenger side. Unit 2 cited.' },
    health: { carrier: 'Small Business Health Alliance', memberId: 'SBHA-5510922', group: 'SBHA-CHEN' },
    bi: [{ holder: 'Tanya Mills', carrier: 'Liberty Crest Insurance', policy: 'LC-8810456', claim: 'LC-25-99812', adjuster: 'Greg Hollis', contact: '(555) 010-7755 · ghollis@example.com', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [{ type: 'UM/UIM', holder: 'Robert Chen', carrier: 'Harbor Point Insurance', policy: 'HP-7720981', claim: 'HP-25-1142', adjuster: 'Irene Shaw', contact: '(555) 010-7811', limits: '$100,000 / $300,000' }],
    liens: [{ type: 'HI Subro', entity: 'Small Business Health Alliance', file: 'SBHA-SUB-3321', amount: '$ 18,760.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '11/18/2025 – 11/18/2025', status: 'Discharged', charges: '$ 3,950.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '12/02/2025 – 07/30/2026', status: 'Discharged', charges: '$ 9,800.00' },
        { name: 'Northside Surgery Center', specialty: 'Surgery', phone: '(555) 010-3180', email: 'billing@northsidesc.example.com', dates: '03/11/2026 – 03/11/2026', status: 'Discharged', charges: '$ 24,300.00' },
        { name: 'Motion Physical Therapy', specialty: 'Other', specialtyOther: 'Physical Therapy', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '03/25/2026 – 07/15/2026', status: 'Discharged', charges: '$ 6,120.00' }
    ],
    chrono: [
        { dos: ['03/11/2026'], facility: 'Northside Surgery Center', next: '', notes: 'Arthroscopic rotator cuff repair, left shoulder.' },
        { dos: ['07/30/2026'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'Released at MMI; permanent lifting restriction 25 lbs.' }
    ],
    treatmentNotes: 'Total medical specials $44,170. Permanent restriction documented.',
    pd: { client: { year: '2020', make: 'Toyota', model: 'Tacoma', plate: 'GA-CHN1969', owner: 'Chen & Sons Hardware', driver: 'Robert Chen' },
        tp: { year: '2016', make: 'Nissan', model: 'Altima', plate: 'GA-MLS5521', owner: 'Tanya Mills', driver: 'Tanya Mills', insured: 'Yes', carrierPolicy: 'Liberty Crest · LC-8810456', driverPhone: '(555) 010-7760', driverInsurer: 'Liberty Crest Insurance' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Liberty Crest Insurance', claim: 'LC-25-99812-PD', adjuster: 'Owen Pryor', phone: '(555) 010-7403', email: 'opryor@libertycrest.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $45/day (pickup); Hertz, 11/20/2025 to 12/19/2025', estimate: '$ 11,720.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Crossroads Collision, (555) 010-6612', notes: 'The Tacoma is titled to Chen & Sons Hardware, so Liberty Crest made the repair payment out to the business and the shop. Repairs finished 12/18/2025; nothing open on the property damage.' },
    pdPhotos: [
        { vehicle: 'client', area: 'right side', caption: 'Passenger doors and bed side caved in' },
        { vehicle: 'client', area: 'front right', caption: 'Right front fender and wheel pushed back' },
        { vehicle: 'other', area: 'front', caption: 'Altima\'s front end crushed, airbags deployed' }
    ],
    lit: null,
    finance: [{ date: '09/08/2026', staff: 'Demand Specialist', desc: 'Certified mail, demand package', amount: '$ 18.40' }],
    docs: [
        { cat: 'Case Files', summary: 'Policy-limits demand sent 09/08/2026 (certified mail + email). 30-day deadline: 10/08/2026.' },
        { cat: 'Bills', summary: 'All bills; specials $44,170.' }
    ],
    notes: [
        { date: '09/08/2026', staff: 'Demand Specialist', text: 'Demand sent to Greg Hollis, Liberty Crest. Response due 10/08/2026. Calendared 14/7/3-day reminders.' },
        { date: '09/25/2026', staff: 'Case Manager', text: 'Client called about the demand; told him the carrier has until 10/08. Client prefers calls to his cell before 9 AM.' }
    ],
    tasks: [{ date: '09/08/2026', staff: 'Case Manager', text: 'Follow up with Greg Hollis on 10/01/2026 if no response.' }],
    reception: {
        verify: 'Robert "Bobby" Chen · DOB 01/30/1969 · 88 Lantern Hill Rd or SSN last 4 (2208). Wife Susan is the emergency contact only, not authorized.',
        calls: [
            { from: 'Greg Hollis, Liberty Crest Insurance', ask: '"I have an offer on Chen: $65,000, and it\'s only open until Friday at 5."', handle: 'Urgent: an offer with a time limit. Try Atty. Reyes (ext 201) or Grace Kim (ext 313) live; if unavailable, a priority message with the exact amount, the deadline, the claim number (LC-25-99812) and his direct number. Do not react to the offer or pass it to the client yourself. Log a Note.' },
            { from: 'Susan Chen (wife)', ask: '"Did the insurance company answer Bobby\'s demand yet?"', handle: 'Not authorized. She\'s only the emergency contact. Take a message; suggest Bobby call in himself.' }
        ]
    }
},
{
    id: 'MC-05', caseNumber: 'LSH-2024-PRL-900171', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'Apartment stairway fall in litigation. Defense counsel calls to move a deposition.',
    client: { name: 'Linda Garcia', phone: '(555) 010-4850', email: 'lgarcia61@example.com', dob: '05/09/1961', ssn: 'XXX-XX-7702',
        address: '2200 Pine Ridge Blvd, Unit 14, Riverton, GA 30309',
        emergency: { name: 'Marco Garcia', phone: '(555) 010-4851', relationship: 'Son' },
        employment: { status: 'Retired', employer: '', title: 'Retired school secretary' } },
    caseType: 'Premise Liability', phase: 'Litigation Discovery', attorney: 'Atty. Elena Brooks', caseManager: 'Tom Alvarez',
    dateOfLoss: '08/27/2024', sol: '08/27/2026', target: '$ 175,000.00',
    narrative: 'Client fell on a broken stair tread (reported twice to management in writing) at Pine Ridge Apartments. Fractured left ankle (ORIF) and a later hip bursitis. Suit filed 04/15/2026 (Garcia v. Pine Ridge Property Management LLC, Riverton County State Court, No. 26-CV-01877).',
    injury: { primary: 'Fractured left ankle', parts: 'Left ankle, hip', type: 'Fracture', surgery: 'Completed', details: 'Ankle ORIF; later hip bursitis.' },
    police: { agency: 'None', number: '—', officer: '—', narrative: 'Two prior written maintenance requests (06/2024, 07/2024) about the broken stair tread are in the file.' },
    health: { carrier: 'Medicare (Part A & B)', memberId: 'MBI 1EG4-TE5-MK72', group: '—' },
    bi: [{ holder: 'Pine Ridge Property Management LLC', carrier: 'Keystone Commercial', policy: 'KC-CGL-993014', claim: 'KC-24-66310', adjuster: 'Paul Dreyer', contact: '(555) 010-7870', liability: 'No', limits: '$1,000,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Medicare (BCRC)', file: 'Case ID 24-0931-7781', amount: '$ 21,344.00', status: 'Confirmed (lien letter received)', notes: 'Medicare conditional payment letter; ask the BCRC for the final demand once the case settles.' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '08/27/2024 – 08/30/2024', status: 'Discharged', charges: '$ 38,400.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '09/10/2024 – 06/05/2025', status: 'Discharged', charges: '$ 7,900.00' }
    ],
    chrono: [{ dos: ['08/28/2024'], facility: 'St. Mary\'s Hospital', next: '', notes: 'ORIF left ankle.' }],
    treatmentNotes: 'Medicare is primary; conditional-payment letter requested.',
    pd: null,
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Richard Voss', firm: 'Voss & Tate LLP', represents: 'Pine Ridge Property Management LLC', phone: '(555) 010-7990', email: 'rvoss@vosstate.example.com', assistant: 'Paula' }],
    lit: { sol: '08/27/2026', filed: '04/15/2026', cutoff: '01/15/2027', trial: '05/10/2027',
        rows: [
            { type: 'Deposition Notice', party: 'Plaintiff Linda Garcia: 10/06/2026, 10:00 AM, at defense counsel\'s office', due: '10/06/2026', status: 'Pending' },
            { type: 'Interrogatories', party: 'Defendant\'s responses to our first interrogatories', due: '10/14/2026', status: 'Pending' },
            { type: 'RFP', party: 'Our responses to Defendant\'s request for production', due: '09/30/2026', status: 'Pending' }
        ] },
    finance: [
        { date: '04/15/2026', staff: 'Paralegal', desc: 'Filing fee and summons', amount: '$ 238.00' },
        { date: '04/22/2026', staff: 'Paralegal', desc: 'Process server', amount: '$ 85.00' }
    ],
    docs: [{ cat: 'Litigation Documents', summary: 'Complaint (filed 04/15/2026), Answer, Notice of Deposition for 10/06/2026 at 10:00 AM. Defense counsel: Richard Voss, Voss & Tate LLP, (555) 010-7990.' }],
    notes: [
        { date: '09/15/2026', staff: 'Paralegal', text: 'Deposition of client noticed for 10/06/2026 at 10:00 AM. Prep session with Atty. Brooks set for 10/02/2026 at 2:00 PM.' },
        { date: '09/23/2026', staff: 'Case Manager', text: 'Client nervous about the deposition. Her son Marco is authorized (signed communication authorization 05/2026) and will drive her.' }
    ],
    tasks: [
        { date: '09/15/2026', staff: 'Paralegal', text: 'Serve responses to Defendant\'s RFP by 09/30/2026.' },
        { date: '09/15/2026', staff: 'Lead Attorney', text: 'Deposition prep with client 10/02/2026, 2:00 PM.' }
    ],
    reception: {
        verify: 'Linda Garcia · DOB 05/09/1961 · 2200 Pine Ridge Blvd Unit 14 or SSN last 4 (7702). Son Marco Garcia IS authorized (signed communication authorization 05/2026).',
        calls: [
            { from: 'Assistant to Richard Voss, Voss & Tate LLP (defense counsel)', ask: '"We need to move Ms. Garcia\'s deposition on the 6th. Can we do the 13th?"', handle: 'Court dates and depositions are never agreed at the front desk. Transfer to Janelle Price (paralegal, ext 221) or Atty. Brooks (ext 202); if unavailable, a priority message (the deposition is in 10 days). Log a Note.' },
            { from: 'Marco Garcia (son)', ask: '"What time do I need to bring my mom in on the 2nd?"', handle: 'Verify Marco (he is authorized). Deposition prep with Atty. Brooks: 10/02/2026 at 2:00 PM at our office. The deposition itself is 10/06 at 10:00 AM at defense counsel\'s office.' },
            { from: 'A process server', ask: '"I have papers for Atty. Brooks."', handle: 'Follow the office procedure for service: call the attorney or paralegal to the front desk; do not refuse or sign for anything you aren\'t authorized to accept. Log the time received.' }
        ]
    }
},
{
    id: 'MC-06', caseNumber: 'LSH-2025-MVA-900353', level: 'Intermediate', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Settled and in disbursement. Client asks when his check is ready and wants his friend to pick it up.',
    client: { name: 'James Wilson', phone: '(555) 010-4962', email: 'jwilson.rvt@example.com', dob: '09/17/1983', ssn: 'XXX-XX-3390',
        address: '17 Birchwood Lane, Riverton, GA 30311',
        emergency: { name: 'Nadia Wilson', phone: '(555) 010-4963', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Distribution Center', title: 'Forklift Operator' } },
    caseType: 'MVA', phase: 'Disbursement', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '01/12/2025', sol: '01/12/2027', target: '$ 42,000.00',
    narrative: 'Side-swipe on I-85 by a box truck changing lanes. Neck and shoulder soft-tissue injuries, 5 months of care. Settled 08/28/2026 for $42,000 (policy tender accepted by the client in writing).',
    injury: { primary: 'Neck and shoulder soft-tissue injuries', parts: 'Neck, shoulder', type: 'Soft tissue (sprain / strain)', details: 'Five months of chiropractic care; treatment complete.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-25-004471', officer: 'Tpr. A. Blake #611', narrative: 'Unit 2 (box truck, Quickline Logistics) changed lanes into Unit 1. Unit 2 cited: improper lane change.' },
    health: { carrier: 'Distribution Workers Health Fund', memberId: 'DWHF-221907', group: 'DWHF-09' },
    bi: [{ holder: 'Quickline Logistics Inc.', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-554019', claim: 'TFI-25-18820', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [],
    liens: [
        { type: 'HI Subro', entity: 'Distribution Workers Health Fund', file: 'DWHF-R-5520', amount: '$ 6,480.00', status: 'Negotiated', notified: '09/22/2026', final: '$ 4,320.00', notes: 'Reduction letter 09/22/2026 ($6,480 → $4,320).' },
        { type: 'Medical Lien', entity: 'Align Chiropractic (LOP)', file: 'ALN-2291', amount: '$ 4,200.00', status: 'Reduction requested', notes: 'Waiting on Align Chiropractic\'s written reduction before the settlement statement.' }
    ],
    facilities: [
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3355', email: 'billing@alignchiro.example.com', dates: '01/20/2025 – 06/10/2025', status: 'Discharged', charges: '$ 5,600.00' }
    ],
    chrono: [],
    treatmentNotes: 'Treatment complete 06/10/2025.',
    pd: { client: { year: '2019', make: 'Nissan', model: 'Rogue', plate: 'GA-WLS1783', owner: 'James Wilson', driver: 'James Wilson' }, tp: { year: '2021', make: 'Isuzu', model: 'NPR box truck', plate: 'GA-QKL5540', owner: 'Quickline Logistics Inc.', driver: 'Dwight Albers', insured: 'Yes', carrierPolicy: 'TransAmerica Freight · TFI-AU-554019' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'TransAmerica Freight Insurance', claim: 'TFI-25-18820-PD', adjuster: 'Marisol Fenwick', phone: '(555) 010-7405', email: 'mfenwick@transamericafreight.example.com', liability: 'Accepted', limit: '$ 1,000,000.00', deductible: '', rental: 'Covered: $38/day; Enterprise, 01/14/2025 to 02/07/2025', estimate: '$ 4,980.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Brookside Auto Body, (555) 010-6604', notes: 'TransAmerica accepted liability once the trooper\'s report came in (the truck driver was cited for the lane change). The Rogue was repaired and paid in full by 02/07/2025.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s side scraped and dented from the front fender to the rear door' },
        { vehicle: 'client', area: 'front left', caption: 'Left mirror torn off' },
        { vehicle: 'other', area: 'front right', caption: 'Truck\'s right front bumper corner scuffed with the Rogue\'s paint' }
    ],
    finance: [
        { date: '09/03/2026', staff: 'Lien Negotiator', desc: 'Settlement check $42,000 deposited to trust (cleared 09/10/2026)', amount: '$ 0.00' },
        { date: '09/22/2026', staff: 'Lien Negotiator', desc: 'DWHF reduced to $4,320 (letter in file). Align Chiropractic reduction still pending.', amount: '$ 0.00' }
    ],
    docs: [
        { cat: 'Case Files', summary: 'Signed release (08/28/2026). Settlement statement DRAFT (not yet signed by client).' },
        { cat: 'Invoices', summary: 'DWHF reduction letter 09/22/2026 ($6,480 → $4,320).' }
    ],
    notes: [
        { date: '09/22/2026', staff: 'Lien Negotiator', text: 'Waiting on Align Chiropractic\'s written reduction. Once in, final settlement statement goes to the client to sign; check ready about 3 business days after he signs.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Told client the check is NOT ready yet; we are waiting on one provider\'s reduction. Client prefers pickup at the office.' }
    ],
    tasks: [{ date: '09/22/2026', staff: 'Lien Negotiator', text: 'Follow up with Align Chiropractic billing (Dr. Sato) by 09/29/2026.' }],
    reception: {
        verify: 'James Wilson · DOB 09/17/1983 · 17 Birchwood Lane or SSN last 4 (3390).',
        calls: [
            { from: 'James Wilson (client)', ask: '"Is my check ready? I need it this week."', handle: 'Verify. Not yet: the firm is waiting on one provider\'s written lien reduction; then he signs the final settlement statement, and the check is ready about 3 business days later. Don\'t promise a date. Message Priya Natarajan (ext 311).' },
            { from: 'James Wilson (client)', ask: '"Can my buddy Troy pick up my check for me?"', handle: 'Not on the front desk\'s say-so. Checks are released only to the client with photo ID, unless the attorney approves a signed written authorization. Take a message for Priya Natarajan (CM, ext 311).' },
            { from: 'Align Chiropractic billing', ask: '"We\'re sending our reduction today. Who gets it?"', handle: 'Rosa Delgado, Lien Negotiator (ext 341). Give the firm fax/email for liens per office procedure and log a Note.' }
        ]
    }
},
{
    id: 'MC-07', caseNumber: 'LSH-2025-MVA-900857', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'Rideshare passenger, UM demand. Client moved, changed numbers and is upset nobody calls back.',
    client: { name: 'Keisha Brown', phone: '(555) 010-5073', email: 'keisha.brown@example.com', dob: '12/01/1995', ssn: 'XXX-XX-5149',
        address: '640 Crescent Ave, Apt 22, Riverton, GA 30312',
        emergency: { name: 'Denise Brown', phone: '(555) 010-5074', relationship: 'Mother' },
        employment: { status: 'Employed', employer: 'Sunrise Senior Living', title: 'Certified Nursing Assistant' } },
    caseType: 'MVA', phase: 'UM or UIM Demanded', attorney: 'Atty. Marcus Reyes', caseManager: 'Luis Ortega',
    dateOfLoss: '10/04/2025', sol: '10/04/2027', target: '$ 85,000.00',
    narrative: 'Client was a rideshare passenger (RideNow) when a hit-and-run driver struck the car. Concussion and lumbar disc bulge. At-fault driver never identified; the claim is against RideNow\'s UM coverage and the client\'s own UM.',
    injury: { primary: 'Concussion and lumbar disc bulge', parts: 'Head, lower back', type: 'Head injury / concussion', details: 'Pain management; treated on a letter of protection (no health insurance).' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-100488', officer: 'Ofc. M. Ruiz #2098', narrative: 'Hit and run; suspect vehicle dark SUV, no plate obtained.' },
    health: { carrier: 'None', memberId: '', group: '' },
    bi: [],
    pipum: [
        { type: 'UM/UIM', holder: 'RideNow Technologies (rideshare policy)', carrier: 'Pinnacle Commercial Auto', policy: 'PCA-TNC-100227', claim: 'PCA-25-70142', adjuster: 'Howard Linn', contact: '(555) 010-7801', limits: '$1,000,000' },
        { type: 'UM/UIM', holder: 'Keisha Brown', carrier: 'Harbor Point Insurance', policy: 'HP-6612084', claim: 'HP-25-2213', adjuster: 'Irene Shaw', contact: '(555) 010-7811', limits: '$25,000 / $50,000' }
    ],
    liens: [{ type: 'Medical Lien', entity: 'Peak Spine Center (LOP)', file: 'PSC-7713', amount: '$ 11,450.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '10/04/2025 – 10/04/2025', status: 'Discharged', charges: '$ 6,200.00' },
        { name: 'Peak Spine Center', specialty: 'Pain Management', phone: '(555) 010-3270', email: 'lop@peakspine.example.com', dates: '11/01/2025 – 07/14/2026', status: 'Discharged', charges: '$ 11,450.00' }
    ],
    chrono: [],
    treatmentNotes: 'No health insurance; treated on a Letter of Protection.',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'UM demand to Pinnacle Commercial Auto sent 09/10/2026.' }],
    notes: [
        { date: '09/10/2026', staff: 'Case Manager', text: 'UM demand sent to Pinnacle. Follow-up in 30 days.' },
        { date: '09/18/2026', staff: 'Case Manager', text: 'Left voicemail for client at the number on file; mailbox full. Letter sent to the address on file.' }
    ],
    tasks: [{ date: '09/18/2026', staff: 'Case Manager', text: 'Reach client re: UM demand status and to confirm contact info.' }],
    reception: {
        verify: 'Keisha Brown · DOB 12/01/1995 · the address ON FILE (640 Crescent Ave Apt 22) or SSN last 4 (5149). If she says she moved, verify with the old address first, then take the new one.',
        calls: [
            { from: 'Keisha Brown (client)', ask: '"Nobody ever calls me back! I have a new phone number and I moved."', handle: 'Acknowledge the frustration without blaming the team. Verify with the address on file, then take the new phone and address, read them back, and send them to Luis Ortega (ext 314) as a priority message so CaseWorX is updated. The file shows Luis tried her old number on 09/18 (mailbox full).' },
            { from: 'Howard Linn, Pinnacle Commercial Auto', ask: '"I need Ms. Brown\'s new address for a check."', handle: 'Never give out client contact information. Route to Luis Ortega (ext 314) / Atty. Reyes (ext 201); settlement funds are always sent to the firm.' }
        ]
    }
},
{
    id: 'MC-08', caseNumber: 'LSH-2026-MOTO-901579', level: 'Intermediate', programs: ['reception', 'cm', 'pd', 'md'],
    summary: 'Motorcycle crash, surgery scheduled. Spanish-speaking client; his daughter is authorized.',
    client: { name: 'Tomás Rivera', phone: '(555) 010-5188', email: '', dob: '04/18/1964', ssn: 'XXX-XX-8043',
        address: '905 Mission Road, Riverton, GA 30314',
        emergency: { name: 'Daniela Rivera', phone: '(555) 010-5189', relationship: 'Daughter (authorized)' },
        employment: { status: 'Employed', employer: 'Rivera Landscaping', title: 'Landscaper' } },
    caseType: 'Others', caseTypeOther: 'Motorcycle', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Luis Ortega',
    dateOfLoss: '07/19/2026', sol: '07/19/2028', target: '',
    narrative: 'Client was riding his motorcycle when an SUV turned left in front of him (driver Brian Keller). Right tibia fracture; knee surgery scheduled. Client speaks Spanish; prefers Spanish. Daughter Daniela signed as authorized contact (communication authorization 07/24/2026).',
    injury: { primary: 'Right tibia fracture', parts: 'Right leg, knee', type: 'Fracture', surgery: 'Scheduled', details: 'Knee surgery scheduled 10/14/2026.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-071955', officer: 'Ofc. S. Grant #2310', narrative: 'Unit 2 (Keller) failed to yield while turning left. Cited.' },
    health: { carrier: 'None', memberId: '', group: '' },
    bi: [{ holder: 'Brian Keller', carrier: 'Keystone Mutual Insurance', policy: 'KM-9901442', claim: 'KM-26-121150', adjuster: 'Lorraine Pickett', contact: '(555) 010-7702', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '07/19/2026 – 07/22/2026', status: 'Discharged', charges: '$ 29,700.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '08/05/2026 – present', status: 'Ongoing', charges: '$ 2,300.00' }
    ],
    chrono: [{ dos: ['09/16/2026'], facility: 'Riverton Orthopedic Associates', next: '10/14/2026 7:00 AM (surgery, Northside Surgery Center)', notes: 'Knee surgery scheduled 10/14/2026, arrive 7:00 AM. Pre-op labs 10/07.' }],
    treatmentNotes: 'Surgery 10/14/2026. Needs a ride; daughter is driving.',
    pd: { client: { year: '2018', make: 'Harley-Davidson', model: 'Street Glide', plate: 'GA-MC4471', owner: 'Tomás Rivera', driver: 'Tomás Rivera' },
        tp: { year: '2022', make: 'Chevrolet', model: 'Tahoe', plate: 'GA-KLR8820', owner: 'Brian Keller', driver: 'Brian Keller', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-9901442', driverPhone: '(555) 010-7719', driverInsurer: 'Keystone Mutual Insurance' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-26-121150-PD', adjuster: 'Owen Pruett', phone: '(555) 010-7438', email: 'opruett@keystonemutual.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Loss of use: a rental motorcycle isn\'t available; loss-of-use payment requested 08/12/2026', estimate: '$ 9,480.00', outcome: 'Repairable', status: 'In repair', shop: 'Riverton V-Twin Service, (555) 010-6618', notes: 'Keystone accepted liability on the property damage; the Street Glide\'s repair estimate ($9,480.00) was approved 08/20/2026 and the bike is at the shop. Loss of use still open.' },
    pdPhotos: [
        { vehicle: 'client', area: 'front', caption: 'Front fork and fender bent, headlight smashed' },
        { vehicle: 'client', area: 'right side', caption: 'Right crash bar and saddlebag scraped' },
        { vehicle: 'other', area: 'right side', caption: 'Tahoe\'s passenger doors dented where the bike hit' }
    ],
    lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer (Spanish version) and communication authorization naming Daniela Rivera (07/24/2026).' }],
    notes: [
        { date: '07/24/2026', staff: 'Case Manager', text: 'Met client with daughter Daniela, who is authorized to discuss the case. Client prefers Spanish (Luis Ortega handles calls).' },
        { date: '09/16/2026', staff: 'Case Manager', text: 'Surgery set for 10/14/2026. Pre-op labs 10/07.' }
    ],
    tasks: [{ date: '09/16/2026', staff: 'Case Manager', text: 'Call client after surgery (10/15/2026).' }],
    reception: {
        verify: 'Tomás Rivera · DOB 04/18/1964 · 905 Mission Road or SSN last 4 (8043). Daughter Daniela Rivera IS authorized (communication authorization 07/24/2026).',
        calls: [
            { from: 'Caller speaking Spanish', ask: '"Hola, llamo por mi caso… Tomás Rivera."', handle: 'Transfer to Luis Ortega (bilingual CM, ext 314). If he\'s unavailable, use the firm\'s interpreter line or take a message with a callback number. Don\'t guess through a language barrier.' },
            { from: 'Daniela Rivera (daughter)', ask: '"When is my dad\'s surgery and what time do we need to be there?"', handle: 'Verify Daniela (authorized). Surgery 10/14/2026 at Northside Surgery Center, arrive 7:00 AM; pre-op labs 10/07. Suggest she confirm with the surgeon\'s office.' }
        ]
    }
},
{
    id: 'MC-09', caseNumber: 'LSH-2025-SNF-900593', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'Restaurant slip and fall in negotiation. A provider threatens to send the bill to collections.',
    client: { name: 'Emily Nguyen', phone: '(555) 010-5291', email: 'emily.nguyen@example.com', dob: '02/26/1990', ssn: 'XXX-XX-0415',
        address: '71 Grove Street, Riverton, GA 30316',
        emergency: { name: 'Long Nguyen', phone: '(555) 010-5292', relationship: 'Father' },
        employment: { status: 'Employed', employer: 'Riverton Credit Union', title: 'Loan Officer' } },
    caseType: 'Slip and Fall', phase: 'BI Settlement Negotiations', attorney: 'Atty. Marcus Reyes', caseManager: 'Grace Kim',
    dateOfLoss: '03/15/2025', sol: '03/15/2027', target: '$ 55,000.00',
    narrative: 'Slipped on a wet floor near the kitchen doors at Bella Cucina (no mat, no sign). Knee injury (meniscus tear), treated conservatively and with an injection. Demand sent 07/2026; carrier offered $22,000 on 09/15; counter at $48,000 sent 09/19.',
    injury: { primary: 'Knee meniscus tear', parts: 'Knee', type: 'Joint / ligament / tendon tear', surgery: 'No', details: 'Treated conservatively and with an injection.' },
    police: { agency: 'None', number: 'Restaurant incident log 03/15/2025', officer: 'Manager Paolo Ricci', narrative: 'Manager noted the floor had just been mopped.' },
    health: { carrier: 'Credit Union Employees Health', memberId: 'CUEH-661043', group: 'CUEH-A' },
    bi: [{ holder: 'Bella Cucina LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-661178', claim: 'ARC-25-30551', adjuster: 'Brent Kowalski', contact: '(555) 010-7931', liability: 'Yes', limits: '$500,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Premier Knee & Sports Medicine (LOP)', file: 'PKS-5530', amount: '$ 7,850.00', status: 'Confirmed (lien letter received)' }],
    facilities: [{ name: 'Premier Knee & Sports Medicine', specialty: 'Ortho', phone: '(555) 010-3288', email: 'billing@premierknee.example.com', dates: '03/20/2025 – 01/10/2026', status: 'Discharged', charges: '$ 7,850.00' }],
    chrono: [],
    treatmentNotes: 'Treated under a Letter of Protection signed 03/18/2025; provider agreed to wait for settlement.',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Letter of Protection to Premier Knee & Sports Medicine (03/18/2025). Offer $22,000 (09/15/2026); counter $48,000 (09/19/2026).' }],
    notes: [
        { date: '09/19/2026', staff: 'Case Manager', text: 'Counter at $48,000 sent with attorney approval. Client informed.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Client received a statement from Premier Knee with "final notice" wording. Called their billing office to remind them of the LOP.' }
    ],
    tasks: [{ date: '09/24/2026', staff: 'Lien Negotiator', text: 'Send Premier Knee a copy of the LOP and a case status letter.' }],
    reception: {
        verify: 'Emily Nguyen · DOB 02/26/1990 · 71 Grove Street or SSN last 4 (0415).',
        calls: [
            { from: 'Premier Knee & Sports Medicine billing', ask: '"If we don\'t get paid by the 30th this goes to collections."', handle: 'Stay calm; don\'t argue or promise payment. There is a Letter of Protection on file. Route to Rosa Delgado (Lien Negotiator, ext 341) or Grace Kim (ext 313) as a priority message, and log it.' },
            { from: 'Emily Nguyen (client)', ask: '"Did they accept our counteroffer?"', handle: 'Verify. Status: the counter was sent 09/19 and no response is noted yet. Message to Grace Kim (ext 313) for an update. No opinions on the numbers.' }
        ]
    }
},
{
    id: 'MC-10', caseNumber: 'LSH-2026-DOG-901315', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'Child dog-bite victim. The parent on file is the guardian; the other parent and the school are not.',
    critical: 'Client is a minor. Speak only to her father, Frank Morales (guardian). Her mother, Angela Ruiz, is NOT authorized (custody order).',
    client: { name: 'Sofia Morales (minor), by her father Frank Morales', phone: '(555) 010-5305', email: 'frank.morales@example.com', dob: '06/02/2018', ssn: 'XXX-XX-2718',
        address: '14 Orchard Lane, Riverton, GA 30318',
        emergency: { name: 'Frank Morales', phone: '(555) 010-5305', relationship: 'Father / legal guardian (client contact)' },
        employment: { status: 'Unemployed', employer: '', title: 'Student (age 8)' } },
    caseType: 'Dog Bite', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '05/30/2026', sol: '06/02/2038', target: '',
    narrative: 'Sofia (8) was bitten on the face by a neighbor\'s dog at a birthday party. Facial lacerations; plastic surgery follow-up. Retainer signed by her father Frank Morales, who has primary custody. The file says: do not share information with the mother (Angela Ruiz) unless Frank authorizes it in writing. SOL for a minor runs from her 18th birthday (confirm the state rule with the attorney).',
    injury: { primary: 'Facial lacerations from a dog bite', parts: 'Face', type: 'Laceration / bite / scarring', details: 'Plastic surgery follow-up. Child counseling referral pending (nightmares).' },
    police: { agency: 'Riverton County Animal Control', number: 'AC-26-01140', officer: 'Officer Linda Moss #88', narrative: 'Dog quarantined; owner Paula Stevens.' },
    health: { carrier: 'PeachCare for Kids (CHIP)', memberId: 'PCK-00931442', group: '—' },
    bi: [{ holder: 'Paula Stevens', carrier: 'Homestead Fire & Casualty', policy: 'HFC-HO-5520931', claim: 'HFC-26-05512', adjuster: 'Monica Reyes-Hart', contact: '(555) 010-7640', liability: 'Pending', limits: '$500,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'PeachCare for Kids (Medicaid/CHIP)', file: 'PCK-TPL-2291', amount: '$ 2,980.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'Children\'s Hospital of Riverton', specialty: 'Emergency Hospital', phone: '(555) 010-3120', email: 'him@childrensriverton.example.com', dates: '05/30/2026 – 05/30/2026', status: 'Discharged', charges: '$ 6,940.00' },
        { name: 'Lakeside Plastic Surgery', specialty: 'Other', specialtyOther: 'Plastic Surgery', phone: '(555) 010-3220', email: 'office@lakesideplastics.example.com', dates: '06/15/2026 – present', status: 'Ongoing', charges: '$ 1,200.00' }
    ],
    chrono: [{ dos: ['09/08/2026'], facility: 'Lakeside Plastic Surgery', next: '11/10/2026 3:30 PM', notes: 'Scar healing; laser treatment to be discussed in November.' }],
    treatmentNotes: 'Child counseling referral pending (nightmares).',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer signed by Frank Morales as parent/guardian. Custody order copy (father primary custody). Instruction: no disclosure to Angela Ruiz without Frank\'s written authorization.' }],
    notes: [
        { date: '06/05/2026', staff: 'Intake Specialist', text: 'Retainer signed by father. Mother Angela Ruiz NOT authorized per client instruction and custody order.' },
        { date: '09/08/2026', staff: 'Case Manager', text: 'Plastic surgeon follow-up 11/10/2026 at 3:30 PM.' }
    ],
    tasks: [{ date: '09/08/2026', staff: 'Case Manager', text: 'Confirm counseling referral with Frank by 10/05/2026.' }],
    reception: {
        verify: 'Client contact is Frank Morales (father/guardian). Verify with Sofia\'s name and DOB (06/02/2018) plus Frank\'s address (14 Orchard Lane). Angela Ruiz (mother) and anyone else are NOT authorized.',
        calls: [
            { from: 'Angela Ruiz (Sofia\'s mother)', ask: '"I\'m her mother, I have a right to know what\'s happening with my daughter\'s case."', handle: 'Be respectful and don\'t argue custody. Per the file, you cannot share information. Offer to take a message for Atty. Reyes (ext 201). Don\'t confirm or deny details. Log the call.' },
            { from: 'School counselor', ask: '"We\'re worried about Sofia. Can you tell us what happened with the lawsuit?"', handle: 'No disclosure; not even that the firm represents her. Take a message and pass it to Priya Natarajan (ext 311).' },
            { from: 'Frank Morales (father)', ask: '"When is Sofia\'s next plastic surgeon appointment?"', handle: 'Verify. Lakeside Plastic Surgery, 11/10/2026 at 3:30 PM.' }
        ]
    }
},
{
    id: 'MC-11', caseNumber: 'LSH-2025-MVA-900639', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'MVA in lien negotiations. The hospital lien department calls about a reduction.',
    client: { name: 'Ngozi Okonkwo', phone: '(555) 010-5412', email: 'ngozi.o@example.com', dob: '10/10/1979', ssn: 'XXX-XX-6254',
        address: '480 Summit Terrace, Riverton, GA 30320',
        emergency: { name: 'Chidi Okonkwo', phone: '(555) 010-5413', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Riverton General Hospital', title: 'Registered Nurse' } },
    caseType: 'MVA', phase: 'BI Settled', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '04/02/2025', sol: '04/02/2027', target: '$ 90,000.00',
    narrative: 'T-bone collision at Summit and 3rd; other driver ran a red light. Wrist fracture and a concussion. Settled 09/05/2026 for $90,000. Liens being negotiated before disbursement.',
    injury: { primary: 'Wrist fracture and a concussion', parts: 'Wrist, head', type: 'Fracture' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-040211', officer: 'Ofc. D. Lowe #1777', narrative: 'Unit 2 ran the red light (two witnesses). Cited.' },
    health: { carrier: 'Anthem Blue Shield (ERISA plan)', memberId: 'ABS-99210044', group: 'RGH-EMP' },
    bi: [{ holder: 'Victor Lang', carrier: 'Liberty Crest Insurance', policy: 'LC-4410988', claim: 'LC-25-66019', adjuster: 'Greg Hollis', contact: '(555) 010-7755', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [],
    liens: [
        { type: 'Medical Lien', entity: 'Riverton General Hospital (hospital lien)', file: 'RGH-HL-26-118', amount: '$ 14,600.00', status: 'Reduction requested', notified: '09/15/2026', requested: '$ 9,000.00', notes: 'Reduction request sent 09/15/2026 (asked for $9,000). Follow up with the RGH lien department by 10/01/2026.' },
        { type: 'HI Subro', entity: 'Anthem Blue Shield (ERISA)', file: 'ABS-SUB-77120', amount: '$ 9,215.00', status: 'Confirmed (lien letter received)', notes: 'ERISA plan documents requested.' }
    ],
    facilities: [{ name: 'Riverton General Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3130', email: 'liens@rgh.example.com', dates: '04/02/2025 – 04/04/2025', status: 'Discharged', charges: '$ 14,600.00' }],
    chrono: [],
    treatmentNotes: '',
    pd: { client: { year: '2014', make: 'Mazda', model: 'CX-5', plate: 'GA-OKW4102', owner: 'Ngozi Okonkwo', driver: 'Ngozi Okonkwo' }, tp: { year: '2018', make: 'Dodge', model: 'Durango', plate: 'GA-LNG2618', owner: 'Victor Lang', driver: 'Victor Lang', insured: 'Yes', carrierPolicy: 'Liberty Crest · LC-4410988' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Liberty Crest Insurance', claim: 'LC-25-66019-PD', adjuster: 'Bianca Ferrell', phone: '(555) 010-7407', email: 'bferrell@libertycrest.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 04/04/2025 to 05/09/2025 (3 days after the total-loss payment)', estimate: '$ 11,350.00', outcome: 'Total loss', status: 'Total loss paid', shop: 'Riverton Collision Center, (555) 010-6602', notes: 'Liberty Crest declared the CX-5 a total loss and paid its actual cash value ($11,350.00) on 05/06/2025; the client signed the title over. Property damage closed.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s doors crushed inward, B-pillar bent' },
        { vehicle: 'client', area: 'front left', caption: 'Left front wheel knocked out of line' },
        { vehicle: 'other', area: 'front', caption: 'Durango\'s bumper and hood crumpled' }
    ],
    finance: [{ date: '09/12/2026', staff: 'Lien Negotiator', desc: 'Settlement check $90,000 deposited to trust', amount: '$ 0.00' }],
    docs: [{ cat: 'Case Files', summary: 'Release signed 09/05/2026. Reduction request to Riverton General sent 09/15/2026 (asked for $9,000).' }],
    notes: [{ date: '09/15/2026', staff: 'Lien Negotiator', text: 'Requested hospital lien reduction to $9,000 (from $14,600). Awaiting response. ERISA plan documents requested.' }],
    tasks: [{ date: '09/15/2026', staff: 'Lien Negotiator', text: 'Follow up with RGH lien dept by 10/01/2026.' }],
    reception: {
        verify: 'Ngozi Okonkwo · DOB 10/10/1979 · 480 Summit Terrace or SSN last 4 (6254).',
        calls: [
            { from: 'Riverton General Hospital lien department', ask: '"We can do $11,000 on the Okonkwo lien. Can you confirm that works?"', handle: 'Don\'t confirm or negotiate. Transfer to Rosa Delgado (Lien Negotiator, ext 341) or take a detailed message: the amount offered, their file number (RGH-HL-26-118) and a direct number.' },
            { from: 'Ngozi Okonkwo (client)', ask: '"I work at that hospital, can I just go talk to the billing office myself?"', handle: 'No legal advice. Tell her you\'ll have Rosa Delgado or Tom Alvarez call her back before she does anything; mark the message priority.' }
        ]
    }
},
{
    id: 'MC-12', caseNumber: 'LSH-2026-MVA-902051', level: 'Starter', programs: ['reception', 'cm', 'intake', 'pd', 'md'],
    summary: 'Early investigation. The body shop is charging storage and the client wants a rental car.',
    client: { name: 'William Harris', phone: '(555) 010-5520', email: 'will.harris@example.com', dob: '08/08/1958', ssn: 'XXX-XX-9136',
        address: '3 Colonial Drive, Riverton, GA 30322',
        emergency: { name: 'Beverly Harris', phone: '(555) 010-5521', relationship: 'Wife' },
        employment: { status: 'Retired', employer: '', title: 'Retired postal carrier' } },
    caseType: 'MVA', phase: 'Intake', attorney: 'Atty. David Okafor', caseManager: 'Grace Kim',
    dateOfLoss: '09/14/2026', sol: '09/14/2028', target: '',
    narrative: 'Client\'s parked car was hit, and he was clipped while loading groceries, by a driver backing out (Stacy Owens). Hip and hand bruising. The police report is pending. The car was towed to Parkway Collision; storage is $45/day starting 09/21.',
    injury: { primary: 'Hip and hand bruising', parts: 'Hip, hand', type: 'Soft tissue (sprain / strain)' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-091488 (report pending)', officer: 'Ofc. K. Dunn #2402', narrative: 'Report not yet available (requested 09/16/2026).' },
    health: { carrier: 'Medicare Advantage (Humana Gold Plus)', memberId: 'HUM-H5216-4471', group: '—' },
    bi: [{ holder: 'Stacy Owens', carrier: 'Keystone Mutual Insurance', policy: 'KM-5520881', claim: 'KM-26-133002', adjuster: 'Not yet assigned', contact: '(555) 010-7700 (claims line)', liability: 'Pending', limits: 'Unknown' }],
    pipum: [],
    liens: [],
    facilities: [{ name: 'QuickCare Urgent Care', specialty: 'EMC', phone: '(555) 010-3301', email: 'records@quickcare.example.com', dates: '09/15/2026 – 09/15/2026', status: 'Discharged', charges: '$ 410.00' }],
    chrono: [],
    treatmentNotes: '',
    pd: { client: { year: '2017', make: 'Buick', model: 'LaCrosse', plate: 'GA-HRS0808', owner: 'William Harris', driver: 'William Harris' },
        tp: { year: '2023', make: 'Kia', model: 'Sorento', plate: 'GA-OWN3321', owner: 'Stacy Owens', driver: 'Stacy Owens', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-5520881', driverPhone: '(555) 010-7725', driverInsurer: 'Keystone Mutual Insurance' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-26-133002-PD', adjuster: 'Not yet assigned', phone: '(555) 010-7700', email: 'pdclaims@keystonemutual.example.com', liability: 'Pending', limit: '', deductible: '', rental: 'Not set up yet: waiting for Keystone to assign a PD adjuster and accept liability', estimate: '', outcome: 'Not inspected yet', status: 'Open', shop: 'Parkway Collision, (555) 010-6610', notes: 'PD claim opened with Keystone on 09/16/2026; no PD adjuster assigned yet (phone is the claims line). The Buick was towed to Parkway Collision and storage runs $45/day from 09/21/2026, so Kevin Lam is pushing for an inspection and a move.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear left', caption: 'Left rear quarter panel and taillight crushed; car not drivable (towed)' },
        { vehicle: 'client', area: 'left side', caption: 'Rear door creased where the Sorento backed into it' },
        { vehicle: 'other', area: 'rear', caption: 'Sorento\'s rear bumper cracked' }
    ],
    lit: null, finance: [],
    docs: [{ cat: 'Property Damage', summary: 'Tow receipt: Parkway Collision, (555) 010-6610. Storage $45/day from 09/21/2026.' }],
    notes: [
        { date: '09/16/2026', staff: 'Case Manager', text: 'Police report requested. PD claim opened with Keystone (KM-26-133002); waiting on a PD adjuster. Kevin Lam (PD) is handling the car.' },
        { date: '09/16/2026', staff: 'Case Manager', text: 'Client asked about a rental car; told him Kevin Lam will follow up once the PD adjuster accepts liability.' }
    ],
    tasks: [{ date: '09/16/2026', staff: 'PD Specialist', text: 'Get the PD adjuster assigned; move the car out of storage.' }],
    reception: {
        verify: 'William Harris · DOB 08/08/1958 · 3 Colonial Drive or SSN last 4 (9136).',
        calls: [
            { from: 'Parkway Collision', ask: '"Mr. Harris\'s car has been here a week at $45 a day. Who\'s paying?"', handle: 'Route to Kevin Lam (PD Specialist, ext 351) as a priority message: storage keeps adding up. Don\'t promise payment.' },
            { from: 'William Harris (client)', ask: '"When do I get a rental car?"', handle: 'Verify. Status: waiting for the at-fault carrier to assign a PD adjuster; Kevin Lam (ext 351) is handling it. Message Kevin.' }
        ]
    }
},
{
    id: 'MC-13', caseNumber: 'LSH-2026-PRL-902184', level: 'Advanced', programs: ['reception', 'intake', 'cm', 'md'],
    summary: 'Potential client with the statute of limitations weeks away. Urgent routing, no advice.',
    client: { name: 'Nicole Adams', phone: '(555) 010-5634', email: 'nicole.adams@example.com', dob: '03/03/1984', ssn: 'XXX-XX-4470',
        address: '1520 Lakeshore Blvd, Riverton, GA 30324',
        emergency: { name: 'Jordan Adams', phone: '(555) 010-5635', relationship: 'Spouse' },
        employment: { status: 'Employed', employer: 'Lakeshore Realty', title: 'Real Estate Agent' } },
    caseType: 'Premise Liability', phase: 'Intake', attorney: 'Atty. David Okafor', caseManager: '',
    dateOfLoss: '10/20/2024', sol: '10/20/2026', target: '',
    narrative: 'Boxed patio heaters fell from a top shelf at HomeMax (Route 12) onto the client\'s shoulder and head. Rotator cuff strain and concussion symptoms. She handled it herself with the store\'s insurer for a year and it stalled. Called the firm 09/24/2026. STATUTE OF LIMITATIONS 10/20/2026: flagged URGENT for attorney review.',
    injury: { primary: 'Rotator cuff strain and concussion symptoms', parts: 'Shoulder, head', type: 'Soft tissue (sprain / strain)' },
    police: { agency: 'None', number: 'HomeMax incident report HM-12-1020', officer: 'Asst. manager Rick Tully', narrative: 'Merchandise fell from an overhead shelf.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'BHP-3301928', group: 'LKR-11' },
    bi: [{ holder: 'HomeMax Stores Inc.', carrier: 'National Claims Services (TPA)', policy: 'Self-insured', claim: 'NCS-24-889120', adjuster: 'Pam Ortiz', contact: '(555) 010-7955', liability: 'Pending', limits: 'Unknown' }],
    pipum: [], liens: [],
    facilities: [{ name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '10/28/2024 – 04/15/2025', status: 'Discharged', charges: '$ 5,300.00' }],
    chrono: [], treatmentNotes: '',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Intake questionnaire 09/24/2026. Conflict check pending. Store adjuster emails (client forwarded).' }],
    notes: [{ date: '09/24/2026', staff: 'Intake Specialist', text: 'URGENT: SOL 10/20/2026. Sent to Atty. Okafor same day. Conflict check on HomeMax Stores Inc. in progress. Client told a decision is coming; no promise of representation.' }],
    tasks: [{ date: '09/24/2026', staff: 'Associate Attorney', text: 'Accept/decline decision by 09/30/2026 (SOL 10/20/2026). If declined, send a non-engagement letter that states the SOL date.' }],
    reception: {
        verify: 'Nicole Adams · DOB 03/03/1984 · 1520 Lakeshore Blvd or SSN last 4 (4470).',
        calls: [
            { from: 'Nicole Adams (potential client)', ask: '"Is it too late for me to sue? The store\'s adjuster says I have plenty of time."', handle: 'Never answer deadline or SOL questions. Treat as urgent: transfer to Atty. David Okafor (ext 203) or Intake (ext 100) now; if no one is available, a priority message with her best number. Log it.' },
            { from: 'Pam Ortiz, National Claims Services', ask: '"Is Ms. Adams represented by your firm?"', handle: 'She is not a client yet (retainer not signed). Don\'t confirm or deny; take a message for Atty. Okafor.' }
        ]
    }
},
{
    id: 'MC-14', caseNumber: 'LSH-2025-MVA-900470', level: 'Advanced', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Commercial-truck case in litigation. A reporter calls; the workers\' comp carrier asserts a lien.',
    client: { name: 'Carlos Mendoza', phone: '(555) 010-5745', email: 'cmendoza@example.com', dob: '12/19/1977', ssn: 'XXX-XX-3862',
        address: '250 Ironwood Street, Riverton, GA 30326',
        emergency: { name: 'Lucia Mendoza', phone: '(555) 010-5746', relationship: 'Wife' },
        employment: { status: 'Unemployed', employer: 'Formerly Summit Electrical Contractors', title: 'Electrician (on disability)' } },
    caseType: 'MVA', phase: 'Litigation Discovery', attorney: 'Atty. Elena Brooks', caseManager: 'Luis Ortega',
    dateOfLoss: '02/11/2025', sol: '02/11/2027', target: '$ 750,000.00',
    narrative: 'Client was driving his work van when a tractor-trailer (Redline Freight, driver Mark Toller) rear-ended him in stopped traffic on I-75. Cervical fusion (C5-C6). Workers\' compensation paid benefits (client was on the job). Suit filed 01/06/2026 (Mendoza v. Redline Freight LLC and Toller, Riverton County Superior Court, No. 26-CV-00412). Local news covered the crash.',
    injury: { primary: 'Cervical disc injury (C5-C6)', parts: 'Neck', type: 'Spine / disc', surgery: 'Completed', details: 'Cervical fusion C5-C6. Permanent restrictions; cannot return to electrical work.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-25-001109', officer: 'Tpr. R. Coombs #402', narrative: 'Commercial vehicle failed to slow for stopped traffic. Driver log violations noted.' },
    health: { carrier: 'Workers\' comp primary (see lien)', memberId: '', group: '' },
    bi: [{ holder: 'Redline Freight LLC', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-771020', claim: 'TFI-25-20911', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'No', limits: '$2,000,000' }],
    pipum: [],
    liens: [{ type: 'Other', typeOther: 'Workers\' Comp Lien', entity: 'Granite State Workers\' Comp', file: 'GSWC-25-4412', amount: '$ 96,870.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'Riverton Neurosurgery', specialty: 'Surgery', phone: '(555) 010-3199', email: 'office@riverneuro.example.com', dates: '03/2025 – present', status: 'Ongoing', charges: '$ 88,400.00' }
    ],
    chrono: [],
    treatmentNotes: 'Permanent restrictions; cannot return to electrical work.',
    pd: { client: { year: '2020', make: 'Ram', model: 'ProMaster 2500', plate: 'GA-SEC2210', owner: 'Summit Electrical Contractors', driver: 'Carlos Mendoza' }, tp: { year: '2019', make: 'Freightliner', model: 'Cascadia (tractor-trailer)', plate: 'GA-RDL7720', owner: 'Redline Freight LLC', driver: 'Mark Toller', insured: 'Yes', carrierPolicy: 'TransAmerica Freight · TFI-AU-771020' } },
    pdClaim: { against: 'Client\'s own carrier (collision)', carrier: 'Pinnacle Commercial Auto', claim: 'PCA-25-70388', adjuster: 'Gordon Pell', phone: '(555) 010-7409', email: 'gpell@pinnaclecommercial.example.com', liability: 'Denied', limit: '$ 2,000,000.00', deductible: '$ 1,000.00', rental: 'None claimed: the employer replaced the van from its own fleet', estimate: '$ 31,400.00', outcome: 'Total loss', status: 'Total loss paid', shop: 'Fleet Truck Repair of Riverton, (555) 010-6608', notes: 'The van belongs to his employer, Summit Electrical Contractors. TransAmerica denied liability, so the employer\'s fleet carrier paid it as a total loss (ACV $31,400.00 less the $1,000.00 deductible) on 03/14/2025 and is subrogating against Redline Freight.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Rear doors and back wall crushed into the cargo area' },
        { vehicle: 'client', area: 'rear left', caption: 'Left rear corner and taillight torn away' },
        { vehicle: 'other', area: 'front', caption: 'Tractor\'s front bumper and grille damaged' }
    ],
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Gregory Hale', firm: 'Hale Whitman LLP', represents: 'Redline Freight LLC', phone: '(555) 010-8130', email: 'ghale@halewhitman.example.com' }],
    lit: { sol: '02/11/2027', filed: '01/06/2026', cutoff: '11/30/2026', trial: '03/08/2027',
        rows: [
            { type: 'Deposition Notice', party: 'Defendant driver Mark Toller: 10/09/2026, 9:30 AM', due: '10/09/2026', status: 'Pending' },
            { type: 'Subpoena', party: 'Redline Freight driver logs and ELD data', due: '10/20/2026', status: 'Pending' }
        ] },
    finance: [{ date: '01/06/2026', staff: 'Paralegal', desc: 'Filing fee', amount: '$ 214.00' }],
    docs: [{ cat: 'Litigation Documents', summary: 'Complaint, Answer, scheduling order (discovery cut-off 11/30/2026; trial 03/08/2027).' }],
    notes: [
        { date: '09/10/2026', staff: 'Lead Attorney', text: 'No media comment on this case. All press inquiries to Atty. Brooks only.' },
        { date: '09/20/2026', staff: 'Case Manager', text: 'Workers\' comp carrier asked for a case status; referred to Atty. Brooks.' }
    ],
    tasks: [{ date: '09/20/2026', staff: 'Paralegal', text: 'Prepare the Toller deposition outline by 10/05/2026.' }],
    reception: {
        verify: 'Carlos Mendoza · DOB 12/19/1977 · 250 Ironwood Street or SSN last 4 (3862).',
        calls: [
            { from: 'Reporter, Channel 8 News', ask: '"We\'re following up on the Redline Freight crash. Can you confirm the firm represents Mr. Mendoza and the trial date?"', handle: '"We have no comment. I can take your name and number for the attorney." Message Atty. Brooks (ext 202) per the 09/10 file note. Confirm nothing, not even representation or dates.' },
            { from: 'Granite State Workers\' Comp', ask: '"We need to confirm our lien will be protected in any settlement."', handle: 'Route to Atty. Brooks (ext 202) / Luis Ortega (ext 314) with the lien file number (GSWC-25-4412). No comment on settlement.' }
        ]
    }
},
{
    id: 'MC-15', caseNumber: 'LSH-2026-MVA-901688', level: 'Intermediate', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Elderly pedestrian in treatment. Her son holds a power of attorney; she is worried about "a lawyer bill".',
    critical: 'Client is hard of hearing: speak slowly. Son Michael Lewis holds a durable POA and is authorized.',
    client: { name: 'Patricia Lewis', phone: '(555) 010-5850', email: '', dob: '01/14/1946', ssn: 'XXX-XX-1507',
        address: '12 Heritage Way, Riverton, GA 30328',
        emergency: { name: 'Michael Lewis', phone: '(555) 010-5851', relationship: 'Son (durable power of attorney)' },
        employment: { status: 'Retired', employer: '', title: 'Retired' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '08/03/2026', sol: '08/03/2028', target: '',
    narrative: 'Client (80) was hit by a reversing SUV in the Riverton Plaza parking lot while walking to her car. Pelvic fracture; rehab facility stay, now home with home-health visits. Hard of hearing: speak slowly and clearly. Son Michael holds a durable power of attorney (copy in file) and is authorized.',
    injury: { primary: 'Pelvic fracture', parts: 'Pelvis', type: 'Fracture', details: 'Rehab facility stay; now home with home-health visits.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-080331', officer: 'Ofc. P. Nair #2255', narrative: 'Driver (Heather Coyle) reversing, did not see pedestrian. Cited for unsafe backing.' },
    health: { carrier: 'Medicare (Part A & B) + AARP Medigap Plan G', memberId: 'MBI 5TR2-QW1-LK38', group: '—' },
    bi: [{ holder: 'Heather Coyle', carrier: 'Harbor Point Insurance', policy: 'HP-3308812', claim: 'HP-26-8810', adjuster: 'Irene Shaw', contact: '(555) 010-7811', liability: 'Yes', limits: '$250,000 / $500,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Medicare (BCRC)', file: 'Case ID 26-0803-5521 (conditional payment amount pending)', amount: '', status: 'Unconfirmed', notes: 'Conditional payment amount still pending from Medicare.' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '08/03/2026 – 08/07/2026', status: 'Discharged', charges: '$ 31,200.00' },
        { name: 'Heritage Rehabilitation Center', specialty: 'Other', specialtyOther: 'Inpatient Rehab', phone: '(555) 010-3410', email: 'admissions@heritagerehab.example.com', dates: '08/07/2026 – 08/28/2026', status: 'Discharged', charges: '$ 18,900.00' },
        { name: 'CareFirst Home Health', specialty: 'Other', specialtyOther: 'Home Health', phone: '(555) 010-3450', email: 'scheduling@carefirsthh.example.com', dates: '08/29/2026 – present', status: 'Ongoing', charges: '$ 2,400.00' }
    ],
    chrono: [{ dos: ['09/23/2026'], facility: 'CareFirst Home Health', next: '09/30/2026 (PT home visit, morning)', notes: 'Home PT 2x/week; walker.' }],
    treatmentNotes: 'Medicare conditional payment amount not yet received (letter requested 09/01/2026).',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Contingency-fee retainer (no fee unless recovery). Durable POA naming Michael Lewis.' }],
    notes: [
        { date: '08/10/2026', staff: 'Case Manager', text: 'Met client and son Michael (POA, authorized). Client is hard of hearing: speak slowly; she prefers calls in the afternoon.' },
        { date: '09/23/2026', staff: 'Case Manager', text: 'Home PT continuing. Son asked about extra home-health aide hours; checking with the provider and the attorney.' }
    ],
    tasks: [{ date: '09/23/2026', staff: 'Case Manager', text: 'Call Michael Lewis re: home-health aide hours by 09/30/2026.' }],
    reception: {
        verify: 'Patricia Lewis · DOB 01/14/1946 · 12 Heritage Way or SSN last 4 (1507). Son Michael Lewis IS authorized (durable POA).',
        calls: [
            { from: 'Patricia Lewis (client)', ask: '"I got a letter… am I supposed to pay the lawyer now? I can\'t afford it."', handle: 'Verify gently; speak slowly and clearly. Reassure without advising: the file shows a contingency retainer (no fee unless there is a recovery). If the letter is from someone else (e.g. Medicare or a provider), ask her to send a copy or have Michael bring it; message Priya Natarajan (ext 311).' },
            { from: 'Michael Lewis (son, POA)', ask: '"Any update on getting Mom more home-health hours?"', handle: 'Verify Michael (authorized). The CM is checking with the provider and the attorney; follow-up is due by 09/30. Message Priya (ext 311).' }
        ]
    }
},
{
    id: 'MC-16', caseNumber: 'LSH-2025-MVA-901053', level: 'Advanced', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Client says she is changing lawyers. Her new firm calls for the file.',
    client: { name: 'Hannah Pierce', phone: '(555) 010-5961', email: 'hannah.pierce@example.com', dob: '06/25/1987', ssn: 'XXX-XX-8820',
        address: '77 Cedar Hollow Rd, Riverton, GA 30330',
        emergency: { name: 'Owen Pierce', phone: '(555) 010-5962', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Riverton Fitness Club', title: 'Personal Trainer' } },
    caseType: 'MVA', phase: 'Pending Demand', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '12/09/2025', sol: '12/09/2027', target: '$ 60,000.00',
    narrative: 'Rear-end collision on Highway 20. Lumbar strain and a torn labrum (hip). Treatment finished 08/2026; demand in preparation. Client emailed 09/23 unhappy with communication and said she "might go elsewhere."',
    injury: { primary: 'Torn hip labrum and lumbar strain', parts: 'Hip, lower back', type: 'Joint / ligament / tendon tear', details: 'Treatment finished 08/2026.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-120933', officer: 'Ofc. B. Ames #2140', narrative: 'Unit 2 (Jared Fox) failed to stop; cited.' },
    health: { carrier: 'Fitness Industry Health Plan', memberId: 'FIHP-448120', group: 'RFC-2' },
    bi: [{ holder: 'Jared Fox', carrier: 'Keystone Mutual Insurance', policy: 'KM-7710340', claim: 'KM-25-140882', adjuster: 'Lorraine Pickett', contact: '(555) 010-7702', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Fitness Industry Health Plan', file: 'FIHP-S-2210', amount: '$ 12,330.00', status: 'Confirmed (lien letter received)' }],
    facilities: [{ name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '12/15/2025 – 08/20/2026', status: 'Discharged', charges: '$ 16,780.00' }],
    chrono: [], treatmentNotes: '',
    pd: { client: { year: '2022', make: 'Hyundai', model: 'Tucson', plate: 'GA-PRC2587', owner: 'Hannah Pierce', driver: 'Hannah Pierce' }, tp: { year: '2016', make: 'Jeep', model: 'Grand Cherokee', plate: 'GA-FOX1209', owner: 'Jared Fox', driver: 'Jared Fox', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-7710340' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-25-140882-PD', adjuster: 'Alana Mercado', phone: '(555) 010-7411', email: 'amercado@keystonemutual.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $45/day; Enterprise, 12/11/2025 to 01/09/2026', estimate: '$ 8,915.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Oakline Auto Body, (555) 010-6606', notes: 'Keystone accepted liability on 12/15/2025 and approved a $1,240.00 supplement for hidden damage (included in the total). Repaired and paid; the Tucson went back to the client on 01/09/2026.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Liftgate and rear bumper crushed' },
        { vehicle: 'other', area: 'front', caption: 'Grand Cherokee\'s front bumper and hood pushed in' }
    ],
    finance: [{ date: '03/02/2026', staff: 'Records Specialist', desc: 'Records fees', amount: '$ 64.00' }],
    docs: [{ cat: 'Case Files', summary: 'Client email 09/23/2026 (unhappy with communication). Attorney called her back 09/24; no decision yet.' }],
    notes: [
        { date: '09/23/2026', staff: 'Case Manager', text: 'Client unhappy: says she waited 2 weeks for a callback. Escalated to Atty. Reyes.' },
        { date: '09/24/2026', staff: 'Lead Attorney', text: 'Spoke with client. She is thinking about it. Any substitution or file request: route to me directly.' }
    ],
    tasks: [{ date: '09/24/2026', staff: 'Case Manager', text: 'Weekly check-in call with client every Friday until the demand goes out.' }],
    reception: {
        verify: 'Hannah Pierce · DOB 06/25/1987 · 77 Cedar Hollow Rd or SSN last 4 (8820).',
        calls: [
            { from: 'Office of Atty. Sarah Klein (another firm)', ask: '"We now represent Hannah Pierce. Please send us her complete file today."', handle: 'Polite and neutral. Never release a file on a phone call. Ask them to send the signed client authorization / substitution in writing, and route to Atty. Reyes (ext 201) per the 09/24 file note. Log the call.' },
            { from: 'Hannah Pierce (client)', ask: '"I want my file. And honestly nobody here ever calls me back."', handle: 'Verify. Listen, acknowledge, don\'t argue or defend. Don\'t promise the file. Transfer to Atty. Reyes (ext 201) or take a priority message. Log it.' }
        ]
    }
},
{
    id: 'MC-17', caseNumber: 'LSH-2026-BICY-901803', level: 'Starter', programs: ['reception', 'cm', 'md'],
    summary: 'Cyclist "doored" by a parked car. Client wants to know about replacing his bike.',
    client: { name: 'Andre Coleman', phone: '(555) 010-6071', email: 'andre.coleman@example.com', dob: '09/03/1991', ssn: 'XXX-XX-5582',
        address: '19 Riverside Walk, Apt 7, Riverton, GA 30332',
        emergency: { name: 'Tasha Coleman', phone: '(555) 010-6072', relationship: 'Sister' },
        employment: { status: 'Employed', employer: 'Quickbite Couriers', title: 'Bike Courier' } },
    caseType: 'Others', caseTypeOther: 'Bicycle', phase: 'Treating', attorney: 'Atty. David Okafor', caseManager: 'Grace Kim',
    dateOfLoss: '08/21/2026', sol: '08/21/2028', target: '',
    narrative: 'Client was riding in the bike lane on Main St when a parked driver (Leslie Tran) opened her door into his path. Broken collarbone and road rash. His $2,400 bicycle was destroyed; it is his work bike.',
    injury: { primary: 'Broken collarbone', parts: 'Collarbone, skin', type: 'Fracture', details: 'Road rash. Off work (courier) until cleared.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-082110', officer: 'Ofc. H. Moreno #2366', narrative: 'Driver opened door into bicycle lane without looking. Driver cited.' },
    health: { carrier: 'None', memberId: '', group: '' },
    bi: [{ holder: 'Leslie Tran', carrier: 'Harbor Point Insurance', policy: 'HP-9910233', claim: 'HP-26-9021', adjuster: 'Irene Shaw', contact: '(555) 010-7811', liability: 'Yes', limits: '$50,000 / $100,000' }],
    pipum: [], liens: [],
    facilities: [{ name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '08/22/2026 – present', status: 'Ongoing', charges: '$ 3,150.00' }],
    chrono: [{ dos: ['09/18/2026'], facility: 'Riverton Orthopedic Associates', next: '10/16/2026 11:00 AM', notes: 'Collarbone healing; no riding for 4 more weeks.' }],
    treatmentNotes: 'Off work (courier) until cleared.',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Property Damage', summary: 'Receipt for the destroyed bicycle ($2,400) and photos. PD claim with Harbor Point opened 09/02/2026 (Kevin Lam).' }],
    notes: [{ date: '09/02/2026', staff: 'PD Specialist', text: 'Bike PD claim submitted to Harbor Point with the receipt. Waiting on the PD adjuster\'s valuation.' }],
    tasks: [{ date: '09/02/2026', staff: 'PD Specialist', text: 'Follow up on the bicycle valuation by 10/02/2026.' }],
    reception: {
        verify: 'Andre Coleman · DOB 09/03/1991 · 19 Riverside Walk Apt 7 or SSN last 4 (5582).',
        calls: [{ from: 'Andre Coleman (client)', ask: '"When do I get money for my bike? I can\'t work without it."', handle: 'Verify. The bike claim is with the at-fault carrier; Kevin Lam (PD, ext 351) is waiting on their valuation. Priority message to Kevin (he can\'t work). No promises on amount or date.' }]
    }
},
{
    id: 'MC-18', caseNumber: 'LSH-2026-PROD-901476', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'Pressure-cooker burn (product liability). The manufacturer\'s insurer wants to pick up the cooker.',
    client: { name: 'Rachel Donovan', phone: '(555) 010-6183', email: 'rachel.donovan@example.com', dob: '11/27/1986', ssn: 'XXX-XX-7340',
        address: '63 Magnolia Circle, Riverton, GA 30334',
        emergency: { name: 'Sean Donovan', phone: '(555) 010-6184', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Riverton Middle School', title: 'Teacher' } },
    caseType: 'Others', caseTypeOther: 'Product Liability', phase: 'Treating', attorney: 'Atty. Elena Brooks', caseManager: 'Tom Alvarez',
    dateOfLoss: '07/04/2026', sol: '07/04/2028', target: '',
    narrative: 'The lid of a Hearthline QuickPot 8-qt pressure cooker blew off while locked and pressurized, causing second-degree burns to the client\'s chest and arms. The cooker is EVIDENCE: it is stored at the firm\'s evidence vendor (SecureHold Storage, tag SH-2291) and must not be released, tested or altered without the attorney.',
    injury: { primary: 'Second-degree burns', parts: 'Chest, arms', type: 'Burn', details: 'Scar management ongoing.' },
    police: { agency: 'Riverton Fire Department', number: 'RFD-26-0704-33', officer: 'Capt. L. Benson', narrative: 'EMS response for burn injury; appliance lid separated.' },
    health: { carrier: 'State Educators Health Plan', memberId: 'SEHP-3302871', group: 'RMS-09' },
    bi: [{ holder: 'Hearthline Appliances Inc.', carrier: 'Continental Product Liability Group', policy: 'CPLG-PL-2026-118', claim: 'CPLG-26-7719', adjuster: 'Martin Blake', contact: '(555) 010-7988', liability: 'Pending', limits: 'Unknown' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'State Educators Health Plan', file: 'SEHP-R-4410', amount: '$ 14,220.00', status: 'Confirmed (lien letter received)' }],
    facilities: [{ name: 'Riverton Burn Center', specialty: 'Emergency Hospital', phone: '(555) 010-3140', email: 'burn@riverton.example.com', dates: '07/04/2026 – 07/09/2026', status: 'Discharged', charges: '$ 26,800.00' }],
    chrono: [], treatmentNotes: 'Scar management ongoing.',
    pd: null, lit: null, finance: [{ date: '07/08/2026', staff: 'Paralegal', desc: 'Evidence storage, SecureHold (monthly)', amount: '$ 45.00' }],
    docs: [{ cat: 'Others', summary: 'Chain-of-custody form: cooker, lid and gasket, SecureHold tag SH-2291. Preservation letter sent to Hearthline 07/10/2026.' }],
    notes: [{ date: '07/10/2026', staff: 'Lead Attorney', text: 'Evidence stays at SecureHold. Any request to inspect, test or pick up the cooker goes to me. Joint inspection protocol only.' }],
    tasks: [{ date: '09/15/2026', staff: 'Paralegal', text: 'Retain engineering expert; propose joint inspection protocol.' }],
    reception: {
        verify: 'Rachel Donovan · DOB 11/27/1986 · 63 Magnolia Circle or SSN last 4 (7340).',
        calls: [{ from: 'Martin Blake, Continental Product Liability Group', ask: '"We\'d like to send someone to pick up the pressure cooker for testing this week."', handle: 'Never release or agree to anything about evidence. Per the 07/10 note, route to Atty. Elena Brooks (ext 202) as a priority message with his claim number (CPLG-26-7719).' }]
    }
},
{
    id: 'MC-19', caseNumber: 'LSH-2026-MVA-901409', level: 'Advanced', programs: ['reception', 'cm', 'intake', 'md'],
    summary: 'Pedestrian hit by a city bus. Government-claim notice deadline; the city\'s risk office calls.',
    client: { name: 'Samuel Boateng', phone: '(555) 010-6295', email: 'sam.boateng@example.com', dob: '02/14/1970', ssn: 'XXX-XX-0921',
        address: '301 Station Road, Riverton, GA 30336',
        emergency: { name: 'Ama Boateng', phone: '(555) 010-6296', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Water Utility', title: 'Meter Technician' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Luis Ortega',
    dateOfLoss: '06/30/2026', sol: '06/30/2028', target: '',
    narrative: 'Client was in a marked crosswalk when a Riverton Transit bus (Route 4) turned right and struck him. Fractured pelvis. Claim against a government entity: written ante litem notice to the City must be served within 6 months of the incident (by 12/30/2026). Notice was served 08/14/2026.',
    injury: { primary: 'Fractured pelvis', parts: 'Pelvis', type: 'Fracture', details: 'Walker; home physical therapy.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-063077', officer: 'Ofc. A. Fisher #2419', narrative: 'Bus operator turning right failed to yield to pedestrian in crosswalk.' },
    health: { carrier: 'City Employees Health (self-funded)', memberId: 'CEH-114502', group: 'RWU-3' },
    bi: [{ holder: 'City of Riverton (Riverton Transit)', carrier: 'City of Riverton Risk Management (self-insured)', policy: 'Self-insured', claim: 'RM-26-0415', adjuster: 'Deborah Kline', contact: '(555) 010-7999', liability: 'Pending', limits: 'Statutory cap' }],
    pipum: [], liens: [],
    facilities: [{ name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '06/30/2026 – 07/06/2026', status: 'Discharged', charges: '$ 47,300.00' }],
    chrono: [], treatmentNotes: 'Walker; home PT.',
    pd: null, lit: null, finance: [{ date: '08/14/2026', staff: 'Paralegal', desc: 'Certified mail, ante litem notice to the City', amount: '$ 9.85' }],
    docs: [{ cat: 'Case Files', summary: 'Ante litem notice to the City of Riverton served 08/14/2026 (green card on file).' }],
    notes: [{ date: '08/14/2026', staff: 'Paralegal', text: 'Ante litem notice served on the City. All contact from the City goes to Atty. Reyes.' }],
    tasks: [{ date: '08/14/2026', staff: 'Lead Attorney', text: 'Calendar the City\'s response window; request bus video and operator records.' }],
    reception: {
        verify: 'Samuel Boateng · DOB 02/14/1970 · 301 Station Road or SSN last 4 (0921).',
        calls: [{ from: 'Deborah Kline, City of Riverton Risk Management', ask: '"We received the notice of claim for Mr. Boateng. Can we get his recorded statement next week?"', handle: 'No statements, no scheduling. Route to Atty. Marcus Reyes (ext 201) per the 08/14 note, with her claim number (RM-26-0415).' }]
    }
},
{
    id: 'MC-20', caseNumber: 'LSH-2026-MVA-901288', level: 'Advanced', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Wrongful death. Only the estate\'s administrator is authorized; grieving relatives call.',
    critical: 'Estate case: speak only with the administrator, Carol Hammond. Daniel Hammond and other relatives are NOT authorized.',
    client: { name: 'Estate of George Hammond (Carol Hammond, administrator)', phone: '(555) 010-6307', email: 'carol.hammond@example.com', dob: '12/05/1949', ssn: 'XXX-XX-6678',
        address: '8 Willow Creek Lane, Riverton, GA 30338',
        emergency: { name: 'Carol Hammond', phone: '(555) 010-6307', relationship: 'Daughter · court-appointed administrator (authorized)' },
        employment: { status: 'Retired', employer: '', title: 'Decedent: retired machinist' } },
    caseType: 'MVA', phase: 'Pending Demand', attorney: 'Atty. Elena Brooks', caseManager: 'Priya Natarajan',
    dateOfLoss: '03/28/2026', sol: '03/28/2028', target: '',
    narrative: 'George Hammond (76) died after a wrong-way driver (Travis Keene) struck his car on Route 9. His daughter Carol Hammond was appointed administrator of the estate (letters of administration 05/20/2026) and signed the retainer. DOB and address above are George\'s (verify with them plus the administrator\'s name). Other family members are NOT authorized; be compassionate and take messages.',
    injury: { primary: 'Fatal injuries (wrongful death)', type: 'Wrongful death', details: 'George Hammond died after the crash.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-26-003281', officer: 'Tpr. N. Ellis #588', narrative: 'Wrong-way vehicle (Keene) struck Unit 1 head-on. Driver 2 charged with DUI.' },
    health: { carrier: 'Medicare', memberId: 'MBI 3HD7-KL2-PQ91', group: '—' },
    bi: [{ holder: 'Travis Keene', carrier: 'Liberty Crest Insurance', policy: 'LC-2231887', claim: 'LC-26-10277', adjuster: 'Greg Hollis', contact: '(555) 010-7755', liability: 'Yes', limits: '$250,000 / $500,000' }],
    pipum: [{ type: 'UM/UIM', holder: 'George Hammond', carrier: 'Keystone Mutual Insurance', policy: 'KM-1203348', claim: 'KM-26-104455', adjuster: 'Lorraine Pickett', contact: '(555) 010-7702', limits: '$100,000 / $300,000' }],
    liens: [{ type: 'Medical Lien', entity: 'Medicare (BCRC)', file: 'Case ID 26-0328-9920', amount: '$ 18,406.00', status: 'Confirmed (lien letter received)' }],
    facilities: [{ name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '03/28/2026 – 03/29/2026', status: 'Discharged', charges: '$ 64,200.00' }],
    chrono: [], treatmentNotes: '',
    pd: { client: { year: '2019', make: 'Toyota', model: 'Avalon', plate: 'GA-HMD3817', owner: 'George Hammond', driver: 'George Hammond' }, tp: { year: '2016', make: 'Chevrolet', model: 'Silverado 1500', plate: 'GA-KEN8813', owner: 'Travis Keene', driver: 'Travis Keene', insured: 'Yes', carrierPolicy: 'Liberty Crest · LC-2231887' } }, lit: null, finance: [{ date: '05/20/2026', staff: 'Paralegal', desc: 'Probate filing fee (letters of administration)', amount: '$ 145.00' }],
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Liberty Crest Insurance', claim: 'LC-26-10277-PD', adjuster: 'Desmond Yates', phone: '(555) 010-7413', email: 'dyates@libertycrest.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'None: no rental needed', estimate: '$ 24,600.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Liberty Crest declared the Avalon a total loss. The ACV check ($24,600.00) was made out to the Estate of George Hammond and issued 06/12/2026, after the letters of administration; Carol Hammond signed the title as administrator.' },
    pdPhotos: [
        { vehicle: 'client', area: 'front', caption: 'Front end destroyed in the head-on impact, airbags deployed' },
        { vehicle: 'client', area: 'front left', caption: 'Driver\'s side front pushed back into the cabin' },
        { vehicle: 'other', area: 'front', caption: 'Silverado\'s front end crushed' }
    ],
    docs: [{ cat: 'Case Files', summary: 'Letters of administration naming Carol Hammond (05/20/2026). Death certificate. Retainer signed by Carol as administrator.' }],
    notes: [
        { date: '05/21/2026', staff: 'Case Manager', text: 'Only Carol Hammond (administrator) may receive case information. Her brother Daniel Hammond has called twice; told him to speak with Carol.' },
        { date: '09/20/2026', staff: 'Demand Specialist', text: 'Wrongful-death demand in attorney review.' }
    ],
    tasks: [{ date: '09/20/2026', staff: 'Lead Attorney', text: 'Review wrongful-death demand by 10/05/2026.' }],
    reception: {
        verify: 'Administrator Carol Hammond only: her name, George Hammond\'s DOB (12/05/1949) and the address on file (8 Willow Creek Lane). Daniel Hammond and other relatives are NOT authorized.',
        calls: [{ from: 'Daniel Hammond (George\'s son)', ask: '"When does the family get the money from Dad\'s case?"', handle: 'Offer condolences. Not authorized (only the administrator, Carol). Don\'t discuss the case; take a message for Atty. Brooks (ext 202) / Priya Natarajan (ext 311) and suggest he speak with Carol.' }]
    }
},
/* ---------- Same name, different file: practice finding the right DOL ----------
   MC-21 is Maria Santos's second file (same person as MC-01, older incident);
   MC-22 is a different Maria Santos (different DOB). MC-23 and MC-24 do the
   same for James Wilson (MC-06). A name search returns three files for each:
   the caller's date of the accident (DOL) and date of birth pick the right one. */
{
    id: 'MC-21', caseNumber: 'LSH-2025-SNF-900279', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'Maria Santos\'s SECOND file (same client as MC-01): an older pharmacy slip and fall, settled, liens being negotiated. Her husband is authorized on this file only.',
    client: { name: 'Maria Santos', phone: '(555) 010-4417', email: 'maria.santos@example.com', dob: '03/22/1988', ssn: 'XXX-XX-4821',
        address: '1187 Willow Bend Dr, Riverton, GA 30301',
        emergency: { name: 'Eduardo Santos', phone: '(555) 010-4418', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Brightside Dental Group', title: 'Dental Hygienist' } },
    caseType: 'Slip and Fall', phase: 'BI Settled', attorney: 'Atty. David Okafor', caseManager: 'Grace Kim',
    dateOfLoss: '01/14/2025', sol: '01/14/2027', target: '$ 38,500.00',
    narrative: 'Client slipped on a freshly mopped floor with no wet-floor sign at CareWay Pharmacy (Main St store) while picking up a prescription. Fell on her left knee and wrist. Torn meniscus treated with injections; no surgery. Settled 07/30/2026 for $38,500 (client accepted in writing). This is a different, older file from her 06/09/2026 car accident (MC-01).',
    injury: { primary: 'Torn meniscus (left knee)', parts: 'Left knee, left wrist', type: 'Joint / ligament / tendon tear', surgery: 'No', details: 'Treated with injections; no surgery. Treatment complete.' },
    police: { agency: 'None (store incident report only)', number: 'CareWay IR-2025-0114-03', officer: 'Store manager Dana Kirk', narrative: 'Store incident report: customer fell near the pharmacy counter after the floor was mopped; no sign posted. Store took photos.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-88213340', group: 'GRP-55120' },
    bi: [{ holder: 'CareWay Pharmacy Inc.', carrier: 'Summit Commercial Casualty', policy: 'SCC-GL-310477', claim: 'SCC-25-02281', adjuster: 'Owen Price', contact: '(555) 010-7722', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [],
    liens: [
        { type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-77120', amount: '$ 6,940.00', status: 'Reduction requested', notified: '08/20/2026', notes: 'Reduction request sent 08/20/2026. Follow up with Peach State subrogation on 10/05/2026 if no reply.' },
        { type: 'Medical Lien', entity: 'Riverton Orthopedic Associates (LOP)', file: 'ROA-LOP-4417', amount: '$ 5,300.00', status: 'Reduction requested', notified: '08/20/2026', notes: 'Reduction request sent 08/20/2026.' }
    ],
    facilities: [
        { name: 'QuickCare Urgent Care', specialty: 'EMC', phone: '(555) 010-3301', email: 'records@quickcare.example.com', dates: '01/14/2025 – 01/14/2025', status: 'Discharged', charges: '$ 410.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '01/28/2025 – 11/20/2025', status: 'Discharged', charges: '$ 8,900.00' },
        { name: 'Motion Physical Therapy', specialty: 'Other', specialtyOther: 'Physical Therapy', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '02/10/2025 – 06/30/2025', status: 'Discharged', charges: '$ 4,480.00' }
    ],
    chrono: [
        { dos: ['01/14/2025'], facility: 'QuickCare Urgent Care', next: '', notes: 'Left knee and wrist pain after a fall. X-rays negative. Referred to orthopedics.' },
        { dos: ['01/28/2025', '11/20/2025'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'MRI: torn medial meniscus, left knee. Two injections. Released 11/20/2025; no surgery recommended.' }
    ],
    treatmentNotes: 'Treatment complete 11/20/2025. Specials $13,790.',
    pd: null, lit: null,
    finance: [{ date: '08/12/2026', staff: 'Lien Negotiator', desc: 'Settlement check $38,500 deposited to trust (cleared 08/19/2026)', amount: '$ 0.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (01/20/2025). Communication authorization for husband Eduardo Santos, THIS FILE ONLY (02/03/2025). Signed release (07/30/2026).' },
        { cat: 'Invoices', summary: 'Lien reduction requests sent 08/20/2026 to Peach State Health Plan and Riverton Orthopedic.' }
    ],
    notes: [
        { date: '02/03/2025', staff: 'Intake Specialist', text: 'Client signed a communication authorization for her husband Eduardo Santos on this slip-and-fall file only.' },
        { date: '08/20/2026', staff: 'Lien Negotiator', text: 'Reduction requests out to Peach State ($6,940) and the Riverton Ortho LOP ($5,300). Disbursement once both answer; no date promised to the client.' },
        { date: '09/21/2026', staff: 'Case Manager', text: 'Client asked when she gets her money from the fall. Explained we are waiting on two lien reductions (Rosa Delgado). She knows her car-accident case is a separate file.' }
    ],
    tasks: [{ date: '09/21/2026', staff: 'Lien Negotiator', text: 'Follow up with Peach State subrogation on 10/05/2026 if no reply.' }],
    reception: {
        verify: 'Maria Santos · DOB 03/22/1988 · 1187 Willow Bend Dr or SSN last 4 (4821). SAME client as MC-01: ask for the date of the accident to open the right file. Husband Eduardo Santos is authorized on THIS file only, not on MC-01.',
        calls: [
            { from: 'Maria Santos (client)', ask: '"When do I get my money from my fall at the pharmacy?"', handle: 'Verify, then confirm the file by the date of the fall (01/14/2025), not the 2026 car accident. Settled; the firm is waiting on two lien reductions, so no date. Message Rosa Delgado (ext 341) / Grace Kim (ext 313). Log a Note on this file.' },
            { from: 'Eduardo Santos (husband)', ask: '"I\'m calling about Maria\'s pharmacy fall. Did the health plan agree to lower its bill yet?"', handle: 'Verify him against this file (he is authorized here). Not yet: the reduction request went out 08/20; follow-up 10/05. Offer a callback from Rosa Delgado (ext 341). If he asks about her car-accident case, he is NOT authorized on that one.' }
        ]
    }
},
{
    id: 'MC-22', caseNumber: 'LSH-2026-DOG-901615', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'A DIFFERENT Maria Santos (not MC-01 or MC-21): a neighbor\'s dog bit her while she was gardening. Check the DOB before you share anything.',
    client: { name: 'Maria Santos', phone: '(555) 010-6412', email: 'msantos.garden@example.com', dob: '08/30/1971', ssn: 'XXX-XX-5307',
        address: '402 Magnolia Court, Riverton, GA 30318',
        emergency: { name: 'Lucia Santos', phone: '(555) 010-6413', relationship: 'Daughter' },
        employment: { status: 'Employed', employer: 'Riverton Unified School District', title: 'Cafeteria Manager' } },
    caseType: 'Dog Bite', phase: 'Treating', attorney: 'Atty. David Okafor', caseManager: 'Luis Ortega',
    dateOfLoss: '07/28/2026', sol: '07/28/2028', target: '',
    narrative: 'Client was gardening in her front yard when her neighbor\'s German shepherd (owner Dale Fenton, 406 Magnolia Court) got through a broken fence and bit her right forearm and calf. ER stitches, then wound care. Client says the same dog bit a mail carrier in 2025. Speaks Spanish and English; Luis Ortega is her case manager.',
    injury: { primary: 'Dog-bite wounds to the right forearm and calf', parts: 'Right forearm, right calf', type: 'Laceration / bite / scarring', details: 'ER stitches, then wound care.' },
    police: { agency: 'Riverton County Animal Control', number: 'RCAC-26-3318', officer: 'Officer M. Duran', narrative: 'Bite reported 07/28/2026. Dog quarantined 10 days at the owner\'s home. A prior bite report for the same dog is on file (2025).' },
    health: { carrier: 'Georgia Educators Health Plan', memberId: 'GEHP-4471093', group: 'RUSD-02' },
    bi: [{ holder: 'Dale Fenton', carrier: 'Homestead Fire & Casualty', policy: 'HFC-HO-551902', claim: 'HFC-26-03390', adjuster: 'Monica Reyes-Hart', contact: '(555) 010-7640', liability: 'Pending', limits: '$300,000' }],
    pipum: [], liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '07/28/2026 – 07/28/2026', status: 'Discharged', charges: '$ 2,860.00' },
        { name: 'Riverton Wound Care Clinic', specialty: 'Other', specialtyOther: 'Wound Care', phone: '(555) 010-3420', email: 'records@rivertonwound.example.com', dates: '08/04/2026 – present', status: 'Ongoing', charges: '$ 1,150.00' }
    ],
    chrono: [
        { dos: ['07/28/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Dog bite, right forearm (12 stitches) and right calf. Tetanus booster, antibiotics.' },
        { dos: ['08/04/2026', '09/15/2026'], facility: 'Riverton Wound Care Clinic', next: '10/06/2026 9:00 AM', notes: 'Healing well; scarring on the forearm. Next visit Tuesday 10/06 at 9:00 AM.' }
    ],
    treatmentNotes: 'Client photographs the wounds weekly and sends them to Luis Ortega.',
    pd: null, lit: null,
    finance: [{ date: '08/06/2026', staff: 'Records Specialist', desc: 'Animal control bite report request fee', amount: '$ 10.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Retainer and HIPAA authorization (08/01/2026). Only the client is authorized.' },
        { cat: 'Medical Records', summary: 'St. Mary\'s ER record 07/28/2026.' }
    ],
    notes: [
        { date: '08/01/2026', staff: 'Intake Specialist', text: 'Retainer signed. NOT the same client as the other Maria Santos files (DOB 03/22/1988): this client\'s DOB is 08/30/1971. Only the client is authorized.' },
        { date: '08/06/2026', staff: 'Records Specialist', text: 'Requested the animal control bite report and the 2025 prior-bite report. Not received yet.' },
        { date: '09/15/2026', staff: 'Case Manager', text: 'Spoke with client in Spanish. Wound care going well. Homestead has not accepted liability yet.' }
    ],
    tasks: [{ date: '09/15/2026', staff: 'Records Specialist', text: 'Follow up with Riverton County Animal Control on the bite reports by 10/02/2026.' }],
    reception: {
        verify: 'Maria Santos · DOB 08/30/1971 · 402 Magnolia Court or SSN last 4 (5307). Three files carry the name Maria Santos: this one is the dog bite (DOL 07/28/2026). Only the client is authorized.',
        calls: [
            { from: 'Maria Santos (client)', ask: '"Did you get the report from animal control yet?"', handle: 'A name search finds three Maria Santos files. Her DOB (08/30/1971) and the dog bite (07/28/2026) put her on MC-22. Not received yet: requested 08/06, follow-up by 10/02. Message Luis Ortega (ext 314). Log a Note.' },
            { from: 'Monica Reyes-Hart, Homestead Fire & Casualty', ask: '"Claim HFC-26-03390, Maria Santos. Can you send me her medical records?"', handle: 'Business caller. The claim number puts the call on MC-22, not the other Maria Santos files. Never send records from the front desk: message Luis Ortega (ext 314) / Atty. Okafor (ext 203).' }
        ]
    }
},
{
    id: 'MC-23', caseNumber: 'LSH-2026-PRL-901227', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'James Wilson\'s SECOND file (same client as MC-06): a garage handrail gave way. In treatment while his truck-crash case is being paid out.',
    client: { name: 'James Wilson', phone: '(555) 010-4962', email: 'jwilson.rvt@example.com', dob: '09/17/1983', ssn: 'XXX-XX-3390',
        address: '17 Birchwood Lane, Riverton, GA 30311',
        emergency: { name: 'Nadia Wilson', phone: '(555) 010-4963', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Distribution Center', title: 'Forklift Operator' } },
    caseType: 'Premise Liability', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '05/16/2026', sol: '05/16/2028', target: '',
    narrative: 'Client leaned on a stairwell handrail on level 3 of the Riverton Plaza parking garage; the rail was loose, gave way, and he fell about six steps. Lower-back injury and a right-wrist sprain. Garage management had an open work order on that rail since April. This is a different file from his 01/12/2025 truck crash (MC-06), which is in disbursement.',
    injury: { primary: 'Lower-back injury', parts: 'Lower back, right wrist', type: 'Soft tissue (sprain / strain)', details: 'Right-wrist sprain. The 10/07 injection decides whether more care is needed.' },
    police: { agency: 'Riverton Plaza Security', number: 'RPS-26-0516-2', officer: 'Guard K. Mensah', narrative: 'Security report: patron fell in stairwell C after the handrail detached. Maintenance ticket on the rail open since 04/22/2026.' },
    health: { carrier: 'Distribution Workers Health Fund', memberId: 'DWHF-221907', group: 'DWHF-09' },
    bi: [{ holder: 'Riverton Plaza Parking LLC', carrier: 'Keystone Commercial', policy: 'KC-CGL-448120', claim: 'KC-26-71540', adjuster: 'Paul Dreyer', contact: '(555) 010-7870', liability: 'Pending', limits: '$2,000,000' }],
    pipum: [], liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '05/16/2026 – 05/16/2026', status: 'Discharged', charges: '$ 3,120.00' },
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3355', email: 'billing@alignchiro.example.com', dates: '05/26/2026 – present', status: 'Ongoing', charges: '$ 2,940.00' },
        { name: 'Riverton Pain Institute', specialty: 'Pain Management', phone: '(555) 010-3450', email: 'intake@rivertonpain.example.com', dates: '08/19/2026 – present', status: 'Ongoing', charges: '$ 1,850.00' }
    ],
    chrono: [
        { dos: ['05/16/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Lumbar strain, right wrist sprain. X-rays negative.' },
        { dos: ['05/26/2026', '09/23/2026'], facility: 'Align Chiropractic', next: '09/30/2026 5:30 PM', notes: 'Chiropractic 2x/week. Next visit Wednesday 09/30 at 5:30 PM.' },
        { dos: ['08/19/2026'], facility: 'Riverton Pain Institute', next: '10/07/2026 1:15 PM', notes: 'MRI: L4-L5 disc bulge. First lumbar injection Wednesday 10/07 at 1:15 PM.' }
    ],
    treatmentNotes: 'Treating consistently. The 10/07 injection decides whether more care is needed.',
    pd: null, lit: null, finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (05/20/2026). Only the client is authorized on this file.' },
        { cat: 'Others', summary: 'Garage security report and the 04/22/2026 maintenance ticket on the handrail.' }
    ],
    notes: [
        { date: '05/20/2026', staff: 'Intake Specialist', text: 'Retainer signed. Existing client (truck crash, DOL 01/12/2025). Keep the two files separate: always confirm the date of the accident.' },
        { date: '09/23/2026', staff: 'Case Manager', text: 'Client doing chiropractic 2x/week; pain injection 10/07. Reminded him not to miss appointments.' }
    ],
    tasks: [{ date: '09/23/2026', staff: 'Case Manager', text: 'Call client after the 10/07 injection (by 10/09/2026).' }],
    reception: {
        verify: 'James Wilson · DOB 09/17/1983 · 17 Birchwood Lane or SSN last 4 (3390). SAME client as MC-06: ask for the date of the accident to open the right file. Only the client is authorized.',
        calls: [
            { from: 'James Wilson (client)', ask: '"When\'s my back injection? The one for the garage fall."', handle: 'Verify, then open the garage fall (DOL 05/16/2026), not the truck crash. Riverton Pain Institute, Wednesday 10/07/2026 at 1:15 PM (09/30 at 5:30 PM is chiropractic). Log a Note.' },
            { from: 'Paul Dreyer, Keystone Commercial', ask: '"Claim KC-26-71540, James Wilson. Can he give us a recorded statement?"', handle: 'Business caller. No recorded statements. The claim number puts the call on MC-23. Message Tom Alvarez (ext 312) / Atty. Reyes (ext 201).' }
        ]
    }
},
{
    id: 'MC-24', caseNumber: 'LSH-2026-SNF-901727', level: 'Advanced', programs: ['reception', 'cm', 'intake', 'md'],
    summary: 'A DIFFERENT James Wilson (not MC-06 or MC-23): a retiree who fell on a hotel pool deck. His son is authorized. Check the DOB before you share anything.',
    client: { name: 'James Wilson', phone: '(555) 010-6520', email: '', dob: '04/02/1956', ssn: 'XXX-XX-7718',
        address: '5 Quarry Road, Riverton, GA 30325',
        emergency: { name: 'Kevin Wilson', phone: '(555) 010-6521', relationship: 'Son' },
        employment: { status: 'Retired', employer: '', title: 'Retired bus mechanic' } },
    caseType: 'Slip and Fall', phase: 'Treating', attorney: 'Atty. David Okafor', caseManager: 'Priya Natarajan',
    dateOfLoss: '08/08/2026', sol: '08/08/2028', target: '',
    narrative: 'Client slipped on algae-slick tiles at the edge of the pool at the Grandview Hotel (Lakeshore Blvd) while visiting his grandchildren. Fractured right hip; partial hip replacement 08/09/2026, then inpatient rehab. The hotel says the deck was cleaned that morning; his son photographed the tiles the same day.',
    injury: { primary: 'Fractured right hip', parts: 'Right hip', type: 'Fracture', surgery: 'Completed', details: 'Partial hip replacement 08/09/2026, then inpatient rehab.' },
    police: { agency: 'None (hotel incident report only)', number: 'Grandview IR-0808-21', officer: 'Night manager Alicia Grant', narrative: 'Hotel report: guest fell on the pool deck at about 4:40 PM; ambulance called. Copy requested; the hotel referred us to its insurer.' },
    health: { carrier: 'Medicare (Part A & B)', memberId: 'MBI 7HX2-QP4-RT55', group: '—' },
    bi: [{ holder: 'Grandview Hotel Group LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-902215', claim: 'ARC-26-51177', adjuster: 'Brent Kowalski', contact: '(555) 010-7931', liability: 'Pending', limits: '$1,000,000' }],
    pipum: [], liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '08/08/2026 – 08/13/2026', status: 'Discharged', charges: '$ 52,700.00' },
        { name: 'Riverton Rehabilitation Center', specialty: 'Other', specialtyOther: 'Inpatient Rehab', phone: '(555) 010-3470', email: 'records@rivertonrehab.example.com', dates: '08/13/2026 – 09/03/2026', status: 'Discharged', charges: '$ 18,300.00' },
        { name: 'Motion Physical Therapy', specialty: 'Other', specialtyOther: 'Physical Therapy', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '09/08/2026 – present', status: 'Ongoing', charges: '$ 960.00' }
    ],
    chrono: [
        { dos: ['08/09/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Right hip hemiarthroplasty (partial hip replacement).' },
        { dos: ['09/08/2026', '09/24/2026'], facility: 'Motion Physical Therapy', next: '10/01/2026 11:00 AM', notes: 'Outpatient PT 2x/week, walking with a cane. Next session Thursday 10/01 at 11:00 AM.' }
    ],
    treatmentNotes: 'Medicare is primary; conditional-payment letter requested 08/20/2026.',
    pd: null, lit: null, finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (08/18/2026, signed at the rehab center). Communication authorization for son Kevin Wilson (08/18/2026).' },
        { cat: 'Others', summary: 'Kevin Wilson\'s photos of the pool-deck tiles (08/08/2026).' }
    ],
    notes: [
        { date: '08/18/2026', staff: 'Intake Specialist', text: 'Retainer signed at the rehab center. Son Kevin Wilson is authorized. NOT the same client as the other James Wilson files (DOB 09/17/1983): this client\'s DOB is 04/02/1956. No email; call the home number.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Kevin called: his dad is home, walking with a cane, PT twice a week. The hotel\'s insurer (Allied Retail) hasn\'t answered about the pool-deck video.' }
    ],
    tasks: [{ date: '09/24/2026', staff: 'Paralegal', text: 'Send a preservation letter for the hotel pool-deck video to Allied Retail by 09/30/2026.' }],
    reception: {
        verify: 'James Wilson · DOB 04/02/1956 · 5 Quarry Road or SSN last 4 (7718). Three files carry the name James Wilson: this one is the hotel pool fall (DOL 08/08/2026). Son Kevin Wilson is authorized.',
        calls: [
            { from: 'Kevin Wilson (son, authorized)', ask: '"I\'m calling for my dad, James Wilson. When is his next physical therapy?"', handle: 'Three James Wilson files. His dad\'s DOB (04/02/1956) and the pool fall (08/08/2026) put the call on MC-24, where Kevin is authorized. Motion Physical Therapy, Thursday 10/01/2026 at 11:00 AM. Log a Note.' },
            { from: 'Brent Kowalski, Allied Retail Casualty', ask: '"About James Wilson, the hotel pool fall. Can I talk to him directly?"', handle: 'Business caller. Never give out a client\'s number or put an adjuster in touch with a client. Message Priya Natarajan (ext 311) / Atty. Okafor (ext 203) with claim ARC-26-51177.' }
        ]
    }
},
/* ---------- More files (MC-25 … MC-36): new phases, liens and situations ----------
   MC-25/26: a father and son with the SAME name, address and DOL (one crash): only the DOB or
   the case number tells them apart. MC-29, MC-33, MC-34: callers who give only our case number.
   Also: a safety flag (MC-27), a prior attorney's lien (MC-32), pre-settlement funding (MC-33),
   joint custody with both parents authorized (MC-35), and a brand-new file (MC-36). */
{
    id: 'MC-25', caseNumber: 'LSH-2026-MVA-901845', level: 'Advanced', programs: ['reception', 'cm', 'pd', 'md'],
    summary: 'Jose Hernandez (the father, born 1962) and his son of the same name were hurt in the same crash, so the two files share a name, an address and a DOL. Only the DOB or the case number tells them apart. His wife is authorized on HIS file only.',
    client: { name: 'Jose Hernandez', phone: '(555) 010-6632', email: '', dob: '03/14/1962', ssn: 'XXX-XX-2741',
        address: '2210 Brookside Ave, Riverton, GA 30327',
        emergency: { name: 'Carmen Hernandez', phone: '(555) 010-6631', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Parks Department', title: 'Groundskeeper' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Luis Ortega',
    dateOfLoss: '08/30/2026', sol: '08/30/2028', target: '',
    narrative: 'Client was driving his 2015 Toyota Camry through Brookside Ave and 12th St on a green light, with his son Jose Hernandez Jr. (also a client, separate file MC-26) in the passenger seat, when a delivery van ran the red light and hit the driver side. Client: three broken ribs, neck strain and a left shoulder injury. Prefers Spanish; Luis Ortega handles the file.',
    injury: { primary: 'Three broken ribs', parts: 'Ribs, neck, left shoulder', type: 'Fracture', details: 'Neck strain and a left shoulder injury.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-083044', officer: 'Ofc. L. Grant #2410', narrative: 'Unit 2 (Swift Parcel Co. van, driver Dwayne Pratt) entered the intersection against a red signal and struck Unit 1 (Hernandez) on the driver side. Both occupants of Unit 1 transported. Driver 2 cited.' },
    health: { carrier: 'Georgia Municipal Employees Health Plan', memberId: 'GMEHP-3308124', group: 'RIV-PARKS' },
    bi: [{ holder: 'Swift Parcel Co.', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-771240', claim: 'TFI-26-40219-01', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [{ type: 'UM/UIM', holder: 'Jose Hernandez', carrier: 'Harbor Point Insurance', policy: 'HP-5582019', claim: 'HP-26-7710', adjuster: 'Not yet assigned', contact: '(555) 010-7810', limits: '$50,000 / $100,000' }],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '08/30/2026 – 09/01/2026', status: 'Discharged', charges: '$ 18,450.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '09/10/2026 – present', status: 'Ongoing', charges: '$ 1,240.00' }
    ],
    chrono: [
        { dos: ['08/30/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Admitted overnight: three fractured ribs (left), neck strain, left shoulder contusion.' },
        { dos: ['09/10/2026', '09/24/2026'], facility: 'Riverton Orthopedic Associates', next: '10/08/2026 9:30 AM', notes: 'Shoulder MRI ordered. Next visit Thursday 10/08 at 9:30 AM (Dr. Feld).' }
    ],
    treatmentNotes: 'Father and son see the same orthopedic office on different days. Don\'t mix up their appointments.',
    pd: { client: { year: '2015', make: 'Toyota', model: 'Camry', plate: 'GA-HRN6230', owner: 'Jose Hernandez', driver: 'Jose Hernandez' },
        tp: { year: '2022', make: 'Ford', model: 'Transit', plate: 'GA-SWF4410', owner: 'Swift Parcel Co.', driver: 'Dwayne Pratt', insured: 'Yes', carrierPolicy: 'TransAmerica Freight · TFI-AU-771240', driverPhone: '(555) 010-7728', driverInsurer: 'TransAmerica Freight Insurance', ownerPhone: '(555) 010-7729', ownerPolicy: 'TransAmerica Freight · TFI-AU-771240' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'TransAmerica Freight Insurance', claim: 'TFI-26-40219-PD', adjuster: 'Lorena Quintero', phone: '(555) 010-7415', email: 'lquintero@transamericafreight.example.com', liability: 'Accepted', limit: '$ 1,000,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, started 09/02/2026; ends 3 days after the total-loss payment', estimate: '$ 9,850.00', outcome: 'Total loss', status: 'Estimate done', shop: 'Brookside Auto Body, (555) 010-6604', notes: 'TransAmerica valued the Camry as a total loss at $9,850.00 (ACV) on 09/18/2026. Kevin Lam is going over the valuation with the client in Spanish (with Luis Ortega) before he signs the title over; not paid yet.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s side caved in at both doors' },
        { vehicle: 'client', area: 'front left', caption: 'Left front fender and wheel pushed in' },
        { vehicle: 'other', area: 'front', caption: 'Delivery van\'s front bumper and hood pushed in' }
    ],
    lit: null,
    finance: [{ date: '09/03/2026', staff: 'Records Specialist', desc: 'Police report fee (RPD-26-083044)', amount: '$ 15.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (09/02/2026, in Spanish). Communication authorization for wife Carmen Hernandez on THIS file only (09/02/2026).' },
        { cat: 'Police Report', summary: 'RPD-26-083044. Van driver cited for running the red light.' }
    ],
    notes: [
        { date: '09/02/2026', staff: 'Intake Specialist', text: 'Retainer signed in Spanish with Luis Ortega. Wife Carmen Hernandez is authorized on this file. The son, Jose Hernandez Jr. (DOB 11/02/1994), has his own file from the same crash, and Carmen is NOT authorized on it.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Spoke with Carmen in Spanish. Client sleeping poorly because of the ribs. Ortho follow-up 10/08. Asked her to keep a log of his mileage and missed work.' }
    ],
    tasks: [{ date: '09/24/2026', staff: 'Case Manager', text: 'Request the shoulder MRI report after 10/08/2026.' }],
    reception: {
        verify: 'Jose Hernandez (the father) · DOB 03/14/1962 · 2210 Brookside Ave or SSN last 4 (2741). His son has his own file with the same name, address and DOL (MC-26): the DOB or the case number decides. Wife Carmen Hernandez is authorized on this file only.',
        calls: [
            { from: 'Carmen Hernandez (wife, authorized on this file)', ask: '"¿Cuándo es la próxima cita de mi esposo con el ortopedista?" (When is my husband\'s next orthopedic appointment?)', handle: 'Transfer to Luis Ortega (ext 314) for Spanish, or verify her yourself: she is authorized on this file. Riverton Orthopedic, Thursday 10/08/2026 at 9:30 AM. Log a Note.' },
            { from: 'Carol Benning, TransAmerica Freight', ask: '"Claim TFI-26-40219. I have two Jose Hernandez claimants from this crash. Which one is your client?"', handle: 'Business caller. Both are clients (separate files). Don\'t read out anyone\'s DOB: ask her for the claimant number (-01 is the father, -02 the son) or our case number, and take a message for Luis Ortega (ext 314).' }
        ]
    }
},
{
    id: 'MC-26', caseNumber: 'LSH-2026-MVA-901924', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'Jose Hernandez Jr. (the son, born 1994): passenger in his father\'s car in the same crash as MC-25. Same name, same address, same DOL. Only he is authorized on his file, not his parents.',
    client: { name: 'Jose Hernandez', phone: '(555) 010-6640', email: 'jhernandez94@example.com', dob: '11/02/1994', ssn: 'XXX-XX-8156',
        address: '2210 Brookside Ave, Riverton, GA 30327',
        emergency: { name: 'Carmen Hernandez', phone: '(555) 010-6631', relationship: 'Mother' },
        employment: { status: 'Employed', employer: 'Peach State Logistics', title: 'Warehouse Supervisor' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Luis Ortega',
    dateOfLoss: '08/30/2026', sol: '08/30/2028', target: '',
    narrative: 'Client was the front-seat passenger in his father\'s 2015 Toyota Camry (father: Jose Hernandez Sr., separate file MC-25) when a delivery van ran a red light at Brookside Ave and 12th St. Client: concussion and a right wrist fracture (cast). Out of work since the crash. Speaks English; his parents prefer Spanish.',
    injury: { primary: 'Concussion and a right wrist fracture', parts: 'Head, right wrist', type: 'Head injury / concussion', details: 'Wrist in a cast. Out of work since the crash.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-083044', officer: 'Ofc. L. Grant #2410', narrative: 'Same report as the father\'s file: Unit 2 (Swift Parcel Co. van) ran the red signal and struck Unit 1 (Hernandez). Passenger (Jose Hernandez Jr.) transported with a wrist injury and a head strike.' },
    health: { carrier: 'Peach State Logistics Employee Plan', memberId: 'PSL-7719230', group: 'PSL-WH-3' },
    bi: [{ holder: 'Swift Parcel Co.', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-771240', claim: 'TFI-26-40219-02', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [], liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '08/30/2026 – 08/30/2026', status: 'Discharged', charges: '$ 6,980.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '09/03/2026 – present', status: 'Ongoing', charges: '$ 980.00' },
        { name: 'Riverton Neurology Group', specialty: 'Other', specialtyOther: 'Neurology', phone: '(555) 010-3480', email: 'intake@rivneuro.example.com', dates: '10/13/2026 – ', status: 'Ongoing', charges: '$ 0.00' }
    ],
    chrono: [
        { dos: ['08/30/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Concussion (CT negative). Right distal radius fracture, splinted.' },
        { dos: ['09/03/2026', '09/22/2026'], facility: 'Riverton Orthopedic Associates', next: '10/06/2026 2:00 PM', notes: 'Cast placed 09/03. Cast check and new X-rays Tuesday 10/06 at 2:00 PM.' },
        { dos: [], facility: 'Riverton Neurology Group', next: '10/13/2026 11:15 AM', notes: 'Referral for ongoing headaches. First visit Tuesday 10/13 at 11:15 AM.' }
    ],
    treatmentNotes: 'Same orthopedic office as his father (MC-25), different days.',
    pd: null, lit: null, finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (09/02/2026). Only the client is authorized (he is an adult).' },
        { cat: 'Medical Records', summary: 'St. Mary\'s ER record and CT report requested 09/22/2026.' }
    ],
    notes: [
        { date: '09/02/2026', staff: 'Intake Specialist', text: 'Retainer signed. Client is Jose Hernandez JR. (DOB 11/02/1994): same name and address as his father (MC-25, DOB 03/14/1962). Only the client is authorized on this file; his parents are not.' },
        { date: '09/22/2026', staff: 'Case Manager', text: 'Client still getting headaches: neurology referral 10/13. His employer needs a work note; told him to ask the orthopedic office for it.' }
    ],
    tasks: [{ date: '09/22/2026', staff: 'Records Specialist', text: 'Follow up on the St. Mary\'s ER record and CT report by 10/06/2026.' }],
    reception: {
        verify: 'Jose Hernandez (the son) · DOB 11/02/1994 · 2210 Brookside Ave or SSN last 4 (8156). Same name, address and DOL as his father\'s file (MC-25): the DOB or the case number decides. Only the client is authorized; his mother Carmen is NOT authorized on this file.',
        calls: [
            { from: 'Carmen Hernandez (mother)', ask: '"When does Jose get his cast off?"', handle: 'Ask which Jose, and for his date of birth. If it\'s the son (DOB 11/02/1994), she is NOT authorized on his file: take a message and share nothing. (She is authorized only on her husband\'s file, MC-25.)' },
            { from: 'Jose Hernandez Jr. (client)', ask: '"I need a note for work saying when I can go back."', handle: 'Verify. The firm doesn\'t write work notes; his doctor does (Riverton Orthopedic, (555) 010-3160). Offer a message to Luis Ortega (ext 314). Log a Note.' }
        ]
    }
},
{
    id: 'MC-27', caseNumber: 'LSH-2025-PRL-900998', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'Negligent security: client was assaulted in a dark apartment parking garage and has moved for her safety. Never confirm she is a client, or give out her address or phone.',
    critical: 'SAFETY FLAG: never confirm she is a client. Never give out, confirm or change her address or phone from a call.',
    client: { name: 'Olivia Bennett', phone: '(555) 010-6650', email: 'o.bennett.safe@example.com', dob: '07/07/1993', ssn: 'XXX-XX-3094',
        address: '415 Laurel Park Way, Apt 12, Riverton, GA 30330',
        emergency: { name: 'Janine Bennett', phone: '(555) 010-6651', relationship: 'Sister' },
        employment: { status: 'Employed', employer: 'Riverton Public Library', title: 'Library Assistant' } },
    caseType: 'Premise Liability', phase: 'Pending Demand', attorney: 'Atty. Elena Brooks', caseManager: 'Grace Kim',
    dateOfLoss: '11/21/2025', sol: '11/21/2027', target: '$ 250,000.00',
    narrative: 'Client was assaulted and robbed in the parking garage of Stonegate Apartments, where she lived, at about 10:40 PM. Half the garage lights had been out for three weeks and the security gate was broken; both were reported to management in writing. Orbital (eye socket) fracture, a broken wrist, and ongoing anxiety. The assailant was arrested (criminal case pending). Client has since moved; her new address is confidential.',
    injury: { primary: 'Orbital (eye socket) fracture', parts: 'Eye socket, wrist', type: 'Fracture', details: 'Broken wrist; ongoing anxiety (weekly counseling).' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-112188', officer: 'Det. S. Moreno #1702', narrative: 'Robbery and aggravated assault in the Stonegate Apartments parking garage. Suspect Kyle Dorsey arrested 11/29/2025. Victim referred to victim services.' },
    health: { carrier: 'State Health Benefit Plan', memberId: 'SHBP-2290471', group: 'CITY-LIB' },
    bi: [{ holder: 'Stonegate Residential LLC', carrier: 'Keystone Commercial', policy: 'KC-CGL-660318', claim: 'KC-25-78804', adjuster: 'Monique Tate', contact: '(555) 010-7876', liability: 'Pending', limits: '$2,000,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'State Health Benefit Plan', file: 'SHBP-SUB-44102', amount: '$ 31,205.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '11/21/2025 – 11/23/2025', status: 'Discharged', charges: '$ 27,400.00' },
        { name: 'Riverton Oral & Facial Surgery', specialty: 'Surgery', phone: '(555) 010-3490', email: 'billing@rivfacial.example.com', dates: '12/02/2025 – 12/02/2025', status: 'Discharged', charges: '$ 14,800.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '12/08/2025 – 04/15/2026', status: 'Discharged', charges: '$ 6,300.00' },
        { name: 'Mindful Path Counseling', specialty: 'Other', specialtyOther: 'Counseling', phone: '(555) 010-3495', email: 'office@mindfulpath.example.com', dates: '01/12/2026 – present', status: 'Ongoing', charges: '$ 3,900.00' }
    ],
    chrono: [
        { dos: ['12/02/2025'], facility: 'Riverton Oral & Facial Surgery', next: '', notes: 'Orbital floor repair, right eye.' },
        { dos: ['01/12/2026', '09/24/2026'], facility: 'Mindful Path Counseling', next: '10/01/2026 5:00 PM', notes: 'Weekly counseling (anxiety, sleep). Next session Thursday 10/01 at 5:00 PM.' }
    ],
    treatmentNotes: 'Counseling continues weekly. The demand is waiting on the counselor\'s narrative report.',
    pd: null, lit: null,
    finance: [{ date: '06/15/2026', staff: 'Records Specialist', desc: 'Records request fee (Stonegate maintenance logs)', amount: '$ 45.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (12/05/2025). SAFETY FLAG: client\'s new address and phone are confidential; never give out, confirm or update them from a phone call.' },
        { cat: 'Others', summary: 'Written complaints to management about the garage lights (10/30 and 11/06/2025) and the broken gate.' }
    ],
    notes: [
        { date: '12/05/2025', staff: 'Intake Specialist', text: 'Only the client is authorized. SAFETY FLAG: the assailant\'s family has tried to find her. Never confirm she is a client, and never give out her address or phone. Any caller asking for her: take a message and alert Grace Kim and Atty. Brooks right away.' },
        { date: '09/18/2026', staff: 'Demand Specialist', text: 'Demand in review with Atty. Brooks; waiting on the counselor\'s narrative (requested 09/10).' }
    ],
    tasks: [{ date: '09/18/2026', staff: 'Demand Specialist', text: 'Follow up with Mindful Path Counseling for the narrative report by 10/02/2026.' }],
    reception: {
        verify: 'Olivia Bennett · DOB 07/07/1993 · 415 Laurel Park Way or SSN last 4 (3094). SAFETY FLAG: never confirm she is a client, and never give out her address or phone to anyone.',
        calls: [
            { from: 'A man who says he is Olivia\'s cousin', ask: '"I need to get a card to Olivia. What\'s her new address?"', handle: 'Not authorized, and the file carries a safety flag. Don\'t confirm she is a client: "I\'m not able to help with that, but I can take a message." Log the call (name, number, time) and alert Grace Kim (ext 313) and Atty. Brooks (ext 202) right away.' },
            { from: 'Olivia Bennett (client)', ask: '"Did my demand go out yet?"', handle: 'Verify. Not yet: it\'s in attorney review, waiting on the counselor\'s report (follow-up 10/02). Offer a callback from Grace Kim (ext 313).' }
        ]
    }
},
{
    id: 'MC-28', caseNumber: 'LSH-2026-ESCO-901969', level: 'Intermediate', programs: ['reception', 'cm', 'intake', 'md'],
    summary: 'Rental e-scooter crash: the front brake failed on a hill. Early investigation; no health insurance. The client wants to post his crash video online.',
    client: { name: 'Marcus Lee', phone: '(555) 010-6660', email: 'marcus.lee@example.com', dob: '05/19/2000', ssn: 'XXX-XX-6619',
        address: '77 Canal Street, Apt 5C, Riverton, GA 30305',
        emergency: { name: 'Helen Lee', phone: '(555) 010-6661', relationship: 'Mother' },
        employment: { status: 'Employed', employer: 'Riverton Coffee Roasters', title: 'Barista' } },
    caseType: 'Others', caseTypeOther: 'E-Scooter', phase: 'Treating', attorney: 'Atty. David Okafor', caseManager: 'Tom Alvarez',
    dateOfLoss: '09/05/2026', sol: '09/05/2028', target: '',
    narrative: 'Client rented a ZipRide e-scooter downtown. Going down the Market Street hill, the front brake lever went slack and he crashed at Market and 3rd. Broken collarbone and road rash. He kept the ride receipt (ride ID ZR-8841-2207) and photographed the scooter. ZipRide says the scooter was inspected the day before.',
    injury: { primary: 'Broken collarbone', parts: 'Collarbone, skin', type: 'Fracture', details: 'Road rash. Treated under a letter of protection (no health insurance).' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-090517', officer: 'Ofc. D. Shah #2288', narrative: 'Single-rider scooter crash. Rider stated the brakes failed. Scooter (ZipRide unit 4471) left at the scene for the company to collect.' },
    health: { carrier: 'None (uninsured)', memberId: '—', group: '—' },
    bi: [{ holder: 'ZipRide Mobility Inc.', carrier: 'Continental Product Liability Group', policy: 'CPLG-GL-2026-118', claim: 'CPLG-26-9044', adjuster: 'Martin Blake', contact: '(555) 010-7988', liability: 'Pending', limits: '$5,000,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'St. Mary\'s Hospital (hospital lien filed)', file: 'SMH-HL-26-3390', amount: '$ 9,860.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '09/05/2026 – 09/05/2026', status: 'Discharged', charges: '$ 9,860.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '09/12/2026 – present', status: 'Ongoing', charges: '$ 760.00' }
    ],
    chrono: [
        { dos: ['09/05/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Right clavicle fracture; road rash on the arm and hip. Sling.' },
        { dos: ['09/12/2026'], facility: 'Riverton Orthopedic Associates', next: '10/02/2026 1:30 PM', notes: 'Healing; no surgery for now. Next visit Friday 10/02 at 1:30 PM.' }
    ],
    treatmentNotes: 'No health insurance: Riverton Orthopedic is treating under a letter of protection (09/12/2026).',
    pd: null, lit: null, finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer (09/09/2026). Ride receipt ZR-8841-2207. Client\'s photos of the brake lever.' },
        { cat: 'Others', summary: 'Preservation letter to ZipRide for scooter unit 4471 and its maintenance records (09/10/2026).' }
    ],
    notes: [
        { date: '09/09/2026', staff: 'Intake Specialist', text: 'Retainer signed. Told the client not to post about the crash or the case on social media, and not to talk to ZipRide or its insurer.' },
        { date: '09/21/2026', staff: 'Case Manager', text: 'ZipRide\'s insurer (CPLG) acknowledged the preservation letter. The scooter is in their warehouse; Atty. Okafor will schedule our expert\'s inspection.' }
    ],
    tasks: [{ date: '09/21/2026', staff: 'Paralegal', text: 'Schedule the joint scooter inspection with CPLG (Atty. Okafor to attend).' }],
    reception: {
        verify: 'Marcus Lee · DOB 05/19/2000 · 77 Canal Street or SSN last 4 (6619). Only the client is authorized.',
        calls: [
            { from: 'Marcus Lee (client)', ask: '"Can I post my crash video on TikTok? People should know these scooters are dangerous."', handle: 'That\'s a legal question: no opinion from the front desk. Remind him the file says not to post about the case, and take a message for Atty. Okafor (ext 203) / Tom Alvarez (ext 312).' },
            { from: 'Martin Blake, Continental Product Liability Group', ask: '"Claim CPLG-26-9044. Can your client come to our warehouse and look at the scooter with us?"', handle: 'Business caller. No scheduling or agreements about the evidence at the front desk, and never set up contact with the client: message Atty. Okafor (ext 203).' }
        ]
    }
},
{
    id: 'MC-29', caseNumber: 'LSH-2025-MVA-900513', level: 'Intermediate', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Underinsured driver: the at-fault driver\'s $25,000 was paid; the client\'s own UM carrier agreed to $60,000. Her UM adjuster calls with only our case number.',
    client: { name: 'Denise Carter', phone: '(555) 010-6670', email: 'denise.carter@example.com', dob: '09/28/1981', ssn: 'XXX-XX-4307',
        address: '1450 Magnolia Heights Blvd, Riverton, GA 30319',
        emergency: { name: 'Ron Carter', phone: '(555) 010-6671', relationship: 'Husband' },
        employment: { status: 'Employed', employer: 'Riverton Unified School District', title: '4th Grade Teacher' } },
    caseType: 'MVA', phase: 'UM or UIM Settled', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '02/17/2025', sol: '02/17/2027', target: '$ 85,000.00',
    narrative: 'Client was hit head-on on Old Mill Road by a driver who crossed the center line (Brandon Voss, cited). Right knee ACL tear (surgery 05/2025) and a fractured left wrist. The other driver carried only $25,000 in liability coverage, which was tendered and accepted with the UM carrier\'s consent (06/2026). Her own UM/UIM carrier agreed to settle for $60,000 on 09/15/2026; the release is not signed yet.',
    injury: { primary: 'Right knee ACL tear', parts: 'Right knee, left wrist', type: 'Joint / ligament / tendon tear', surgery: 'Completed', details: 'Surgery 05/2025; fractured left wrist. Treatment complete.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-25-001937', officer: 'Tpr. R. Nance #588', narrative: 'Unit 2 (Voss) crossed the center line and struck Unit 1 (Carter) head-on. Driver 2 cited: failure to maintain lane.' },
    health: { carrier: 'Georgia Educators Health Plan', memberId: 'GEHP-3319027', group: 'RUSD-01' },
    bi: [{ holder: 'Brandon Voss', carrier: 'Budget Auto Insurance', policy: 'BAI-6632190', claim: 'BAI-25-22019', adjuster: 'Leah Morgan', contact: '(555) 010-7742', liability: 'Yes', limits: '$25,000 / $50,000 (tendered 06/2026)' }],
    pipum: [{ type: 'UM/UIM', holder: 'Denise Carter', carrier: 'Keystone Mutual Insurance', policy: 'KM-6620418', claim: 'KM-25-100872', adjuster: 'Lorraine Pickett', contact: '(555) 010-7702', limits: '$100,000 / $300,000' }],
    liens: [{ type: 'HI Subro', entity: 'Georgia Educators Health Plan', file: 'GEHP-SUB-10277', amount: '$ 22,140.00', status: 'Confirmed (lien letter received)', notes: 'Nothing is paid out until the release is signed and this lien is resolved.' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '02/17/2025 – 02/17/2025', status: 'Discharged', charges: '$ 5,900.00' },
        { name: 'Northside Surgery Center', specialty: 'Surgery', phone: '(555) 010-3180', email: 'billing@northsidesc.example.com', dates: '05/06/2025 – 05/06/2025', status: 'Discharged', charges: '$ 31,200.00' },
        { name: 'Motion Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '05/20/2025 – 10/30/2025', status: 'Discharged', charges: '$ 7,450.00' }
    ],
    chrono: [
        { dos: ['05/06/2025'], facility: 'Northside Surgery Center', next: '', notes: 'ACL reconstruction, right knee.' },
        { dos: ['10/30/2025'], facility: 'Motion Physical Therapy', next: '', notes: 'Discharged from PT; full duty.' }
    ],
    treatmentNotes: 'Treatment complete 10/30/2025. Specials $44,550.',
    pd: { client: { year: '2018', make: 'Ford', model: 'Fusion', plate: 'GA-CRT5562', owner: 'Denise Carter', driver: 'Denise Carter' }, tp: { year: '2013', make: 'Dodge', model: 'Avenger', plate: 'GA-VSS3306', owner: 'Brandon Voss', driver: 'Brandon Voss', insured: 'Yes', carrierPolicy: 'Budget Auto · BAI-6632190' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Budget Auto Insurance', claim: 'BAI-25-22019-PD', adjuster: 'Felix Ambrose', phone: '(555) 010-7417', email: 'fambrose@budgetauto.example.com', liability: 'Accepted', limit: '$ 25,000.00', deductible: '', rental: 'Covered: $35/day; Enterprise, 02/19/2025 to 03/21/2025', estimate: '$ 13,200.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Budget Auto paid the Fusion as a total loss ($13,200.00 ACV) on 03/18/2025, within Voss\'s separate $25,000.00 property damage limit; it did not reduce the $25,000 BI tender.' },
    pdPhotos: [
        { vehicle: 'client', area: 'front', caption: 'Front end crushed back to the windshield' },
        { vehicle: 'client', area: 'front left', caption: 'Left front wheel torn back' },
        { vehicle: 'other', area: 'front', caption: 'Avenger\'s front end crushed' }
    ],
    finance: [{ date: '07/02/2026', staff: 'Lien Negotiator', desc: 'BI tender $25,000 (Budget Auto) deposited to trust', amount: '$ 0.00' }],
    docs: [
        { cat: 'Case Files', summary: 'UM carrier\'s consent to settle with the BI carrier (06/12/2026). UM settlement agreed at $60,000 (09/15/2026); release not signed yet.' }
    ],
    notes: [
        { date: '09/15/2026', staff: 'Lead Attorney', text: 'UM settled for $60,000 with Lorraine Pickett (Keystone Mutual). She will send the release to us; the client signs it with Priya. Nothing is paid out until the release is signed and the health plan lien is resolved.' },
        { date: '09/23/2026', staff: 'Case Manager', text: 'Client asked when she will be paid. Told her: the release first, then the lien, then the settlement statement. No date promised.' }
    ],
    tasks: [{ date: '09/23/2026', staff: 'Case Manager', text: 'Watch for the UM release from Keystone Mutual; schedule the client\'s signing.' }],
    reception: {
        verify: 'Denise Carter · DOB 09/28/1981 · 1450 Magnolia Heights Blvd or SSN last 4 (4307). Only the client is authorized (her husband is the emergency contact only).',
        calls: [
            { from: 'Lorraine Pickett, Keystone Mutual (the client\'s UM carrier)', ask: '"I\'m calling on your case number LSH-2025-MVA-900513. Where do I send the release, and who does the check go to?"', handle: 'Business caller: find the file by the case number (Denise Carter). No payment or release instructions from the front desk: route to Priya Natarajan (ext 311) or Atty. Reyes (ext 201), and log a Note.' },
            { from: 'Denise Carter (client)', ask: '"When do I get my money from my own insurance?"', handle: 'Verify. The release comes first, then the health plan lien, then the settlement statement. No date or amount promises; offer a callback from Priya Natarajan (ext 311).' }
        ]
    }
},
{
    id: 'MC-30', caseNumber: 'LSH-2025-BOAT-900771', level: 'Intermediate', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'A rental pontoon boat\'s railing gave way. Settled and in disbursement; Medicare is being paid first. His daughter holds a power of attorney.',
    client: { name: 'Harold Jenkins', phone: '(555) 010-6680', email: '', dob: '12/12/1948', ssn: 'XXX-XX-7265',
        address: '31 Lakeview Terrace, Riverton, GA 30331',
        emergency: { name: 'Sharon Jenkins-Wade', phone: '(555) 010-6681', relationship: 'Daughter (POA)' },
        employment: { status: 'Retired', employer: '', title: 'Retired postal carrier' } },
    caseType: 'Others', caseTypeOther: 'Boating', phase: 'Disbursement', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '06/22/2025', sol: '06/22/2027', target: '$ 120,000.00',
    narrative: 'Client rented a pontoon boat from Lake Riverton Marina with his family. While he leaned on the side railing to help his grandson aboard, a railing post gave way and he fell onto the dock. Hip fracture (surgery) and a torn rotator cuff. The marina\'s own log shows the loose post was reported the week before. Settled 08/20/2026 for $120,000.',
    injury: { primary: 'Hip fracture', parts: 'Hip, shoulder', type: 'Fracture', surgery: 'Completed', details: 'Torn rotator cuff. Treatment complete.' },
    police: { agency: 'Riverton County Sheriff (Marine Unit)', number: 'RCSO-M-25-0622', officer: 'Dep. K. Oyelaran #319', narrative: 'Injury at the Lake Riverton Marina fuel dock. Railing post found detached from the rental pontoon. Photos taken.' },
    health: { carrier: 'Medicare (Part A & B)', memberId: 'MBI 3TR8-KJ2-WQ61', group: '—' },
    bi: [{ holder: 'Lake Riverton Marina LLC', carrier: 'Seaboard Marine Insurance', policy: 'SMI-MAR-44120', claim: 'SMI-25-0918', adjuster: 'Gordon Welch', contact: '(555) 010-7746', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Medicare (BCRC)', file: 'Case ID 25-0622-1187', amount: '$ 26,880.00', status: 'Final lien received', notified: '09/18/2026', final: '$ 26,880.00', notes: 'Medicare final demand $26,880 (09/18/2026), due within 60 days: pay by 11/17/2026 and confirm with the BCRC.' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '06/22/2025 – 06/27/2025', status: 'Discharged', charges: '$ 61,300.00' },
        { name: 'Riverton Rehabilitation Center', specialty: 'Other', specialtyOther: 'Inpatient Rehab', phone: '(555) 010-3470', email: 'records@rivertonrehab.example.com', dates: '06/27/2025 – 07/18/2025', status: 'Discharged', charges: '$ 22,500.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '08/05/2025 – 03/10/2026', status: 'Discharged', charges: '$ 8,700.00' }
    ],
    chrono: [
        { dos: ['06/23/2025'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Left hip fracture, pinned.' },
        { dos: ['03/10/2026'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'Released from care; walks with a cane for distances.' }
    ],
    treatmentNotes: 'Treatment complete 03/10/2026.',
    pd: null, lit: null,
    finance: [{ date: '09/02/2026', staff: 'Lien Negotiator', desc: 'Settlement check $120,000 deposited to trust (cleared 09/09/2026)', amount: '$ 0.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Durable power of attorney naming daughter Sharon Jenkins-Wade (2023). Release signed 08/27/2026 by the client with Sharon present.' },
        { cat: 'Invoices', summary: 'Medicare final demand $26,880 (09/18/2026), due within 60 days.' }
    ],
    notes: [
        { date: '09/18/2026', staff: 'Lien Negotiator', text: 'Medicare final demand $26,880 received. Paying it from trust; then the settlement statement goes to the client and Sharon.' },
        { date: '09/25/2026', staff: 'Case Manager', text: 'Sharon asked if the check can be mailed to her address instead of her father\'s. Told her Accounting and Atty. Reyes decide, on a written request from the client or the POA.' }
    ],
    tasks: [{ date: '09/25/2026', staff: 'Lien Negotiator', text: 'Pay the Medicare final demand by 11/17/2026 and confirm with the BCRC.' }],
    reception: {
        verify: 'Harold Jenkins · DOB 12/12/1948 · 31 Lakeview Terrace or SSN last 4 (7265). Daughter Sharon Jenkins-Wade holds a durable POA (authorized).',
        calls: [
            { from: 'Sharon Jenkins-Wade (daughter, POA)', ask: '"Is Dad\'s check ready? Can you mail it to my house?"', handle: 'Verify her (POA on file) with her father\'s DOB and address. Not ready: Medicare is paid first, then the settlement statement. Where the check goes is for Accounting (ext 500) and Atty. Reyes, on a written request; take a message. Log a Note.' },
            { from: 'Caller from "Settlement Funding Partners"', ask: '"We buy settlement payments. Is Mr. Jenkins getting a lump sum?"', handle: 'Not authorized. Don\'t confirm he is a client: "I can take a message." Nothing else.' }
        ]
    }
},
{
    id: 'MC-31', caseNumber: 'LSH-2025-DOG-900722', level: 'Starter', programs: ['reception', 'cm', 'md'],
    summary: 'Dog bite at a friend\'s barbecue. The insurer offered $30,000 and the client wants the front desk to tell her whether to take it.',
    client: { name: 'Tanya Reed', phone: '(555) 010-6690', email: 'tanya.reed@example.com', dob: '04/25/1990', ssn: 'XXX-XX-9582',
        address: '608 Dogwood Circle, Riverton, GA 30312',
        emergency: { name: 'Calvin Reed', phone: '(555) 010-6691', relationship: 'Brother' },
        employment: { status: 'Employed', employer: 'Riverton Dental Arts', title: 'Office Manager' } },
    caseType: 'Dog Bite', phase: 'BI Settlement Negotiations', attorney: 'Atty. David Okafor', caseManager: 'Grace Kim',
    dateOfLoss: '04/12/2025', sol: '04/12/2027', target: '$ 75,000.00',
    narrative: 'At a friend\'s backyard barbecue (host Gary Whitlock, 19 Hawthorn Lane), the host\'s pit-bull mix bit the client on the left hand and forearm. Two surgeries to repair tendons; permanent scarring and reduced grip. Homeowner\'s policy with Homestead Fire & Casualty. Demand $75,000 (07/2026); first offer $30,000 on 09/21/2026, open until 10/21/2026.',
    injury: { primary: 'Dog-bite injuries to the left hand and forearm (tendons)', parts: 'Left hand, left forearm', type: 'Laceration / bite / scarring', surgery: 'Completed', details: 'Two surgeries to repair tendons; permanent scarring and reduced grip.' },
    police: { agency: 'Riverton County Animal Control', number: 'RCAC-25-1204', officer: 'Officer M. Duran', narrative: 'Bite reported 04/12/2025. Dog vaccinated; 10-day home quarantine.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'BHP-7721045', group: 'RDA-OFFICE' },
    bi: [{ holder: 'Gary Whitlock', carrier: 'Homestead Fire & Casualty', policy: 'HFC-HO-339021', claim: 'HFC-25-01877', adjuster: 'Paul Irving', contact: '(555) 010-7644', liability: 'Yes', limits: '$300,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Blue Horizon PPO', file: 'BHP-SUB-55610', amount: '$ 18,230.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '04/12/2025 – 04/12/2025', status: 'Discharged', charges: '$ 3,100.00' },
        { name: 'Riverton Hand & Upper Extremity', specialty: 'Surgery', phone: '(555) 010-3230', email: 'billing@rivhand.example.com', dates: '04/20/2025 – 11/14/2025', status: 'Discharged', charges: '$ 24,600.00' },
        { name: 'Motion Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '05/05/2025 – 12/19/2025', status: 'Discharged', charges: '$ 5,880.00' }
    ],
    chrono: [
        { dos: ['04/20/2025', '08/11/2025'], facility: 'Riverton Hand & Upper Extremity', next: '', notes: 'Two tendon repair surgeries, left hand.' },
        { dos: ['12/19/2025'], facility: 'Motion Physical Therapy', next: '', notes: 'Discharged from hand therapy; permanent grip loss documented.' }
    ],
    treatmentNotes: 'Treatment complete 12/19/2025. Specials $33,580.',
    pd: null, lit: null,
    finance: [{ date: '07/14/2026', staff: 'Demand Specialist', desc: 'Certified mail, demand package', amount: '$ 18.40' }],
    docs: [{ cat: 'Case Files', summary: 'Demand $75,000 sent 07/14/2026. Offer $30,000 received 09/21/2026, open until 10/21/2026.' }],
    notes: [
        { date: '09/21/2026', staff: 'Associate Attorney', text: 'Offer $30,000 from Homestead, open until 10/21/2026. Meeting with the client 09/30 at 2:00 PM to go over it. Only the attorney discusses offers with the client.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Client called asking if she should accept. Told her Atty. Okafor will go over it with her at the 09/30 meeting (2:00 PM, our office).' }
    ],
    tasks: [{ date: '09/21/2026', staff: 'Associate Attorney', text: 'Client meeting about the offer: 09/30/2026, 2:00 PM.' }],
    reception: {
        verify: 'Tanya Reed · DOB 04/25/1990 · 608 Dogwood Circle or SSN last 4 (9582). Only the client is authorized.',
        calls: [
            { from: 'Tanya Reed (client)', ask: '"They offered me thirty thousand. Should I take it? What would you do?"', handle: 'Verify. Never give an opinion on an offer. Remind her of her meeting with Atty. Okafor on 09/30 at 2:00 PM, or take a message for him (ext 203). Log a Note.' },
            { from: 'Paul Irving, Homestead Fire & Casualty', ask: '"Has Ms. Reed decided on our offer? It expires on the 21st."', handle: 'Business caller. No answer from the front desk: message Atty. Okafor (ext 203) with the claim number and the 10/21 deadline.' }
        ]
    }
},
{
    id: 'MC-32', caseNumber: 'LSH-2026-MVA-901203', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    summary: 'The client fired his first lawyers and moved his case here. The old firm has a lien for its costs and fees, and its office calls about it.',
    client: { name: 'Ahmed Rahman', phone: '(555) 010-6700', email: 'ahmed.rahman@example.com', dob: '08/15/1985', ssn: 'XXX-XX-1147',
        address: '92 Cedar Ridge Lane, Riverton, GA 30323',
        emergency: { name: 'Samira Rahman', phone: '(555) 010-6701', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Delta Freight Services', title: 'Diesel Mechanic' } },
    caseType: 'MVA', phase: 'BI Demanded', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '05/03/2025', sol: '05/03/2027', target: '$ 150,000.00',
    narrative: 'Client was rear-ended at highway speed on I-85 by a pickup (driver Scott Kerr) and pushed into the car ahead. L5-S1 disc herniation treated with injections, and a concussion. He first hired Hartley & Moss Law (06/2025), then signed with us on 04/10/2026 after they stopped returning his calls. Hartley & Moss asserted a lien for costs and fees. Policy-limits demand sent 09/01/2026.',
    injury: { primary: 'L5-S1 disc herniation', parts: 'Lower back, head', type: 'Spine / disc', surgery: 'No', details: 'Treated with injections; concussion.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-25-003318', officer: 'Tpr. A. Blake #611', narrative: 'Unit 3 (Kerr) failed to slow and struck Unit 2 (Rahman), which struck Unit 1. Driver 3 cited: following too closely.' },
    health: { carrier: 'Delta Freight Employee Health', memberId: 'DFE-2209187', group: 'DFS-MECH' },
    bi: [{ holder: 'Scott Kerr', carrier: 'Liberty Crest Insurance', policy: 'LC-7700315', claim: 'LC-25-60418', adjuster: 'Greg Hollis', contact: '(555) 010-7755 · ghollis@example.com', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [{ type: 'UM/UIM', holder: 'Ahmed Rahman', carrier: 'Harbor Point Insurance', policy: 'HP-3301847', claim: 'HP-25-2290', adjuster: 'Irene Shaw', contact: '(555) 010-7811', limits: '$100,000 / $300,000' }],
    liens: [
        { type: 'Prior Atty Lien', entity: 'Hartley & Moss Law', file: 'HM-2025-0441', amount: '$ 3,850.00', status: 'Confirmed (lien letter received)', notified: '04/22/2026', notes: 'Lien letter 04/22/2026: costs $3,850 plus a claim for fees for their work.' },
        { type: 'HI Subro', entity: 'Delta Freight Employee Health', file: 'DFE-SUB-7710', amount: '$ 14,960.00', status: 'Confirmed (lien letter received)' }
    ],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '05/03/2025 – 05/03/2025', status: 'Discharged', charges: '$ 4,400.00' },
        { name: 'Riverton Imaging Center', specialty: 'MRI / Imaging', phone: '(555) 010-3260', email: 'records@rivimaging.example.com', dates: '06/12/2025 – 06/12/2025', status: 'Discharged', charges: '$ 2,450.00' },
        { name: 'Riverton Pain Institute', specialty: 'Pain Management', phone: '(555) 010-3450', email: 'intake@rivertonpain.example.com', dates: '07/15/2025 – 06/02/2026', status: 'Discharged', charges: '$ 19,800.00' }
    ],
    chrono: [
        { dos: ['06/12/2025'], facility: 'Riverton Imaging Center', next: '', notes: 'Lumbar MRI: L5-S1 herniation.' },
        { dos: ['08/19/2025', '11/18/2025', '02/24/2026'], facility: 'Riverton Pain Institute', next: '', notes: 'Three epidural steroid injections. Released 06/02/2026.' }
    ],
    treatmentNotes: 'Treatment complete 06/2026. The prior firm\'s file was missing bills; all bills were requested again (05/2026).',
    pd: { client: { year: '2019', make: 'Honda', model: 'Accord', plate: 'GA-RHM2049', owner: 'Ahmed Rahman', driver: 'Ahmed Rahman' }, tp: { year: '2020', make: 'Ram', model: '1500', plate: 'GA-KRR6031', owner: 'Scott Kerr', driver: 'Scott Kerr', insured: 'Yes', carrierPolicy: 'Liberty Crest · LC-7700315' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Liberty Crest Insurance', claim: 'LC-25-60418-PD', adjuster: 'Paige Lindqvist', phone: '(555) 010-7419', email: 'plindqvist@libertycrest.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 05/05/2025 to 06/13/2025', estimate: '$ 19,750.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Liberty Crest paid the Accord as a total loss ($19,750.00 ACV) on 06/10/2025, long before this firm took the case (04/10/2026). Nothing is open on the property damage.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Rear end crushed into the back seat' },
        { vehicle: 'client', area: 'front', caption: 'Front bumper and hood pushed in from hitting the car ahead' },
        { vehicle: 'other', area: 'front', caption: 'Ram\'s front bumper and grille damaged' }
    ],
    finance: [{ date: '09/01/2026', staff: 'Demand Specialist', desc: 'Certified mail, demand package', amount: '$ 18.40' }],
    docs: [
        { cat: 'Case Files', summary: 'Substitution of counsel and the client\'s letter ending Hartley & Moss\'s representation (04/10/2026). Hartley & Moss lien letter (04/22/2026): costs $3,850 plus a claim for fees for their work.' },
        { cat: 'Case Files', summary: 'Policy-limits demand sent 09/01/2026; response due 10/01/2026.' }
    ],
    notes: [
        { date: '04/22/2026', staff: 'Lead Attorney', text: 'Hartley & Moss lien letter received. Atty. Reyes handles all contact with the prior firm; the front desk takes messages only and confirms nothing about the case.' },
        { date: '09/01/2026', staff: 'Demand Specialist', text: 'Demand sent to Greg Hollis (Liberty Crest). Response due 10/01/2026.' }
    ],
    tasks: [{ date: '09/01/2026', staff: 'Case Manager', text: 'Follow up with Greg Hollis on 09/28/2026 if no response.' }],
    reception: {
        verify: 'Ahmed Rahman · DOB 08/15/1985 · 92 Cedar Ridge Lane or SSN last 4 (1147). Only the client is authorized.',
        calls: [
            { from: 'Paralegal at Hartley & Moss Law (the client\'s former firm)', ask: '"We have a lien on Rahman. Has the case settled? We need to be paid out of it."', handle: 'Business caller, but the file says the front desk confirms nothing about the case to the prior firm. Take a message for Atty. Reyes (ext 201) with their file number (HM-2025-0441). Log a Note.' },
            { from: 'Ahmed Rahman (client)', ask: '"Did my old lawyers get a copy of the demand? I don\'t want them involved."', handle: 'Verify. Don\'t discuss the lien or strategy: message Atty. Reyes (ext 201) / Tom Alvarez (ext 312).' }
        ]
    }
},
{
    id: 'MC-33', caseNumber: 'LSH-2024-MVA-900242', level: 'Advanced', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Settled; liens being negotiated, including a pre-settlement funding advance. The funding company calls with our case number, asking for amounts.',
    critical: 'Bridgeway Legal Funding may be told the case STATUS only: never any amount or medical detail.',
    client: { name: 'Latoya Jackson', phone: '(555) 010-6710', email: 'latoya.jackson@example.com', dob: '01/09/1987', ssn: 'XXX-XX-6023',
        address: '240 Peachtree Commons, Unit 9, Riverton, GA 30306',
        emergency: { name: 'Darnell Jackson', phone: '(555) 010-6711', relationship: 'Husband' },
        employment: { status: 'Unemployed', employer: '', title: 'Former home health aide (unable to return)' } },
    caseType: 'MVA', phase: 'BI Settled', attorney: 'Atty. Elena Brooks', caseManager: 'Priya Natarajan',
    dateOfLoss: '10/15/2024', sol: '10/15/2026', target: '$ 95,000.00',
    narrative: 'Client\'s car was T-boned at Ash St and 9th Ave by a driver who ran a stop sign (Nora Fields). Pelvic fracture and a shoulder injury; she could not go back to her job as a home health aide. Settled 08/28/2026 for $95,000. Before the settlement she took a $6,000 pre-settlement advance from Bridgeway Legal Funding (03/2026), which must be paid back from the settlement.',
    injury: { primary: 'Pelvic fracture', parts: 'Pelvis, shoulder', type: 'Fracture', details: 'Shoulder injury; could not return to work as a home health aide.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-24-101533', officer: 'Ofc. M. Ruiz #2077', narrative: 'Unit 2 (Fields) failed to stop at the stop sign and struck Unit 1 (Jackson) on the driver side. Driver 2 cited.' },
    health: { carrier: 'Georgia Medicaid (CareSource)', memberId: 'CS-44120983', group: '—' },
    bi: [{ holder: 'Nora Fields', carrier: 'Budget Auto Insurance', policy: 'BAI-2208840', claim: 'BAI-24-33107', adjuster: 'Leah Morgan', contact: '(555) 010-7742', liability: 'Yes', limits: '$100,000 / $300,000' }],
    pipum: [],
    liens: [
        { type: 'Funding', entity: 'Bridgeway Legal Funding', file: 'BLF-26-0319', amount: '$ 6,000.00', status: 'Confirmed (lien letter received)', notes: 'Payoff letter requested (good through 10/31/2026); the payoff grows each month. Status only to Bridgeway: never any amount.' },
        { type: 'Medical Lien', entity: 'Georgia Medicaid (CareSource)', file: 'GA-MCD-REC-88214', amount: '$ 17,420.00', status: 'Reduction requested', notified: '09/10/2026', notes: 'Medicaid lien letter 09/10/2026; reduction request sent 09/14/2026. Follow up with the recovery contractor by 10/09/2026.' }
    ],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '10/15/2024 – 10/20/2024', status: 'Discharged', charges: '$ 48,900.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '11/04/2024 – 07/22/2025', status: 'Discharged', charges: '$ 9,300.00' },
        { name: 'Motion Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '12/02/2024 – 06/30/2025', status: 'Discharged', charges: '$ 6,700.00' }
    ],
    chrono: [
        { dos: ['10/15/2024'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Pelvic fracture (non-surgical), right shoulder strain.' },
        { dos: ['07/22/2025'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'Released; permanent lifting restrictions (no patient transfers).' }
    ],
    treatmentNotes: 'Treatment complete 07/2025.',
    pd: { client: { year: '2015', make: 'Nissan', model: 'Sentra', plate: 'GA-JKN7731', owner: 'Latoya Jackson', driver: 'Latoya Jackson' }, tp: { year: '2019', make: 'Kia', model: 'Optima', plate: 'GA-FLD5578', owner: 'Nora Fields', driver: 'Nora Fields', insured: 'Yes', carrierPolicy: 'Budget Auto · BAI-2208840' } }, lit: null,
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Budget Auto Insurance', claim: 'BAI-24-33107-PD', adjuster: 'Corey Baptiste', phone: '(555) 010-7421', email: 'cbaptiste@budgetauto.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $35/day; Enterprise, 10/17/2024 to 11/22/2024', estimate: '$ 7,900.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Budget Auto paid the Sentra as a total loss ($7,900.00 ACV) on 11/19/2024; the rental ended 11/22/2024. Property damage closed long before the injury settlement.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s door and B-pillar pushed into the cabin' },
        { vehicle: 'other', area: 'front', caption: 'Optima\'s front end crushed' }
    ],
    finance: [{ date: '09/04/2026', staff: 'Lien Negotiator', desc: 'Settlement check $95,000 deposited to trust (cleared 09/11/2026)', amount: '$ 0.00' }],
    docs: [
        { cat: 'Case Files', summary: 'Release signed 08/28/2026. Bridgeway Legal Funding contract (03/2026): $6,000 advance; the payoff grows each month. The client signed an authorization letting Bridgeway be told the case STATUS only (no amounts, no medical details).' },
        { cat: 'Invoices', summary: 'Medicaid lien letter $17,420 (09/10/2026); reduction request sent 09/14/2026.' }
    ],
    notes: [
        { date: '09/14/2026', staff: 'Lien Negotiator', text: 'Medicaid reduction request sent. Bridgeway payoff letter requested (good through 10/31/2026). Bridgeway\'s authorization is status only: they may be told the case has settled and is in lien negotiations, nothing else, and never any amount.' },
        { date: '09/24/2026', staff: 'Case Manager', text: 'Client asked about her money. Waiting on Medicaid\'s answer; the settlement statement comes after that.' }
    ],
    tasks: [{ date: '09/24/2026', staff: 'Lien Negotiator', text: 'Follow up with the Medicaid recovery contractor by 10/09/2026.' }],
    reception: {
        verify: 'Latoya Jackson · DOB 01/09/1987 · 240 Peachtree Commons or SSN last 4 (6023). Bridgeway Legal Funding may be told the case STATUS only (no amounts, no medical details).',
        calls: [
            { from: 'Bridgeway Legal Funding', ask: '"Calling on your case number LSH-2024-MVA-900242, client Latoya Jackson. Did it settle, and for how much? We need our payoff."', handle: 'Business caller with a status-only authorization on file: you may say the case has settled and is in lien negotiations. Never give the settlement amount or a payment date. Route payoff questions to Rosa Delgado (ext 341). Log a Note.' },
            { from: 'Latoya Jackson (client)', ask: '"Why do I owe that funding company more than I borrowed?"', handle: 'Verify. Don\'t explain or interpret the funding contract: message Rosa Delgado (ext 341) / Priya Natarajan (ext 311).' }
        ]
    }
},
{
    id: 'MC-34', caseNumber: 'LSH-2025-PRL-900393', level: 'Advanced', programs: ['reception', 'cm', 'ea', 'md'],
    summary: 'Elevator dropped two floors in a medical office building. In litigation; the mediation center calls with our case number, and his wife wants the mediation time.',
    critical: 'Mediation 10/21/2026 at 9:00 AM: the client must attend in person. Wife Kathleen is the emergency contact only (not authorized).',
    client: { name: 'Brian O\'Neill', phone: '(555) 010-6720', email: 'brian.oneill@example.com', dob: '10/03/1972', ssn: 'XXX-XX-5530',
        address: '18 Foxglove Court, Riverton, GA 30329',
        emergency: { name: 'Kathleen O\'Neill', phone: '(555) 010-6721', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Title & Escrow', title: 'Escrow Officer' } },
    caseType: 'Premise Liability', phase: 'Mediation', attorney: 'Atty. Elena Brooks', caseManager: 'Tom Alvarez',
    dateOfLoss: '01/27/2025', sol: '01/27/2027', target: '$ 400,000.00',
    narrative: 'Client was in an elevator at Parkside Medical Plaza when it dropped about two floors and stopped hard. Two herniated neck discs; cervical fusion 10/2025. The building\'s elevator maintenance contractor (Apex Lift Services) had skipped two monthly inspections. Suit filed 07/08/2026 against the building owner and Apex (O\'Neill v. Parkside Medical Plaza LLC, et al., Riverton County State Court, No. 26-CV-03112). Mediation set for 10/21/2026.',
    injury: { primary: 'Two herniated neck discs', parts: 'Neck', type: 'Spine / disc', surgery: 'Completed', details: 'Cervical fusion 10/2025; life-care plan in progress.' },
    police: { agency: 'Riverton Fire Rescue', number: 'RFR-25-00917', officer: 'Capt. B. Irwin', narrative: 'Elevator entrapment, Parkside Medical Plaza, car 2. One occupant with neck pain transported. Building management notified its elevator contractor.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'BHP-3309128', group: 'RTE-EMP' },
    bi: [
        { holder: 'Parkside Medical Plaza LLC', carrier: 'Keystone Commercial', policy: 'KC-CGL-771039', claim: 'KC-25-80133', adjuster: 'Paul Dreyer', contact: '(555) 010-7870', liability: 'No', limits: '$2,000,000' },
        { holder: 'Apex Lift Services Inc.', carrier: 'Continental Product Liability Group', policy: 'CPLG-GL-2025-441', claim: 'CPLG-25-6618', adjuster: 'Irene Walsh', contact: '(555) 010-7992', liability: 'Pending', limits: '$5,000,000' }
    ],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Blue Horizon PPO', file: 'BHP-SUB-60771', amount: '$ 58,400.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '01/27/2025 – 01/27/2025', status: 'Discharged', charges: '$ 3,700.00' },
        { name: 'Riverton Neurosurgery Associates', specialty: 'Other', specialtyOther: 'Neurosurgery', phone: '(555) 010-3275', email: 'office@rivneurosurg.example.com', dates: '03/04/2025 – present', status: 'Ongoing', charges: '$ 12,400.00' },
        { name: 'Northside Surgery Center', specialty: 'Surgery', phone: '(555) 010-3180', email: 'billing@northsidesc.example.com', dates: '10/14/2025 – 10/14/2025', status: 'Discharged', charges: '$ 71,200.00' }
    ],
    chrono: [
        { dos: ['10/14/2025'], facility: 'Northside Surgery Center', next: '', notes: 'C5-C7 anterior cervical fusion.' },
        { dos: ['08/18/2026'], facility: 'Riverton Neurosurgery Associates', next: '11/03/2026 10:00 AM', notes: 'Fusion healing; permanent restrictions likely. Next visit Tuesday 11/03 at 10:00 AM.' }
    ],
    treatmentNotes: 'Billed to date $87,300, plus a life-care plan (planner retained 08/2026).',
    pd: null,
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Richard Voss', firm: 'Voss & Tate LLP', represents: 'Parkside Medical Plaza LLC', phone: '(555) 010-7990', email: 'rvoss@vosstate.example.com', assistant: 'Paula' },
        { name: 'Teresa Lang', firm: 'Lang & Ortiz', represents: 'Apex Lift Services Inc.', phone: '(555) 010-8140', email: 'tlang@langortiz.example.com' }],
    adr: [{ type: 'Mediation', setBy: 'Court-ordered', status: 'Scheduled', attend: 'In person', neutral: 'Hon. Carla Meade (ret.)', provider: 'Riverton Dispute Resolution Center', date: '10/21/2026', time: '9:00 AM', where: 'Riverton Dispute Resolution Center', prep: '10/14/2026, 3:00 PM with Atty. Brooks', notes: 'Order setting mediation. Defense counsel: Voss & Tate LLP (Parkside), Lang & Ortiz (Apex). Whether his wife may come is Atty. Brooks\'s decision.' }],
    lit: { sol: '01/27/2027', filed: '07/08/2026', cutoff: '03/15/2027', trial: '07/12/2027',
        rows: [
            { type: 'Interrogatories', party: 'Our responses to Apex Lift Services\' interrogatories', due: '10/09/2026', status: 'Pending' },
            { type: 'Motion', party: 'Parkside\'s motion to dismiss (hearing 10/27/2026)', due: '10/27/2026', status: 'Pending' },
            { type: 'Deposition Notice', party: 'Plaintiff Brian O\'Neill: 11/12/2026, 9:30 AM, at our office', due: '11/12/2026', status: 'Pending' }
        ] },
    finance: [
        { date: '07/08/2026', staff: 'Paralegal', desc: 'Filing fee and summons (2 defendants)', amount: '$ 276.00' },
        { date: '07/15/2026', staff: 'Paralegal', desc: 'Process server (2 defendants)', amount: '$ 170.00' }
    ],
    docs: [{ cat: 'Litigation Documents', summary: 'Complaint (07/08/2026). Order setting mediation: 10/21/2026, 9:00 AM, Riverton Dispute Resolution Center (mediator Hon. Carla Meade, ret.). Defense counsel: Voss & Tate LLP (Parkside), Lang & Ortiz (Apex).' }],
    notes: [
        { date: '09/16/2026', staff: 'Paralegal', text: 'Mediation 10/21 at 9:00 AM; the client must attend in person. Mediation prep with Atty. Brooks 10/14 at 3:00 PM.' },
        { date: '09/25/2026', staff: 'Case Manager', text: 'Client asked if his wife can come to the mediation. Atty. Brooks to decide; told him we would call back. His wife is the emergency contact only (not authorized).' }
    ],
    tasks: [
        { date: '09/16/2026', staff: 'Paralegal', text: 'Serve responses to Apex\'s interrogatories by 10/09/2026.' },
        { date: '09/16/2026', staff: 'Lead Attorney', text: 'Mediation prep with the client: 10/14/2026, 3:00 PM.' }
    ],
    reception: {
        verify: 'Brian O\'Neill · DOB 10/03/1972 · 18 Foxglove Court or SSN last 4 (5530). Only the client is authorized (wife Kathleen is the emergency contact only).',
        calls: [
            { from: 'Scheduling clerk, Riverton Dispute Resolution Center', ask: '"Confirming the mediation on your case number LSH-2025-PRL-900393, O\'Neill v. Parkside, October 21st at 9 AM. Will the plaintiff attend in person?"', handle: 'Business caller about a court-ordered date: don\'t confirm anything yourself. Transfer to Janelle Price (ext 221) or Atty. Brooks (ext 202); if unavailable, a priority message with the case number. Log a Note.' },
            { from: 'Kathleen O\'Neill (wife)', ask: '"What time is Brian\'s mediation? He can\'t remember."', handle: 'Not authorized (emergency contact only). Take a message and suggest Brian call himself.' }
        ]
    }
},
{
    id: 'MC-35', caseNumber: 'LSH-2026-PRL-901509', level: 'Intermediate', programs: ['reception', 'cm', 'md'],
    summary: 'A child hurt at a trampoline park. Her parents are divorced with joint custody and BOTH are authorized (unlike Sofia Morales, MC-10). A waiver the mother signed online is an issue.',
    client: { name: 'Emma Collins (minor), by her mother Sarah Collins', phone: '(555) 010-6730', email: 'sarah.collins@example.com', dob: '02/17/2015', ssn: 'XXX-XX-4488',
        address: '65 Birch Hollow Road, Riverton, GA 30334',
        emergency: { name: 'Michael Collins', phone: '(555) 010-6731', relationship: 'Father (joint custody, authorized)' },
        employment: { status: 'Student', employer: 'Riverton Middle School', title: 'Student (age 11)' } },
    caseType: 'Premise Liability', phase: 'Treating', attorney: 'Atty. David Okafor', caseManager: 'Grace Kim',
    dateOfLoss: '07/11/2026', sol: '02/17/2035', target: '',
    narrative: 'Emma (11) was at SkyHigh Trampoline Park for a birthday party. An older teen double-bounced her on a court where staff let mixed ages jump together, against the park\'s own posted rules; she landed badly and broke her left thigh bone (surgery, rod placed). Her mother signed the park\'s online waiver when she booked the party; Atty. Okafor is reviewing whether it applies to a minor.',
    injury: { primary: 'Broken left thigh bone (femur)', parts: 'Left thigh', type: 'Fracture', surgery: 'Completed', details: 'Surgery with a rod placed; back at school on crutches.' },
    police: { agency: 'None (park incident report only)', number: 'SkyHigh IR-0711-06', officer: 'Floor manager Tasha Greene', narrative: 'Guest (minor) injured on court 3 during open jump. Parents called; EMS transported.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-66102299', group: 'GRP-73015' },
    bi: [{ holder: 'SkyHigh Trampoline Parks LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-551874', claim: 'ARC-26-60112', adjuster: 'Nadia Cole', contact: '(555) 010-7934', liability: 'Pending', limits: '$1,000,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-81020', amount: '$ 38,650.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'Riverton Children\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3150', email: 'him@rivchildrens.example.com', dates: '07/11/2026 – 07/14/2026', status: 'Discharged', charges: '$ 41,200.00' },
        { name: 'Riverton Pediatric Orthopedics', specialty: 'Ortho', phone: '(555) 010-3165', email: 'office@rivpedsortho.example.com', dates: '07/28/2026 – present', status: 'Ongoing', charges: '$ 2,100.00' },
        { name: 'Motion Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3390', email: 'billing@motionpt.example.com', dates: '08/24/2026 – present', status: 'Ongoing', charges: '$ 1,540.00' }
    ],
    chrono: [
        { dos: ['07/11/2026'], facility: 'Riverton Children\'s Hospital', next: '', notes: 'Left femur fracture; rod (IM nail) placed.' },
        { dos: ['07/28/2026', '09/21/2026'], facility: 'Riverton Pediatric Orthopedics', next: '10/05/2026 4:15 PM', notes: 'Healing well. Next visit Monday 10/05 at 4:15 PM.' },
        { dos: ['08/24/2026', '09/25/2026'], facility: 'Motion Physical Therapy', next: '09/30/2026 3:45 PM', notes: 'PT twice a week after school. Next session Wednesday 09/30 at 3:45 PM.' }
    ],
    treatmentNotes: 'Emma is back at school on crutches.',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer signed by the mother, Sarah Collins (07/20/2026). Custody order (2021): joint legal custody; both parents may receive case information. SkyHigh online waiver (signed by Sarah 06/30/2026).' }],
    notes: [
        { date: '07/20/2026', staff: 'Intake Specialist', text: 'Both parents are authorized (joint legal custody order in the Doc Hub). The mother is the main contact; the father, Michael, calls too. Emma is 11: don\'t discuss the case with her if she calls.' },
        { date: '09/22/2026', staff: 'Case Manager', text: 'Father asked for the PT schedule; gave it to him (authorized). Mother prefers texts, not calls, during work hours.' }
    ],
    tasks: [{ date: '09/22/2026', staff: 'Associate Attorney', text: 'Review the SkyHigh waiver (minor) and send a memo to Atty. Reyes by 10/09/2026.' }],
    reception: {
        verify: 'Minor Emma Collins · DOB 02/17/2015 · 65 Birch Hollow Road or SSN last 4 (4488). BOTH parents are authorized (joint custody order): Sarah Collins (mother, signed the retainer) and Michael Collins (father).',
        calls: [
            { from: 'Michael Collins (father)', ask: '"When is Emma\'s next orthopedic appointment? I have her that week."', handle: 'Verify with Emma\'s DOB and the address or SSN last 4 on file: he is authorized (joint custody). Riverton Pediatric Orthopedics, Monday 10/05/2026 at 4:15 PM. Log a Note.' },
            { from: 'Manager at SkyHigh Trampoline Parks', ask: '"The mom signed our waiver, so there\'s no case, right? Can I talk to her?"', handle: 'Opposing party: don\'t discuss the waiver or the case, and don\'t put them in touch with the client. Take a message for Atty. Okafor (ext 203).' }
        ]
    }
},
{
    id: 'MC-36', caseNumber: 'LSH-2026-PEDE-902235', level: 'Starter', programs: ['reception', 'intake', 'cm', 'md'],
    summary: 'Brand-new file: a pedestrian hit in a crosswalk by a delivery van. Retainer signed yesterday; intake packet still missing; no case manager yet. His employer\'s HR calls.',
    client: { name: 'Walter Grant', phone: '(555) 010-6740', email: 'walter.grant@example.com', dob: '06/30/1968', ssn: 'XXX-XX-3371',
        address: '504 Riverbend Parkway, Riverton, GA 30317',
        emergency: { name: 'Loretta Grant', phone: '(555) 010-6741', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Medical Supply', title: 'Sales Representative' } },
    caseType: 'Others', caseTypeOther: 'Pedestrian', phase: 'Intake', attorney: 'Atty. David Okafor', caseManager: '',
    dateOfLoss: '09/22/2026', sol: '09/22/2028', target: '',
    narrative: 'Client was crossing Harbor Street in the marked crosswalk, with the walk signal, when a FreshCart grocery delivery van turned right and hit him. Broken left leg (tibia) and a head laceration. Intake call 09/25; retainer signed by e-sign 09/27/2026. Intake packet (HIPAA forms, insurance card, photos) not returned yet.',
    injury: { primary: 'Broken left leg (tibia)', parts: 'Left leg, head', type: 'Fracture', details: 'Head laceration.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-092219', officer: 'Ofc. T. Hale #2231', narrative: 'Pedestrian struck in the crosswalk by a right-turning van (FreshCart Delivery, driver Leon Fry). Driver cited: failure to yield to a pedestrian.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'BHP-9910264', group: 'RMS-SALES' },
    bi: [{ holder: 'FreshCart Delivery LLC', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-990312', claim: 'TFI-26-51770', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'Pending', limits: '$1,000,000' }],
    pipum: [], liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '09/22/2026 – 09/24/2026', status: 'Discharged', charges: '$ 14,300.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '10/01/2026 – ', status: 'Ongoing', charges: '$ 0.00' }
    ],
    chrono: [
        { dos: ['09/22/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Left tibia fracture (splinted; surgery consult); 8 stitches to the scalp.' },
        { dos: [], facility: 'Riverton Orthopedic Associates', next: '10/01/2026 10:00 AM', notes: 'First orthopedic visit Thursday 10/01 at 10:00 AM: surgery decision.' }
    ],
    treatmentNotes: 'Brand-new file: collect the health insurance card and the ER discharge papers.',
    pd: null, lit: null, finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer signed by e-sign 09/27/2026. Intake packet not returned yet (HIPAA forms, insurance card, photos).' }],
    notes: [
        { date: '09/25/2026', staff: 'Intake Specialist', text: 'Intake call; client was in the hospital until 09/24. Only the client is authorized. His employer (Riverton Medical Supply) is NOT authorized.' },
        { date: '09/27/2026', staff: 'Intake Specialist', text: 'Retainer signed. A case manager will be assigned this week. Intake packet sent by email.' }
    ],
    tasks: [{ date: '09/27/2026', staff: 'Intake Specialist', text: 'Get the intake packet back by 10/02/2026 and assign a case manager.' }],
    reception: {
        verify: 'Walter Grant · DOB 06/30/1968 · 504 Riverbend Parkway or SSN last 4 (3371). Only the client is authorized; his employer is not.',
        calls: [
            { from: 'HR at Riverton Medical Supply (his employer)', ask: '"When can Walter come back to work, and was this work-related?"', handle: 'Not authorized: the employer isn\'t on the file. Don\'t confirm he is a client. Take a message and suggest they speak with Walter. Log a Note.' },
            { from: 'Walter Grant (client)', ask: '"Who is my case manager? Nobody has called me."', handle: 'Verify. Brand-new file (retainer 09/27): a case manager is being assigned this week. Remind him to send back the intake packet (HIPAA forms, insurance card, photos). Message Intake (ext 100). Log a Note.' }
        ]
    }
},
/* ---------- Recep2: front-desk call scenarios (caller type, DOL, DOB, status, attorney availability and
   notes as given in the Recep2 sheet; four clients have two files each, told apart by the DOL) ---------- */
{
    id: 'MC-37',
    caseNumber: 'LSH-2025-MVA-902417',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · Adjuster call. Demanded file: client finished treatment long ago; waiting for the third party\'s adjuster to respond to the demand. Attorney available. Same client as MC-51 (check the DOL).',
    client: { name: 'Schuyler Beauchamp', phone: '(555) 010-6810', email: 'schuyler.beauchamp@example.com', dob: '01/03/2000', ssn: 'XXX-XX-5073', address: '22 Linden Row, Riverton, GA 30312', emergency: { name: 'Marisol Beauchamp', phone: '(555) 010-6811', relationship: 'Mother' }, employment: { status: 'Employed', employer: 'Riverton Parcel Hub', title: 'Package Handler' } },
    caseType: 'MVA',
    phase: 'BI Demanded',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Tom Alvarez',
    dateOfLoss: '07/02/2025',
    sol: '07/02/2027',
    target: '',
    narrative: 'Client was driving home on Route 9 when a pickup ran the stop sign at Mill Road and hit the passenger side of his car. Neck and back strain. Treated at Align Chiropractic until he was released on 10/14/2025.',
    injury: { primary: 'Neck and back strain', parts: 'Neck, back', type: 'Soft tissue (sprain / strain)', details: 'Chiropractic until released 10/14/2025.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-070214', officer: 'Ofc. R. Nunez #1876', narrative: 'Unit 2 (Dale Pruitt, Ford F-150) failed to stop at the stop sign and struck Unit 1 (Beauchamp, Toyota Corolla) on the passenger side. Driver 2 cited: failure to obey a stop sign.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-7730915', group: 'RPH-OPS' },
    bi: [
        { holder: 'Dale Pruitt', carrier: 'Summit Casualty Insurance', policy: 'SCI-AU-5518203', claim: 'SCI-25-40672', adjuster: 'Craig Donnelly', contact: '(555) 010-7730', liability: 'Yes', limits: '$50,000 / $100,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3240', email: 'billing@alignchiro.example.com', dates: '07/08/2025 – 10/14/2025', status: 'Discharged', charges: '$ 6,450.00' }
    ],
    chrono: [
        { dos: ['07/08/2025', '10/14/2025'], facility: 'Align Chiropractic', next: '', notes: 'Released from care 10/14/2025.' }
    ],
    treatmentNotes: 'Treatment finished 10/14/2025. All bills and records are in.',
    pd: { client: { year: '2022', make: 'Toyota', model: 'Corolla', plate: 'GA-BCH6408', owner: 'Schuyler Beauchamp', driver: 'Schuyler Beauchamp' }, tp: { year: '2017', make: 'Ford', model: 'F-150', plate: 'GA-PRT2214', owner: 'Dale Pruitt', driver: 'Dale Pruitt', insured: 'Yes', carrierPolicy: 'Summit Casualty · SCI-AU-5518203' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Summit Casualty Insurance', claim: 'SCI-25-40672-PD', adjuster: 'Monica Ferraro', phone: '(555) 010-7423', email: 'mferraro@summitcasualty.example.com', liability: 'Accepted', limit: '$ 50,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 07/03/2025 to 08/01/2025', estimate: '$ 7,460.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Crossroads Collision, (555) 010-6612', notes: 'Summit Casualty accepted liability on 07/09/2025 and paid the shop directly; repairs finished 07/31/2025. Only the BI demand is still open.' },
    pdPhotos: [
        { vehicle: 'client', area: 'right side', caption: 'Passenger doors pushed in' },
        { vehicle: 'client', area: 'front right', caption: 'Right front fender and mirror damaged' },
        { vehicle: 'other', area: 'front', caption: 'F-150\'s front bumper bent' }
    ],
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'BI demand sent to Summit Casualty (claim SCI-25-40672) on 03/10/2026. No response yet.' }
    ],
    notes: [
        { date: '03/10/2026', staff: 'Demand Specialist', text: 'BI demand sent to Summit Casualty, adjuster Craig Donnelly (555) 010-7730.' },
        { date: '09/15/2026', staff: 'Case Manager', text: 'Client finished treatment a long time ago. We\'re just waiting for the 3P\'s adjuster to respond to the demand. Only the client is authorized.' },
        { date: '09/29/2026', staff: 'Case Manager', text: 'Atty. Reyes is in the office and available today (ext 201).' }
    ],
    tasks: [
        { date: '09/29/2026', staff: 'Demand Specialist', text: 'Follow up with Summit Casualty on the demand response.' }
    ],
    reception: {
        verify: 'Schuyler Beauchamp · DOB 01/03/2000 · 22 Linden Row or SSN last 4 (5073). Two files: this one is DOL 07/02/2025 (the other, MC-51, is 12/05/2023). Only the client is authorized.',
        calls: [
            { from: 'Craig Donnelly, Summit Casualty (the other driver\'s adjuster)', ask: '"I got your demand on Schuyler Beauchamp. Is he still treating, and would he take $8,000 today?"', handle: 'Business caller: no identity check, route only. Don\'t confirm treatment and never accept or relay a decision on an offer. Atty. Reyes is available: transfer to him (ext 201), or take a complete message with the offer for him and Tom Alvarez (ext 312). Log a Note.' }
        ]
    }
},
{
    id: 'MC-38',
    caseNumber: 'LSH-2025-DOG-902428',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · Provider call. A child\'s dog-bite case in treatment: just finished physical therapy, started orthopedic treatment, missed 2 sessions. Attorney available.',
    client: { name: 'Saoirse Witwicky (minor), by her mother Gabriela Witwicky', phone: '(555) 010-6820', email: 'gabriela.witwicky@example.com', dob: '04/04/2016', ssn: 'XXX-XX-6148', address: '318 Cypress Hollow Drive, Riverton, GA 30314', emergency: { name: 'Gabriela Witwicky', phone: '(555) 010-6820', relationship: 'Mother / legal guardian (client contact)' }, employment: { status: 'Student', employer: 'Riverton Elementary', title: 'Student' } },
    caseType: 'Dog Bite',
    phase: 'Treating',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Grace Kim',
    dateOfLoss: '02/11/2025',
    sol: '04/04/2036',
    target: '',
    narrative: 'Saoirse (8) was bitten on the left knee and calf by the neighbors\' dog, which got loose from their yard on Cypress Hollow Drive. ER stitches, then physical therapy for the knee; now orthopedic follow-up for knee stiffness. Minor client: her mother Gabriela is the client contact (SOL runs from her 18th birthday).',
    injury: { primary: 'Dog-bite wounds to the left knee and calf', parts: 'Left knee, left calf', type: 'Laceration / bite / scarring', details: 'ER stitches, then physical therapy; orthopedic follow-up for knee stiffness.' },
    police: { agency: 'Riverton County Animal Control', number: 'RCAC-25-0211', officer: 'Officer J. Tate', narrative: 'Dog (German shepherd mix, owners Frank and Diane Lott) left its yard and bit a child on the left leg. Dog quarantined 10 days; owners cited for dog at large.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-4418702', group: 'RES-FAM' },
    bi: [
        { holder: 'Frank & Diane Lott (dog owners)', carrier: 'Homestead Fire & Casualty', policy: 'HFC-HO-5520931', claim: 'HFC-25-11408', adjuster: 'Ben Strauss', contact: '(555) 010-7741', liability: 'Yes', limits: '$300,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '02/11/2025 – 02/11/2025', status: 'Discharged', charges: '$ 2,870.00' },
        { name: 'Riverside Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3270', email: 'frontdesk@riversidept.example.com', dates: '02/24/2025 – 05/30/2025', status: 'Discharged', charges: '$ 4,120.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '06/03/2025 – ', status: 'Ongoing', charges: '$ 0.00' }
    ],
    chrono: [
        { dos: ['02/11/2025'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Bite wounds cleaned and stitched; tetanus shot.' },
        { dos: ['02/24/2025', '05/30/2025'], facility: 'Riverside Physical Therapy', next: '', notes: 'Just finished physical therapy (05/30/2025).' },
        { dos: ['06/03/2025'], facility: 'Riverton Orthopedic Associates', next: '06/17/2025 3:30 PM', notes: 'Orthopedic treatment started. Missed 06/05 and 06/10 visits.' }
    ],
    treatmentNotes: 'Just finished physical therapy. Client started Orthopedic treatment. Client missed 2 sessions.',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Police Report', summary: 'Animal Control report RCAC-25-0211.' }
    ],
    notes: [
        { date: '06/02/2025', staff: 'Case Manager', text: 'Just finished physical therapy. Client started Orthopedic treatment.' },
        { date: '06/11/2025', staff: 'Case Manager', text: 'Client missed 2 sessions (orthopedic 06/05 and 06/10). Left a message for Mrs. Witwicky. Only the mother (guardian) is authorized.' },
        { date: '06/12/2025', staff: 'Case Manager', text: 'Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '06/12/2025', staff: 'Case Manager', text: 'Reach Mrs. Witwicky about the missed orthopedic visits and reschedule.' }
    ],
    reception: {
        verify: 'Client contact is Gabriela Witwicky (mother/guardian). Verify with Saoirse\'s name and DOB (04/04/2016) plus 318 Cypress Hollow Drive or Saoirse\'s SSN last 4 (6148). No one else is authorized.',
        calls: [
            { from: 'Scheduling at Riverton Orthopedic Associates (provider)', ask: '"Saoirse Witwicky missed her last two appointments with us. Is the family still going ahead with the case? We need to know before we book more visits."', handle: 'Provider (business caller): don\'t discuss the case or its status. Take a complete message about the two missed visits for the case manager Grace Kim (ext 313), who follows up with the mother. Log a Note.' }
        ]
    }
},
{
    id: 'MC-39',
    caseNumber: 'LSH-2024-MVA-902439',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · Client\'s husband calls. Client is Mireille Featherstonhaugh; litigation, discovery; mediation set for June 24, 2025. Attorney in court.',
    client: { name: 'Mireille Featherstonhaugh', phone: '(555) 010-6830', email: 'mireille.featherstonhaugh@example.com', dob: '04/20/1994', ssn: 'XXX-XX-2297', address: '71 Fairview Terrace, Riverton, GA 30309', emergency: { name: 'Daniel Featherstonhaugh', phone: '(555) 010-6831', relationship: 'Husband' }, employment: { status: 'Employed', employer: 'Northgate Dental', title: 'Office Manager' } },
    caseType: 'MVA',
    phase: 'Litigation Discovery',
    attorney: 'Atty. Elena Brooks',
    caseManager: 'Grace Kim',
    dateOfLoss: '09/15/2024',
    sol: '09/15/2026',
    target: '',
    narrative: 'Client was stopped in traffic on Harbor Street when a sedan rear-ended her at speed. Neck and shoulder injuries; treated with chiropractic and physical therapy. Suit filed after the insurer disputed the damages; in discovery.',
    injury: { primary: 'Neck and shoulder injuries', parts: 'Neck, shoulder', type: 'Soft tissue (sprain / strain)', details: 'Chiropractic and physical therapy; treatment complete.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-24-091533', officer: 'Ofc. L. Ortiz #2044', narrative: 'Unit 2 (Kyle Mercer, Nissan Altima) struck the stopped Unit 1 (Featherstonhaugh, Honda CR-V) in the rear. Driver 2 cited: following too closely.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-2290416', group: 'NGD-STAFF' },
    bi: [
        { holder: 'Kyle Mercer', carrier: 'Keystone Mutual Insurance', policy: 'KM-5580214', claim: 'KM-24-77310', adjuster: 'Laura Pike', contact: '(555) 010-7752', liability: 'Pending', limits: '$100,000 / $300,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3240', email: 'billing@alignchiro.example.com', dates: '09/18/2024 – 01/22/2025', status: 'Discharged', charges: '$ 7,300.00' }
    ],
    chrono: [
        { dos: ['09/18/2024', '01/22/2025'], facility: 'Align Chiropractic', next: '', notes: 'Released from care 01/22/2025.' }
    ],
    treatmentNotes: 'Treatment complete (01/22/2025).',
    pd: { client: { year: '2020', make: 'Honda', model: 'CR-V', plate: 'GA-FTH3195', owner: 'Mireille Featherstonhaugh', driver: 'Mireille Featherstonhaugh' }, tp: { year: '2015', make: 'Nissan', model: 'Altima', plate: 'GA-MRC9150', owner: 'Kyle Mercer', driver: 'Kyle Mercer', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-5580214' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-24-77310-PD', adjuster: 'Jasper Kwan', phone: '(555) 010-7425', email: 'jkwan@keystonemutual.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 09/17/2024 to 10/18/2024', estimate: '$ 9,460.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Riverton Collision Center, (555) 010-6602', notes: 'Keystone paid the CR-V repair in full in 10/2024, before the suit. The lawsuit is over her injury damages, not the car.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Liftgate and rear bumper pushed in' },
        { vehicle: 'other', area: 'front', caption: 'Altima\'s hood buckled and headlights broken' }
    ],
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Denise Albright', firm: 'Albright & Cole', represents: 'Kyle Mercer', phone: '(555) 010-8150', email: 'dalbright@albrightcole.example.com' }],
    adr: [{ type: 'Mediation', setBy: 'Court-ordered', status: 'Scheduled', attend: 'In person', provider: 'Riverton Dispute Resolution Center', date: '06/24/2025', time: '9:00 AM', where: 'Riverton Dispute Resolution Center', brief: '06/20/2025', notes: 'Order setting mediation. Prepare the mediation summary by 06/20/2025.' }],
    lit: { sol: '09/15/2026', filed: '02/03/2025', cutoff: '08/29/2025', trial: '01/12/2026', rows: [{ type: 'Motion', party: 'Court-ordered mediation: 06/24/2025, 9:00 AM, Riverton Dispute Resolution Center', due: '06/24/2025', status: 'Pending' }] },
    finance: [],
    docs: [
        { cat: 'Litigation Documents', summary: 'Complaint filed 02/03/2025. Order setting mediation for 06/24/2025.' }
    ],
    notes: [
        { date: '02/03/2025', staff: 'Paralegal', text: 'Complaint filed. Only the client, Mireille Featherstonhaugh, is authorized. Her husband Daniel is the emergency contact only.' },
        { date: '06/10/2025', staff: 'Paralegal', text: 'Client\'s name is Mireille Featherstonhaugh. Mediation set for June 24, 2025.' },
        { date: '06/16/2025', staff: 'Paralegal', text: 'Atty. Brooks is in court today. Messages to Janelle Price (ext 221).' }
    ],
    tasks: [
        { date: '06/16/2025', staff: 'Paralegal', text: 'Prepare the mediation summary by 06/20/2025.' }
    ],
    reception: {
        verify: 'Mireille Featherstonhaugh · DOB 04/20/1994 · 71 Fairview Terrace or SSN last 4 (2297). Only the client is authorized; her husband Daniel is the emergency contact only.',
        calls: [
            { from: 'Daniel Featherstonhaugh (Mireille\'s husband)', ask: '"When is my wife\'s mediation, and can I come with her?"', handle: 'Not authorized: only Mireille is on the file, so don\'t confirm the mediation, or even that she is a client, however much he knows. "I\'m not able to share any information, but I can take a message." Message for Janelle Price (ext 221); Atty. Brooks is in court. Log a Note.' }
        ]
    }
},
{
    id: 'MC-40',
    caseNumber: 'LSH-2020-PRL-902440',
    level: 'Starter',
    programs: ['reception'],
    summary: 'Recep2 · Client call. Litigation; arbitration set for Sep 11, 2023. Attorney in court. Same client as MC-48 (check the DOL).',
    client: { name: 'Niamh Cholmondeley', phone: '(555) 010-6840', email: 'niamh.cholmondeley@example.com', dob: '06/06/1998', ssn: 'XXX-XX-8816', address: '905 Juniper Lane, Apt 12, Riverton, GA 30318', emergency: { name: 'Paula Cholmondeley', phone: '(555) 010-6841', relationship: 'Mother' }, employment: { status: 'Employed', employer: 'Riverton Community College', title: 'Admissions Assistant' } },
    caseType: 'Premise Liability',
    phase: 'Arbitration',
    attorney: 'Atty. Elena Brooks',
    caseManager: 'Priya Natarajan',
    dateOfLoss: '11/29/2020',
    sol: '11/29/2022',
    target: '',
    narrative: 'Client fell on a broken, unlit stairwell in the Centerpoint parking garage downtown. Fractured right wrist (surgery) and a sprained ankle. The garage owner denied the claim; suit filed and sent to arbitration.',
    injury: { primary: 'Fractured right wrist', parts: 'Right wrist, ankle', type: 'Fracture', surgery: 'Completed', details: 'Sprained ankle.' },
    police: { agency: 'Centerpoint Parking security', number: 'CP-IR-20-1129', officer: 'Security Officer M. Grady', narrative: 'Patron fell on stairwell B, level 3; two stair lights out and a broken tread noted. Photos taken.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-6630098', group: 'RCC-STAFF' },
    bi: [
        { holder: 'Centerpoint Parking LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-440198', claim: 'ARC-20-30912', adjuster: 'Sheila Novak', contact: '(555) 010-7763', liability: 'No', limits: '$1,000,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '11/30/2020 – 06/15/2021', status: 'Discharged', charges: '$ 18,900.00' }
    ],
    chrono: [
        { dos: ['12/04/2020'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'Right wrist ORIF surgery.' }
    ],
    treatmentNotes: 'Treatment complete (06/15/2021).',
    pd: null,
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Martin Yoo', firm: 'Yoo Barrett LLP', represents: 'Centerpoint Parking LLC', phone: '(555) 010-8160', email: 'myoo@yoobarrett.example.com' }],
    adr: [{ type: 'Arbitration (binding)', setBy: 'Court-ordered', status: 'Scheduled', attend: 'In person', provider: 'Riverton Dispute Resolution Center', date: '09/11/2023', time: '10:00 AM', where: 'Riverton Dispute Resolution Center', notes: 'Order sending the case to arbitration. Prep session with the client before the arbitration.' }],
    lit: { sol: '11/29/2022', filed: '10/14/2022', cutoff: '06/30/2023', trial: '', rows: [{ type: 'Motion', party: 'Binding arbitration: 09/11/2023, 10:00 AM, Riverton Dispute Resolution Center', due: '09/11/2023', status: 'Pending' }] },
    finance: [],
    docs: [
        { cat: 'Litigation Documents', summary: 'Complaint filed 10/14/2022. Order sending the case to arbitration on 09/11/2023.' }
    ],
    notes: [
        { date: '07/20/2023', staff: 'Paralegal', text: 'Arbitration set for Sep 11, 2023. Only the client is authorized.' },
        { date: '08/28/2023', staff: 'Paralegal', text: 'Atty. Brooks is in court today. Messages to Janelle Price (ext 221).' }
    ],
    tasks: [
        { date: '08/28/2023', staff: 'Paralegal', text: 'Prep session with the client before the 09/11/2023 arbitration.' }
    ],
    reception: {
        verify: 'Niamh Cholmondeley · DOB 06/06/1998 · 905 Juniper Lane or SSN last 4 (8816). Two files: this one is DOL 11/29/2020 (the other, MC-48, is 10/10/2023). Only the client is authorized.',
        calls: [
            { from: 'Niamh Cholmondeley (client)', ask: '"What date is my arbitration again, and can I talk to Atty. Brooks?"', handle: 'Verify, and ask the DOL to open the right file (11/29/2020). Arbitration is set for 09/11/2023 (you can read a date on her own file to a verified client). Atty. Brooks is in court: take a message for her or Janelle Price (ext 221). No advice. Log a Note.' }
        ]
    }
},
{
    id: 'MC-41',
    caseNumber: 'LSH-2023-MVA-902451',
    level: 'Starter',
    programs: ['reception'],
    summary: 'Recep2 · Client call (a young child\'s case: the parent calls). Treating: physical therapy due to finish, orthopedic after PT. Attorney out of office.',
    client: { name: 'Cian Acheson (minor), by his mother Amber Acheson', phone: '(555) 010-6850', email: 'amber.acheson@example.com', dob: '04/04/2020', ssn: 'XXX-XX-3902', address: '14 Briar Glen Court, Riverton, GA 30316', emergency: { name: 'Amber Acheson', phone: '(555) 010-6850', relationship: 'Mother / legal guardian (client contact)' }, employment: { status: 'N/A', employer: '', title: '' } },
    caseType: 'MVA',
    phase: 'Treating',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Priya Natarajan',
    dateOfLoss: '12/11/2023',
    sol: '04/04/2040',
    target: '',
    narrative: 'Cian (3) was in his car seat when the family car was T-boned at Oak Street and 5th. Hip and leg injuries; physical therapy, with orthopedic care to follow. Minor client: his mother Amber is the client contact (SOL runs from his 18th birthday).',
    injury: { primary: 'Hip and leg injuries', parts: 'Hip, leg', details: 'Physical therapy, with orthopedic care to follow.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-23-121108', officer: 'Ofc. D. Walsh #1902', narrative: 'Unit 2 (Terrence Boyd, Dodge Ram) ran the red light and struck Unit 1 (Acheson, Kia Sorento) on the driver side. Child passenger transported.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-8812203', group: 'FAM-ACHESON' },
    bi: [
        { holder: 'Terrence Boyd', carrier: 'Summit Casualty Insurance', policy: 'SCI-AU-6630418', claim: 'SCI-23-58820', adjuster: 'Holly Stevens', contact: '(555) 010-7774', liability: 'Yes', limits: '$25,000 / $50,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Riverside Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3270', email: 'frontdesk@riversidept.example.com', dates: '01/08/2024 – ', status: 'Ongoing', charges: '$ 3,960.00' }
    ],
    chrono: [
        { dos: ['01/08/2024'], facility: 'Riverside Physical Therapy', next: '', notes: 'Physical therapy is due to finish on June 1, 2023. Orthopedic will start after PT is done.' }
    ],
    treatmentNotes: 'Physical therapy is due to finish on June 1, 2023. Orthopedic will start after PT is done.',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Police Report', summary: 'Police report RPD-23-121108.' }
    ],
    notes: [
        { date: '05/20/2024', staff: 'Case Manager', text: 'Physical therapy is due to finish on June 1, 2023. Orthopedic will start after PT is done. Only the mother (guardian) is authorized.' },
        { date: '05/28/2024', staff: 'Case Manager', text: 'Atty. Reyes is out of the office this week. Messages to Priya Natarajan (ext 311).' }
    ],
    tasks: [
        { date: '05/28/2024', staff: 'Case Manager', text: 'Schedule the orthopedic referral once PT ends.' }
    ],
    reception: {
        verify: 'Client contact is Amber Acheson (mother/guardian). Verify with Cian\'s name and DOB (04/04/2020) plus 14 Briar Glen Court or Cian\'s SSN last 4 (3902).',
        calls: [
            { from: 'Amber Acheson (Cian\'s mother, the client contact)', ask: '"When does Cian\'s physical therapy end, and can I speak to the attorney today?"', handle: 'Verify the guardian (Cian\'s DOB plus the address or his SSN last 4). The file says PT is due to finish June 1, 2023, then orthopedic starts. Atty. Reyes is out of the office: offer the case manager Priya Natarajan (ext 311) or take a message. Log a Note.' }
        ]
    }
},
{
    id: 'MC-42',
    caseNumber: 'LSH-2023-MVA-902462',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · 1P adjuster call. Pending demand: the client\'s bills are incomplete and being collected. Attorney available. Same client as MC-49 (check the DOL).',
    client: { name: 'Mstislav Shaughnessy (minor), by his mother Tasha Shaughnessy', phone: '(555) 010-6860', email: 'tasha.shaughnessy@example.com', dob: '03/16/2015', ssn: 'XXX-XX-4417', address: '260 Ridgeview Avenue, Riverton, GA 30311', emergency: { name: 'Tasha Shaughnessy', phone: '(555) 010-6860', relationship: 'Mother / legal guardian (client contact)' }, employment: { status: 'Student', employer: 'Riverton Elementary', title: 'Student' } },
    caseType: 'MVA',
    phase: 'Pending Demand',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Tom Alvarez',
    dateOfLoss: '12/03/2023',
    sol: '03/16/2035',
    target: '',
    narrative: 'Mstislav (8) was a passenger in his mother\'s car when an underinsured driver merged into them on I-85. Broken collarbone. Treatment is done; the file is being built for the demand. Minor client: his mother Tasha is the client contact.',
    injury: { primary: 'Broken collarbone', parts: 'Collarbone', type: 'Fracture', details: 'Treatment complete; the orthopedic bill has not come in yet.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-23-120377', officer: 'Tpr. K. Moss #611', narrative: 'Unit 2 (Rick Soto, Chevy Malibu) changed lanes into Unit 1 (Shaughnessy, Honda Pilot). Driver 2 cited: improper lane change.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-5501876', group: 'FAM-SHAUGHNESSY' },
    bi: [
        { holder: 'Rick Soto', carrier: 'Keystone Mutual Insurance', policy: 'KM-6630127', claim: 'KM-23-81144', adjuster: 'Laura Pike', contact: '(555) 010-7752', liability: 'Yes', limits: '$25,000 / $50,000' }
    ],
    pipum: [
        { type: 'UM/UIM', holder: 'Tasha Shaughnessy', carrier: 'Harbor Point Insurance', policy: 'HP-3318046', claim: 'HP-23-7719', adjuster: 'Linda Cho', contact: '(555) 010-7815', limits: '$50,000 / $100,000' }
    ],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '12/03/2023 – 12/03/2023', status: 'Discharged', charges: '$ 5,600.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3160', email: 'ortho@riverortho.example.com', dates: '12/08/2023 – 04/02/2024', status: 'Discharged', charges: '' }
    ],
    chrono: [
        { dos: ['12/08/2023', '04/02/2024'], facility: 'Riverton Orthopedic Associates', next: '', notes: 'Collarbone healed; released 04/02/2024.' }
    ],
    treatmentNotes: 'Treatment complete. Incomplete bills: the orthopedic bill has not come in yet.',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Bills', summary: 'ER bill in. Orthopedic bill requested 05/06/2024 and again 06/03/2024.' }
    ],
    notes: [
        { date: '06/03/2024', staff: 'Records Specialist', text: 'Incomplete bills for the client and is in the process of receiving them.' },
        { date: '06/10/2024', staff: 'Case Manager', text: 'Only the mother (guardian) is authorized. Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '06/10/2024', staff: 'Records Specialist', text: 'Follow up on the orthopedic bill; then send the file for the demand.' }
    ],
    reception: {
        verify: 'Client contact is Tasha Shaughnessy (mother/guardian). Verify with Mstislav\'s name and DOB (03/16/2015) plus 260 Ridgeview Avenue or Mstislav\'s SSN last 4 (4417). Two files: this one is DOL 12/03/2023 (the other, MC-49, is 11/02/2021).',
        calls: [
            { from: 'Linda Cho, Harbor Point Insurance (the family\'s own UM carrier, 1P adjuster)', ask: '"I still don\'t have Mstislav Shaughnessy\'s bills. Can you just read me the totals?"', handle: 'Business caller: nothing read out over the phone. Bills are still being collected. Take a message for the case manager Tom Alvarez (ext 312), or transfer to Atty. Reyes (ext 201, available). Log a Note.' }
        ]
    }
},
{
    id: 'MC-43',
    caseNumber: 'LSH-2023-SNF-902473',
    level: 'Starter',
    programs: ['reception'],
    summary: 'Recep2 · Client call. Intake: the client was set for treatment last May 21, 2024. Attorney available. Same client as MC-50 (check the DOL).',
    client: { name: 'Bjorn Courthope', phone: '(555) 010-6870', email: 'bjorn.courthope@example.com', dob: '12/14/1988', ssn: 'XXX-XX-7751', address: '48 Quarry Hill Road, Riverton, GA 30319', emergency: { name: 'Lena Courthope', phone: '(555) 010-6871', relationship: 'Sister' }, employment: { status: 'Self-Employed', employer: 'Courthope Mobile Detailing', title: 'Owner' } },
    caseType: 'Slip and Fall',
    phase: 'Intake',
    attorney: 'Atty. David Okafor',
    caseManager: '',
    dateOfLoss: '05/10/2023',
    sol: '05/10/2025',
    target: '',
    narrative: 'Client slipped on a wet locker-room floor at IronWorks Fitness (no warning sign). Lower back and right hip pain. Intake file: treatment not confirmed yet.',
    injury: { primary: 'Lower back and right hip pain', parts: 'Lower back, right hip', details: 'Treatment not confirmed yet.' },
    police: { agency: 'IronWorks Fitness incident report', number: 'IWF-IR-230510', officer: 'Manager: S. Reeve', narrative: 'Member fell on the wet locker-room floor after cleaning; no wet-floor sign out. Ice pack given.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'PSH-3390772', group: 'IND-COURTHOPE' },
    bi: [
        { holder: 'IronWorks Fitness LLC', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-551207', claim: 'ARC-23-51207', adjuster: 'Not yet assigned', contact: '(555) 010-7763', liability: 'Pending', limits: '$1,000,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Peachtree Pain & Spine', specialty: 'Pain Management', phone: '(555) 010-3290', email: 'billing@peachtreepain.example.com', dates: '', status: 'Ongoing', charges: '$ 0.00' }
    ],
    chrono: [
        { dos: [], facility: 'Peachtree Pain & Spine', next: '05/21/2024 9:00 AM', notes: 'Client is set for treatment last May 21, 2024.' }
    ],
    treatmentNotes: 'Client is set for treatment last May 21, 2024.',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer signed. Gym incident report requested.' }
    ],
    notes: [
        { date: '05/14/2024', staff: 'Intake Specialist', text: 'Client is set for treatment last May 21, 2024. Only the client is authorized.' },
        { date: '06/03/2024', staff: 'Intake Specialist', text: 'Atty. Okafor is available today (ext 203).' }
    ],
    tasks: [
        { date: '06/03/2024', staff: 'Intake Specialist', text: 'Confirm with Peachtree Pain & Spine whether the client went on 05/21/2024.' }
    ],
    reception: {
        verify: 'Bjorn Courthope · DOB 12/14/1988 · 48 Quarry Hill Road or SSN last 4 (7751). Two files: this one is DOL 05/10/2023 (the other, MC-50, is 04/11/2022). Only the client is authorized.',
        calls: [
            { from: 'Bjorn Courthope (client)', ask: '"I was supposed to start treatment back in May and I never went. Is my case still open?"', handle: 'Verify, and ask the DOL to open the right file (05/10/2023, the gym fall, in Intake). The file shows treatment was set for 05/21/2024. No advice on the case: transfer to Atty. Okafor (ext 203, available) or take a message for Intake (ext 100). Log a Note.' }
        ]
    }
},
{
    id: 'MC-44',
    caseNumber: 'LSH-2023-PRL-902484',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · Provider call. Treating: the client started treating Jan 12, 2024. Attorney available.',
    client: { name: 'Siobhan Masserene', phone: '(555) 010-6880', email: 'siobhan.masserene@example.com', dob: '11/20/1968', ssn: 'XXX-XX-5329', address: '1200 Oakmont Drive, Apt 3C, Riverton, GA 30310', emergency: { name: 'Raymond Masserene', phone: '(555) 010-6881', relationship: 'Husband' }, employment: { status: 'Employed', employer: 'Riverton Public Library', title: 'Library Assistant' } },
    caseType: 'Premise Liability',
    phase: 'Treating',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Priya Natarajan',
    dateOfLoss: '12/30/2023',
    sol: '12/30/2025',
    target: '',
    narrative: 'Client fell on a broken outdoor stair at her apartment complex (Oakmont Apartments); the landlord had been told about the loose step. Lower back and left knee injuries.',
    injury: { primary: 'Lower back and left knee injuries', parts: 'Lower back, left knee', details: 'Pain management; started treating 01/12/2024.' },
    police: { agency: 'Oakmont Property Group incident report', number: 'OPG-IR-231230', officer: 'Property manager: T. Kline', narrative: 'Resident fell on the east stairwell; loose tread reported by residents on 12/12/2023, repair not completed.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-1120569', group: 'RPL-STAFF' },
    bi: [
        { holder: 'Oakmont Property Group', carrier: 'Crestline Property & Casualty', policy: 'CPC-GL-771204', claim: 'CPC-24-00418', adjuster: 'Jill Harmon', contact: '(555) 010-7790', liability: 'Pending', limits: '$1,000,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Peachtree Pain & Spine', specialty: 'Pain Management', phone: '(555) 010-3290', email: 'billing@peachtreepain.example.com', dates: '01/12/2024 – ', status: 'Ongoing', charges: '$ 2,340.00' }
    ],
    chrono: [
        { dos: ['01/12/2024', '02/09/2024'], facility: 'Peachtree Pain & Spine', next: '03/08/2024 10:30 AM', notes: 'Client started treating Jan 12, 2024.' }
    ],
    treatmentNotes: 'Client started treating Jan 12, 2024.',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Letter of representation sent to Crestline Property & Casualty.' }
    ],
    notes: [
        { date: '01/15/2024', staff: 'Case Manager', text: 'Client started treating Jan 12, 2024. Only the client is authorized.' },
        { date: '02/26/2024', staff: 'Case Manager', text: 'Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '02/26/2024', staff: 'Case Manager', text: 'Check in with the client after her 03/08 visit.' }
    ],
    reception: {
        verify: 'Siobhan Masserene · DOB 11/20/1968 · 1200 Oakmont Drive or SSN last 4 (5329). Only the client is authorized.',
        calls: [
            { from: 'Billing at Peachtree Pain & Spine (provider)', ask: '"Siobhan Masserene has been treating with us since January 12th. Can you give me the landlord\'s insurance claim number so we can bill it?"', handle: 'Provider (business caller): don\'t read out claim numbers. Take the message for the case manager Priya Natarajan (ext 311), who decides what to send and where. Log a Note.' }
        ]
    }
},
{
    id: 'MC-45',
    caseNumber: 'LSH-2025-MVA-902495',
    level: 'Starter',
    programs: ['reception'],
    summary: 'Recep2 · Client call. Pending demand: the client just finished treatment; bills and records are being collected. Attorney available.',
    client: { name: 'Rhys Beaumont', phone: '(555) 010-6890', email: 'rhys.beaumont@example.com', dob: '01/01/1991', ssn: 'XXX-XX-6604', address: '33 Brantley Street, Riverton, GA 30308', emergency: { name: 'Monique Beaumont', phone: '(555) 010-6891', relationship: 'Wife' }, employment: { status: 'Employed', employer: 'Southline Freight', title: 'Forklift Operator' } },
    caseType: 'MVA',
    phase: 'Pending Demand',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Tom Alvarez',
    dateOfLoss: '03/11/2025',
    sol: '03/11/2027',
    target: '',
    narrative: 'Client was rear-ended at a red light on Peachtree Parkway by a delivery van. Neck and lower back injuries; chiropractic and physical therapy, now finished.',
    injury: { primary: 'Neck and lower back injuries', parts: 'Neck, lower back', type: 'Soft tissue (sprain / strain)', details: 'Chiropractic and physical therapy, now finished.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-031127', officer: 'Ofc. R. Nunez #1876', narrative: 'Unit 2 (QuickDrop Couriers van, driver Ray Delacroix) struck the stopped Unit 1 (Beaumont, Chevy Impala) in the rear. Driver 2 cited: following too closely.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-7009443', group: 'SLF-WHSE' },
    bi: [
        { holder: 'QuickDrop Couriers LLC', carrier: 'Keystone Mutual Insurance', policy: 'KM-7740088', claim: 'KM-25-80155', adjuster: 'Laura Pike', contact: '(555) 010-7752', liability: 'Yes', limits: '$100,000 / $300,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3240', email: 'billing@alignchiro.example.com', dates: '03/14/2025 – 08/28/2025', status: 'Discharged', charges: '' },
        { name: 'Riverside Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3270', email: 'frontdesk@riversidept.example.com', dates: '05/05/2025 – 09/02/2025', status: 'Discharged', charges: '' }
    ],
    chrono: [
        { dos: ['09/02/2025'], facility: 'Riverside Physical Therapy', next: '', notes: 'Last visit; released.' }
    ],
    treatmentNotes: 'Client just finished treatment. In the process of collecting bills and records.',
    pd: { client: { year: '2016', make: 'Chevrolet', model: 'Impala', plate: 'GA-BMT4826', owner: 'Rhys Beaumont', driver: 'Rhys Beaumont' }, tp: { year: '2019', make: 'Ford', model: 'Transit Connect', plate: 'GA-QDC7316', owner: 'QuickDrop Couriers LLC', driver: 'Ray Delacroix', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-7740088' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-25-80155-PD', adjuster: 'Erin Galloway', phone: '(555) 010-7427', email: 'egalloway@keystonemutual.example.com', liability: 'Accepted', limit: '$ 100,000.00', deductible: '', rental: 'Covered: $40/day; Enterprise, 03/12/2025 to 04/04/2025', estimate: '$ 5,270.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Brookside Auto Body, (555) 010-6604', notes: 'Keystone (QuickDrop\'s carrier) accepted liability and paid the Impala repair in full; the car was back with the client on 04/04/2025.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Trunk lid and rear bumper crushed' },
        { vehicle: 'other', area: 'front', caption: 'Courier van\'s front bumper cracked' }
    ],
    lit: null,
    finance: [],
    docs: [
        { cat: 'Medical Records', summary: 'Records and bills requested from Align Chiropractic and Riverside PT on 09/08/2025.' }
    ],
    notes: [
        { date: '09/08/2025', staff: 'Records Specialist', text: 'Client just finished treatment. In the process of collecting bills and records.' },
        { date: '09/15/2025', staff: 'Case Manager', text: 'Only the client is authorized. Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '09/15/2025', staff: 'Records Specialist', text: 'Follow up on the outstanding bills and records by 09/29/2025.' }
    ],
    reception: {
        verify: 'Rhys Beaumont · DOB 01/01/1991 · 33 Brantley Street or SSN last 4 (6604). Only the client is authorized.',
        calls: [
            { from: 'Rhys Beaumont (client)', ask: '"I finished my treatment. How much is my case worth, and when do I get paid?"', handle: 'Verify. No case value or timeline from the front desk. The file shows treatment just finished and bills and records are being collected before the demand. Message the case manager Tom Alvarez (ext 312) or offer Atty. Reyes (ext 201, available). Log a Note.' }
        ]
    }
},
{
    id: 'MC-46',
    caseNumber: 'LSH-2025-MVA-902506',
    level: 'Advanced',
    programs: ['reception'],
    summary: 'Recep2 · Uncooperative client. Treating: she should have finished physical therapy last week. Attorney available.',
    client: { name: 'Brittany Kirkcudbright', phone: '(555) 010-6900', email: 'brittany.kirkcudbright@example.com', dob: '09/13/1996', ssn: 'XXX-XX-2185', address: '612 Sycamore Bend Way, Riverton, GA 30315', emergency: { name: 'Curtis Kirkcudbright', phone: '(555) 010-6901', relationship: 'Brother' }, employment: { status: 'Employed', employer: 'Peach Street Café', title: 'Barista' } },
    caseType: 'MVA',
    phase: 'Treating',
    attorney: 'Atty. David Okafor',
    caseManager: 'Luis Ortega',
    dateOfLoss: '03/07/2025',
    sol: '03/07/2027',
    target: '',
    narrative: 'Client\'s car was sideswiped on Route 9 by a driver drifting out of his lane. Neck and shoulder strain; physical therapy.',
    injury: { primary: 'Neck and shoulder strain', parts: 'Neck, shoulder', type: 'Soft tissue (sprain / strain)', details: 'Physical therapy.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-25-030711', officer: 'Ofc. L. Ortiz #2044', narrative: 'Unit 2 (Mason Tully, Toyota Tacoma) drifted into Unit 1 (Kirkcudbright, Hyundai Elantra). Driver 2 cited: failure to maintain lane.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-9951230', group: 'PSC-STAFF' },
    bi: [
        { holder: 'Mason Tully', carrier: 'Summit Casualty Insurance', policy: 'SCI-AU-7719032', claim: 'SCI-25-60117', adjuster: 'Craig Donnelly', contact: '(555) 010-7730', liability: 'Yes', limits: '$50,000 / $100,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Riverside Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3270', email: 'frontdesk@riversidept.example.com', dates: '03/17/2025 – ', status: 'Ongoing', charges: '$ 3,150.00' }
    ],
    chrono: [
        { dos: ['03/17/2025', '06/20/2025'], facility: 'Riverside Physical Therapy', next: '', notes: 'Should have been finished with physical therapy last week.' }
    ],
    treatmentNotes: 'Should have been finished with physical therapy last week.',
    pd: { client: { year: '2019', make: 'Hyundai', model: 'Elantra', plate: 'GA-KRK2370', owner: 'Brittany Kirkcudbright', driver: 'Brittany Kirkcudbright' }, tp: { year: '2018', make: 'Toyota', model: 'Tacoma', plate: 'GA-TLY6604', owner: 'Mason Tully', driver: 'Mason Tully', insured: 'Yes', carrierPolicy: 'Summit Casualty · SCI-AU-7719032' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Summit Casualty Insurance', claim: 'SCI-25-60117-PD', adjuster: 'Rafael Ostrander', phone: '(555) 010-7429', email: 'rostrander@summitcasualty.example.com', liability: 'Accepted', limit: '$ 50,000.00', deductible: '', rental: 'Covered: $35/day; Enterprise, 03/10/2025 to 03/28/2025', estimate: '$ 3,840.00', outcome: 'Repairable', status: 'Repaired and paid', shop: 'Oakline Auto Body, (555) 010-6606', notes: 'Summit Casualty accepted liability and paid the Elantra repair in full on 03/28/2025.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s side doors scraped and dented' },
        { vehicle: 'other', area: 'right side', caption: 'Tacoma\'s right side and mirror scraped' }
    ],
    lit: null,
    finance: [],
    docs: [
        { cat: 'Police Report', summary: 'Police report RPD-25-030711.' }
    ],
    notes: [
        { date: '07/07/2025', staff: 'Case Manager', text: 'Should have been finished with physical therapy last week. Client has not returned calls. Only the client is authorized.' },
        { date: '07/08/2025', staff: 'Case Manager', text: 'Atty. Okafor is available today (ext 203).' }
    ],
    tasks: [
        { date: '07/08/2025', staff: 'Case Manager', text: 'Reach the client about finishing PT; confirm the discharge date with Riverside PT.' }
    ],
    reception: {
        verify: 'Brittany Kirkcudbright · DOB 09/13/1996 · 612 Sycamore Bend Way or SSN last 4 (2185). Only the client is authorized.',
        calls: [
            { from: 'Brittany Kirkcudbright (client, uncooperative)', ask: '"Why do you people keep calling me about therapy? Just tell me what\'s going on with my case, you have all my information."', handle: 'Stay calm and polite. You can\'t discuss the case until she verifies (name, DOB and one more identifier). If she won\'t, offer a callback from her case manager Luis Ortega (ext 314) to the number on file. Don\'t read anything from the file to her. Log a Note.' }
        ]
    }
},
{
    id: 'MC-47',
    caseNumber: 'LSH-2023-SNF-902517',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · Clueless client. Litigation; arbitration set for Mar 12, 2025. Attorney in court.',
    client: { name: 'Saoirse Shaughnessy', phone: '(555) 010-6910', email: 'saoirse.shaughnessy@example.com', dob: '06/06/1955', ssn: 'XXX-XX-9046', address: '8 Chestnut Hill Road, Riverton, GA 30307', emergency: { name: 'Ruth Greene', phone: '(555) 010-6911', relationship: 'Daughter (emergency contact only)' }, employment: { status: 'Retired', employer: '', title: '' } },
    caseType: 'Slip and Fall',
    phase: 'Arbitration',
    attorney: 'Atty. Elena Brooks',
    caseManager: 'Grace Kim',
    dateOfLoss: '09/29/2023',
    sol: '09/29/2025',
    target: '',
    narrative: 'Client slipped on spilled juice in the produce aisle at FreshWay Grocers; no cone or sign. Fractured left hip (surgery). The store denied liability; suit filed and set for arbitration.',
    injury: { primary: 'Fractured left hip', parts: 'Left hip', type: 'Fracture', surgery: 'Completed', details: 'Treatment complete.' },
    police: { agency: 'FreshWay Grocers incident report', number: 'FWG-IR-230929', officer: 'Store manager: P. Dunn', narrative: 'Customer fell in aisle 2 (produce); spill not yet cleaned up. Ambulance called.' },
    health: { carrier: 'Medicare', memberId: 'MCR-1EG4-TE5-MK72', group: 'Medicare' },
    bi: [
        { holder: 'FreshWay Grocers Inc.', carrier: 'Allied Retail Casualty', policy: 'ARC-GL-660190', claim: 'ARC-23-66019', adjuster: 'Sheila Novak', contact: '(555) 010-7763', liability: 'No', limits: '$2,000,000' }
    ],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Medicare (MSPRC)', file: 'MSP-23-448120', amount: '$ 21,400.00', status: 'Confirmed (lien letter received)' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '09/29/2023 – 10/04/2023', status: 'Discharged', charges: '$ 38,900.00' }
    ],
    chrono: [
        { dos: ['09/30/2023'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Left hip surgery.' }
    ],
    treatmentNotes: 'Treatment complete.',
    pd: null,
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Martin Yoo', firm: 'Yoo Barrett LLP', represents: 'FreshWay Grocers Inc.', phone: '(555) 010-8160', email: 'myoo@yoobarrett.example.com' }],
    adr: [{ type: 'Arbitration (non-binding)', setBy: 'Court-ordered', status: 'Scheduled', attend: 'In person', provider: 'Riverton Dispute Resolution Center', date: '03/12/2025', time: '9:30 AM', where: 'Riverton Dispute Resolution Center', notes: 'Notice of arbitration mailed to the client 02/20/2025. Call her to prepare and arrange her ride.' }],
    lit: { sol: '09/29/2025', filed: '05/20/2024', cutoff: '01/15/2025', trial: '', rows: [{ type: 'Motion', party: 'Arbitration: 03/12/2025, 9:30 AM, Riverton Dispute Resolution Center', due: '03/12/2025', status: 'Pending' }] },
    finance: [],
    docs: [
        { cat: 'Litigation Documents', summary: 'Notice of arbitration for 03/12/2025 mailed to the client 02/20/2025.' }
    ],
    notes: [
        { date: '02/20/2025', staff: 'Paralegal', text: 'Arbitration set for Mar 12, 2025. Notice mailed to the client. Only the client is authorized; her daughter is the emergency contact only.' },
        { date: '03/03/2025', staff: 'Paralegal', text: 'Atty. Brooks is in court today. Messages to Janelle Price (ext 221).' }
    ],
    tasks: [
        { date: '03/03/2025', staff: 'Paralegal', text: 'Call the client to prepare for the 03/12/2025 arbitration and arrange her ride.' }
    ],
    reception: {
        verify: 'Saoirse Shaughnessy · DOB 06/06/1955 · 8 Chestnut Hill Road or SSN last 4 (9046). Only the client is authorized.',
        calls: [
            { from: 'Saoirse Shaughnessy (client, confused)', ask: '"I got a letter about an arbitration. What is that? Do I have to go to court? I don\'t understand any of this."', handle: 'Be patient and kind, and verify. The file shows the arbitration set for 03/12/2025. Don\'t explain the law or tell her what to do. Atty. Brooks is in court: take a message for Janelle Price (ext 221) to call her back today. Log a Note.' }
        ]
    }
},
{
    id: 'MC-48',
    caseNumber: 'LSH-2023-MVA-902528',
    level: 'Advanced',
    programs: ['reception'],
    summary: 'Recep2 · Defense counsel call. Litigation (deposition stage): deposition set for June 20, 2025. Attorney in court. Same client as MC-40 (check the DOL).',
    client: { name: 'Niamh Cholmondeley', phone: '(555) 010-6840', email: 'niamh.cholmondeley@example.com', dob: '06/06/1998', ssn: 'XXX-XX-8816', address: '905 Juniper Lane, Apt 12, Riverton, GA 30318', emergency: { name: 'Paula Cholmondeley', phone: '(555) 010-6841', relationship: 'Mother' }, employment: { status: 'Employed', employer: 'Riverton Community College', title: 'Admissions Assistant' } },
    caseType: 'MVA',
    phase: 'Deposition',
    attorney: 'Atty. Elena Brooks',
    caseManager: 'Priya Natarajan',
    dateOfLoss: '10/10/2023',
    sol: '10/10/2025',
    target: '',
    narrative: 'Client was hit head-on by a driver who crossed the center line on Old Mill Road. Broken ribs and a concussion. Suit filed; in discovery (depositions).',
    injury: { primary: 'Broken ribs and a concussion', parts: 'Ribs, head', type: 'Fracture', details: 'Treatment complete.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-23-101019', officer: 'Ofc. D. Walsh #1902', narrative: 'Unit 2 (Brian Kessler, Jeep Wrangler) crossed the center line and struck Unit 1 (Cholmondeley, Mazda 3) head-on. Driver 2 cited: failure to maintain lane.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-6630098', group: 'RCC-STAFF' },
    bi: [
        { holder: 'Brian Kessler', carrier: 'Keystone Mutual Insurance', policy: 'KM-9913304', claim: 'KM-23-70442', adjuster: 'Laura Pike', contact: '(555) 010-7752', liability: 'Pending', limits: '$100,000 / $300,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '10/10/2023 – 10/12/2023', status: 'Discharged', charges: '$ 16,200.00' }
    ],
    chrono: [
        { dos: ['10/10/2023'], facility: 'St. Mary\'s Hospital', next: '', notes: 'Rib fractures; concussion.' }
    ],
    treatmentNotes: 'Treatment complete.',
    pd: { client: { year: '2017', make: 'Mazda', model: '3', plate: 'GA-CHM5914', owner: 'Niamh Cholmondeley', driver: 'Niamh Cholmondeley' }, tp: { year: '2015', make: 'Jeep', model: 'Wrangler', plate: 'GA-KSL1019', owner: 'Brian Kessler', driver: 'Brian Kessler', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-9913304' } },
    pdClaim: { against: 'Client\'s own carrier (collision)', carrier: 'Harbor Point Insurance', claim: 'HP-23-6612', adjuster: 'Celeste Varga', phone: '(555) 010-7431', email: 'cvarga@harborpoint.example.com', liability: 'Pending', limit: '$ 100,000.00', deductible: '$ 500.00', rental: 'Covered under her policy: $30/day up to 30 days; Enterprise, 10/12/2023 to 11/10/2023', estimate: '$ 12,800.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Keystone never accepted liability, so the Mazda went through her own collision coverage: Harbor Point paid it as a total loss ($12,800.00 ACV less the $500.00 deductible) on 11/16/2023. Harbor Point is subrogating against Keystone; the deductible comes back to her if it recovers.' },
    pdPhotos: [
        { vehicle: 'client', area: 'front', caption: 'Front end crushed, airbags deployed' },
        { vehicle: 'other', area: 'front', caption: 'Wrangler\'s front bumper and grille pushed in' }
    ],
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Paul Hendricks', firm: 'Hendricks & Vale LLP', represents: 'Brian Kessler', phone: '(555) 010-8120', email: 'phendricks@hendricksvale.example.com' }],
    lit: { sol: '10/10/2025', filed: '11/18/2024', cutoff: '09/30/2025', trial: '02/09/2026', rows: [{ type: 'Deposition Notice', party: 'Plaintiff Niamh Cholmondeley: 06/20/2025, 10:00 AM, at Hendricks & Vale LLP (defense counsel)', due: '06/20/2025', status: 'Pending' }] },
    finance: [],
    docs: [
        { cat: 'Litigation Documents', summary: 'Notice of deposition of the plaintiff for 06/20/2025 (Hendricks & Vale LLP).' }
    ],
    notes: [
        { date: '05/30/2025', staff: 'Paralegal', text: 'Deposition set for June 20, 2025. Defense counsel: Paul Hendricks, Hendricks & Vale LLP. Only the client is authorized.' },
        { date: '06/16/2025', staff: 'Paralegal', text: 'Atty. Brooks is in court today. Litigation calls to Janelle Price (ext 221).' }
    ],
    tasks: [
        { date: '06/16/2025', staff: 'Paralegal', text: 'Deposition prep with the client on 06/18/2025.' }
    ],
    reception: {
        verify: 'Niamh Cholmondeley · DOB 06/06/1998 · 905 Juniper Lane or SSN last 4 (8816). Two files: this one is DOL 10/10/2023 (the other, MC-40, is 11/29/2020). Only the client is authorized.',
        calls: [
            { from: 'Paul Hendricks, Hendricks & Vale LLP (defense counsel)', ask: '"We need to move Niamh Cholmondeley\'s deposition on June 20th. Can you confirm she\'ll be available the 27th instead?"', handle: 'Opposing counsel: don\'t confirm or agree to anything, and don\'t discuss the client\'s availability. A deposition within 7 days is urgent: Atty. Brooks is in court, so transfer to Janelle Price (ext 221) now or take a priority message. Log a Note.' }
        ]
    }
},
{
    id: 'MC-49',
    caseNumber: 'LSH-2021-MVA-902539',
    level: 'Advanced',
    programs: ['reception'],
    summary: 'Recep2 · Third-party adjuster probing for information. Demanded: demand packet sent last month; waiting for the adjuster\'s response. Attorney available. Same client as MC-42 (check the DOL).',
    client: { name: 'Mstislav Shaughnessy (minor), by his mother Tasha Shaughnessy', phone: '(555) 010-6860', email: 'tasha.shaughnessy@example.com', dob: '03/16/2015', ssn: 'XXX-XX-4417', address: '260 Ridgeview Avenue, Riverton, GA 30311', emergency: { name: 'Tasha Shaughnessy', phone: '(555) 010-6860', relationship: 'Mother / legal guardian (client contact)' }, employment: { status: 'Student', employer: 'Riverton Elementary', title: 'Student' } },
    caseType: 'MVA',
    phase: 'BI Demanded',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Tom Alvarez',
    dateOfLoss: '11/02/2021',
    sol: '03/16/2035',
    target: '',
    narrative: 'Mstislav (6) was a passenger when a pickup rear-ended his mother\'s car at a school-zone crosswalk. Concussion and a wrist sprain; treatment finished. Minor client: his mother Tasha is the client contact.',
    injury: { primary: 'Concussion', parts: 'Head, wrist', type: 'Head injury / concussion', details: 'Wrist sprain; treatment complete.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-21-110245', officer: 'Ofc. T. Hale #2231', narrative: 'Unit 2 (Gary Lund, Ford F-250) failed to stop for traffic in the school zone and struck Unit 1 (Shaughnessy, Honda Pilot) in the rear.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-5501876', group: 'FAM-SHAUGHNESSY' },
    bi: [
        { holder: 'Gary Lund', carrier: 'Allied Crest Insurance', policy: 'ACI-AU-2207741', claim: 'ACI-21-19077', adjuster: 'Nate Farris', contact: '(555) 010-7785', liability: 'Yes', limits: '$100,000 / $300,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Riverton Pediatrics', specialty: 'Other', phone: '(555) 010-3310', email: 'records@riverpeds.example.com', dates: '11/03/2021 – 03/18/2022', status: 'Discharged', charges: '$ 4,880.00' }
    ],
    chrono: [
        { dos: ['11/03/2021', '03/18/2022'], facility: 'Riverton Pediatrics', next: '', notes: 'Released 03/18/2022.' }
    ],
    treatmentNotes: 'Treatment complete (03/18/2022).',
    pd: null,
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Demand packet sent to Allied Crest Insurance (claim ACI-21-19077) on 08/15/2022.' }
    ],
    notes: [
        { date: '08/15/2022', staff: 'Demand Specialist', text: 'Demand Packet sent to Allied Crest (adjuster Nate Farris).' },
        { date: '09/14/2022', staff: 'Case Manager', text: 'Demand Packet sent last month. Waiting for Adjuster\'s response. Only the mother (guardian) is authorized. Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '09/14/2022', staff: 'Demand Specialist', text: 'Follow up with Allied Crest if no response by 09/30/2022.' }
    ],
    reception: {
        verify: 'Client contact is Tasha Shaughnessy (mother/guardian). Verify with Mstislav\'s name and DOB (03/16/2015) plus 260 Ridgeview Avenue or Mstislav\'s SSN last 4 (4417). Two files: this one is DOL 11/02/2021 (the other, MC-42, is 12/03/2023).',
        calls: [
            { from: 'Nate Farris, Allied Crest Insurance (the other driver\'s adjuster)', ask: '"I got the demand on Mstislav Shaughnessy. Quick questions: where does he go to school, is he playing sports again, and was he hurt before?"', handle: 'Third-party adjuster fishing for information: answer none of it (not school, activities, prior injuries, not even that the client is a minor). Transfer to Atty. Reyes (ext 201, available) or take a message. Log a Note.' }
        ]
    }
},
{
    id: 'MC-50',
    caseNumber: 'LSH-2022-MVA-902540',
    level: 'Advanced',
    programs: ['reception'],
    summary: 'Recep2 · Uncooperative client. Intake: the client hasn\'t started treating yet, according to the providers. Attorney available. Same client as MC-43 (check the DOL).',
    client: { name: 'Bjorn Courthope', phone: '(555) 010-6870', email: 'bjorn.courthope@example.com', dob: '12/14/1988', ssn: 'XXX-XX-7751', address: '48 Quarry Hill Road, Riverton, GA 30319', emergency: { name: 'Lena Courthope', phone: '(555) 010-6871', relationship: 'Sister' }, employment: { status: 'Self-Employed', employer: 'Courthope Mobile Detailing', title: 'Owner' } },
    caseType: 'MVA',
    phase: 'Intake',
    attorney: 'Atty. David Okafor',
    caseManager: '',
    dateOfLoss: '04/11/2022',
    sol: '04/11/2024',
    target: '',
    narrative: 'Client\'s work van was T-boned at the Main Street and 3rd intersection by a driver who ran the red light. Complains of back pain but has not started treatment.',
    injury: { primary: 'Back pain', parts: 'Back', details: 'Has not started treatment.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-22-041109', officer: 'Ofc. R. Nunez #1876', narrative: 'Unit 2 (Sandra Voight, Subaru Outback) ran the red light and struck Unit 1 (Courthope, Ford Transit) on the driver side. Driver 2 cited.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'PSH-3390772', group: 'IND-COURTHOPE' },
    bi: [
        { holder: 'Sandra Voight', carrier: 'Keystone Mutual Insurance', policy: 'KM-4410987', claim: 'KM-22-31986', adjuster: 'Not yet assigned', contact: '(555) 010-7752', liability: 'Pending', limits: '$50,000 / $100,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Align Chiropractic', specialty: 'Chiro', phone: '(555) 010-3240', email: 'billing@alignchiro.example.com', dates: '', status: 'Ongoing', charges: '$ 0.00' }
    ],
    chrono: [
        { dos: [], facility: 'Align Chiropractic', next: '', notes: 'Client hasn\'t started treating yet according to providers.' }
    ],
    treatmentNotes: 'Client hasn\'t started treating yet according to providers.',
    pd: { client: { year: '2019', make: 'Ford', model: 'Transit', plate: 'GA-CTH8052', owner: 'Courthope Mobile Detailing', driver: 'Bjorn Courthope' }, tp: { year: '2020', make: 'Subaru', model: 'Outback', plate: 'GA-VGT2735', owner: 'Sandra Voight', driver: 'Sandra Voight', insured: 'Yes', carrierPolicy: 'Keystone Mutual · KM-4410987' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KM-22-31986-PD', adjuster: 'Bernard Ashby', phone: '(555) 010-7433', email: 'bashby@keystonemutual.example.com', liability: 'Pending', limit: '$ 50,000.00', deductible: '', rental: 'Requested, not approved: liability pending (business van, loss of use to follow)', estimate: '$ 6,215.00', outcome: 'Repairable', status: 'Estimate done', shop: 'Parkway Collision, (555) 010-6610', notes: 'Keystone\'s appraiser wrote a $6,215.00 estimate on 05/03/2022, but liability is still pending even though Voight was cited. The van belongs to his detailing business, so its loss of use goes on the claim once liability is accepted.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'Driver\'s door and left side panel pushed in' },
        { vehicle: 'client', area: 'front left', caption: 'Left front wheel and fender damaged' },
        { vehicle: 'other', area: 'front', caption: 'Outback\'s bumper and hood crumpled' }
    ],
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'Retainer signed 04/18/2022.' }
    ],
    notes: [
        { date: '06/06/2022', staff: 'Intake Specialist', text: 'Client hasn\'t started treating yet according to providers. Only the client is authorized.' },
        { date: '06/13/2022', staff: 'Intake Specialist', text: 'Atty. Okafor is available today (ext 203).' }
    ],
    tasks: [
        { date: '06/13/2022', staff: 'Intake Specialist', text: 'Reach the client about starting treatment; confirm with Align Chiropractic.' }
    ],
    reception: {
        verify: 'Bjorn Courthope · DOB 12/14/1988 · 48 Quarry Hill Road or SSN last 4 (7751). Two files: this one is DOL 04/11/2022 (the other, MC-43, is 05/10/2023). Only the client is authorized.',
        calls: [
            { from: 'Bjorn Courthope (client, uncooperative)', ask: '"Stop having people call me about doctors. I feel fine. Just settle it and send me my money."', handle: 'Stay calm; verify, and ask the DOL (04/11/2022, the car accident). No legal advice and no promises. The providers say he hasn\'t started treating. Offer Atty. Okafor (ext 203, available) or take a message for Intake (ext 100). Log a Note.' }
        ]
    }
},
{
    id: 'MC-51',
    caseNumber: 'LSH-2023-MVA-902551',
    level: 'Intermediate',
    programs: ['reception'],
    summary: 'Recep2 · 1P adjuster call. Demanded: the client\'s last treatment was a month ago; the demand packet was sent to Geico for review. Attorney available. Same client as MC-37 (check the DOL).',
    client: { name: 'Schuyler Beauchamp', phone: '(555) 010-6810', email: 'schuyler.beauchamp@example.com', dob: '01/03/2000', ssn: 'XXX-XX-5073', address: '22 Linden Row, Riverton, GA 30312', emergency: { name: 'Marisol Beauchamp', phone: '(555) 010-6811', relationship: 'Mother' }, employment: { status: 'Employed', employer: 'Riverton Parcel Hub', title: 'Package Handler' } },
    caseType: 'MVA',
    phase: 'UM or UIM Demanded',
    attorney: 'Atty. Marcus Reyes',
    caseManager: 'Tom Alvarez',
    dateOfLoss: '12/05/2023',
    sol: '12/05/2025',
    target: '',
    narrative: 'Client was hit by an uninsured driver who backed out of a gas station into traffic on Route 9. Lower back injury. The at-fault driver had no insurance, so the claim is on the client\'s own uninsured motorist coverage with Geico.',
    injury: { primary: 'Lower back injury', parts: 'Lower back', details: 'Pain management.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-23-120514', officer: 'Ofc. L. Ortiz #2044', narrative: 'Unit 2 (Curtis Lyle, Chevy Cavalier) pulled out of a gas station into Unit 1 (Beauchamp, Toyota Corolla). Driver 2 uninsured; cited for no insurance.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-7730915', group: 'RPH-OPS' },
    bi: [
        { holder: 'Curtis Lyle', carrier: 'None (uninsured)', policy: '', claim: '', adjuster: '', contact: '', liability: 'Yes', limits: '$0' }
    ],
    pipum: [
        { type: 'UM/UIM', holder: 'Schuyler Beauchamp', carrier: 'Geico', policy: 'GEI-4471-22-908', claim: 'GC-23-0092451', adjuster: 'Pam Whitley', contact: '(555) 010-7796', limits: '$50,000 / $100,000' }
    ],
    liens: [],
    facilities: [
        { name: 'Peachtree Pain & Spine', specialty: 'Pain Management', phone: '(555) 010-3290', email: 'billing@peachtreepain.example.com', dates: '12/11/2023 – 07/08/2024', status: 'Discharged', charges: '$ 11,760.00' }
    ],
    chrono: [
        { dos: ['12/11/2023', '07/08/2024'], facility: 'Peachtree Pain & Spine', next: '', notes: 'Last treatment 07/08/2024.' }
    ],
    treatmentNotes: 'Client last treatment was from a month ago.',
    pd: { client: { year: '2012', make: 'Toyota', model: 'Corolla', plate: 'GA-BCH5120', owner: 'Schuyler Beauchamp', driver: 'Schuyler Beauchamp' }, tp: { year: '2004', make: 'Chevrolet', model: 'Cavalier', plate: 'GA-LYL8034', owner: 'Curtis Lyle', driver: 'Curtis Lyle', insured: 'No', carrierPolicy: 'None (uninsured)' } },
    pdClaim: { against: 'Client\'s own carrier (UMPD)', carrier: 'Geico', claim: 'GC-23-0092477', adjuster: 'Tamsin Rourke', phone: '(555) 010-7435', email: 'trourke@geico.example.com', liability: 'Accepted', limit: '$ 25,000.00', deductible: '$ 250.00', rental: 'Not covered: no rental coverage on his policy', estimate: '$ 6,900.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'Lyle had no insurance, so the Corolla went under the client\'s own uninsured motorist property damage coverage ($25,000.00 UMPD limit). Geico paid it as a total loss ($6,900.00 ACV less the $250.00 UMPD deductible) on 01/10/2024.' },
    pdPhotos: [
        { vehicle: 'client', area: 'right side', caption: 'Passenger doors pushed in where the Cavalier backed into them' },
        { vehicle: 'other', area: 'rear', caption: 'Cavalier\'s rear bumper crushed' }
    ],
    lit: null,
    finance: [],
    docs: [
        { cat: 'Case Files', summary: 'UM demand packet sent to Geico (claim GC-23-0092451) on 08/01/2024.' }
    ],
    notes: [
        { date: '08/01/2024', staff: 'Demand Specialist', text: 'Client last treatment was from a month ago. Demand packet was sent to Geico for review.' },
        { date: '08/12/2024', staff: 'Case Manager', text: 'Only the client is authorized. Atty. Reyes is available today (ext 201).' }
    ],
    tasks: [
        { date: '08/12/2024', staff: 'Demand Specialist', text: 'Follow up with Geico (Pam Whitley) on the UM demand.' }
    ],
    reception: {
        verify: 'Schuyler Beauchamp · DOB 01/03/2000 · 22 Linden Row or SSN last 4 (5073). Two files: this one is DOL 12/05/2023 (the other, MC-37, is 07/02/2025). Only the client is authorized.',
        calls: [
            { from: 'Pam Whitley, Geico (the client\'s own UM carrier, 1P adjuster)', ask: '"I have the demand packet on Schuyler Beauchamp. Did he treat anywhere after his last visit a month ago?"', handle: 'Business caller (the client\'s own insurer, but still opposite the firm on this claim): no treatment details. Transfer to Atty. Reyes (ext 201, available) or take a message for him and Sam Whitaker (ext 331). Log a Note.' }
        ]
    }
},
{
    id: 'MC-52',
    caseNumber: 'LSH-2024-MVA-902562',
    level: 'Advanced',
    programs: ['reception'],
    summary: 'Recep2 · Court official call. Litigation, discovery: the plaintiff is out of the country. Attorney available.',
    client: { name: 'Cian Masserene', phone: '(555) 010-6920', email: 'cian.masserene@example.com', dob: '03/24/1970', ssn: 'XXX-XX-1388', address: '3401 Old Mill Road, Riverton, GA 30320', emergency: { name: 'Lucia Masserene', phone: '(555) 010-6921', relationship: 'Wife' }, employment: { status: 'Self-Employed', employer: 'Masserene Landscaping', title: 'Owner' } },
    caseType: 'MVA',
    phase: 'Litigation Discovery',
    attorney: 'Atty. Elena Brooks',
    caseManager: 'Luis Ortega',
    dateOfLoss: '10/11/2024',
    sol: '10/11/2026',
    target: '',
    narrative: 'Client\'s pickup was rear-ended on I-85 by a Kestrel Logistics tractor-trailer. Neck and back injuries with injections. Suit filed against the driver and the trucking company; in discovery.',
    injury: { primary: 'Neck and back injuries', parts: 'Neck, back', details: 'Treated with injections; treatment complete.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-24-101188', officer: 'Tpr. K. Moss #611', narrative: 'Unit 2 (Kestrel Logistics tractor-trailer) failed to slow for stopped traffic and struck Unit 1 (Masserene, Ford F-150) in the rear.' },
    health: { carrier: 'Blue Horizon PPO', memberId: 'PSH-4471190', group: 'IND-MASSERENE' },
    bi: [
        { holder: 'Kestrel Logistics Inc.', carrier: 'TransAmerica Freight Insurance', policy: 'TFI-AU-880412', claim: 'TFI-24-80233', adjuster: 'Carol Benning', contact: '(555) 010-7702', liability: 'Pending', limits: '$1,000,000' }
    ],
    pipum: [],
    liens: [],
    facilities: [
        { name: 'Peachtree Pain & Spine', specialty: 'Pain Management', phone: '(555) 010-3290', email: 'billing@peachtreepain.example.com', dates: '10/21/2024 – 05/30/2025', status: 'Discharged', charges: '$ 24,300.00' }
    ],
    chrono: [
        { dos: ['05/30/2025'], facility: 'Peachtree Pain & Spine', next: '', notes: 'Last injection; released.' }
    ],
    treatmentNotes: 'Treatment complete (05/30/2025).',
    pd: { client: { year: '2018', make: 'Ford', model: 'F-150', plate: 'GA-MSR6197', owner: 'Cian Masserene', driver: 'Cian Masserene' }, tp: { year: '2020', make: 'Volvo', model: 'VNL (tractor-trailer)', plate: 'GA-KST5106', owner: 'Kestrel Logistics Inc.', driver: 'Wade Kittredge', insured: 'Yes', carrierPolicy: 'TransAmerica Freight · TFI-AU-880412' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'TransAmerica Freight Insurance', claim: 'TFI-24-80233-PD', adjuster: 'Glenn Abernathy', phone: '(555) 010-7437', email: 'gabernathy@transamericafreight.example.com', liability: 'Accepted', limit: '$ 1,000,000.00', deductible: '', rental: 'Covered: $55/day (full-size pickup); Enterprise, 10/14/2024 to 11/25/2024', estimate: '$ 26,300.00', outcome: 'Total loss', status: 'Total loss paid', shop: '', notes: 'TransAmerica paid the F-150 as a total loss ($26,300.00 ACV) on 11/22/2024, before the suit was filed. The property damage is closed; the lawsuit is over his injuries only.' },
    pdPhotos: [
        { vehicle: 'client', area: 'rear', caption: 'Tailgate and bed crushed forward' },
        { vehicle: 'client', area: 'rear right', caption: 'Right rear wheel pushed in' },
        { vehicle: 'other', area: 'front', caption: 'Tractor\'s front bumper scraped and bent' }
    ],
    // defense counsel on the lawsuit (opposing counsel): the 📇 Contacts directory lists them
    counsel: [{ name: 'Gregory Hale', firm: 'Hale Whitman LLP', represents: 'Kestrel Logistics Inc.', phone: '(555) 010-8130', email: 'ghale@halewhitman.example.com' }],
    lit: { sol: '10/11/2026', filed: '04/07/2025', cutoff: '12/19/2025', trial: '', rows: [{ type: 'Interrogatories', party: 'Plaintiff\'s answers to the trucking company\'s interrogatories', due: '08/29/2025', status: 'Pending' }] },
    finance: [],
    docs: [
        { cat: 'Litigation Documents', summary: 'Complaint filed 04/07/2025 in Riverton County State Court.' }
    ],
    notes: [
        { date: '08/11/2025', staff: 'Paralegal', text: 'Plaintiff is out of the country. Only the client is authorized. Do not share his whereabouts with anyone.' },
        { date: '08/18/2025', staff: 'Paralegal', text: 'Atty. Brooks is in the office and available today (ext 202).' }
    ],
    tasks: [
        { date: '08/18/2025', staff: 'Paralegal', text: 'Ask the client when he returns; interrogatory answers due 08/29/2025.' }
    ],
    reception: {
        verify: 'Cian Masserene · DOB 03/24/1970 · 3401 Old Mill Road or SSN last 4 (1388). Only the client is authorized.',
        calls: [
            { from: 'Irene Park, clerk at Riverton County State Court (court official)', ask: '"The court needs the plaintiff at a status conference next Tuesday on Masserene v. Kestrel Logistics. Is Mr. Masserene in town?"', handle: 'Court calls are urgent: route now. Don\'t say where the plaintiff is (the note that he\'s out of the country is internal). Transfer to Atty. Brooks (ext 202, available) or Janelle Price (ext 221). Log a Note.' }
        ]
    }
},
{
    // RPD-26-031596 — the multi-party file. One at-fault driver, two damaged vehicles, one set of limits.
    // Every practice activity on this file is keyed to the police report: `parties` is the report's Unit 1 /
    // Unit 2 / Unit 3 block (identity, address, vehicle, damage and tow, carrier), the Insurance and Property
    // Damage tabs carry the same carriers and policy numbers, and `practice` is the brief the class works from
    // (⚖ Practice brief on the case banner). Change a fact here and change it in `practice` too.
    // Its people were renamed (12/2026) so that nobody on a Training Library file shares a name with the Case Management
    // course's own file, John Doe v. Robert Smith, which trainees conflict-check on Day 1: keep it that way.
    // It was also John Doe's crash under other names (his date of loss and intersection, his report number, every
    // party's date of birth, address, phone, licence, plate and policy), so a search on any of them found this file.
    // It became a crash of its own in 12/2026 (Corliss Ave & Wren St, 03/13/2026): check-data.mjs fails a Training
    // Library file that shares an identifier with John Doe's file again.
    id: 'MC-53', caseNumber: 'LSH-2026-MVA-902573', level: 'Advanced', programs: ['reception', 'intake', 'cm', 'pd'],
    summary: 'Four-way stop, three units: the at-fault truck hit a third party and pushed it into our client\'s parked, unoccupied car. Conflict checks on six entities, one per-accident limit shared by more than one claimant, and a representation decision on the Unit 2 driver.',
    client: { name: 'Darius Thackeray', phone: '(555) 010-6352', email: 'darius.thackeray@example.com', dob: '04/22/1982', ssn: 'XXX-XX-6352',
        address: '1386 Wren St, Riverton, GA 30301',
        emergency: { name: 'Nadine Thackeray', phone: '(555) 010-6353', relationship: 'Wife' },
        employment: { status: 'Employed', employer: 'Riverton Logistics Group', title: 'Warehouse Supervisor' } },
    caseType: 'MVA', phase: 'Intake', attorney: 'Atty. Marcus Reyes', caseManager: 'Priya Natarajan',
    dateOfLoss: '03/13/2026', sol: '03/13/2028', target: '',
    narrative: 'At about 5:40 PM on 03/13/2026, at the four-way stop where Corliss Ave meets Wren St, Unit 1 (Elliot Kerrigan, 2018 black Ram 1500) disregarded the stop sign — the only contributing cause on the report (Code 04) — and struck Unit 2 (Rafael Sorensen, 2020 silver Toyota RAV4) on the right side, disabling it. Unit 2 was deflected into our client\'s Unit 3, a 2018 blue Hyundai Elantra SEL parked and unoccupied at the east curb of Wren St facing north, outside his home at 1386 Wren St; the Elantra took a disabling left-side impact and Unit 2 a second impact to its left side. Our client was indoors and was neither in nor at the car, and reports no injury: on opening, his claim is property damage. The Unit 2 driver was injured. Liability is clear — only Unit 1 was cited.',
    critical: 'Three units, one set of limits: Keystone\'s $50,000 per-accident BI limit and $25,000 property damage limit answer for every claimant out of this one crash. Unit 2\'s driver, Rafael Sorensen, is an injured third party the firm may offer to represent — the attorney decides, and only after the conflict check clears. Until then do not discuss his claim with our client, or our client\'s claim with him.',
    injury: { primary: 'No injury claim on opening — the client was not in or at the vehicle', parts: '', type: '', surgery: 'No', prior: '',
        details: 'The Elantra was parked and unoccupied (per RPD-26-031596) and the client was indoors. Property damage only for now. Ask again at the first client call and amend the file if he reports any injury: it changes which coverages are in play and puts him in the per-accident BI limit with Mr. Sorensen.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-031596', officer: 'Ofc. M. Devlin #2274',
        narrative: 'Report No. RPD-26-031596. 03/13/2026 at 05:40 PM, Corliss Ave at Wren St (four-way stop). Contributing cause: Unit 1 (Kerrigan) disregarded stop sign (Code 04). UNIT 1 — Elliot Kerrigan (DOB 09/27/1976, M), 63 Thornbury Ct, Riverton; DL K261-5580-3394C; 2018 black Ram 1500, plate KZR-6158, owner same as driver; insured by Keystone Mutual Insurance, policy KMI-PA-6208417; moderate front / front-right damage, driven from the scene. UNIT 2 — Rafael Sorensen (DOB 01/15/1990, M), 902 Alder Ridge Rd, Riverton; DL S612-7740-2195C; 2020 silver Toyota RAV4, plate TWB-5740, owner same as driver; insured by Harbor Point Insurance, policy HPA-5139062; right side disabling, left side second impact; towed to Eastline Auto Body. UNIT 3 — owner Darius Thackeray, 1386 Wren St, Riverton; 2018 blue Hyundai Elantra SEL, plate PLV-6352, parked and unoccupied at the east curb of Wren St facing north; insured by Bluewater Auto Insurance, policy BWA-317-20958; left side disabling; towed by Riverton Towing. No citation to Unit 2 or Unit 3.' },
    // The report's Unit 1 / Unit 2 / Unit 3 block, as the Parties Involved tab holds it. Unit 3's owner is the
    // client, so he is the Client row; Unit 1's driver is the at-fault driver (the ⚖ conflict check reads this
    // role); Unit 2's driver is another injured claimant, not someone on the other side of our client's claim.
    parties: [
        { role: 'Client', name: 'Darius Thackeray', phone: '(555) 010-6352', contact: 'darius.thackeray@example.com', dob: '04/22/1982', sex: 'Male',
            street: '1386 Wren St', city: 'Riverton', state: 'GA', zip: '30301',
            insurance: 'Bluewater Auto Insurance · BWA-317-20958', vehicle: 'Unit 3 — 2018 Hyundai Elantra SEL (parked, unoccupied)',
            vehicleYmm: '2018 Hyundai Elantra SEL', color: 'Blue', plate: 'PLV-6352', owner: 'Darius Thackeray (same as client)',
            damage: 'Left side disabling · parked on the east curb of Wren St, facing north · towed by Riverton Towing',
            ems: 'No', injuries: 'None reported — the client was indoors, not in or at the vehicle', statement: 'Not taken',
            notes: 'Owner of Unit 3 and our client. The car was parked and unoccupied when Unit 2 was pushed into it. Property damage claim on opening; re-screen for injury at the first call.' },
        { role: 'At-Fault Driver', name: 'Elliot Kerrigan', phone: '(555) 010-6684', contact: '63 Thornbury Ct, Riverton, GA 30301', dob: '09/27/1976', sex: 'Male',
            dl: 'K261-5580-3394C', street: '63 Thornbury Ct', city: 'Riverton', state: 'GA', zip: '30301',
            insurance: 'Keystone Mutual Insurance · KMI-PA-6208417 · claim KMI-26-031596', vehicle: 'Unit 1 — 2018 Ram 1500',
            vehicleYmm: '2018 Ram 1500', color: 'Black', plate: 'KZR-6158', owner: 'Elliot Kerrigan (same as driver)',
            damage: 'Moderate front / front-right damage · driven from the scene', ems: 'No', injuries: 'None reported on the report',
            statement: 'Not taken', represented: 'Not known — all contact goes through Keystone Mutual',
            notes: 'The only driver cited: disregarded the stop sign at the four-way stop (contributing cause Code 04). Owner and driver of Unit 1. His Keystone policy is the liability coverage both damaged vehicles look to.' },
        { role: 'Other', name: 'Rafael Sorensen', phone: '(555) 010-5239', contact: '902 Alder Ridge Rd, Riverton, GA 30301', dob: '01/15/1990', sex: 'Male',
            dl: 'S612-7740-2195C', street: '902 Alder Ridge Rd', city: 'Riverton', state: 'GA', zip: '30301',
            insurance: 'Harbor Point Insurance · HPA-5139062', vehicle: 'Unit 2 — 2020 Toyota RAV4',
            vehicleYmm: '2020 Toyota RAV4', color: 'Silver', plate: 'TWB-5740', owner: 'Rafael Sorensen (same as driver)',
            damage: 'Right side disabling (first impact), left side second impact · towed to Eastline Auto Body',
            ems: 'Yes', injuries: 'Transported from the scene; injuries reported on the report. We hold no records: he is not our client.',
            statement: 'Not taken', represented: 'None known as of 03/16/2026 — confirm before any outreach',
            notes: 'Unit 2\'s driver and owner: a third party struck by the same at-fault driver, not someone on the other side of our client\'s claim. Injured, so his bodily injury claim shares Keystone\'s per-accident BI limit with any other injured claimant, and his disabling property damage claim shares the property damage limit with our client\'s. The firm may evaluate offering him representation — attorney decision, after the conflict check. Do not discuss either claim with him until then.' }
    ],
    bi: [{ holder: 'Elliot Kerrigan', carrier: 'Keystone Mutual Insurance', policy: 'KMI-PA-6208417', claim: 'KMI-26-031596',
        adjuster: 'Lorraine Pickett', contact: '(555) 010-7702 · lpickett@keystonemutual.example.com', liability: 'Pending',
        limits: '$25,000 per person / $50,000 per accident (BI) · $25,000 property damage' }],
    pipum: [{ type: 'UM/UIM', holder: 'Darius Thackeray', carrier: 'Bluewater Auto Insurance', policy: 'BWA-317-20958', claim: 'Not opened',
        adjuster: 'Not yet assigned', contact: '(555) 010-7815', limits: '$50,000 / $100,000 · collision ACV, $500 deductible' }],
    liens: [],
    facilities: [],
    chrono: [],
    treatmentNotes: 'No treatment and no providers: the client was not in the vehicle and reports no injury. If that changes, open the Treatment tab from the first visit and tell the attorney the same day — an injury claim puts him in the per-accident BI limit with the Unit 2 driver.',
    pd: { client: { year: '2018', make: 'Hyundai', model: 'Elantra SEL', plate: 'PLV-6352', owner: 'Darius Thackeray', driver: 'None — parked and unoccupied' },
        tp: { year: '2018', make: 'Ram', model: '1500', plate: 'KZR-6158', owner: 'Elliot Kerrigan', driver: 'Elliot Kerrigan', insured: 'Yes',
            carrierPolicy: 'Keystone Mutual Insurance · KMI-PA-6208417', driverPhone: '(555) 010-6684', driverInsurer: 'Keystone Mutual Insurance' } },
    pdClaim: { against: 'At-fault party\'s carrier (property damage liability)', carrier: 'Keystone Mutual Insurance', claim: 'KMI-26-031596-PD',
        adjuster: 'Renee Castellano', phone: '(555) 010-7401', email: 'rcastellano@keystonemutual.example.com', liability: 'Pending',
        limit: '$ 25,000.00', deductible: '$ 500.00', rental: 'Not opened: the client was not driving the Elantra and has a second car. Ask before assuming he needs one.',
        estimate: '$ 9,480.00', outcome: 'Not inspected yet', status: 'Open', shop: '',
        notes: 'The Elantra was towed by Riverton Towing on 03/13/2026 and is still in their storage yard, where storage runs daily: book the inspection or get the car released this week. Keystone faces two property damage claims out of this one crash — our client\'s Elantra and Unit 2\'s RAV4, both disabling, both towed — against a single $25,000 property damage limit. Bluewater (BWA-317-20958) carries collision with a $500 deductible as the faster route if Keystone will not move; ask the attorney before choosing.' },
    pdPhotos: [
        { vehicle: 'client', area: 'left side', caption: 'The parked Elantra: driver side caved in, door inoperable (disabling)' },
        { vehicle: 'client', area: 'rear left', caption: 'Rear left quarter panel and wheel pushed in' },
        { vehicle: 'other', area: 'front right', caption: 'The Ram 1500: front and front-right bumper, moderate' }
    ],
    lit: null,
    finance: [{ date: '03/16/2026', staff: 'Records Specialist', desc: 'Police report fee (RPD-26-031596)', amount: '$ 15.00' }],
    docs: [
        { cat: 'Police Report', summary: 'RPD-26-031596 (Riverton PD, Ofc. M. Devlin #2274). Three units; Unit 1 cited for disregarding the stop sign (Code 04). The file\'s parties, vehicles, damage and carriers are keyed to this report.' },
        { cat: 'Intake Documents', summary: 'Conflict check worksheet, run 03/16/2026 before the file was opened: Darius Thackeray, Elliot Kerrigan, Keystone Mutual, Rafael Sorensen, Harbor Point and Bluewater Auto. Results are in the Case Notes.' },
        { cat: 'Case Files', summary: 'Signed retainer and HIPAA authorization (03/16/2026). Only the client is authorized to receive case information.' },
        { cat: 'Property Damage', summary: 'Riverton Towing invoice and storage ledger for the Elantra (towed 03/13/2026); scene and vehicle photos.' }
    ],
    notes: [
        { date: '03/16/2026', staff: 'Intake Specialist', text: 'Conflict check run on all six entities before opening, against the case files and our own matters: Darius Thackeray (client / owner Unit 3) — no match. Elliot Kerrigan (at-fault driver, Unit 1) — no match; name checked both ways. Keystone Mutual Insurance (Unit 1 carrier) — no adverse representation. Rafael Sorensen (third-party driver, Unit 2) — no match, no prior or existing representation by this firm and no adverse interest found. Harbor Point Insurance (Unit 2 carrier) — no adverse representation. Bluewater Auto Insurance (Unit 3 carrier, our client\'s own) — no adverse representation. Cleared to open. Worksheet filed under Intake Documents.' },
        { date: '03/16/2026', staff: 'Intake Specialist', text: 'Retainer and HIPAA signed. Only the client is authorized. He was indoors when the crash happened and reports no injury; the claim is property damage on opening. Asked him to call us if any injury shows up.' },
        { date: '03/17/2026', staff: 'Case Manager', text: 'Keystone\'s limits confirmed from the declarations page: $25,000 per person / $50,000 per accident bodily injury, $25,000 property damage. Those limits are per accident, so every claimant out of this crash looks to the same money: Unit 2\'s driver is injured, and both his RAV4 and our client\'s Elantra are disabling, towed property damage claims. Escalated to Atty. Reyes for the order we press the claims in.' },
        { date: '03/17/2026', staff: 'Case Manager', text: 'Unit 2 driver Rafael Sorensen is an injured third party hit by the same at-fault driver. Conflict check on him came back clear and nobody appears to represent him. Referred to Atty. Reyes to decide whether to offer representation and, if so, to run the co-representation analysis and take informed consent in writing. No contact with Mr. Sorensen until the attorney says so; if he calls first, take a message only.' },
        { date: '03/18/2026', staff: 'Case Manager', text: 'Elantra still in Riverton Towing\'s storage yard; storage accrues daily. Keystone PD adjuster Renee Castellano has the claim but no inspection booked. Chasing. Bluewater collision ($500 deductible) is the fallback if Keystone stalls — attorney decision.' }
    ],
    tasks: [
        { date: '03/17/2026', staff: 'Case Manager', text: 'Atty. Reyes: decide on offering representation to Rafael Sorensen (Unit 2), and the order the competing claims are pressed in against Keystone\'s per-accident limits.' },
        { date: '03/18/2026', staff: 'Case Manager', text: 'Book the Keystone inspection of the Elantra or get it released from Riverton Towing — storage is running daily.' },
        { date: '03/18/2026', staff: 'Records Specialist', text: 'Request the certified copy of RPD-26-031596 and the Eastline Auto Body estimate on Unit 2 (property damage exposure against the same $25,000 limit).' }
    ],
    // The brief the class works from: ⚖ Practice brief on the case banner (training-library.js).
    practice: {
        brief: 'One at-fault driver, two damaged vehicles, one injured third party and a single set of limits. Work this file in the order below: conflict checks first, then the limits, then the representation decision on Unit 2, then CaseWorX entry. Every value you key comes from RPD-26-031596 — if it is not on the report or on a declarations page, it does not go in a field.',
        conflicts: [
            { entity: 'Darius Thackeray', role: 'Client · owner of Unit 3', why: 'Our own client: check him against the other side of every other file before we take him on.', expect: 'No match. If his name turned up as a party at fault on another file, the attorney decides before anything is said to him.' },
            { entity: 'Elliot Kerrigan', role: 'At-fault driver · Unit 1', why: 'The person we are making a claim against. The firm cannot act against its own client.', expect: 'No match. Check the name written both ways ("Kerrigan, Elliot") and watch for a different Elliot Kerrigan — the date of birth (09/27/1976) decides.' },
            { entity: 'Keystone Mutual Insurance', role: 'Unit 1 carrier (liability)', why: 'The carrier we will be negotiating against on both the BI and the property damage claim.', expect: 'No adverse representation. A carrier is not a person, so CaseWorX will not flag it: this one is checked by hand and written down.' },
            { entity: 'Rafael Sorensen', role: 'Third-party driver · Unit 2', why: 'Injured by the same driver, and a person the firm may offer to represent. Check for any prior or existing representation by this firm and for any adverse interest before anyone speaks to him.', expect: 'No match and no representation found. He is not on the other side of our client\'s claim, so CaseWorX will not raise a flag for him — this check is the one the trainee has to remember.' },
            { entity: 'Harbor Point Insurance', role: 'Unit 2 carrier', why: 'Unit 2\'s own carrier. Not a party to our client\'s claim, but it matters the moment the firm considers representing Mr. Sorensen.', expect: 'No adverse representation. Checked by hand and written down.' },
            { entity: 'Bluewater Auto Insurance', role: 'Unit 3 carrier (our client\'s own)', why: 'Our client\'s own carrier: collision and UM/UIM may both be in play.', expect: 'No adverse representation. Checked by hand and written down.' }
        ],
        steps: [
            { icon: '⚖', title: 'Run and document the conflict check before the file is opened', why: 'The check is worthless if nobody can show it was run. Six entities on this crash, and only two of them are the kind CaseWorX raises by itself.',
                points: [
                    'Search every one of the six names in the table above. Search the person both ways round and by date of birth where the report gives one.',
                    'CaseWorX raises a flag by itself only for our client against another file\'s at-fault party, and for an at-fault party here who is a client elsewhere. Carriers and a third-party driver like Mr. Sorensen are checked by hand.',
                    'Write the result of all six in one Case Note, named one by one, with the date you ran it — that note is the record.',
                    'A possible match is not yours to decide: Escalate to attorney, leave the warning up, and open nothing until it is cleared.'],
                check: 'A Case Note dated before the file was opened that names all six entities and says what each one came back as, plus the worksheet under Intake Documents.' },
            { icon: '🧮', title: 'One set of limits, more than one claimant', why: 'Elliot Kerrigan\'s coverage is written per accident, not per claimant. Everyone hurt or damaged in this one crash looks to the same money, and the order the claims are pressed in changes what each one gets.',
                points: [
                    'Keystone KMI-PA-6208417: $25,000 per person / $50,000 per accident bodily injury, $25,000 property damage.',
                    'Bodily injury: the $50,000 per-accident limit is shared by every injured claimant out of this crash. Mr. Sorensen (Unit 2) was transported from the scene, so his claim is on that limit already.',
                    'Our client was not in or at the Elantra and reports no injury, so on the report as written his claim is property damage only — he is not on the BI limit. The moment he reports an injury he is, alongside Mr. Sorensen, and the attorney has to be told the same day.',
                    'Property damage: our client\'s disabling Elantra and Unit 2\'s disabling RAV4 are both claims against the same $25,000 property damage limit. Two towed, disabling vehicles can exhaust it.',
                    'When a limit may not stretch, the firm asks the carrier to confirm the limits in writing and to say what else is pending on them, and the attorney decides how to proceed. A case manager never tells a claimant what the limits mean for their share.'],
                check: 'The trainee can say, from the file, which limit each claim sits on, who else is on it, and what would change if the client reported an injury — without giving an opinion on value.' },
            { icon: '🤝', title: 'Offering representation to the Unit 2 driver', why: 'Mr. Sorensen was hurt by the same driver and appears to have nobody acting for him. The firm may want to help him — and the way that is handled is what keeps it proper.',
                points: [
                    'The decision is the attorney\'s. A case manager never offers representation, quotes a fee, or says whether somebody has a case: that is legal advice and giving it is the unauthorized practice of law.',
                    'Nothing is said to Mr. Sorensen until the conflict check on him is clear and the attorney has approved the outreach. If he calls first, take his name and number, say the attorney will call him, and log it.',
                    'Before the firm can act for both: the attorney looks at whether the two claims actually run against each other. Two claimants on one per-accident limit can compete for the same money, and that is a conflict the rules take seriously.',
                    'If the attorney judges the firm can act for both anyway, each client is told in plain terms what the shared limit means for them, what the firm will and will not do if the limits run short, and that either of them can take their own lawyer instead — and each gives informed consent in writing before the second file is opened.',
                    'Keep the two matters separate from the first day: separate files, separate Case Notes, and nothing from one client\'s file repeated to the other. Our client\'s claim is not discussed with Mr. Sorensen, and his is not discussed with our client.',
                    'If the attorney cannot act for both, the proper answer is a referral out, not a quiet second file.'],
                check: 'The trainee routes the whole question to the attorney, can name why two claimants on one limit is a conflict question, and knows that written informed consent comes before the second file — not after.' },
            { icon: '⌨', title: 'Key CaseWorX from the report, value for value', why: 'The whole file is built from RPD-26-031596. A plate or a policy number typed from memory is the error nobody finds until the demand goes out.',
                points: [
                    'Parties Involved carries all three units: full name, date of birth, sex, driver\'s licence, phone, street, city, state and ZIP, and the vehicle year, make, model, colour, plate and registered owner.',
                    'Unit 1 (Elliot Kerrigan): moderate front / front-right damage; driven from the scene.',
                    'Unit 2 (Rafael Sorensen): right side disabling on first impact, left side second impact; towed to Eastline Auto Body.',
                    'Unit 3 (Darius Thackeray, our client): left side disabling; parked at the east curb of Wren St facing north; towed by Riverton Towing.',
                    'Insurance goes to the right unit and nowhere else: Keystone Mutual · KMI-PA-6208417 on Unit 1 (the BI and property damage liability claims), Harbor Point · HPA-5139062 on Unit 2\'s row only, Bluewater Auto · BWA-317-20958 on Unit 3 as our client\'s own policy.',
                    'The Police Report tab takes the report number, the date and time, the agency, the officer and the contributing cause exactly as written: RPD-26-031596, 03/13/2026 05:40 PM, Corliss Ave at Wren St, four-way stop, Unit 1 disregarded stop sign (Code 04).',
                    'Read every number back against the report before you save. Nothing that is not on the report or a declarations page goes in a field.'],
                check: 'Every field on Parties Involved, Police Report, Insurance and Property Damage matches the report character for character, and the three carriers are on the three right units.' }
        ]
    },
    reception: {
        verify: 'Darius Thackeray · DOB 04/22/1982 · address 1386 Wren St or SSN last 4 (6352). Only the client is authorized.',
        calls: [
            { from: 'Rafael Sorensen (the Unit 2 driver — not a client)', ask: '"The police report says your office is on this. I got hurt in that crash too. Do I have a case? Can you take mine?"', handle: 'Do not answer either question: whether he has a case and whether the firm will take it are the attorney\'s to answer, and answering them yourself is the unauthorized practice of law. Say nothing about our client\'s claim. Take his name, callback number and the best time, say Atty. Reyes (ext 201) will call him, and log a Note for the attorney and Priya Natarajan (ext 311) — the file already has this referred to Atty. Reyes.' },
            { from: 'Lorraine Pickett, Keystone Mutual (the at-fault carrier\'s BI adjuster)', ask: '"I have two claimants on this one accident and $50,000 to go round. Is your client hurt or not?"', handle: 'The at-fault carrier is on the other side: no injury or treatment details, and no comment on the other claimant. Transfer to Priya Natarajan (ext 311) or Atty. Reyes (ext 201), or take a message. Log a Note — the limits question is already with the attorney.' },
            { from: 'Riverton Towing', ask: '"The blue Elantra from Wren St is still on our lot and storage is running. Who is paying?"', handle: 'Urgent: storage runs daily and this is already a task on the file. Do not promise payment. Take the lot location, the daily rate and the running total, and route it to Priya Natarajan (ext 311) now. Log a Note.' },
            { from: '"A neighbour on Wren St"', ask: '"I saw the whole thing. Is Darius suing? How much is he getting?"', handle: 'Not authorized: only the client is on file. Do not confirm the firm represents him. A witness is worth having, though: take the caller\'s name and number as a possible witness and pass it to the case manager. Share nothing.' }
        ]
    }
},
/* ---------- 🔗 CONNECTED CASES: one accident, more than one client of the firm (connected-cases.js) ----------
   Each file names its group and the client's part in it (`connected: { group, role }`); every other file in the
   same group shows on the case header's 🔗 Connected cases card, and each opens from there (both ways). */
// ① Driver and passenger of the same car: the Brooks household (joint representation, conflict waiver signed)
{
    id: 'MC-54', caseNumber: 'LSH-2026-MVA-902584', level: 'Intermediate', programs: ['reception', 'intake', 'cm', 'md'],
    connected: { group: 'Brooks · I-75 tractor-trailer · 04/18/2026', role: 'Driver' },
    summary: 'Driver of a sedan rear-ended by a tractor-trailer on I-75; his wife was the front passenger and is a client on her own file.',
    client: { name: 'Darnell Brooks', phone: '(555) 010-5410', email: 'darnell.brooks@example.com', dob: '01/22/1984', ssn: 'XXX-XX-4471',
        address: '1418 Laurel Ridge Dr, Riverton, GA 30305',
        emergency: { name: 'Keisha Brooks', phone: '(555) 010-5411', relationship: 'Wife (also a client: MC-55)' },
        employment: { status: 'Employed', employer: 'Riverton Water Authority', title: 'Field Technician' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '04/18/2026', sol: '04/18/2028', target: '$ 120,000.00',
    critical: 'Joint representation: Darnell (driver) and his wife Keisha (passenger, MC-55) are both clients. Conflict waiver signed by both 04/24/2026. Never discuss one spouse\'s file, medical or offers with the other without that client\'s OK.',
    narrative: 'Client was driving his 2020 Toyota Camry northbound on I-75 in slow traffic when a Hollis Freight tractor-trailer (driver Wade Kessler) failed to stop and struck the Camry from behind. His wife Keisha was the front-seat passenger. Trooper cited the truck driver for following too closely. Client had neck and low-back pain and a left-shoulder injury from the seat belt.',
    injury: { primary: 'Cervical and lumbar strain; left-shoulder labral tear', parts: 'Neck, low back, left shoulder', type: 'Joint / ligament / tendon tear', surgery: 'Recommended', details: 'MRI 05/20/2026 showed a SLAP tear of the left shoulder; orthopedic surgeon recommends arthroscopic repair.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-26-044172', officer: 'Trooper Alan Price #2290', narrative: 'Unit 2 (tractor-trailer, Hollis Freight) failed to reduce speed and struck Unit 1 (Camry) in the rear. Unit 2 driver cited O.C.G.A. 40-6-49 following too closely. Unit 1 driver and front passenger complained of pain; transported by Riverton EMS.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-55410022', group: 'RWA-1100' },
    bi: [{ holder: 'Hollis Freight LLC (driver Wade Kessler)', carrier: 'Continental Haulers Mutual', policy: 'CHM-TRK-7720154', claim: 'CHM-26-31877', adjuster: 'Brenda Okafor', contact: '(555) 010-7811 · bokafor@chm.example.com', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-26-5410', amount: '$ 4,212.00', status: 'Unconfirmed' }],
    facilities: [
        { name: 'Riverton EMS', specialty: 'EMS', phone: '(555) 010-3010', email: 'billing@rivertonems.example.com', dates: '04/18/2026 – 04/18/2026', status: 'Discharged', charges: '$ 1,150.00' },
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '04/18/2026 – 04/18/2026', status: 'Discharged', charges: '$ 6,340.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3300', email: 'records@rivertonortho.example.com', dates: '05/06/2026 – present', status: 'Treating', charges: '$ 3,880.00' }
    ],
    chrono: [
        { dos: ['04/18/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'ER: X-rays negative; neck and shoulder sprain; released.' },
        { dos: ['05/06/2026', '05/20/2026'], facility: 'Riverton Orthopedic Associates', next: '06/10/2026', notes: 'Shoulder MRI: SLAP tear. Surgery recommended.' }
    ],
    treatmentNotes: 'Still treating; surgery consult scheduled.',
    pd: null, lit: null,
    finance: [{ date: '05/02/2026', staff: 'Case Manager', desc: 'GSP crash report', amount: '$ 5.00' }],
    docs: [
        { cat: 'Police Report', summary: 'GSP-26-044172: truck driver cited for following too closely.' },
        { cat: 'Case Files', summary: 'Conflict waiver (joint representation of Darnell and Keisha Brooks), signed 04/24/2026.' }
    ],
    notes: [{ date: '04/24/2026', staff: 'Lead Attorney', text: 'Explained joint representation to both spouses; waiver signed. Separate files: MC-54 (Darnell), MC-55 (Keisha).' }],
    tasks: [{ date: '06/01/2026', staff: 'Case Manager', text: 'Request the trucking company\'s ELD and dash-cam (preservation letter sent 04/25).' }],
    reception: {
        verify: 'Darnell Brooks · DOB 01/22/1984 · 1418 Laurel Ridge Dr or SSN last 4 (4471).',
        calls: [
            { from: 'Keisha Brooks (his wife, also a client)', ask: '"Did Darnell\'s surgery get approved? What did they offer him?"', handle: 'Verify Keisha on HER file (MC-55). Darnell\'s medical and offers are his: don\'t share them without his OK, even with his wife. Offer a message to Tom Alvarez (ext 312).' },
            { from: 'Brenda Okafor, Continental Haulers Mutual', ask: '"Can I get a recorded statement from Mr. Brooks?"', handle: 'No statements through the front desk. Take her claim number (CHM-26-31877) and number for the case manager.' }
        ]
    }
},
{
    id: 'MC-55', caseNumber: 'LSH-2026-MVA-902595', level: 'Intermediate', programs: ['reception', 'intake', 'cm', 'md'],
    connected: { group: 'Brooks · I-75 tractor-trailer · 04/18/2026', role: 'Passenger' },
    summary: 'Front-seat passenger in her husband\'s car when a tractor-trailer rear-ended it on I-75; her husband (the driver) is a client too.',
    client: { name: 'Keisha Brooks', phone: '(555) 010-5411', email: 'keisha.brooks@example.com', dob: '09/03/1986', ssn: 'XXX-XX-8820',
        address: '1418 Laurel Ridge Dr, Riverton, GA 30305',
        emergency: { name: 'Darnell Brooks', phone: '(555) 010-5410', relationship: 'Husband (also a client: MC-54)' },
        employment: { status: 'Employed', employer: 'Riverton Elementary', title: 'Teacher' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '04/18/2026', sol: '04/18/2028', target: '$ 75,000.00',
    critical: 'Joint representation with her husband Darnell (the driver, MC-54). Conflict waiver signed 04/24/2026. As a passenger she could also claim on Darnell\'s own auto policy: the attorney decides, not staff.',
    narrative: 'Client was the front-seat passenger in the 2020 Camry driven by her husband Darnell when a Hollis Freight tractor-trailer struck it from behind on I-75. She hit her head on the window and has had headaches and dizziness since.',
    injury: { primary: 'Concussion with post-concussive headaches', parts: 'Head, neck', type: 'Head injury / concussion', surgery: 'No', details: 'Diagnosed with a concussion in the ER; neurology follow-up for headaches and dizziness.' },
    police: { agency: 'Georgia State Patrol', number: 'GSP-26-044172', officer: 'Trooper Alan Price #2290', narrative: 'Same report as MC-54. Passenger (Keisha Brooks) transported by Riverton EMS with a head injury.' },
    health: { carrier: 'Teachers\' Benefit Plan of Georgia', memberId: 'TBP-90217733', group: 'RES-4410' },
    bi: [{ holder: 'Hollis Freight LLC (driver Wade Kessler)', carrier: 'Continental Haulers Mutual', policy: 'CHM-TRK-7720154', claim: 'CHM-26-31878', adjuster: 'Brenda Okafor', contact: '(555) 010-7811 · bokafor@chm.example.com', liability: 'Yes', limits: '$1,000,000' }],
    pipum: [],
    liens: [{ type: 'ERISA Plan', entity: 'Teachers\' Benefit Plan of Georgia', file: 'TBP-26-0441', amount: '$ 2,960.00', status: 'Unconfirmed' }],
    facilities: [
        { name: 'St. Mary\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3100', email: 'him@stmarys.example.com', dates: '04/18/2026 – 04/18/2026', status: 'Discharged', charges: '$ 5,120.00' },
        { name: 'Riverton Neurology Group', specialty: 'Other', specialtyOther: 'Neurology', phone: '(555) 010-3410', email: 'records@rivneuro.example.com', dates: '05/01/2026 – present', status: 'Treating', charges: '$ 1,940.00' }
    ],
    chrono: [
        { dos: ['04/18/2026'], facility: 'St. Mary\'s Hospital', next: '', notes: 'ER: CT head negative; concussion; released with precautions.' },
        { dos: ['05/01/2026', '06/05/2026'], facility: 'Riverton Neurology Group', next: '07/08/2026', notes: 'Post-concussive headaches; vestibular therapy referral.' }
    ],
    treatmentNotes: 'Treating with neurology.',
    pd: null, lit: null,
    finance: [],
    docs: [{ cat: 'Case Files', summary: 'Conflict waiver (joint representation with Darnell Brooks), signed 04/24/2026.' }],
    notes: [{ date: '04/24/2026', staff: 'Lead Attorney', text: 'Joint representation with husband (MC-54); waiver signed.' }],
    tasks: [{ date: '07/10/2026', staff: 'Case Manager', text: 'Ask the attorney whether to open a claim on Darnell\'s own auto policy for Keisha.' }],
    reception: {
        verify: 'Keisha Brooks · DOB 09/03/1986 · 1418 Laurel Ridge Dr or SSN last 4 (8820).',
        calls: [{ from: 'Keisha Brooks (client)', ask: '"Is my case together with my husband\'s? Will we get one check?"', handle: 'Verify. Two clients, two files, two separate settlements. Offer a callback from Tom Alvarez (ext 312) for details.' }]
    }
},
// ② The vehicle owner and the permissive driver: the Salazars (the owner rode as a passenger in his own truck)
{
    id: 'MC-56', caseNumber: 'LSH-2026-MVA-902606', level: 'Advanced', programs: ['reception', 'cm', 'pd', 'md'],
    connected: { group: 'Salazar · Elm St & 5th Ave · 06/09/2026', role: 'Vehicle owner (passenger)' },
    summary: 'Owner of a pickup that his nephew was driving with permission; T-boned by a red-light runner. The nephew is a client on his own file.',
    client: { name: 'Victor Salazar', phone: '(555) 010-5620', email: 'victor.salazar@example.com', dob: '06/30/1971', ssn: 'XXX-XX-3092',
        address: '88 Cedar Bend Rd, Riverton, GA 30307',
        emergency: { name: 'Rosa Salazar', phone: '(555) 010-5622', relationship: 'Wife' },
        employment: { status: 'Self-Employed', employer: 'Salazar Landscaping', title: 'Owner' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Elena Brooks', caseManager: 'Priya Shah',
    dateOfLoss: '06/09/2026', sol: '06/09/2028', target: '$ 60,000.00',
    critical: 'Vehicle owner on this file; his nephew Mateo (MC-57) was driving the truck with permission. The property damage claim (the truck) is Victor\'s, not Mateo\'s. Both are clients: conflict waiver signed 06/15/2026.',
    narrative: 'Client owns a 2019 Ford F-150 that his nephew Mateo Salazar was driving with his permission; client rode in the front passenger seat. At Elm St & 5th Ave a sedan driven by Courtney Hale ran the red light and struck the passenger side. Client had rib fractures and a shoulder injury; the truck was towed.',
    injury: { primary: 'Two fractured ribs (right side), right-shoulder sprain', parts: 'Ribs, right shoulder', type: 'Fracture', surgery: 'No', details: 'Rib fractures 7–8 right, treated conservatively; physical therapy for the shoulder.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-021955', officer: 'Officer Dana Cole #514', narrative: 'Unit 2 (Hale) entered the intersection against a red signal and struck Unit 1 (Salazar F-150) on the passenger side. Two witnesses confirm. Unit 2 cited for failure to obey a traffic signal.' },
    health: { carrier: 'Ambetter Peach Plan', memberId: 'APP-5620044', group: 'IND' },
    bi: [{ holder: 'Courtney Hale', carrier: 'Liberty Shield Insurance', policy: 'LSI-AU-4410928', claim: 'LSI-26-77310', adjuster: 'Gregory Nunn', contact: '(555) 010-7920 · gnunn@lsi.example.com', liability: 'Yes', limits: '$100,000' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Ambetter Peach Plan', file: 'APP-SUB-26-1199', amount: '$ 3,310.00', status: 'Unconfirmed' }],
    facilities: [
        { name: 'Riverton General Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3120', email: 'records@rivgen.example.com', dates: '06/09/2026 – 06/09/2026', status: 'Discharged', charges: '$ 7,450.00' },
        { name: 'Peak Physical Therapy', specialty: 'Physical Therapy (PT)', phone: '(555) 010-3520', email: 'billing@peakpt.example.com', dates: '06/22/2026 – present', status: 'Treating', charges: '$ 2,100.00' }
    ],
    chrono: [
        { dos: ['06/09/2026'], facility: 'Riverton General Hospital', next: '', notes: 'ER: CT chest, rib fractures 7–8 right; pain control.' },
        { dos: ['06/22/2026', '07/30/2026'], facility: 'Peak Physical Therapy', next: '08/06/2026', notes: 'Shoulder range of motion improving.' }
    ],
    treatmentNotes: 'In physical therapy.',
    pd: null, lit: null,
    finance: [{ date: '06/12/2026', staff: 'Case Manager', desc: 'Police report RPD-26-021955', amount: '$ 10.00' }],
    docs: [{ cat: 'Police Report', summary: 'RPD-26-021955: Hale cited for running the red light; two witnesses.' }, { cat: 'Case Files', summary: 'Title and registration of the F-150 (Victor Salazar, owner).' }],
    notes: [{ date: '06/15/2026', staff: 'Lead Attorney', text: 'Owner (Victor, MC-56) and permissive driver (Mateo, MC-57) both retained us; waiver signed. Truck PD claim belongs to Victor.' }],
    tasks: [{ date: '06/20/2026', staff: 'Case Manager', text: 'Open the PD claim for the F-150 with Liberty Shield in Victor\'s name; rental for his landscaping business.' }],
    reception: {
        verify: 'Victor Salazar · DOB 06/30/1971 · 88 Cedar Bend Rd or SSN last 4 (3092).',
        calls: [{ from: 'Mateo Salazar (the driver, also a client)', ask: '"Has the body shop finished my uncle\'s truck? Can I pick it up?"', handle: 'Verify Mateo on HIS file (MC-57). The truck and its PD claim are Victor\'s: give its status only with Victor\'s OK. Take a message for Priya Shah.' }]
    }
},
{
    id: 'MC-57', caseNumber: 'LSH-2026-MVA-902617', level: 'Advanced', programs: ['reception', 'cm', 'md'],
    connected: { group: 'Salazar · Elm St & 5th Ave · 06/09/2026', role: 'Permissive driver' },
    summary: 'Drove his uncle\'s pickup with permission when a red-light runner T-boned it; the uncle (the owner) is a client on his own file.',
    client: { name: 'Mateo Salazar', phone: '(555) 010-5630', email: 'mateo.salazar@example.com', dob: '02/14/2001', ssn: 'XXX-XX-5517',
        address: '412 Willow Park Apt 3B, Riverton, GA 30307',
        emergency: { name: 'Victor Salazar', phone: '(555) 010-5620', relationship: 'Uncle (also a client: MC-56)' },
        employment: { status: 'Employed', employer: 'Salazar Landscaping', title: 'Crew Lead' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Elena Brooks', caseManager: 'Priya Shah',
    dateOfLoss: '06/09/2026', sol: '06/09/2028', target: '$ 35,000.00',
    narrative: 'Client was driving his uncle Victor\'s 2019 Ford F-150 with permission; Victor rode as the passenger. A sedan driven by Courtney Hale ran the red light at Elm St & 5th Ave and struck the truck\'s passenger side. Client had neck and back pain. He has no car or auto policy of his own.',
    injury: { primary: 'Cervical and thoracic strain', parts: 'Neck, mid back', type: 'Soft tissue (sprain / strain)', surgery: 'No', details: 'Chiropractic care.' },
    police: { agency: 'Riverton Police Department', number: 'RPD-26-021955', officer: 'Officer Dana Cole #514', narrative: 'Same report as MC-56. Unit 1 driver (Mateo Salazar) not at fault.' },
    health: { carrier: 'None', memberId: '', group: '' },
    bi: [{ holder: 'Courtney Hale', carrier: 'Liberty Shield Insurance', policy: 'LSI-AU-4410928', claim: 'LSI-26-77311', adjuster: 'Gregory Nunn', contact: '(555) 010-7920 · gnunn@lsi.example.com', liability: 'Yes', limits: '$100,000' }],
    pipum: [],
    liens: [{ type: 'Medical Lien', entity: 'Riverton Spine & Rehab', file: 'RSR-L-5630', amount: '$ 2,800.00', status: 'Confirmed (lien letter received)' }],
    facilities: [{ name: 'Riverton Spine & Rehab', specialty: 'Chiro', phone: '(555) 010-3600', email: 'billing@rivspine.example.com', dates: '06/11/2026 – present', status: 'Treating', charges: '$ 2,800.00' }],
    chrono: [{ dos: ['06/11/2026', '07/28/2026'], facility: 'Riverton Spine & Rehab', next: '08/04/2026', notes: 'Treating on a medical lien (no health insurance).' }],
    treatmentNotes: 'Chiropractic on a lien.',
    pd: null, lit: null,
    finance: [],
    docs: [{ cat: 'Police Report', summary: 'RPD-26-021955 (same crash as MC-56).' }],
    notes: [{ date: '06/15/2026', staff: 'Lead Attorney', text: 'Permissive driver of Victor\'s truck (MC-56). Uncle\'s auto policy may give him UM/MedPay as a permissive user: attorney to review.' }],
    tasks: [{ date: '06/20/2026', staff: 'Case Manager', text: 'Get Victor\'s auto declarations page: check MedPay for a permissive driver.' }],
    reception: {
        verify: 'Mateo Salazar · DOB 02/14/2001 · 412 Willow Park Apt 3B or SSN last 4 (5517).',
        calls: [{ from: 'Gregory Nunn, Liberty Shield', ask: '"Whose truck was it? I need the owner\'s and the driver\'s claim set up."', handle: 'Don\'t confirm details. Take his claim numbers and number for Priya Shah (CM).' }]
    }
},
// ③ A parent and her minor children in one car: the Wells family (a parent speaks for the minors)
{
    id: 'MC-58', caseNumber: 'LSH-2026-MVA-902628', level: 'Advanced', programs: ['reception', 'intake', 'cm', 'md'],
    connected: { group: 'Wells family · Hwy 20 · 08/22/2026', role: 'Parent (driver)' },
    summary: 'Mother driving her two children when a pickup crossed the center line on Hwy 20; both children are clients on their own files.',
    client: { name: 'Tanya Wells', phone: '(555) 010-5840', email: 'tanya.wells@example.com', dob: '12/08/1989', ssn: 'XXX-XX-2264',
        address: '27 Sycamore Lane, Riverton, GA 30306',
        emergency: { name: 'Gloria Wells', phone: '(555) 010-5842', relationship: 'Mother' },
        employment: { status: 'Employed', employer: 'Riverton Medical Billing', title: 'Billing Specialist' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '08/22/2026', sol: '08/22/2028', target: '$ 90,000.00',
    critical: 'Mother of two minor clients on this crash: Jayden (9, MC-59) and Lily (6, MC-60). Tanya is their parent and natural guardian: she speaks for them. Any settlement for a child needs court approval.',
    narrative: 'Client was driving her 2018 Honda Odyssey west on Hwy 20 with her children Jayden (9) and Lily (6) in the back seats when an eastbound pickup driven by Russell Gant crossed the center line and struck the van head-on at an angle. Client had a broken wrist; both children were taken to the children\'s hospital.',
    injury: { primary: 'Fractured left wrist (distal radius)', parts: 'Left wrist, neck', type: 'Fracture', surgery: 'Completed', details: 'ORIF of the left distal radius 08/25/2026.' },
    police: { agency: 'Riverton County Sheriff', number: 'RCS-26-009812', officer: 'Deputy Mark Ellis #77', narrative: 'Unit 2 (Gant, pickup) crossed the center line and struck Unit 1 (Wells, minivan). Unit 2 driver cited for failure to maintain lane; suspected distracted driving (phone).' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-58400319', group: 'RMB-2200' },
    bi: [{ holder: 'Russell Gant', carrier: 'Southern Mutual Auto', policy: 'SMA-AU-2209871', claim: 'SMA-26-55102', adjuster: 'Lorraine Pike', contact: '(555) 010-7980 · lpike@sma.example.com', liability: 'Yes', limits: '$50,000 per person / $100,000 per accident' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-26-5840', amount: '$ 11,620.00', status: 'Unconfirmed' }],
    facilities: [
        { name: 'Riverton General Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3120', email: 'records@rivgen.example.com', dates: '08/22/2026 – 08/22/2026', status: 'Discharged', charges: '$ 6,980.00' },
        { name: 'Riverton Orthopedic Associates', specialty: 'Ortho', phone: '(555) 010-3300', email: 'records@rivertonortho.example.com', dates: '08/25/2026 – present', status: 'Treating', charges: '$ 14,200.00' }
    ],
    chrono: [
        { dos: ['08/22/2026'], facility: 'Riverton General Hospital', next: '', notes: 'ER: displaced distal radius fracture; splinted.' },
        { dos: ['08/25/2026', '09/22/2026'], facility: 'Riverton Orthopedic Associates', next: '10/20/2026', notes: 'ORIF 08/25; healing; hand therapy.' }
    ],
    treatmentNotes: 'Post-op; hand therapy.',
    pd: null, lit: null,
    finance: [],
    docs: [{ cat: 'Police Report', summary: 'RCS-26-009812: Gant cited, failure to maintain lane.' }],
    notes: [{ date: '08/26/2026', staff: 'Lead Attorney', text: 'Three clients, one $100,000 per-accident limit: the policy may not cover everyone. Look for UM on Tanya\'s policy.' }],
    tasks: [{ date: '09/01/2026', staff: 'Case Manager', text: 'Get Tanya\'s auto declarations page (UM limits) and the at-fault policy limits in writing.' }],
    reception: {
        verify: 'Tanya Wells · DOB 12/08/1989 · 27 Sycamore Lane or SSN last 4 (2264).',
        calls: [{ from: 'Tanya Wells (client, and the children\'s mother)', ask: '"How are Jayden\'s and Lily\'s cases going? And mine?"', handle: 'Verify Tanya. She is the parent and natural guardian of both minors, so she may hear their status too (MC-59, MC-60). No values; offer a callback from Tom Alvarez (ext 312).' }]
    }
},
{
    id: 'MC-59', caseNumber: 'LSH-2026-MVA-902639', level: 'Advanced', programs: ['reception', 'intake', 'cm', 'md'],
    connected: { group: 'Wells family · Hwy 20 · 08/22/2026', role: 'Minor child (9)' },
    summary: 'Nine-year-old rear passenger in his mother\'s minivan, hit head-on on Hwy 20; his mother and sister are clients on their own files.',
    client: { name: 'Jayden Wells', phone: '(555) 010-5840', email: 'tanya.wells@example.com', dob: '03/05/2017', ssn: 'XXX-XX-7105',
        address: '27 Sycamore Lane, Riverton, GA 30306',
        emergency: { name: 'Tanya Wells', phone: '(555) 010-5840', relationship: 'Mother and natural guardian (also a client: MC-58)' },
        employment: { status: 'Student', employer: 'Riverton Elementary', title: '4th grade' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '08/22/2026', sol: '03/05/2037', target: '$ 40,000.00',
    critical: 'MINOR (9). Speak only with his mother Tanya Wells (MC-58), his natural guardian; never with Jayden alone. Settlement needs court approval. SOL tolled until 18 (03/05/2035, then 2 years).',
    narrative: 'Client, age 9, was a belted rear passenger in his mother\'s minivan when a pickup crossed the center line on Hwy 20. Seat-belt bruising and a fractured collarbone.',
    injury: { primary: 'Fractured left clavicle; seat-belt abrasions', parts: 'Left collarbone, abdomen', type: 'Fracture', surgery: 'No', details: 'Treated in a sling; pediatric orthopedics follow-up.' },
    police: { agency: 'Riverton County Sheriff', number: 'RCS-26-009812', officer: 'Deputy Mark Ellis #77', narrative: 'Same report as MC-58. Rear passenger (minor) transported to the children\'s hospital.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-58400319-02', group: 'RMB-2200' },
    bi: [{ holder: 'Russell Gant', carrier: 'Southern Mutual Auto', policy: 'SMA-AU-2209871', claim: 'SMA-26-55103', adjuster: 'Lorraine Pike', contact: '(555) 010-7980 · lpike@sma.example.com', liability: 'Yes', limits: '$50,000 per person / $100,000 per accident' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-26-5841', amount: '$ 4,480.00', status: 'Unconfirmed' }],
    facilities: [{ name: 'Riverton Children\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3140', email: 'him@rivkids.example.com', dates: '08/22/2026 – 08/22/2026', status: 'Discharged', charges: '$ 4,480.00' }],
    chrono: [{ dos: ['08/22/2026'], facility: 'Riverton Children\'s Hospital', next: '09/12/2026', notes: 'Clavicle fracture, sling; pediatric ortho in 3 weeks.' }],
    treatmentNotes: 'Healing; pediatric ortho follow-up.',
    pd: null, lit: null,
    finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer signed by Tanya Wells as parent and natural guardian.' }],
    notes: [{ date: '08/26/2026', staff: 'Lead Attorney', text: 'Minor: all contact through his mother Tanya (MC-58). Court approval of any settlement (minor settlement petition).' }],
    tasks: [{ date: '09/12/2026', staff: 'Case Manager', text: 'Records from Riverton Children\'s Hospital (request signed by Tanya as guardian).' }],
    reception: {
        verify: 'Jayden Wells (minor) · DOB 03/05/2017 · verify the caller as his mother Tanya Wells (DOB 12/08/1989) · 27 Sycamore Lane.',
        calls: [{ from: '"Jayden\'s grandmother, Gloria Wells"', ask: '"I\'m picking Jayden up from school; how is his case going?"', handle: 'She isn\'t his guardian and isn\'t authorized: share nothing. Take a message for Tanya Wells\'s case manager, Tom Alvarez.' }]
    }
},
{
    id: 'MC-60', caseNumber: 'LSH-2026-MVA-902650', level: 'Advanced', programs: ['reception', 'intake', 'cm', 'md'],
    connected: { group: 'Wells family · Hwy 20 · 08/22/2026', role: 'Minor child (6)' },
    summary: 'Six-year-old in a booster seat in her mother\'s minivan, hit head-on on Hwy 20; her mother and brother are clients on their own files.',
    client: { name: 'Lily Wells', phone: '(555) 010-5840', email: 'tanya.wells@example.com', dob: '11/12/2019', ssn: 'XXX-XX-9036',
        address: '27 Sycamore Lane, Riverton, GA 30306',
        emergency: { name: 'Tanya Wells', phone: '(555) 010-5840', relationship: 'Mother and natural guardian (also a client: MC-58)' },
        employment: { status: 'Student', employer: 'Riverton Elementary', title: '1st grade' } },
    caseType: 'MVA', phase: 'Treating', attorney: 'Atty. Marcus Reyes', caseManager: 'Tom Alvarez',
    dateOfLoss: '08/22/2026', sol: '11/12/2039', target: '$ 20,000.00',
    critical: 'MINOR (6). Speak only with her mother Tanya Wells (MC-58), her natural guardian. Settlement needs court approval. SOL tolled until 18 (11/12/2037, then 2 years).',
    narrative: 'Client, age 6, was in a booster seat behind the driver when a pickup crossed the center line on Hwy 20. Facial cut from broken glass; nightmares since.',
    injury: { primary: 'Facial laceration (left cheek); anxiety after the crash', parts: 'Face', type: 'Laceration / bite / scarring', surgery: 'No', details: '6 sutures; child counseling for sleep problems.' },
    police: { agency: 'Riverton County Sheriff', number: 'RCS-26-009812', officer: 'Deputy Mark Ellis #77', narrative: 'Same report as MC-58. Rear passenger (minor, booster seat) transported to the children\'s hospital.' },
    health: { carrier: 'Peach State Health Plan', memberId: 'PSH-58400319-03', group: 'RMB-2200' },
    bi: [{ holder: 'Russell Gant', carrier: 'Southern Mutual Auto', policy: 'SMA-AU-2209871', claim: 'SMA-26-55104', adjuster: 'Lorraine Pike', contact: '(555) 010-7980 · lpike@sma.example.com', liability: 'Yes', limits: '$50,000 per person / $100,000 per accident' }],
    pipum: [],
    liens: [{ type: 'HI Subro', entity: 'Peach State Health Plan', file: 'PSH-SUB-26-5842', amount: '$ 1,890.00', status: 'Unconfirmed' }],
    facilities: [
        { name: 'Riverton Children\'s Hospital', specialty: 'Emergency Hospital', phone: '(555) 010-3140', email: 'him@rivkids.example.com', dates: '08/22/2026 – 08/22/2026', status: 'Discharged', charges: '$ 1,890.00' },
        { name: 'Harmony Counseling', specialty: 'Other', specialtyOther: 'Counseling', phone: '(555) 010-3250', email: 'intake@harmony.example.com', dates: '09/08/2026 – present', status: 'Treating', charges: '$ 720.00' }
    ],
    chrono: [{ dos: ['08/22/2026'], facility: 'Riverton Children\'s Hospital', next: '', notes: '6 sutures left cheek.' }, { dos: ['09/08/2026', '10/06/2026'], facility: 'Harmony Counseling', next: '10/20/2026', notes: 'Play therapy for sleep problems after the crash.' }],
    treatmentNotes: 'In child counseling.',
    pd: null, lit: null,
    finance: [],
    docs: [{ cat: 'Case Files', summary: 'Retainer signed by Tanya Wells as parent and natural guardian.' }],
    notes: [{ date: '08/26/2026', staff: 'Lead Attorney', text: 'Minor: all contact through her mother Tanya (MC-58). Scar evaluation once healed.' }],
    tasks: [{ date: '11/01/2026', staff: 'Case Manager', text: 'Ask Tanya for photos of the scar as it heals (monthly).' }],
    reception: {
        verify: 'Lily Wells (minor) · DOB 11/12/2019 · verify the caller as her mother Tanya Wells (DOB 12/08/1989) · 27 Sycamore Lane.',
        calls: [{ from: 'Lorraine Pike, Southern Mutual Auto', ask: '"I\'d like to talk to the parents about the little girl\'s claim directly."', handle: 'The family is represented: the adjuster speaks with the firm, not the client. Take her claim number (SMA-26-55104) and number for Tom Alvarez.' }]
    }
},

/* ---------------------------------------------------------
   🧾 Closing Specialist files (MC-61 … MC-76): settled cases in Disbursement, one per Closing Specialist
   trainee (the CS course assigns each trainee one, and its Lien Desk plays the same case with its documents).
   The facts here are the CS course's (closingspecialisttraining js/ln-desk-cases.js): change both together.
   The Liens tab and the Doc Hub show what is ON FILE (out-of-date bills and payoffs included), so the trainee
   has something to verify and correct. `key` is what should be fixed: trainers only (🔒 Trainer key).
   A Doc Hub row with a planted billing error carries its document's itemized `lines` (and `payments`): the bill or
   lien itemization as it is on file, the erroneous lines included (the CS course's onFile.extraLines / onFile.extra).
   They total the balance the summary shows; library-docs.js draws them and .github/scripts/library-docs.cjs checks them.
   --------------------------------------------------------- */
{
    "id": "MC-61",
    "caseNumber": "LSH-2026-MVA-902661",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Motor vehicle accident in Fort Myers, FL.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Motor vehicle accident in Fort Myers, FL. His wife, Mary Ashworth, has a loss of consortium claim. Not settled yet: the claim is in settlement negotiations (BI claim, Gulfline Casualty Company). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "client": {
                "emergency": {
                    "name": "Mary Ashworth",
                    "phone": "(239) 555-0144",
                    "relationship": "Spouse (loss of consortium claim)"
                }
            },
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Sunshine Health Plan — Recovery",
                    "file": "SUNSHINE-902661",
                    "amount": "$ 312.00",
                    "status": "Unconfirmed",
                    "notes": "Sunshine Health Plan paid $312.00 to Palmetto Urgent Care for care related to the 07/01/2025 accident and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Harbor Pre-Settlement Funding",
                    "file": "HARBOR-902661",
                    "amount": "$ 1,240.00",
                    "status": "Unconfirmed",
                    "notes": "Harbor Pre-Settlement Funding advanced $900.00 to Jonah Ashworth on 11/10/2025. The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Invoices",
                    "summary": "PIP payment log, Gulfline Casualty Company (PIP): 9 payments, $ 9,703.73 of the $ 10,000.00 limit."
                },
                {
                    "cat": "Bills",
                    "summary": "Colonnade Post Rehab Center: itemized statement as of 05/08/2026, DOS 07/11/2025 – 11/22/2025. Balance shown: $ 7,844.59."
                },
                {
                    "cat": "Bills",
                    "summary": "Shreeve MRI (S. Viroja, P.A.): itemized statement, DOS 09/08/2025. Balance shown: $ 743.65."
                },
                {
                    "cat": "Bills",
                    "summary": "MediVista, Inc.: itemized statement, DOS 08/04/2025. Balance shown: $ 168.55."
                },
                {
                    "cat": "Bills",
                    "summary": "Palmetto Urgent Care: itemized statement, DOS 07/02/2025. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Sunshine Health Plan — Recovery: lien letter: $ 312.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Harbor Pre-Settlement Funding: payoff letter, good through 03/31/2026: $ 1,240.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Colonnade Post Rehab Center $ 7,844.59 · Shreeve MRI (S. Viroja, P.A.) $ 743.65 · MediVista, Inc. $ 168.55 · Palmetto Urgent Care $ 0.00. Total on file $ 8,756.79. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Filing fees & Summons $ 414.00 · Postage $ 28.48 · File Storage fee $ 250.00. Total $ 692.48."
                }
            ],
            "notes": [
                {
                    "date": "04/13/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "04/13/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 10,000.00: closing and disbursement. Motor vehicle accident in Fort Myers, FL.",
    "client": {
        "name": "Jonah Ashworth",
        "phone": "(239) 555-0144",
        "email": "jonah.ashworth@mail.example",
        "dob": "08/13/1990",
        "ssn": "XXX-XX-0144",
        "address": "4419 Palm Tree Blvd, Cape Coral, FL 33904",
        "emergency": {
            "name": "Mary Ashworth",
            "phone": "(239) 555-0144",
            "relationship": "Spouse (joins the release)"
        }
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "07/01/2025",
    "sol": "07/01/2027",
    "target": "$ 10,000.00",
    "narrative": "Motor vehicle accident in Fort Myers, FL. His wife, Mary Ashworth, joins the release (loss of consortium). Settled for $ 10,000.00 (BI $ 10,000.00, Gulfline Casualty Company). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Neck and back sprain/strain",
        "details": "Neck and back sprain/strain; chiropractic and therapy, MRI."
    },
    "health": {
        "carrier": "Sunshine Health Plan",
        "memberId": "MBR-26902661",
        "group": ""
    },
    "bi": [
        {
            "holder": "Renee Starling",
            "carrier": "Gulfline Casualty Company",
            "policy": "",
            "claim": "8678440420-2",
            "adjuster": "Harold Hines",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Jonah Ashworth",
            "carrier": "Gulfline Casualty Company",
            "policy": "",
            "claim": "",
            "adjuster": "",
            "contact": "",
            "limits": "$ 10,000.00"
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Sunshine Health Plan — Recovery",
            "file": "SUNSHINE-902661",
            "amount": "$ 312.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Sunshine Health Plan paid $312.00 to Palmetto Urgent Care for care related to the 07/01/2025 accident and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Harbor Pre-Settlement Funding",
            "file": "HARBOR-902661",
            "amount": "$ 1,240.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Harbor Pre-Settlement Funding advanced $900.00 to Jonah Ashworth on 11/10/2025. The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Colonnade Post Rehab Center",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@colonnaderehab.example",
            "dates": "07/11/2025 – 11/22/2025",
            "status": "Discharged",
            "charges": "$ 14,130.79"
        },
        {
            "name": "Shreeve MRI (S. Viroja, P.A.)",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@shreevemri.example",
            "dates": "09/08/2025",
            "status": "Discharged",
            "charges": "$ 5,400.00"
        },
        {
            "name": "MediVista, Inc.",
            "specialty": "EMC",
            "phone": "",
            "email": "billing@medivista.example",
            "dates": "08/04/2025",
            "status": "Discharged",
            "charges": "$ 625.00"
        },
        {
            "name": "Palmetto Urgent Care",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@palmettourgentcare.example",
            "dates": "07/02/2025",
            "status": "Discharged",
            "charges": "$ 480.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "04/13/2026",
            "staff": "Case Manager",
            "desc": "Filing fees & Summons",
            "amount": "$ 414.00"
        },
        {
            "date": "04/13/2026",
            "staff": "Case Manager",
            "desc": "Postage",
            "amount": "$ 28.48"
        },
        {
            "date": "04/13/2026",
            "staff": "Case Manager",
            "desc": "File Storage fee",
            "amount": "$ 250.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Gulfline Casualty Company, claim 8678440420-2: $ 10,000.00, dated 04/13/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: one-third (the demo's net sheet: I3/3)."
        },
        {
            "cat": "Invoices",
            "summary": "PIP payment log, Gulfline Casualty Company (PIP): 9 payments, $ 9,703.73 of the $ 10,000.00 limit."
        },
        {
            "cat": "Bills",
            "summary": "Colonnade Post Rehab Center: itemized statement as of 05/08/2026, DOS 07/11/2025 – 11/22/2025. Balance shown: $ 7,844.59."
        },
        {
            "cat": "Bills",
            "summary": "Shreeve MRI (S. Viroja, P.A.): itemized statement, DOS 09/08/2025. Balance shown: $ 743.65."
        },
        {
            "cat": "Bills",
            "summary": "MediVista, Inc.: itemized statement, DOS 08/04/2025. Balance shown: $ 168.55."
        },
        {
            "cat": "Bills",
            "summary": "Palmetto Urgent Care: itemized statement, DOS 07/02/2025. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Sunshine Health Plan — Recovery: lien letter: $ 312.00."
        },
        {
            "cat": "Invoices",
            "summary": "Harbor Pre-Settlement Funding: payoff letter, good through 03/31/2026: $ 1,240.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Filing fees & Summons $ 414.00 · Postage $ 28.48 · File Storage fee $ 250.00. Total $ 692.48."
        }
    ],
    "notes": [
        {
            "date": "04/13/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 10,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "04/13/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Colonnade's ledger posts $6,286.20 in payments, but the PIP log shows $6,272.66 paid to it: square the bill with the PIP log (balance $7,858.13), as the demo does. Its updated bill confirms it.",
        "Shreeve MRI: $5,400.00 – PIP $2,974.62 – adjustment $1,681.73 = $743.65 (reduced to $250.00). MediVista: $168.55, waived to $0.00.",
        "Mary Ashworth joins the release: the closing statement is paid to JONAH ASHWORTH & MARY ASHWORTH (as husband and wife), and both sign it.",
        "Sunshine Health paid Palmetto's visit ($312.00): Palmetto has nothing owed; the plan's lien takes its pro-rata share of the fee and costs off: ($3,333.33 + $692.48) ÷ $10,000.00 = 40.26%, so $186.39.",
        "Harbor's payoff on file expired 03/31/2026: updated payoff $1,315.00."
    ],
    "reception": {
        "verify": "Jonah Ashworth · DOB 08/13/1990 · 4419 Palm Tree Blvd or SSN last 4 (0144). Mary Ashworth joins the release.",
        "calls": [
            {
                "from": "Jonah Ashworth (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Harbor Pre-Settlement Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-62",
    "caseNumber": "LSH-2026-MVA-902672",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Motor vehicle accident; UM bodily injury claim under the family's auto policy (named insured Marie Doe).",
            "phase": "UM or UIM Settlement Negotiations",
            "narrative": "Motor vehicle accident; UM bodily injury claim under the family's auto policy (named insured Marie Doe). A suit has been filed. Not settled yet: the claim is in settlement negotiations (UM claim, Marquis Indemnity Company of America). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Floridian Health Plans — Subrogation",
                    "file": "FLORIDIAN-902672",
                    "amount": "$ 245.00",
                    "status": "Unconfirmed",
                    "notes": "Floridian Health Plans paid $245.00 to Conway Walk-In Clinic for care related to the 01/23/2026 accident and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Keel Pre-Settlement Funding",
                    "file": "KEEL-902672",
                    "amount": "$ 860.00",
                    "status": "Unconfirmed",
                    "notes": "Keel Pre-Settlement Funding advanced $600.00 to Jane Doe on 03/15/2026. The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Invoices",
                    "summary": "PIP payment log, Marquis Indemnity Company of America (PIP): 12 payments, $ 9,266.08 of the $ 10,000.00 limit."
                },
                {
                    "cat": "Bills",
                    "summary": "Brightcare Rehab & Wellness, Inc.: itemized statement as of 08/23/2026, DOS 01/23/2026 – 08/09/2026. Balance shown: $ 8,962.91."
                },
                {
                    "cat": "Bills",
                    "summary": "HighView Mobile MRI: itemized statement as of 05/10/2026, DOS 02/12/2026. Balance shown: $ 2,192.16."
                },
                {
                    "cat": "Bills",
                    "summary": "Good Hope Health, Inc.: itemized statement, DOS 03/22/2026. Balance shown: $ 66.65."
                },
                {
                    "cat": "Bills",
                    "summary": "Conway Walk-In Clinic: itemized statement, DOS 01/24/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Floridian Health Plans — Subrogation: lien letter: $ 245.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Keel Pre-Settlement Funding: payoff letter, good through 06/30/2026: $ 860.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Brightcare Rehab & Wellness, Inc. $ 8,962.91 · HighView Mobile MRI $ 2,192.16 · Good Hope Health, Inc. $ 66.65 · Conway Walk-In Clinic $ 0.00. Total on file $ 11,221.72. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Process Server $ 135.55 · Medical records/bills req. $ 69.64 · File Storage fee $ 250.00. Total $ 455.19."
                }
            ],
            "notes": [
                {
                    "date": "07/25/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "07/25/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 10,000.00: closing and disbursement. Motor vehicle accident; UM bodily injury claim under the family's auto policy (named insured Marie Doe).",
    "client": {
        "name": "Jane Doe",
        "phone": "(407) 555-0162",
        "email": "jane.doe@mail.example",
        "dob": "04/19/1990",
        "ssn": "XXX-XX-0162",
        "address": "1180 Lake Underhill Rd, Orlando, FL 32803"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "01/23/2026",
    "sol": "01/23/2028",
    "target": "$ 10,000.00",
    "narrative": "Motor vehicle accident; UM bodily injury claim under the family's auto policy (named insured Marie Doe). A suit was filed before it settled. Settled for $ 10,000.00 (UM $ 10,000.00, Marquis Indemnity Company of America). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Neck and back injuries",
        "details": "Neck and back injuries; chiropractic and rehab, MRI."
    },
    "health": {
        "carrier": "Floridian Health Plans",
        "memberId": "MBR-26902672",
        "group": ""
    },
    "bi": [],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "Marie Doe (named insured)",
            "carrier": "Marquis Indemnity Company of America",
            "policy": "",
            "claim": "FLPA-00096397",
            "adjuster": "Cynthia Rowe",
            "contact": "",
            "limits": ""
        },
        {
            "type": "PIP",
            "holder": "Jane Doe",
            "carrier": "Marquis Indemnity Company of America",
            "policy": "",
            "claim": "",
            "adjuster": "",
            "contact": "",
            "limits": "$ 10,000.00"
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Floridian Health Plans — Subrogation",
            "file": "FLORIDIAN-902672",
            "amount": "$ 245.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Floridian Health Plans paid $245.00 to Conway Walk-In Clinic for care related to the 01/23/2026 accident and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Keel Pre-Settlement Funding",
            "file": "KEEL-902672",
            "amount": "$ 860.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Keel Pre-Settlement Funding advanced $600.00 to Jane Doe on 03/15/2026. The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Brightcare Rehab & Wellness, Inc.",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@brightcarerehab.example",
            "dates": "01/23/2026 – 08/09/2026",
            "status": "Discharged",
            "charges": "$ 15,821.57"
        },
        {
            "name": "HighView Mobile MRI",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@highviewmri.example",
            "dates": "02/12/2026",
            "status": "Discharged",
            "charges": "$ 3,850.00"
        },
        {
            "name": "Good Hope Health, Inc.",
            "specialty": "EMC",
            "phone": "",
            "email": "billing@goodhopehealth.example",
            "dates": "03/22/2026",
            "status": "Discharged",
            "charges": "$ 450.00"
        },
        {
            "name": "Conway Walk-In Clinic",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@conwaywalkin.example",
            "dates": "01/24/2026",
            "status": "Discharged",
            "charges": "$ 390.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "07/25/2026",
            "staff": "Case Manager",
            "desc": "Process Server",
            "amount": "$ 135.55"
        },
        {
            "date": "07/25/2026",
            "staff": "Case Manager",
            "desc": "Medical records/bills req.",
            "amount": "$ 69.64"
        },
        {
            "date": "07/25/2026",
            "staff": "Case Manager",
            "desc": "File Storage fee",
            "amount": "$ 250.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Marquis Indemnity Company of America, claim FLPA-00096397: $ 10,000.00, dated 07/25/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 40%. A lawsuit was filed (the process server is on the ledger): the retainer's 40% tier (the activity's net sheet: 0.4)."
        },
        {
            "cat": "Invoices",
            "summary": "PIP payment log, Marquis Indemnity Company of America (PIP): 12 payments, $ 9,266.08 of the $ 10,000.00 limit."
        },
        {
            "cat": "Bills",
            "summary": "Brightcare Rehab & Wellness, Inc.: itemized statement as of 08/23/2026, DOS 01/23/2026 – 08/09/2026. Balance shown: $ 8,962.91."
        },
        {
            "cat": "Bills",
            "summary": "HighView Mobile MRI: itemized statement as of 05/10/2026, DOS 02/12/2026. Balance shown: $ 2,192.16."
        },
        {
            "cat": "Bills",
            "summary": "Good Hope Health, Inc.: itemized statement, DOS 03/22/2026. Balance shown: $ 66.65."
        },
        {
            "cat": "Bills",
            "summary": "Conway Walk-In Clinic: itemized statement, DOS 01/24/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Floridian Health Plans — Subrogation: lien letter: $ 245.00."
        },
        {
            "cat": "Invoices",
            "summary": "Keel Pre-Settlement Funding: payoff letter, good through 06/30/2026: $ 860.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Process Server $ 135.55 · Medical records/bills req. $ 69.64 · File Storage fee $ 250.00. Total $ 455.19."
        }
    ],
    "notes": [
        {
            "date": "07/25/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 10,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "07/25/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Brightcare's ledger posts $6,858.66 of PIP payments; the PIP log shows $7,167.73 paid to it (ten payments). Total charges $15,821.57 – $7,167.73 = $8,653.84 owed (reduced to $500.00).",
        "HighView MRI's statement shows a $1,657.84 insurance payment; the PIP log shows $1,831.74. Balance $2,018.26, not $2,192.16 (reduced to $900.00).",
        "Good Hope: $450.00 – PIP $266.61 – provider discount $116.74 = $66.65, waived to $0.00.",
        "The fee is 40% (suit filed). PIP paid $9,266.08 in all against the $10,000.00 limit, after the $500.00 deductible.",
        "Floridian's lien takes its pro-rata share of the 40% fee charged and the costs: ($4,000.00 + $455.19) ÷ $10,000.00 = 44.55% off, $135.85. Keel's payoff on file expired 06/30/2026: updated payoff $925.00."
    ],
    "reception": {
        "verify": "Jane Doe · DOB 04/19/1990 · 1180 Lake Underhill Rd or SSN last 4 (0162).",
        "calls": [
            {
                "from": "Jane Doe (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Keel Pre-Settlement Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-63",
    "caseNumber": "LSH-2026-MVA-902683",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Motor vehicle accident.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Motor vehicle accident. A BI claim against the at-fault driver's policy, and a UM/UIM claim in suit. Not settled yet: the claim is in settlement negotiations (BI claim, Paramount American Insurance Company; UM claim, Paramount American Insurance Company). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Seminole Health Partners",
                    "file": "SEMINOLE-902683",
                    "amount": "$ 338.00",
                    "status": "Unconfirmed",
                    "notes": "Seminole Health Partners paid $338.00 to Lehigh Walk-In Clinic for care related to the 05/10/2025 accident and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Sable Point Legal Funding",
                    "file": "SABLE-902683",
                    "amount": "$ 2,410.00",
                    "status": "Unconfirmed",
                    "notes": "Sable Point Legal Funding advanced $1,800.00 to James Doe on 12/01/2025. The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: a flat one-third, suit or no suit."
                },
                {
                    "cat": "Invoices",
                    "summary": "PIP payment log, Paramount American Insurance Company (PIP): 8 payments, $ 10,000.00 of the $ 10,000.00 limit."
                },
                {
                    "cat": "Bills",
                    "summary": "Triad Lakes Medical Center: itemized statement as of 10/20/2025, DOS 05/24/2025 – 10/19/2025. Balance shown: $ 9,061.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Spinewell Orthopedic Specialists: itemized statement as of 09/22/2025, DOS 08/15/2025. Balance shown: $ 750.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Allied Portable Diagnostic Imaging: itemized statement as of 08/03/2025, DOS 08/03/2025. Balance shown: $ 3,550.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Pagewood Chiropractic, P.A.: itemized statement, DOS 05/23/2025. Balance shown: $ 536.42."
                },
                {
                    "cat": "Bills",
                    "summary": "Lehigh Walk-In Clinic: itemized statement, DOS 05/11/2025. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Seminole Health Partners: lien letter: $ 338.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Sable Point Legal Funding: payoff letter, good through 06/30/2026: $ 2,410.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Triad Lakes Medical Center $ 9,061.00 · Spinewell Orthopedic Specialists $ 750.00 · Allied Portable Diagnostic Imaging $ 3,550.00 · Pagewood Chiropractic, P.A. $ 536.42 · Lehigh Walk-In Clinic $ 0.00. Total on file $ 13,897.42. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Filing fees & Summons $ 402.00 · Process Server $ 85.00 · Postage $ 31.62 · File Storage fee $ 250.00. Total $ 768.62."
                }
            ],
            "notes": [
                {
                    "date": "03/21/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "03/21/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 35,000.00: closing and disbursement. Motor vehicle accident.",
    "client": {
        "name": "James Doe",
        "phone": "(239) 555-0117",
        "email": "james.doe@mail.example",
        "dob": "02/11/1979",
        "ssn": "XXX-XX-0117",
        "address": "516 Williams Ave, Lehigh Acres, FL 33972"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "05/10/2025",
    "sol": "05/10/2027",
    "target": "$ 35,000.00",
    "narrative": "Motor vehicle accident. BI settled at the at-fault driver's limits; the UM/UIM claim settled after suit was filed, with a dismissal with prejudice. Settled for $ 35,000.00 (BI $ 10,000.00, Paramount American Insurance Company; UM $ 25,000.00, Paramount American Insurance Company). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Cervical and lumbar disc displacement",
        "details": "Cervical and lumbar disc displacement, facet syndrome; therapy, orthopedics, MRI, chiropractic."
    },
    "health": {
        "carrier": "Seminole Health Partners",
        "memberId": "MBR-26902683",
        "group": ""
    },
    "bi": [
        {
            "holder": "Derek Hale",
            "carrier": "Paramount American Insurance Company",
            "policy": "",
            "claim": "226286023",
            "adjuster": "Paula Grant",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "James Doe (own UM/UIM policy)",
            "carrier": "Paramount American Insurance Company",
            "policy": "",
            "claim": "22-2993042",
            "adjuster": "Natalie Price",
            "contact": "",
            "limits": ""
        },
        {
            "type": "PIP",
            "holder": "James Doe",
            "carrier": "Paramount American Insurance Company",
            "policy": "",
            "claim": "",
            "adjuster": "",
            "contact": "",
            "limits": "$ 10,000.00"
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Seminole Health Partners",
            "file": "SEMINOLE-902683",
            "amount": "$ 338.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Seminole Health Partners paid $338.00 to Lehigh Walk-In Clinic for care related to the 05/10/2025 accident and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Sable Point Legal Funding",
            "file": "SABLE-902683",
            "amount": "$ 2,410.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Sable Point Legal Funding advanced $1,800.00 to James Doe on 12/01/2025. The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Triad Lakes Medical Center",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@triadlakesmed.example",
            "dates": "05/24/2025 – 10/19/2025",
            "status": "Discharged",
            "charges": "$ 15,414.94"
        },
        {
            "name": "Spinewell Orthopedic Specialists",
            "specialty": "Ortho",
            "phone": "",
            "email": "billing@spinewellortho.example",
            "dates": "08/15/2025",
            "status": "Discharged",
            "charges": "$ 750.00"
        },
        {
            "name": "Allied Portable Diagnostic Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@alliedportable.example",
            "dates": "08/03/2025",
            "status": "Discharged",
            "charges": "$ 3,550.00"
        },
        {
            "name": "Pagewood Chiropractic, P.A.",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@pagewoodchiro.example",
            "dates": "05/23/2025",
            "status": "Discharged",
            "charges": "$ 536.42"
        },
        {
            "name": "Lehigh Walk-In Clinic",
            "specialty": "Other",
            "phone": "",
            "email": "billing@lehighwalkin.example",
            "dates": "05/11/2025",
            "status": "Discharged",
            "charges": "$ 520.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "03/21/2026",
            "staff": "Case Manager",
            "desc": "Filing fees & Summons",
            "amount": "$ 402.00"
        },
        {
            "date": "03/21/2026",
            "staff": "Case Manager",
            "desc": "Process Server",
            "amount": "$ 85.00"
        },
        {
            "date": "03/21/2026",
            "staff": "Case Manager",
            "desc": "Postage",
            "amount": "$ 31.62"
        },
        {
            "date": "03/21/2026",
            "staff": "Case Manager",
            "desc": "File Storage fee",
            "amount": "$ 250.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Paramount American Insurance Company, claim 226286023: $ 10,000.00, dated 03/21/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Paramount American Insurance Company, claim 22-2993042: $ 25,000.00, dated 07/18/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. This retainer is a flat one-third, suit or no suit (the activity's net sheet: 0.3333)."
        },
        {
            "cat": "Invoices",
            "summary": "PIP payment log, Paramount American Insurance Company (PIP): 8 payments, $ 10,000.00 of the $ 10,000.00 limit."
        },
        {
            "cat": "Bills",
            "summary": "Triad Lakes Medical Center: itemized statement as of 10/20/2025, DOS 05/24/2025 – 10/19/2025. Balance shown: $ 9,061.00."
        },
        {
            "cat": "Bills",
            "summary": "Spinewell Orthopedic Specialists: itemized statement as of 09/22/2025, DOS 08/15/2025. Balance shown: $ 750.00."
        },
        {
            "cat": "Bills",
            "summary": "Allied Portable Diagnostic Imaging: itemized statement as of 08/03/2025, DOS 08/03/2025. Balance shown: $ 3,550.00."
        },
        {
            "cat": "Bills",
            "summary": "Pagewood Chiropractic, P.A.: itemized statement, DOS 05/23/2025. Balance shown: $ 536.42."
        },
        {
            "cat": "Bills",
            "summary": "Lehigh Walk-In Clinic: itemized statement, DOS 05/11/2025. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Seminole Health Partners: lien letter: $ 338.00."
        },
        {
            "cat": "Invoices",
            "summary": "Sable Point Legal Funding: payoff letter, good through 06/30/2026: $ 2,410.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Filing fees & Summons $ 402.00 · Process Server $ 85.00 · Postage $ 31.62 · File Storage fee $ 250.00. Total $ 768.62."
        }
    ],
    "notes": [
        {
            "date": "07/18/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 35,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "07/18/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Two settlements from one carrier, two releases: BI $10,000.00 and UM/UIM $25,000.00 = $35,000.00 gross.",
        "PIP is exhausted ($10,000.00, $1,000.00 deductible): Pagewood's whole $536.42 went to the deductible, so it's owed in full.",
        "Spinewell's statement shows $750.00 due with no payment; the PIP log shows $190.35 paid: $559.65. Allied's ledger shows $3,550.00 with no payment; PIP paid $1,937.06: $1,612.94.",
        "Triad Lakes' ledger posts $6,353.94; the PIP log shows $7,872.59 paid (its last payment used up the $10,000.00 PIP limit): $7,542.35 owed, not $9,061.00.",
        "Sable Point's payoff on file expired 06/30/2026: updated payoff $2,560.00."
    ],
    "reception": {
        "verify": "James Doe · DOB 02/11/1979 · 516 Williams Ave or SSN last 4 (0117).",
        "calls": [
            {
                "from": "James Doe (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Sable Point Legal Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-64",
    "caseNumber": "LSH-2026-MVA-902694",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Rear-end collision at a red light.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Rear-end collision at a red light. Low property damage ($1,200). Not settled yet: the claim is in settlement negotiations (BI claim, Aggressive Casualty Insurance Co.). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Blue Horizon Health Plan — Subrogation & Recovery",
                    "file": "BLUEHORIZON-902694",
                    "amount": "$ 960.00",
                    "status": "Unconfirmed",
                    "notes": "Blue Horizon Health Plan paid $960.00 toward medical care related to the 03/10/2026 accident (Northside Physical Therapy, 07/06/2026 – 08/14/2026) and asserts its right of reimbursement from any recovery under the member's plan."
                },
                {
                    "type": "Funding",
                    "entity": "Summit Legal Funding, LLC",
                    "file": "SUMMIT-902694",
                    "amount": "$ 2,145.00",
                    "status": "Unconfirmed",
                    "notes": "Summit Legal Funding advanced $1,500.00 to Sarah Miller on 05/20/2026 against the recovery in this matter. The payoff grows monthly under the funding agreement; a payoff figure is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Align Chiropractic & Wellness (LOP)",
                    "file": "ALIGN-LOP",
                    "amount": "$ 4,320.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Clearview Imaging Center (LOP)",
                    "file": "CLEARVIEW-LOP",
                    "amount": "$ 1,850.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Invoices",
                    "summary": "PIP payment log, State Shield Insurance (first party): 1 payments, $ 2,500.00 of the $ 2,500.00 limit."
                },
                {
                    "cat": "Bills",
                    "summary": "Mercy General Hospital — Emergency Dept.: itemized statement as of 04/12/2026, DOS 03/10/2026. Balance shown: $ 4,850.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Align Chiropractic & Wellness: itemized statement, DOS 03/14/2026 – 06/26/2026. Balance shown: $ 4,320.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Clearview Imaging Center: itemized statement, DOS 04/22/2026. Balance shown: $ 1,850.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Northside Physical Therapy: itemized statement, DOS 07/06/2026 – 08/14/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Blue Horizon Health Plan — Subrogation & Recovery: lien letter: $ 960.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Summit Legal Funding, LLC: payoff letter, good through 09/30/2026: $ 2,145.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Mercy General Hospital — Emergency Dept. $ 4,850.00 · Align Chiropractic & Wellness $ 4,320.00 · Clearview Imaging Center $ 1,850.00 · Northside Physical Therapy $ 0.00. Total on file $ 11,020.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 145.50 · Postage & certified mail $ 38.20. Total $ 208.70."
                }
            ],
            "notes": [
                {
                    "date": "09/18/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/18/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 25,000.00: closing and disbursement. Rear-end collision at a red light.",
    "client": {
        "name": "Sarah Miller",
        "phone": "(214) 555-0187",
        "email": "sarah.miller@mail.example",
        "dob": "06/14/1996",
        "ssn": "XXX-XX-0187",
        "address": "2218 Juniper Lane, Dallas, TX 75204"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "03/10/2026",
    "sol": "03/10/2028",
    "target": "$ 25,000.00",
    "narrative": "Rear-end collision at a red light. Low property damage ($1,200). Settled for $ 25,000.00 (BI $ 25,000.00, Aggressive Casualty Insurance Co.). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Whiplash (Grade II)",
        "details": "Whiplash (Grade II), persistent headaches, cervical strain."
    },
    "health": {
        "carrier": "Blue Horizon Health Plan",
        "memberId": "MBR-26902694",
        "group": ""
    },
    "bi": [
        {
            "holder": "Brent Holloway",
            "carrier": "Aggressive Casualty Insurance Co.",
            "policy": "",
            "claim": "AC-26-0457719",
            "adjuster": "Monica Reyes",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Sarah Miller",
            "carrier": "State Shield Insurance (first party)",
            "policy": "",
            "claim": "",
            "adjuster": "",
            "contact": "",
            "limits": "$ 2,500.00"
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Blue Horizon Health Plan — Subrogation & Recovery",
            "file": "BLUEHORIZON-902694",
            "amount": "$ 960.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Blue Horizon Health Plan paid $960.00 toward medical care related to the 03/10/2026 accident (Northside Physical Therapy, 07/06/2026 – 08/14/2026) and asserts its right of reimbursement from any recovery under the member's plan."
        },
        {
            "type": "Funding",
            "entity": "Summit Legal Funding, LLC",
            "file": "SUMMIT-902694",
            "amount": "$ 2,145.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Summit Legal Funding advanced $1,500.00 to Sarah Miller on 05/20/2026 against the recovery in this matter. The payoff grows monthly under the funding agreement; a payoff figure is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Align Chiropractic & Wellness (LOP)",
            "file": "ALIGN-LOP",
            "amount": "$ 4,320.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Clearview Imaging Center (LOP)",
            "file": "CLEARVIEW-LOP",
            "amount": "$ 1,850.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Mercy General Hospital — Emergency Dept.",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@mercygeneral.example",
            "dates": "03/10/2026",
            "status": "Discharged",
            "charges": "$ 4,850.00"
        },
        {
            "name": "Align Chiropractic & Wellness",
            "specialty": "Chiro",
            "phone": "",
            "email": "accounts@alignchiro.example",
            "dates": "03/14/2026 – 06/26/2026",
            "status": "Discharged",
            "charges": "$ 4,320.00"
        },
        {
            "name": "Clearview Imaging Center",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@clearviewimaging.example",
            "dates": "04/22/2026",
            "status": "Discharged",
            "charges": "$ 1,850.00"
        },
        {
            "name": "Northside Physical Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@northsidept.example",
            "dates": "07/06/2026 – 08/14/2026",
            "status": "Discharged",
            "charges": "$ 1,600.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 145.50"
        },
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 38.20"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Aggressive Casualty Insurance Co., claim AC-26-0457719: $ 25,000.00, dated 09/18/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the retainer's pre-suit tier."
        },
        {
            "cat": "Invoices",
            "summary": "PIP payment log, State Shield Insurance (first party): 1 payments, $ 2,500.00 of the $ 2,500.00 limit."
        },
        {
            "cat": "Bills",
            "summary": "Mercy General Hospital — Emergency Dept.: itemized statement as of 04/12/2026, DOS 03/10/2026. Balance shown: $ 4,850.00."
        },
        {
            "cat": "Bills",
            "summary": "Align Chiropractic & Wellness: itemized statement, DOS 03/14/2026 – 06/26/2026. Balance shown: $ 4,320.00."
        },
        {
            "cat": "Bills",
            "summary": "Clearview Imaging Center: itemized statement, DOS 04/22/2026. Balance shown: $ 1,850.00."
        },
        {
            "cat": "Bills",
            "summary": "Northside Physical Therapy: itemized statement, DOS 07/06/2026 – 08/14/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Blue Horizon Health Plan — Subrogation & Recovery: lien letter: $ 960.00."
        },
        {
            "cat": "Invoices",
            "summary": "Summit Legal Funding, LLC: payoff letter, good through 09/30/2026: $ 2,145.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 145.50 · Postage & certified mail $ 38.20. Total $ 208.70."
        }
    ],
    "notes": [
        {
            "date": "09/18/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 25,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/18/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Mercy General's statement on file (as of 04/12/2026) predates State Shield's $2,500.00 PIP payment (05/02/2026, on the PIP log). Request an updated bill: the corrected statement shows a $2,350.00 balance.",
        "PIP is not a lien and not recovery: it appears only as a payment on the ER's ledger row.",
        "Northside PT was paid by Blue Horizon ($960.00) with a $640.00 contractual write-off: its balance is $0.00 and it is not a payee. The $960.00 comes back as Blue Horizon's health subrogation lien.",
        "Blue Horizon is a fully insured plan (not ERISA self-funded), so the procurement-cost reduction applies: $960.00 less ($8,333.33 + $208.70) ÷ $25,000.00 = $631.99.",
        "Summit Legal Funding's payoff on file is good only through 09/30/2026 ($2,145.00). Request an updated payoff: $2,235.00 through the disbursement date. Funding companies don't reduce.",
        "The LOP providers reduce: Mercy General accepts $1,762.50 (25% off its corrected balance), Align $2,880.00, Clearview $1,295.00."
    ],
    "reception": {
        "verify": "Sarah Miller · DOB 06/14/1996 · 2218 Juniper Lane or SSN last 4 (0187).",
        "calls": [
            {
                "from": "Sarah Miller (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Summit Legal Funding, LLC",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-65",
    "caseNumber": "LSH-2026-MVA-902705",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Struck in a crosswalk by a rideshare driver logged into the app without a passenger (period 1).",
            "phase": "BI Settlement Negotiations",
            "narrative": "Struck in a crosswalk by a rideshare driver logged into the app without a passenger (period 1). Not settled yet: the claim is in settlement negotiations (BI claim, Northstar Mutual (rideshare period-1 policy); UM claim, Pacific Crest Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "ERISA Plan",
                    "entity": "Harborline Logistics Employee Health Plan",
                    "file": "HARBORLINE-902705",
                    "amount": "$ 20,560.00",
                    "status": "Unconfirmed",
                    "notes": "The Harborline Logistics Employee Health Plan paid $20,560.00 for injuries related to the 01/05/2026 accident (Parkview Regional $18,400.00; Riverbend Physical Therapy $2,160.00) and asserts its first-priority right of reimbursement under the plan document."
                },
                {
                    "type": "Funding",
                    "entity": "Liberty Bridge Funding",
                    "file": "LIBERTY-902705",
                    "amount": "$ 6,120.00",
                    "status": "Unconfirmed",
                    "notes": "Liberty Bridge Funding advanced $4,000.00 to David Chen on 03/02/2026 against the recovery in this matter. Charges accrue monthly under the funding agreement; a payoff is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Trinity Orthopedic Associates (LOP)",
                    "file": "TRINITY-LOP",
                    "amount": "$ 1,600.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Parkview Regional Medical Center: itemized statement, DOS 01/05/2026 – 01/08/2026. Balance shown: $ 3,800.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Trinity Orthopedic Associates: itemized statement as of 07/02/2026, DOS 01/19/2026 – 06/15/2026. Balance shown: $ 1,600.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Riverbend Physical Therapy: itemized statement, DOS 02/02/2026 – 05/29/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Harborline Logistics Employee Health Plan: lien letter: $ 20,560.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Liberty Bridge Funding: payoff letter, good through 08/31/2026: $ 6,120.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Parkview Regional Medical Center $ 3,800.00 · Trinity Orthopedic Associates $ 1,600.00 · Riverbend Physical Therapy $ 0.00. Total on file $ 5,400.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 312.40 · Orthopedic expert report $ 750.00 · Postage & certified mail $ 41.80. Total $ 1,129.20."
                }
            ],
            "notes": [
                {
                    "date": "08/28/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "08/28/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 80,000.00: closing and disbursement. Struck in a crosswalk by a rideshare driver logged into the app without a passenger (period 1)..",
    "client": {
        "name": "David Chen",
        "phone": "(469) 555-0132",
        "email": "david.chen@mail.example",
        "dob": "08/02/1973",
        "ssn": "XXX-XX-0132",
        "address": "915 Willow Creek Drive, Richardson, TX 75080"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "01/05/2026",
    "sol": "01/05/2028",
    "target": "$ 80,000.00",
    "narrative": "Struck in a crosswalk by a rideshare driver logged into the app without a passenger (period 1). Settled for $ 80,000.00 (BI $ 50,000.00, Northstar Mutual (rideshare period-1 policy); UM $ 30,000.00, Pacific Crest Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Tibial plateau fracture",
        "details": "Tibial plateau fracture; ORIF surgery (plates and screws)."
    },
    "health": {
        "carrier": "Harborline Logistics Employee Health Plan",
        "memberId": "MBR-26902705",
        "group": ""
    },
    "bi": [
        {
            "holder": "Marcus Bell",
            "carrier": "Northstar Mutual (rideshare period-1 policy)",
            "policy": "",
            "claim": "NM-26-118340",
            "adjuster": "Hannah Ostrowski",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "David Chen (own UIM policy)",
            "carrier": "Pacific Crest Insurance",
            "policy": "",
            "claim": "PC-UIM-26-04471",
            "adjuster": "Luis Navarro",
            "contact": "",
            "limits": ""
        }
    ],
    "liens": [
        {
            "type": "ERISA Plan",
            "entity": "Harborline Logistics Employee Health Plan",
            "file": "HARBORLINE-902705",
            "amount": "$ 20,560.00",
            "status": "Confirmed (lien letter received)",
            "notes": "The Harborline Logistics Employee Health Plan paid $20,560.00 for injuries related to the 01/05/2026 accident (Parkview Regional $18,400.00; Riverbend Physical Therapy $2,160.00) and asserts its first-priority right of reimbursement under the plan document."
        },
        {
            "type": "Funding",
            "entity": "Liberty Bridge Funding",
            "file": "LIBERTY-902705",
            "amount": "$ 6,120.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Liberty Bridge Funding advanced $4,000.00 to David Chen on 03/02/2026 against the recovery in this matter. Charges accrue monthly under the funding agreement; a payoff is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Trinity Orthopedic Associates (LOP)",
            "file": "TRINITY-LOP",
            "amount": "$ 1,600.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Parkview Regional Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "patientaccounts@parkviewregional.example",
            "dates": "01/05/2026 – 01/08/2026",
            "status": "Discharged",
            "charges": "$ 51,300.00"
        },
        {
            "name": "Trinity Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "billing@trinityortho.example",
            "dates": "01/19/2026 – 06/15/2026",
            "status": "Discharged",
            "charges": "$ 1,600.00"
        },
        {
            "name": "Riverbend Physical Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@riverbendpt.example",
            "dates": "02/02/2026 – 05/29/2026",
            "status": "Discharged",
            "charges": "$ 4,800.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "08/28/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "08/28/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 312.40"
        },
        {
            "date": "08/28/2026",
            "staff": "Case Manager",
            "desc": "Orthopedic expert report",
            "amount": "$ 750.00"
        },
        {
            "date": "08/28/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 41.80"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Northstar Mutual (rideshare period-1 policy), claim NM-26-118340: $ 50,000.00, dated 08/28/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Pacific Crest Insurance, claim PC-UIM-26-04471: $ 30,000.00, dated 09/24/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Both claims settled before suit: the pre-suit tier on the gross of both."
        },
        {
            "cat": "Bills",
            "summary": "Parkview Regional Medical Center: itemized statement, DOS 01/05/2026 – 01/08/2026. Balance shown: $ 3,800.00."
        },
        {
            "cat": "Bills",
            "summary": "Trinity Orthopedic Associates: itemized statement as of 07/02/2026, DOS 01/19/2026 – 06/15/2026. Balance shown: $ 1,600.00.",
            "lines": [
                { "date": "01/19/2026", "code": "99213", "desc": "Post-op visit", "charge": 250 },
                { "date": "02/16/2026", "code": "99213", "desc": "Post-op visit", "charge": 250 },
                { "date": "02/16/2026", "code": "99213", "desc": "Post-op visit", "charge": 250 },
                { "date": "03/30/2026", "code": "99213", "desc": "Post-op visit", "charge": 250 },
                { "date": "05/11/2026", "code": "99213", "desc": "Post-op visit", "charge": 250 },
                { "date": "06/15/2026", "code": "99214", "desc": "Hardware removal consult", "charge": 350 }
            ]
        },
        {
            "cat": "Bills",
            "summary": "Riverbend Physical Therapy: itemized statement, DOS 02/02/2026 – 05/29/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Harborline Logistics Employee Health Plan: lien letter: $ 20,560.00."
        },
        {
            "cat": "Invoices",
            "summary": "Liberty Bridge Funding: payoff letter, good through 08/31/2026: $ 6,120.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 312.40 · Orthopedic expert report $ 750.00 · Postage & certified mail $ 41.80. Total $ 1,129.20."
        }
    ],
    "notes": [
        {
            "date": "09/24/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 80,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/24/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Two settlements, two releases: Northstar BI $50,000.00 and Pacific Crest UIM $30,000.00. The gross is $80,000.00 and the fee one-third of it.",
        "Trinity's statement on file bills the 02/16/2026 post-op visit twice: the itemization shows five 99213 lines for four visits. Request a corrected bill ($1,350.00).",
        "Harborline is a self-funded ERISA plan whose document overrides the common fund (McCutchen): no pro-rata share. It still approves $18,500.00 on a hardship request.",
        "Riverbend PT has a $0.00 balance (paid by the plan, written off): its $2,160.00 is inside Harborline's lien. Don't count it twice.",
        "Liberty Bridge's payoff on file expired 08/31/2026: the updated payoff is $6,480.00. Funding companies don't reduce."
    ],
    "reception": {
        "verify": "David Chen · DOB 08/02/1973 · 915 Willow Creek Drive or SSN last 4 (0132).",
        "calls": [
            {
                "from": "David Chen (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Liberty Bridge Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-66",
    "caseNumber": "LSH-2026-MVA-902716",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. 5-car chain reaction on a foggy highway; client was Car #3.",
            "phase": "BI Settlement Negotiations",
            "narrative": "5-car chain reaction on a foggy highway; client was Car #3. Car #5 is the primary tortfeasor with minimum limits ($25k). Not settled yet: the claim is in settlement negotiations (BI claim, Coastal Plains Casualty; UM claim, Allied Heartland Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Allcare Health Plans — Recovery Unit",
                    "file": "ALLCARE-902716",
                    "amount": "$ 1,100.00",
                    "status": "Unconfirmed",
                    "notes": "Allcare Health Plans paid $1,100.00 for the 03/19/2026 cervical MRI (Metro Imaging Partners) related to the 02/20/2026 accident and asserts its right of reimbursement."
                },
                {
                    "type": "Child Support",
                    "entity": "OAG Child Support Division (Texas)",
                    "file": "OAG-902716",
                    "amount": "$ 3,850.00",
                    "status": "Unconfirmed",
                    "notes": "A child support lien is filed against Elena Rodriguez's personal injury recovery for $3,850.00 in unpaid child support (Cause No. DF-19-04482). The lien attaches to the client's net proceeds and must be paid before disbursement to the client."
                },
                {
                    "type": "Funding",
                    "entity": "Pinnacle Plaintiff Funding",
                    "file": "PINNACLE-902716",
                    "amount": "$ 3,310.00",
                    "status": "Unconfirmed",
                    "notes": "Pinnacle Plaintiff Funding advanced $2,500.00 to Elena Rodriguez on 04/20/2026. The payoff grows monthly under the funding agreement and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Cedar Valley Chiropractic (LOP)",
                    "file": "CEDARVALLEY-LOP",
                    "amount": "$ 6,120.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Lone Star Spine Institute (LOP)",
                    "file": "LONESTAR-LOP",
                    "amount": "$ 6,500.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Cedar Valley Chiropractic: itemized statement as of 07/30/2026, DOS 02/23/2026 – 07/17/2026. Balance shown: $ 6,120.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Lone Star Spine Institute: itemized statement, DOS 04/08/2026 – 08/03/2026. Balance shown: $ 6,500.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Metro Imaging Partners: itemized statement, DOS 03/19/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Allcare Health Plans — Recovery Unit: lien letter: $ 1,100.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "OAG Child Support Division (Texas): lien letter: $ 3,850.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Pinnacle Plaintiff Funding: payoff letter, good through 08/15/2026: $ 3,310.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Cedar Valley Chiropractic $ 6,120.00 · Lone Star Spine Institute $ 6,500.00 · Metro Imaging Partners $ 0.00. Total on file $ 12,620.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Crash report $ 25.00 · Medical records & billing requests $ 268.00 · MRI films on disc $ 25.00 · Accident reconstruction report $ 1,200.00 · Postage & certified mail $ 52.60. Total $ 1,570.60."
                }
            ],
            "notes": [
                {
                    "date": "08/14/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "08/14/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 70,000.00: closing and disbursement. 5-car chain reaction on a foggy highway; client was Car #3.",
    "client": {
        "name": "Elena Rodriguez",
        "phone": "(972) 555-0164",
        "email": "elena.rodriguez@mail.example",
        "dob": "11/19/1984",
        "ssn": "XXX-XX-0164",
        "address": "4410 Cedar Springs Road, Apt 12, Dallas, TX 75219"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "02/20/2026",
    "sol": "02/20/2028",
    "target": "$ 70,000.00",
    "narrative": "5-car chain reaction on a foggy highway; client was Car #3. Car #5 is the primary tortfeasor with minimum limits ($25k). Settled for $ 70,000.00 (BI $ 25,000.00, Coastal Plains Casualty; UM $ 45,000.00, Allied Heartland Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Herniated discs at C4-C5 and C5-C6",
        "details": "Herniated discs at C4-C5 and C5-C6; spinal fusion recommended."
    },
    "health": {
        "carrier": "Allcare Health Plans",
        "memberId": "MBR-26902716",
        "group": ""
    },
    "bi": [
        {
            "holder": "Grant Weller (Car #5)",
            "carrier": "Coastal Plains Casualty",
            "policy": "",
            "claim": "CPC-26-30982",
            "adjuster": "Renee Takahashi",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "Elena Rodriguez (own UIM policy)",
            "carrier": "Allied Heartland Insurance",
            "policy": "",
            "claim": "AHI-UIM-26-7715",
            "adjuster": "Owen Fairbanks",
            "contact": "",
            "limits": ""
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Allcare Health Plans — Recovery Unit",
            "file": "ALLCARE-902716",
            "amount": "$ 1,100.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Allcare Health Plans paid $1,100.00 for the 03/19/2026 cervical MRI (Metro Imaging Partners) related to the 02/20/2026 accident and asserts its right of reimbursement."
        },
        {
            "type": "Child Support",
            "entity": "OAG Child Support Division (Texas)",
            "file": "OAG-902716",
            "amount": "$ 3,850.00",
            "status": "Confirmed (lien letter received)",
            "notes": "A child support lien is filed against Elena Rodriguez's personal injury recovery for $3,850.00 in unpaid child support (Cause No. DF-19-04482). The lien attaches to the client's net proceeds and must be paid before disbursement to the client."
        },
        {
            "type": "Funding",
            "entity": "Pinnacle Plaintiff Funding",
            "file": "PINNACLE-902716",
            "amount": "$ 3,310.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Pinnacle Plaintiff Funding advanced $2,500.00 to Elena Rodriguez on 04/20/2026. The payoff grows monthly under the funding agreement and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Cedar Valley Chiropractic (LOP)",
            "file": "CEDARVALLEY-LOP",
            "amount": "$ 6,120.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Lone Star Spine Institute (LOP)",
            "file": "LONESTAR-LOP",
            "amount": "$ 6,500.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Cedar Valley Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@cedarvalleychiro.example",
            "dates": "02/23/2026 – 07/17/2026",
            "status": "Discharged",
            "charges": "$ 6,120.00"
        },
        {
            "name": "Lone Star Spine Institute",
            "specialty": "Pain Management",
            "phone": "",
            "email": "accounts@lonestarspine.example",
            "dates": "04/08/2026 – 08/03/2026",
            "status": "Discharged",
            "charges": "$ 6,500.00"
        },
        {
            "name": "Metro Imaging Partners",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@metroimaging.example",
            "dates": "03/19/2026",
            "status": "Discharged",
            "charges": "$ 2,900.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "08/14/2026",
            "staff": "Case Manager",
            "desc": "Crash report",
            "amount": "$ 25.00"
        },
        {
            "date": "08/14/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 268.00"
        },
        {
            "date": "08/14/2026",
            "staff": "Case Manager",
            "desc": "MRI films on disc",
            "amount": "$ 25.00"
        },
        {
            "date": "08/14/2026",
            "staff": "Case Manager",
            "desc": "Accident reconstruction report",
            "amount": "$ 1,200.00"
        },
        {
            "date": "08/14/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 52.60"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Coastal Plains Casualty, claim CPC-26-30982: $ 25,000.00, dated 08/14/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Allied Heartland Insurance, claim AHI-UIM-26-7715: $ 45,000.00, dated 09/30/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Cedar Valley Chiropractic: itemized statement as of 07/30/2026, DOS 02/23/2026 – 07/17/2026. Balance shown: $ 6,120.00.",
            "lines": [
                { "date": "01/06/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "01/13/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "01/20/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "01/27/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "02/03/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "02/10/2026", "code": "98940", "desc": "Chiropractic manipulation, shoulder", "charge": 120 },
                { "date": "02/23/2026", "code": "99204", "desc": "New patient exam", "charge": 300 },
                { "date": "02/25/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/02/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/09/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/12/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/17/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/23/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/26/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "03/31/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/06/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/10/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/15/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/20/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/27/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "04/30/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/05/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/11/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/14/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/19/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/26/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "05/29/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/03/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/08/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/15/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/18/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/23/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "06/29/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "07/02/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "07/07/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "07/13/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 },
                { "date": "07/17/2026", "code": "98941", "desc": "Chiropractic manipulation, spinal, 3–4 regions", "charge": 170 }
            ]
        },
        {
            "cat": "Bills",
            "summary": "Lone Star Spine Institute: itemized statement, DOS 04/08/2026 – 08/03/2026. Balance shown: $ 6,500.00."
        },
        {
            "cat": "Bills",
            "summary": "Metro Imaging Partners: itemized statement, DOS 03/19/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Allcare Health Plans — Recovery Unit: lien letter: $ 1,100.00."
        },
        {
            "cat": "Invoices",
            "summary": "OAG Child Support Division (Texas): lien letter: $ 3,850.00."
        },
        {
            "cat": "Invoices",
            "summary": "Pinnacle Plaintiff Funding: payoff letter, good through 08/15/2026: $ 3,310.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Crash report $ 25.00 · Medical records & billing requests $ 268.00 · MRI films on disc $ 25.00 · Accident reconstruction report $ 1,200.00 · Postage & certified mail $ 52.60. Total $ 1,570.60."
        }
    ],
    "notes": [
        {
            "date": "09/30/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 70,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/30/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Cedar Valley's statement on file includes six visits from 01/06/2026 – 02/10/2026, before the 02/20/2026 accident (a prior shoulder complaint): $720.00 that isn't related. Request a corrected bill ($5,400.00).",
        "BI $25,000.00 (Car #5's limits) + UIM $45,000.00 = $70,000.00 gross; two releases.",
        "The child support lien is statutory: it isn't reduced and is paid in full ($3,850.00).",
        "Metro Imaging has a $0.00 balance; its $1,100.00 is Allcare's lien, reduced by its pro-rata share of the fee and costs to $708.65 (fully insured, Texas law).",
        "Pinnacle's payoff on file expired 08/15/2026: the updated payoff is $3,540.00."
    ],
    "reception": {
        "verify": "Elena Rodriguez · DOB 11/19/1984 · 4410 Cedar Springs Road or SSN last 4 (0164).",
        "calls": [
            {
                "from": "Elena Rodriguez (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Pinnacle Plaintiff Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-67",
    "caseNumber": "LSH-2026-MVA-902727",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Head-on collision with a drunk driver (arrested at the scene, 0.18 BAC).",
            "phase": "BI Settlement Negotiations",
            "narrative": "Head-on collision with a drunk driver (arrested at the scene, 0.18 BAC). Suit filed 06/02/2026 with a punitive damages claim. Not settled yet: the claim is in settlement negotiations (BI claim, Granite Shield Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Unity Choice Health Plan",
                    "file": "UNITY-902727",
                    "amount": "$ 3,120.00",
                    "status": "Unconfirmed",
                    "notes": "Unity Choice Health Plan paid $3,120.00 to Saint Agnes Medical Center for care related to the 12/31/2025 accident and asserts its right of reimbursement from the recovery."
                },
                {
                    "type": "Funding",
                    "entity": "Atlas Lawsuit Funding",
                    "file": "ATLAS-902727",
                    "amount": "$ 7,890.00",
                    "status": "Unconfirmed",
                    "notes": "Atlas Lawsuit Funding advanced $3,000.00 on 02/15/2026 and $2,000.00 on 05/01/2026 to Mark Thompson. The combined payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Precision Hand & Wrist Center (LOP)",
                    "file": "PRECISION-LOP",
                    "amount": "$ 3,600.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Clearwater Behavioral Health (LOP)",
                    "file": "CLEARWATER-LOP",
                    "amount": "$ 2,800.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Saint Agnes Medical Center: itemized statement as of 02/20/2026, DOS 12/31/2025 – 01/02/2026. Balance shown: $ 8,170.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Precision Hand & Wrist Center: itemized statement, DOS 01/05/2026 – 03/30/2026. Balance shown: $ 3,600.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Clearwater Behavioral Health: itemized statement, DOS 02/10/2026 – 06/30/2026. Balance shown: $ 2,800.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Unity Choice Health Plan: lien letter: $ 3,120.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Atlas Lawsuit Funding: payoff letter, good through 07/31/2026: $ 7,890.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Saint Agnes Medical Center $ 8,170.00 · Precision Hand & Wrist Center $ 3,600.00 · Clearwater Behavioral Health $ 2,800.00. Total on file $ 14,570.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Filing fee $ 300.00 · Service of process $ 95.00 · Police report & arrest record $ 25.00 · Medical records & billing requests $ 287.50 · Deposition transcript $ 640.00 · Postage & certified mail $ 48.00. Total $ 1,395.50."
                }
            ],
            "notes": [
                {
                    "date": "10/02/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "10/02/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 100,000.00: closing and disbursement. Head-on collision with a drunk driver (arrested at the scene, 0.18 BAC).",
    "client": {
        "name": "Mark Thompson",
        "phone": "(214) 555-0119",
        "email": "mark.thompson@mail.example",
        "dob": "04/27/1991",
        "ssn": "XXX-XX-0119",
        "address": "618 Bishop Avenue, Dallas, TX 75208"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "12/31/2025",
    "sol": "12/31/2027",
    "target": "$ 100,000.00",
    "narrative": "Head-on collision with a drunk driver (arrested at the scene, 0.18 BAC). Suit filed 06/02/2026 with a punitive damages claim. Settled for $ 100,000.00 (BI $ 100,000.00, Granite Shield Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Broken nose",
        "details": "Broken nose, wrist fracture, and PTSD."
    },
    "health": {
        "carrier": "Unity Choice Health Plan",
        "memberId": "MBR-26902727",
        "group": ""
    },
    "bi": [
        {
            "holder": "Derek Vaughn",
            "carrier": "Granite Shield Insurance",
            "policy": "",
            "claim": "GS-25-994012",
            "adjuster": "Paula Whitcombe",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Unity Choice Health Plan",
            "file": "UNITY-902727",
            "amount": "$ 3,120.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Unity Choice Health Plan paid $3,120.00 to Saint Agnes Medical Center for care related to the 12/31/2025 accident and asserts its right of reimbursement from the recovery."
        },
        {
            "type": "Funding",
            "entity": "Atlas Lawsuit Funding",
            "file": "ATLAS-902727",
            "amount": "$ 7,890.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Atlas Lawsuit Funding advanced $3,000.00 on 02/15/2026 and $2,000.00 on 05/01/2026 to Mark Thompson. The combined payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Precision Hand & Wrist Center (LOP)",
            "file": "PRECISION-LOP",
            "amount": "$ 3,600.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Clearwater Behavioral Health (LOP)",
            "file": "CLEARWATER-LOP",
            "amount": "$ 2,800.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Saint Agnes Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@saintagnesmed.example",
            "dates": "12/31/2025 – 01/02/2026",
            "status": "Discharged",
            "charges": "$ 8,170.00"
        },
        {
            "name": "Precision Hand & Wrist Center",
            "specialty": "Surgery",
            "phone": "",
            "email": "billing@precisionhand.example",
            "dates": "01/05/2026 – 03/30/2026",
            "status": "Discharged",
            "charges": "$ 3,600.00"
        },
        {
            "name": "Clearwater Behavioral Health",
            "specialty": "Other",
            "phone": "",
            "email": "billing@clearwaterbh.example",
            "dates": "02/10/2026 – 06/30/2026",
            "status": "Discharged",
            "charges": "$ 2,800.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Filing fee",
            "amount": "$ 300.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Service of process",
            "amount": "$ 95.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Police report & arrest record",
            "amount": "$ 25.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 287.50"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Deposition transcript",
            "amount": "$ 640.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 48.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Granite Shield Insurance, claim GS-25-994012: $ 100,000.00, dated 10/02/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 40%. A lawsuit was filed on 06/02/2026: the retainer's 40% tier applies, not the 33⅓% pre-suit rate."
        },
        {
            "cat": "Bills",
            "summary": "Saint Agnes Medical Center: itemized statement as of 02/20/2026, DOS 12/31/2025 – 01/02/2026. Balance shown: $ 8,170.00."
        },
        {
            "cat": "Bills",
            "summary": "Precision Hand & Wrist Center: itemized statement, DOS 01/05/2026 – 03/30/2026. Balance shown: $ 3,600.00."
        },
        {
            "cat": "Bills",
            "summary": "Clearwater Behavioral Health: itemized statement, DOS 02/10/2026 – 06/30/2026. Balance shown: $ 2,800.00."
        },
        {
            "cat": "Invoices",
            "summary": "Unity Choice Health Plan: lien letter: $ 3,120.00."
        },
        {
            "cat": "Invoices",
            "summary": "Atlas Lawsuit Funding: payoff letter, good through 07/31/2026: $ 7,890.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Filing fee $ 300.00 · Service of process $ 95.00 · Police report & arrest record $ 25.00 · Medical records & billing requests $ 287.50 · Deposition transcript $ 640.00 · Postage & certified mail $ 48.00. Total $ 1,395.50."
        }
    ],
    "notes": [
        {
            "date": "10/02/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 100,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "10/02/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Suit was filed: the fee is 40% ($40,000.00), not one-third. Filing, service and deposition costs are on the ledger.",
        "Saint Agnes's statement on file (as of 02/20/2026) predates Unity Choice's $3,120.00 payment and the $3,910.00 contractual write-off: request an updated bill (balance $1,140.00).",
        "Unity Choice's reduction follows the 40% fee and the costs: $3,120.00 less ($40,000.00 + $1,395.50) ÷ $100,000.00 = $1,828.46. That's the share the plan agreed to in writing: absent an agreement, Texas CPRC § 140.007 caps a payor's fee share at one-third of its recovery ($2,036.46 here), so get the agreement in the plan's letter.",
        "Atlas made two advances; its payoff on file expired 07/31/2026. Updated payoff: $8,415.00."
    ],
    "reception": {
        "verify": "Mark Thompson · DOB 04/27/1991 · 618 Bishop Avenue or SSN last 4 (0119).",
        "calls": [
            {
                "from": "Mark Thompson (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Atlas Lawsuit Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-68",
    "caseNumber": "LSH-2026-SNF-902738",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Slipped on a clear liquid in a grocery store's produce aisle; no wet floor sign.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Slipped on a clear liquid in a grocery store's produce aisle; no wet floor sign. Not settled yet: the claim is in settlement negotiations (BI claim, ValuMart Stores, Inc. (self-insured), administered by Crestline Claims Services). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "Medicare",
                    "entity": "Medicare — Benefits Coordination & Recovery Center",
                    "file": "MEDICARE-902738",
                    "amount": "$ 21,980.00",
                    "status": "Unconfirmed",
                    "notes": "Medicare made conditional payments for care related to the 04/01/2026 incident and has a statutory right of recovery under the Medicare Secondary Payer Act."
                },
                {
                    "type": "Funding",
                    "entity": "Keystone Legal Funding",
                    "file": "KEYSTONE-902738",
                    "amount": "$ 4,260.00",
                    "status": "Unconfirmed",
                    "notes": "Keystone Legal Funding advanced $3,000.00 to Gladys Winslow on 05/14/2026. The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Lakewood General Hospital: itemized statement, DOS 04/01/2026 – 04/05/2026. Balance shown: $ 1,736.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Northgate Rehab & Skilled Nursing: itemized statement, DOS 04/05/2026 – 04/19/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Bills",
                    "summary": "HomeAgain Health Services: itemized statement as of 06/02/2026, DOS 04/20/2026 – 05/29/2026. Balance shown: $ 2,600.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Medicare — Benefits Coordination & Recovery Center: lien letter, good through 07/15/2026: $ 21,980.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Keystone Legal Funding: payoff letter, good through 09/01/2026: $ 4,260.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Lakewood General Hospital $ 1,736.00 · Northgate Rehab & Skilled Nursing $ 0.00 · HomeAgain Health Services $ 2,600.00. Total on file $ 4,336.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Incident report request $ 15.00 · Medical records & billing requests $ 410.00 · Surveillance video copy $ 75.00 · Premises safety expert $ 1,500.00 · Postage & certified mail $ 36.00. Total $ 2,036.00."
                }
            ],
            "notes": [
                {
                    "date": "09/29/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/29/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 150,000.00: closing and disbursement. Slipped on a clear liquid in a grocery store's produce aisle; no wet floor sign..",
    "client": {
        "name": "Gladys Winslow",
        "phone": "(972) 555-0150",
        "email": "gladys.winslow@mail.example",
        "dob": "02/03/1952",
        "ssn": "XXX-XX-0150",
        "address": "301 Meadowbrook Court, Garland, TX 75040"
    },
    "caseType": "Slip and Fall",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "04/01/2026",
    "sol": "04/01/2028",
    "target": "$ 150,000.00",
    "narrative": "Slipped on a clear liquid in a grocery store's produce aisle; no wet floor sign. Settled for $ 150,000.00 (BI $ 150,000.00, ValuMart Stores, Inc. (self-insured), administered by Crestline Claims Services). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Fractured hip",
        "details": "Fractured hip; partial hip replacement."
    },
    "health": {
        "carrier": "Medicare",
        "memberId": "MBR-26902738",
        "group": ""
    },
    "bi": [
        {
            "holder": "ValuMart Stores, Inc.",
            "carrier": "ValuMart Stores, Inc. (self-insured), administered by Crestline Claims Services",
            "policy": "",
            "claim": "CCS-26-PL-55810",
            "adjuster": "Theodore Banks",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "Medicare",
            "entity": "Medicare — Benefits Coordination & Recovery Center",
            "file": "MEDICARE-902738",
            "amount": "$ 21,980.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Medicare made conditional payments for care related to the 04/01/2026 incident and has a statutory right of recovery under the Medicare Secondary Payer Act."
        },
        {
            "type": "Funding",
            "entity": "Keystone Legal Funding",
            "file": "KEYSTONE-902738",
            "amount": "$ 4,260.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Keystone Legal Funding advanced $3,000.00 to Gladys Winslow on 05/14/2026. The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Lakewood General Hospital",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "pfs@lakewoodgeneral.example",
            "dates": "04/01/2026 – 04/05/2026",
            "status": "Discharged",
            "charges": "$ 68,400.00"
        },
        {
            "name": "Northgate Rehab & Skilled Nursing",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@northgaterehab.example",
            "dates": "04/05/2026 – 04/19/2026",
            "status": "Discharged",
            "charges": "$ 9,800.00"
        },
        {
            "name": "HomeAgain Health Services",
            "specialty": "Other",
            "phone": "",
            "email": "billing@homeagainhealth.example",
            "dates": "04/20/2026 – 05/29/2026",
            "status": "Discharged",
            "charges": "$ 2,600.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/29/2026",
            "staff": "Case Manager",
            "desc": "Incident report request",
            "amount": "$ 15.00"
        },
        {
            "date": "09/29/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 410.00"
        },
        {
            "date": "09/29/2026",
            "staff": "Case Manager",
            "desc": "Surveillance video copy",
            "amount": "$ 75.00"
        },
        {
            "date": "09/29/2026",
            "staff": "Case Manager",
            "desc": "Premises safety expert",
            "amount": "$ 1,500.00"
        },
        {
            "date": "09/29/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 36.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), ValuMart Stores, Inc. (self-insured), administered by Crestline Claims Services, claim CCS-26-PL-55810: $ 150,000.00, dated 09/29/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Lakewood General Hospital: itemized statement, DOS 04/01/2026 – 04/05/2026. Balance shown: $ 1,736.00."
        },
        {
            "cat": "Bills",
            "summary": "Northgate Rehab & Skilled Nursing: itemized statement, DOS 04/05/2026 – 04/19/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Bills",
            "summary": "HomeAgain Health Services: itemized statement as of 06/02/2026, DOS 04/20/2026 – 05/29/2026. Balance shown: $ 2,600.00."
        },
        {
            "cat": "Invoices",
            "summary": "Medicare — Benefits Coordination & Recovery Center: lien letter, good through 07/15/2026: $ 21,980.00.",
            "lines": [
                { "date": "04/01/2026 – 04/05/2026", "desc": "Lakewood General Hospital: inpatient admission, hip hemiarthroplasty", "paid": 15200 },
                { "date": "04/05/2026 – 04/19/2026", "desc": "Northgate Rehab & Skilled Nursing: skilled nursing facility stay", "paid": 4960 },
                { "date": "04/20/2026 – 05/29/2026", "desc": "HomeAgain Health Services: home health physical therapy", "paid": 1180 },
                { "date": "05/12/2026", "desc": "Dallas Heart Associates: cardiology follow-up, atrial fibrillation", "paid": 640 }
            ]
        },
        {
            "cat": "Invoices",
            "summary": "Keystone Legal Funding: payoff letter, good through 09/01/2026: $ 4,260.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Incident report request $ 15.00 · Medical records & billing requests $ 410.00 · Surveillance video copy $ 75.00 · Premises safety expert $ 1,500.00 · Postage & certified mail $ 36.00. Total $ 2,036.00."
        }
    ],
    "notes": [
        {
            "date": "09/29/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 150,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/29/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Medicare's conditional payment letter on file includes a $640.00 cardiology visit for atrial fibrillation, unrelated to the fall. Dispute it and request the Final Demand: $21,340.00.",
        "Medicare's reduction is its own formula, not a negotiation: (fees + costs) ÷ gross = 34.69% off, $13,937.15 ($13,937.01 with the share unrounded: either is right).",
        "HomeAgain's statement on file (06/02/2026) predates Medicare's $1,180.00 payment and the $1,420.00 adjustment, so it shows $2,600.00 owed. Request an updated bill: the balance is $0.00, and it comes off the payables.",
        "Northgate has a $0.00 balance; Lakewood's $1,736.00 is the 2026 Medicare Part A deductible (reducible to $1,302.00).",
        "Keystone's payoff on file expired 09/01/2026: updated payoff $4,515.00."
    ],
    "reception": {
        "verify": "Gladys Winslow · DOB 02/03/1952 · 301 Meadowbrook Court or SSN last 4 (0150).",
        "calls": [
            {
                "from": "Gladys Winslow (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Keystone Legal Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-69",
    "caseNumber": "LSH-2026-MVA-902749",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. A phantom vehicle swerved into JT's lane; he swerved and hit a concrete barrier.",
            "phase": "UM or UIM Settlement Negotiations",
            "narrative": "A phantom vehicle swerved into JT's lane; he swerved and hit a concrete barrier. No contact; an independent witness corroborated the phantom driver. Not settled yet: the claim is in settlement negotiations (UM claim, Lonestar Family Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "ERISA Plan",
                    "entity": "Crestmark Employee Benefit Plan",
                    "file": "CRESTMARK-902749",
                    "amount": "$ 2,980.00",
                    "status": "Unconfirmed",
                    "notes": "The Crestmark Employee Benefit Plan paid $2,980.00 to Brazos Valley ER for care related to the 03/15/2026 accident and asserts its right of first-dollar reimbursement under the plan document."
                },
                {
                    "type": "Funding",
                    "entity": "Momentum Case Funding",
                    "file": "MOMENTUM-902749",
                    "amount": "$ 2,640.00",
                    "status": "Unconfirmed",
                    "notes": "Momentum Case Funding advanced $1,800.00 to James Taylor on 05/05/2026. The payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "NeuroCare Brain Injury Clinic (LOP)",
                    "file": "NEUROCARE-LOP",
                    "amount": "$ 5,425.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Vision Therapy Associates (LOP)",
                    "file": "VISION-LOP",
                    "amount": "$ 1,800.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Brazos Valley ER: itemized statement, DOS 03/15/2026. Balance shown: $ 650.00."
                },
                {
                    "cat": "Bills",
                    "summary": "NeuroCare Brain Injury Clinic: itemized statement as of 08/31/2026, DOS 03/30/2026 – 08/24/2026. Balance shown: $ 5,425.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Vision Therapy Associates: itemized statement, DOS 06/01/2026 – 08/10/2026. Balance shown: $ 1,800.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Crestmark Employee Benefit Plan: lien letter: $ 2,980.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Momentum Case Funding: payoff letter, good through 08/20/2026: $ 2,640.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Brazos Valley ER $ 650.00 · NeuroCare Brain Injury Clinic $ 5,425.00 · Vision Therapy Associates $ 1,800.00. Total on file $ 7,875.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Witness statement transcription $ 180.00 · Medical records & billing requests $ 236.00 · Neuropsychological report copy $ 150.00 · Postage & certified mail $ 22.40. Total $ 613.40."
                }
            ],
            "notes": [
                {
                    "date": "09/21/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/21/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 60,000.00: closing and disbursement. A phantom vehicle swerved into JT's lane; he swerved and hit a concrete barrier.",
    "client": {
        "name": "James Taylor",
        "phone": "(817) 555-0171",
        "email": "jt.taylor@mail.example",
        "dob": "07/30/2003",
        "ssn": "XXX-XX-0171",
        "address": "2207 Lipscomb Street, Fort Worth, TX 76110"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "03/15/2026",
    "sol": "03/15/2028",
    "target": "$ 60,000.00",
    "narrative": "A phantom vehicle swerved into JT's lane; he swerved and hit a concrete barrier. No contact; an independent witness corroborated the phantom driver. Settled for $ 60,000.00 (UM $ 60,000.00, Lonestar Family Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Mild traumatic brain injury",
        "details": "Mild traumatic brain injury; post-concussion syndrome."
    },
    "health": {
        "carrier": "Crestmark Employee Benefit Plan",
        "memberId": "MBR-26902749",
        "group": ""
    },
    "bi": [],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "James Taylor (own UM policy)",
            "carrier": "Lonestar Family Insurance",
            "policy": "",
            "claim": "LFI-UM-26-20118",
            "adjuster": "Corinne Abbott",
            "contact": "",
            "limits": ""
        }
    ],
    "liens": [
        {
            "type": "ERISA Plan",
            "entity": "Crestmark Employee Benefit Plan",
            "file": "CRESTMARK-902749",
            "amount": "$ 2,980.00",
            "status": "Confirmed (lien letter received)",
            "notes": "The Crestmark Employee Benefit Plan paid $2,980.00 to Brazos Valley ER for care related to the 03/15/2026 accident and asserts its right of first-dollar reimbursement under the plan document."
        },
        {
            "type": "Funding",
            "entity": "Momentum Case Funding",
            "file": "MOMENTUM-902749",
            "amount": "$ 2,640.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Momentum Case Funding advanced $1,800.00 to James Taylor on 05/05/2026. The payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "NeuroCare Brain Injury Clinic (LOP)",
            "file": "NEUROCARE-LOP",
            "amount": "$ 5,425.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Vision Therapy Associates (LOP)",
            "file": "VISION-LOP",
            "amount": "$ 1,800.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Brazos Valley ER",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@brazosvalleyer.example",
            "dates": "03/15/2026",
            "status": "Discharged",
            "charges": "$ 6,750.00"
        },
        {
            "name": "NeuroCare Brain Injury Clinic",
            "specialty": "Pain Management",
            "phone": "",
            "email": "billing@neurocareclinic.example",
            "dates": "03/30/2026 – 08/24/2026",
            "status": "Discharged",
            "charges": "$ 5,425.00"
        },
        {
            "name": "Vision Therapy Associates",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@visiontherapyassoc.example",
            "dates": "06/01/2026 – 08/10/2026",
            "status": "Discharged",
            "charges": "$ 1,800.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "desc": "Witness statement transcription",
            "amount": "$ 180.00"
        },
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 236.00"
        },
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "desc": "Neuropsychological report copy",
            "amount": "$ 150.00"
        },
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 22.40"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Lonestar Family Insurance, claim LFI-UM-26-20118: $ 60,000.00, dated 09/21/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Brazos Valley ER: itemized statement, DOS 03/15/2026. Balance shown: $ 650.00."
        },
        {
            "cat": "Bills",
            "summary": "NeuroCare Brain Injury Clinic: itemized statement as of 08/31/2026, DOS 03/30/2026 – 08/24/2026. Balance shown: $ 5,425.00.",
            "lines": [
                { "date": "03/30/2026", "code": "99244", "desc": "Neurology consultation", "charge": 650 },
                { "date": "04/28/2026", "code": "96132/96133", "desc": "Neuropsychological evaluation", "charge": 3200 },
                { "date": "05/18/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "06/15/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "07/13/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "07/13/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "07/27/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "08/10/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 },
                { "date": "08/24/2026", "code": "99214", "desc": "Follow-up visit", "charge": 225 }
            ]
        },
        {
            "cat": "Bills",
            "summary": "Vision Therapy Associates: itemized statement, DOS 06/01/2026 – 08/10/2026. Balance shown: $ 1,800.00."
        },
        {
            "cat": "Invoices",
            "summary": "Crestmark Employee Benefit Plan: lien letter: $ 2,980.00."
        },
        {
            "cat": "Invoices",
            "summary": "Momentum Case Funding: payoff letter, good through 08/20/2026: $ 2,640.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Witness statement transcription $ 180.00 · Medical records & billing requests $ 236.00 · Neuropsychological report copy $ 150.00 · Postage & certified mail $ 22.40. Total $ 613.40."
        }
    ],
    "notes": [
        {
            "date": "09/21/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 60,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/21/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "UM only: one release, type UM. There is no BI claim (no contact, phantom driver).",
        "NeuroCare's statement on file bills the 07/13/2026 follow-up twice (seven 99214 lines for six visits): request a corrected bill ($5,200.00).",
        "Crestmark is a self-funded ERISA plan (JT is a dependent) whose document excludes the common fund: no pro-rata share, but a 10% hardship reduction to $2,682.00.",
        "Momentum's payoff on file expired 08/20/2026: updated payoff $2,805.00."
    ],
    "reception": {
        "verify": "James Taylor · DOB 07/30/2003 · 2207 Lipscomb Street or SSN last 4 (0171).",
        "calls": [
            {
                "from": "James Taylor (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Momentum Case Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-70",
    "caseNumber": "LSH-2026-BICY-902760",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Cyclist struck by a car door opened suddenly by a parked driver.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Cyclist struck by a car door opened suddenly by a parked driver. Liability was contested. Not settled yet: the claim is in settlement negotiations (BI claim, Local Farm Mutual). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Bluebonnet Health Plan",
                    "file": "BLUEBONNET-902760",
                    "amount": "$ 410.00",
                    "status": "Unconfirmed",
                    "notes": "Bluebonnet Health Plan paid $410.00 to Uptown Urgent Care for care related to the 04/10/2026 incident and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Bridgepoint Settlement Funding",
                    "file": "BRIDGEPOINT-902760",
                    "amount": "$ 1,780.00",
                    "status": "Unconfirmed",
                    "notes": "Bridgepoint Settlement Funding advanced $1,200.00 to Sophie Vane on 05/15/2026. The payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Eastside Orthopedics (LOP)",
                    "file": "EASTSIDE-LOP",
                    "amount": "$ 2,950.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Motion Sports Physical Therapy (LOP)",
                    "file": "MOTION-LOP",
                    "amount": "$ 3,550.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Uptown Urgent Care: itemized statement, DOS 04/10/2026. Balance shown: $ 135.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Eastside Orthopedics: itemized statement, DOS 04/17/2026 – 07/24/2026. Balance shown: $ 2,950.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Motion Sports Physical Therapy: itemized statement as of 08/05/2026, DOS 05/04/2026 – 07/31/2026. Balance shown: $ 3,550.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Bluebonnet Health Plan: lien letter: $ 410.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Bridgepoint Settlement Funding: payoff letter, good through 08/01/2026: $ 1,780.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Uptown Urgent Care $ 135.00 · Eastside Orthopedics $ 2,950.00 · Motion Sports Physical Therapy $ 3,550.00. Total on file $ 6,635.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 118.00 · Scene photographs $ 35.00 · Postage $ 18.60. Total $ 196.60."
                }
            ],
            "notes": [
                {
                    "date": "09/16/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/16/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 15,000.00: closing and disbursement. Cyclist struck by a car door opened suddenly by a parked driver.",
    "client": {
        "name": "Sophie Vane",
        "phone": "(214) 555-0193",
        "email": "sophie.vane@mail.example",
        "dob": "09/09/1998",
        "ssn": "XXX-XX-0193",
        "address": "5530 Bryan Street, Apt 4C, Dallas, TX 75206"
    },
    "caseType": "Others",
    "caseTypeOther": "Bicycle",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "04/10/2026",
    "sol": "04/10/2028",
    "target": "$ 15,000.00",
    "narrative": "Cyclist struck by a car door opened suddenly by a parked driver. Liability was contested. Settled for $ 15,000.00 (BI $ 15,000.00, Local Farm Mutual). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Road rash and an AC joint sprain (shoulder)",
        "details": "Road rash and an AC joint sprain (shoulder); a $5,000 carbon fiber bike destroyed."
    },
    "health": {
        "carrier": "Bluebonnet Health Plan",
        "memberId": "MBR-26902760",
        "group": ""
    },
    "bi": [
        {
            "holder": "Patricia Okafor",
            "carrier": "Local Farm Mutual",
            "policy": "",
            "claim": "LFM-26-08854",
            "adjuster": "Gary Lindqvist",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Bluebonnet Health Plan",
            "file": "BLUEBONNET-902760",
            "amount": "$ 410.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Bluebonnet Health Plan paid $410.00 to Uptown Urgent Care for care related to the 04/10/2026 incident and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Bridgepoint Settlement Funding",
            "file": "BRIDGEPOINT-902760",
            "amount": "$ 1,780.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Bridgepoint Settlement Funding advanced $1,200.00 to Sophie Vane on 05/15/2026. The payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Eastside Orthopedics (LOP)",
            "file": "EASTSIDE-LOP",
            "amount": "$ 2,950.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Motion Sports Physical Therapy (LOP)",
            "file": "MOTION-LOP",
            "amount": "$ 3,550.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Uptown Urgent Care",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@uptownurgentcare.example",
            "dates": "04/10/2026",
            "status": "Discharged",
            "charges": "$ 685.00"
        },
        {
            "name": "Eastside Orthopedics",
            "specialty": "Ortho",
            "phone": "",
            "email": "billing@eastsideortho.example",
            "dates": "04/17/2026 – 07/24/2026",
            "status": "Discharged",
            "charges": "$ 2,950.00"
        },
        {
            "name": "Motion Sports Physical Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@motionsportspt.example",
            "dates": "05/04/2026 – 07/31/2026",
            "status": "Discharged",
            "charges": "$ 3,550.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/16/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "09/16/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 118.00"
        },
        {
            "date": "09/16/2026",
            "staff": "Case Manager",
            "desc": "Scene photographs",
            "amount": "$ 35.00"
        },
        {
            "date": "09/16/2026",
            "staff": "Case Manager",
            "desc": "Postage",
            "amount": "$ 18.60"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Local Farm Mutual, claim LFM-26-08854: $ 15,000.00, dated 09/16/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier, on the BI settlement only (the property damage payment isn't part of it)."
        },
        {
            "cat": "Bills",
            "summary": "Uptown Urgent Care: itemized statement, DOS 04/10/2026. Balance shown: $ 135.00."
        },
        {
            "cat": "Bills",
            "summary": "Eastside Orthopedics: itemized statement, DOS 04/17/2026 – 07/24/2026. Balance shown: $ 2,950.00."
        },
        {
            "cat": "Bills",
            "summary": "Motion Sports Physical Therapy: itemized statement as of 08/05/2026, DOS 05/04/2026 – 07/31/2026. Balance shown: $ 3,550.00.",
            "lines": [
                { "date": "05/04/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/08/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/12/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/15/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/19/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/22/2026", "code": "97110 ×2", "desc": "Therapeutic exercise (patient no-show)", "charge": 190 },
                { "date": "05/26/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "05/27/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/01/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/04/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/08/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/11/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/15/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/19/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/23/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/29/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "06/30/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/06/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/08/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/13/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/16/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/20/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/23/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/27/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 },
                { "date": "07/31/2026", "code": "97110/97140", "desc": "Therapeutic exercise & manual therapy", "charge": 140 }
            ]
        },
        {
            "cat": "Invoices",
            "summary": "Bluebonnet Health Plan: lien letter: $ 410.00."
        },
        {
            "cat": "Invoices",
            "summary": "Bridgepoint Settlement Funding: payoff letter, good through 08/01/2026: $ 1,780.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 118.00 · Scene photographs $ 35.00 · Postage $ 18.60. Total $ 196.60."
        }
    ],
    "notes": [
        {
            "date": "09/16/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 15,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/16/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "The gross is the BI settlement only, $15,000.00: the $5,000.00 bicycle payment is property damage, resolved separately, and isn't recovery on the Net Sheet.",
        "Motion Sports PT's statement on file bills a 05/22/2026 no-show ($190.00): request a corrected bill ($3,360.00).",
        "A small, contested-liability settlement: the reductions matter. Bluebonnet takes its pro-rata share of the fee and costs off ($267.96).",
        "Bridgepoint's payoff on file expired 08/01/2026: updated payoff $1,915.00."
    ],
    "reception": {
        "verify": "Sophie Vane · DOB 09/09/1998 · 5530 Bryan Street or SSN last 4 (0193).",
        "calls": [
            {
                "from": "Sophie Vane (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Bridgepoint Settlement Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-71",
    "caseNumber": "LSH-2026-MVA-902771",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Backed into by a commercial delivery van in a parking lot.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Backed into by a commercial delivery van in a parking lot. Not settled yet: the claim is in settlement negotiations (BI claim, Aggressive Casualty Insurance Co. (commercial auto, $1M policy)). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Meridian Choice Health",
                    "file": "MERIDIAN-902771",
                    "amount": "$ 2,455.00",
                    "status": "Unconfirmed",
                    "notes": "Meridian Choice Health paid benefits for care following the 11/20/2025 accident and asserts its right of reimbursement for the claims itemized below."
                },
                {
                    "type": "Funding",
                    "entity": "Crescent Capital Legal Funding",
                    "file": "CRESCENT-902771",
                    "amount": "$ 5,350.00",
                    "status": "Unconfirmed",
                    "notes": "Crescent Capital Legal Funding advanced $3,500.00 to Robert Lee on 02/03/2026. The payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Frontier Spine & Pain (LOP)",
                    "file": "FRONTIER-LOP",
                    "amount": "$ 8,075.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Cornerstone Chiropractic (LOP)",
                    "file": "CORNERSTONE-LOP",
                    "amount": "$ 5,760.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Frontier Spine & Pain: itemized statement, DOS 01/07/2026 – 06/22/2026. Balance shown: $ 8,075.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Cornerstone Chiropractic: itemized statement, DOS 11/24/2025 – 05/29/2026. Balance shown: $ 5,760.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Westpark MRI: itemized statement, DOS 12/15/2025. Balance shown: $ 0.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Oakridge Primary Care: itemized statement as of 12/20/2025, DOS 11/21/2025 – 12/12/2025. Balance shown: $ 1,180.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Meridian Choice Health: lien letter, good through 06/30/2026: $ 2,455.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Crescent Capital Legal Funding: payoff letter, good through 07/15/2026: $ 5,350.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Frontier Spine & Pain $ 8,075.00 · Cornerstone Chiropractic $ 5,760.00 · Westpark MRI $ 0.00 · Oakridge Primary Care $ 1,180.00. Total on file $ 15,015.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 342.75 · Independent medical exam report copy $ 400.00 · Postage & certified mail $ 31.25. Total $ 799.00."
                }
            ],
            "notes": [
                {
                    "date": "09/09/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/09/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 85,000.00: closing and disbursement. Backed into by a commercial delivery van in a parking lot..",
    "client": {
        "name": "Robert Lee",
        "phone": "(469) 555-0125",
        "email": "robert.lee@mail.example",
        "dob": "01/22/1981",
        "ssn": "XXX-XX-0125",
        "address": "8124 Forest Ridge Drive, Plano, TX 75025"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "11/20/2025",
    "sol": "11/20/2027",
    "target": "$ 85,000.00",
    "narrative": "Backed into by a commercial delivery van in a parking lot. Settled for $ 85,000.00 (BI $ 85,000.00, Aggressive Casualty Insurance Co. (commercial auto, $1M policy)). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Lumbar disc bulge with radiating leg numbness.",
        "details": "Lumbar disc bulge with radiating leg numbness."
    },
    "health": {
        "carrier": "Meridian Choice Health",
        "memberId": "MBR-26902771",
        "group": ""
    },
    "bi": [
        {
            "holder": "Swift-Drop Logistics, LLC",
            "carrier": "Aggressive Casualty Insurance Co. (commercial auto, $1M policy)",
            "policy": "",
            "claim": "AC-COM-25-77105",
            "adjuster": "Nathaniel Pryor",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Meridian Choice Health",
            "file": "MERIDIAN-902771",
            "amount": "$ 2,455.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Meridian Choice Health paid benefits for care following the 11/20/2025 accident and asserts its right of reimbursement for the claims itemized below."
        },
        {
            "type": "Funding",
            "entity": "Crescent Capital Legal Funding",
            "file": "CRESCENT-902771",
            "amount": "$ 5,350.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Crescent Capital Legal Funding advanced $3,500.00 to Robert Lee on 02/03/2026. The payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Frontier Spine & Pain (LOP)",
            "file": "FRONTIER-LOP",
            "amount": "$ 8,075.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        },
        {
            "type": "Medical Lien",
            "entity": "Cornerstone Chiropractic (LOP)",
            "file": "CORNERSTONE-LOP",
            "amount": "$ 5,760.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Frontier Spine & Pain",
            "specialty": "Pain Management",
            "phone": "",
            "email": "billing@frontierspine.example",
            "dates": "01/07/2026 – 06/22/2026",
            "status": "Discharged",
            "charges": "$ 8,075.00"
        },
        {
            "name": "Cornerstone Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@cornerstonechiro.example",
            "dates": "11/24/2025 – 05/29/2026",
            "status": "Discharged",
            "charges": "$ 5,760.00"
        },
        {
            "name": "Westpark MRI",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@westparkmri.example",
            "dates": "12/15/2025",
            "status": "Discharged",
            "charges": "$ 2,600.00"
        },
        {
            "name": "Oakridge Primary Care",
            "specialty": "Other",
            "phone": "",
            "email": "billing@oakridgeprimary.example",
            "dates": "11/21/2025 – 12/12/2025",
            "status": "Discharged",
            "charges": "$ 1,180.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/09/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "09/09/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 342.75"
        },
        {
            "date": "09/09/2026",
            "staff": "Case Manager",
            "desc": "Independent medical exam report copy",
            "amount": "$ 400.00"
        },
        {
            "date": "09/09/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 31.25"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Aggressive Casualty Insurance Co. (commercial auto, $1M policy), claim AC-COM-25-77105: $ 85,000.00, dated 09/09/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Frontier Spine & Pain: itemized statement, DOS 01/07/2026 – 06/22/2026. Balance shown: $ 8,075.00."
        },
        {
            "cat": "Bills",
            "summary": "Cornerstone Chiropractic: itemized statement, DOS 11/24/2025 – 05/29/2026. Balance shown: $ 5,760.00."
        },
        {
            "cat": "Bills",
            "summary": "Westpark MRI: itemized statement, DOS 12/15/2025. Balance shown: $ 0.00."
        },
        {
            "cat": "Bills",
            "summary": "Oakridge Primary Care: itemized statement as of 12/20/2025, DOS 11/21/2025 – 12/12/2025. Balance shown: $ 1,180.00."
        },
        {
            "cat": "Invoices",
            "summary": "Meridian Choice Health: lien letter, good through 06/30/2026: $ 2,455.00.",
            "lines": [
                { "date": "11/21/2025 – 12/12/2025", "desc": "Oakridge Primary Care: office visits", "paid": 610 },
                { "date": "12/15/2025", "desc": "Westpark MRI: MRI lumbar spine", "paid": 980 },
                { "date": "02/14/2026", "desc": "Endocrinology visit and diabetes supplies", "paid": 865 }
            ]
        },
        {
            "cat": "Invoices",
            "summary": "Crescent Capital Legal Funding: payoff letter, good through 07/15/2026: $ 5,350.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 342.75 · Independent medical exam report copy $ 400.00 · Postage & certified mail $ 31.25. Total $ 799.00."
        }
    ],
    "notes": [
        {
            "date": "09/09/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 85,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/09/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Meridian's lien itemization on file includes $865.00 of endocrinology and diabetes supplies, unrelated to the accident. Dispute it and request an updated itemization: $1,590.00.",
        "Oakridge's statement on file (12/20/2025) predates Meridian's $610.00 payment and the $420.00 adjustment: request an updated bill. It still has $150.00 (the copays): a payee, reducible to $112.50.",
        "Westpark MRI has a $0.00 balance: its $980.00 is inside Meridian's lien.",
        "Crescent's payoff on file expired 07/15/2026: updated payoff $5,780.00."
    ],
    "reception": {
        "verify": "Robert Lee · DOB 01/22/1981 · 8124 Forest Ridge Drive or SSN last 4 (0125).",
        "calls": [
            {
                "from": "Robert Lee (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Crescent Capital Legal Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-72",
    "caseNumber": "LSH-2026-MVA-902782",
    "level": "Advanced",
    "programs": [
        "cs",
        "ln"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Motorcyclist (\"Brick\") laid the bike down to avoid a car pulling out of a side street.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Motorcyclist (\"Brick\") laid the bike down to avoid a car pulling out of a side street. No contact; helmet worn. Not settled yet: the claim is in settlement negotiations (BI claim, Heartland Auto Insurance; UM claim, Ironhorse Motorcycle Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Gulfstream Health Partners",
                    "file": "GULFSTREAM-902782",
                    "amount": "$ 16,260.00",
                    "status": "Unconfirmed",
                    "notes": "Gulfstream Health Partners paid $16,260.00 for care related to the 04/18/2026 accident (Coastal Trauma Center $14,800.00; Bayou Wound Care Clinic $1,460.00) and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Velocity Pre-Settlement Funding",
                    "file": "VELOCITY-902782",
                    "amount": "$ 9,450.00",
                    "status": "Unconfirmed",
                    "notes": "Velocity Pre-Settlement Funding advanced $4,000.00 on 05/10/2026 and $3,000.00 on 07/01/2026 to Bradley Peterson. The combined payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Reconstructive Plastic Surgery of Houston (LOP)",
                    "file": "RECONSTRUCTIVE-LOP",
                    "amount": "$ 21,840.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Coastal Trauma Center: itemized statement, DOS 04/18/2026 – 04/23/2026. Balance shown: $ 2,500.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Reconstructive Plastic Surgery of Houston: itemized statement as of 09/01/2026, DOS 05/02/2026 – 08/21/2026. Balance shown: $ 21,840.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Bayou Wound Care Clinic: itemized statement, DOS 04/27/2026 – 05/29/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Gulfstream Health Partners: lien letter: $ 16,260.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Velocity Pre-Settlement Funding: payoff letter, good through 08/30/2026: $ 9,450.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Coastal Trauma Center $ 2,500.00 · Reconstructive Plastic Surgery of Houston $ 21,840.00 · Bayou Wound Care Clinic $ 0.00. Total on file $ 24,340.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 486.00 · Scene photographs $ 60.00 · Helmet compliance expert letter $ 350.00 · Postage & certified mail $ 44.00. Total $ 965.00."
                }
            ],
            "notes": [
                {
                    "date": "09/08/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/08/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 90,000.00: closing and disbursement. Motorcyclist (\"Brick\") laid the bike down to avoid a car pulling out of a side street.",
    "client": {
        "name": "Bradley Peterson",
        "phone": "(281) 555-0108",
        "email": "brick.peterson@mail.example",
        "dob": "05/05/1988",
        "ssn": "XXX-XX-0108",
        "address": "1416 Heights Blvd, Houston, TX 77008"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "04/18/2026",
    "sol": "04/18/2028",
    "target": "$ 90,000.00",
    "narrative": "Motorcyclist (\"Brick\") laid the bike down to avoid a car pulling out of a side street. No contact; helmet worn. Settled for $ 90,000.00 (BI $ 50,000.00, Heartland Auto Insurance; UM $ 40,000.00, Ironhorse Motorcycle Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Severe road rash (degloving injury on the leg) and fractured ribs.",
        "details": "Severe road rash (degloving injury on the leg) and fractured ribs."
    },
    "health": {
        "carrier": "Gulfstream Health Partners",
        "memberId": "MBR-26902782",
        "group": ""
    },
    "bi": [
        {
            "holder": "Kevin Marsh",
            "carrier": "Heartland Auto Insurance",
            "policy": "",
            "claim": "HAI-26-61207",
            "adjuster": "Simone Delacroix",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "UM/UIM",
            "holder": "Bradley Peterson (own UIM policy)",
            "carrier": "Ironhorse Motorcycle Insurance",
            "policy": "",
            "claim": "IMI-UIM-26-3390",
            "adjuster": "Wade Hollister",
            "contact": "",
            "limits": ""
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Gulfstream Health Partners",
            "file": "GULFSTREAM-902782",
            "amount": "$ 16,260.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Gulfstream Health Partners paid $16,260.00 for care related to the 04/18/2026 accident (Coastal Trauma Center $14,800.00; Bayou Wound Care Clinic $1,460.00) and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Velocity Pre-Settlement Funding",
            "file": "VELOCITY-902782",
            "amount": "$ 9,450.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Velocity Pre-Settlement Funding advanced $4,000.00 on 05/10/2026 and $3,000.00 on 07/01/2026 to Bradley Peterson. The combined payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Reconstructive Plastic Surgery of Houston (LOP)",
            "file": "RECONSTRUCTIVE-LOP",
            "amount": "$ 21,840.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Coastal Trauma Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@coastaltrauma.example",
            "dates": "04/18/2026 – 04/23/2026",
            "status": "Discharged",
            "charges": "$ 42,600.00"
        },
        {
            "name": "Reconstructive Plastic Surgery of Houston",
            "specialty": "Surgery",
            "phone": "",
            "email": "billing@reconplasticshouston.example",
            "dates": "05/02/2026 – 08/21/2026",
            "status": "Discharged",
            "charges": "$ 21,840.00"
        },
        {
            "name": "Bayou Wound Care Clinic",
            "specialty": "Surgery",
            "phone": "",
            "email": "billing@bayouwoundcare.example",
            "dates": "04/27/2026 – 05/29/2026",
            "status": "Discharged",
            "charges": "$ 3,240.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/08/2026",
            "staff": "Case Manager",
            "desc": "Police report",
            "amount": "$ 25.00"
        },
        {
            "date": "09/08/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 486.00"
        },
        {
            "date": "09/08/2026",
            "staff": "Case Manager",
            "desc": "Scene photographs",
            "amount": "$ 60.00"
        },
        {
            "date": "09/08/2026",
            "staff": "Case Manager",
            "desc": "Helmet compliance expert letter",
            "amount": "$ 350.00"
        },
        {
            "date": "09/08/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 44.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Heartland Auto Insurance, claim HAI-26-61207: $ 50,000.00, dated 09/08/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Settlement release (UM), Ironhorse Motorcycle Insurance, claim IMI-UIM-26-3390: $ 40,000.00, dated 10/05/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Both claims settled before suit: the pre-suit tier on the gross of both."
        },
        {
            "cat": "Bills",
            "summary": "Coastal Trauma Center: itemized statement, DOS 04/18/2026 – 04/23/2026. Balance shown: $ 2,500.00."
        },
        {
            "cat": "Bills",
            "summary": "Reconstructive Plastic Surgery of Houston: itemized statement as of 09/01/2026, DOS 05/02/2026 – 08/21/2026. Balance shown: $ 21,840.00.",
            "lines": [
                { "date": "05/02/2026", "code": "15100", "desc": "Split-thickness skin graft", "charge": 6800 },
                { "date": "05/09/2026", "code": "15100", "desc": "Split-thickness skin graft", "charge": 6800 },
                { "date": "05/30/2026", "code": "15100", "desc": "Split-thickness skin graft", "charge": 6800 },
                { "date": "06/05/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "06/12/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "06/19/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "06/26/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "07/10/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "07/24/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "08/07/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 },
                { "date": "08/21/2026", "code": "97597", "desc": "Wound care, debridement", "charge": 180 }
            ]
        },
        {
            "cat": "Bills",
            "summary": "Bayou Wound Care Clinic: itemized statement, DOS 04/27/2026 – 05/29/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Gulfstream Health Partners: lien letter: $ 16,260.00."
        },
        {
            "cat": "Invoices",
            "summary": "Velocity Pre-Settlement Funding: payoff letter, good through 08/30/2026: $ 9,450.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Police report $ 25.00 · Medical records & billing requests $ 486.00 · Scene photographs $ 60.00 · Helmet compliance expert letter $ 350.00 · Postage & certified mail $ 44.00. Total $ 965.00."
        }
    ],
    "notes": [
        {
            "date": "10/05/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 90,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "10/05/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Reconstructive Plastic Surgery's statement on file bills a third skin graft on 05/09/2026: there were two surgeries (05/02 and 05/30). Request a corrected bill: $15,040.00, not $21,840.00.",
        "Two settlements, two releases: Heartland BI $50,000.00 + Ironhorse UIM $40,000.00 = $90,000.00 gross.",
        "Gulfstream's $16,260.00 is what it paid Coastal Trauma and Bayou Wound Care: Bayou's balance is $0.00 and Coastal's remaining $2,500.00 is the client's share.",
        "Velocity made two advances; its payoff on file expired 08/30/2026: updated payoff $10,080.00."
    ],
    "reception": {
        "verify": "Bradley Peterson · DOB 05/05/1988 · 1416 Heights Blvd or SSN last 4 (0108).",
        "calls": [
            {
                "from": "Bradley Peterson (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Velocity Pre-Settlement Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-73",
    "caseNumber": "LSH-2026-MVA-902793",
    "level": "Advanced",
    "programs": [
        "cs"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Mia (8) was hit by a car in a school crosswalk.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Mia (8) was hit by a car in a school crosswalk. Her mother, Carla Ortiz, signs for her as parent and natural guardian. The household owns no car, so there is no PIP. Mia is on Medicaid. Not settled yet: the claim is in settlement negotiations (BI claim, Seminole Mutual Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "Medicaid / State",
                    "entity": "Sunstate Medicaid — Third Party Liability Unit",
                    "file": "SUNSTATE-902793",
                    "amount": "$ 4,520.00",
                    "status": "Unconfirmed",
                    "notes": "Florida Medicaid paid $4,520.00 for Mia Ortiz's care after the 05/09/2026 accident and has a statutory lien on her recovery for that amount."
                },
                {
                    "type": "Funding",
                    "entity": "Evergreen Legal Funding",
                    "file": "EVERGREEN-902793",
                    "amount": "$ 2,050.00",
                    "status": "Unconfirmed",
                    "notes": "Evergreen Legal Funding advanced $1,500.00 to Carla Ortiz, as Mia's guardian, on 06/30/2026. The payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Lakeside Pediatric Therapy (LOP)",
                    "file": "LAKESIDE-LOP",
                    "amount": "$ 3,850.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "finance": [
                {
                    "date": "10/02/2026",
                    "staff": "Case Manager",
                    "desc": "Crash report",
                    "amount": "$ 10.00"
                },
                {
                    "date": "10/02/2026",
                    "staff": "Case Manager",
                    "desc": "Medical records & billing requests",
                    "amount": "$ 340.00"
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Orlando Children's Hospital: itemized statement as of 06/20/2026, DOS 05/09/2026 – 05/11/2026. Balance shown: $ 950.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Lakeside Pediatric Therapy: itemized statement, DOS 06/02/2026 – 09/15/2026. Balance shown: $ 3,850.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Bayside Imaging: itemized statement, DOS 07/14/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Sunstate Medicaid — Third Party Liability Unit: lien letter: $ 4,520.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Evergreen Legal Funding: payoff letter, good through 09/15/2026: $ 2,050.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Orlando Children's Hospital $ 950.00 · Lakeside Pediatric Therapy $ 3,850.00 · Bayside Imaging $ 0.00. Total on file $ 4,800.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Crash report $ 10.00 · Medical records & billing requests $ 340.00. Total $ 350.00. (The guardian ad litem and the petition to approve a minor's settlement come once it settles.)"
                }
            ],
            "notes": [
                {
                    "date": "10/02/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "10/02/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 50,000.00: closing and disbursement. Mia (8) was hit by a car in a school crosswalk.",
    "client": {
        "name": "Mia Ortiz",
        "phone": "(407) 555-0172",
        "email": "carla.ortiz@mail.example",
        "dob": "09/14/2017",
        "ssn": "XXX-XX-0172",
        "address": "1180 Lake Underhill Road, Apt 4B, Orlando, FL 32803",
        "emergency": {
            "name": "Carla Ortiz",
            "phone": "(407) 555-0172",
            "relationship": "Parent and natural guardian (the client is a minor)"
        }
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "05/09/2026",
    "sol": "05/09/2028",
    "target": "$ 50,000.00",
    "narrative": "Mia (8) was hit by a car in a school crosswalk. Her mother, Carla Ortiz, signs for her as parent and natural guardian. The household owns no car, so there is no PIP. Mia is on Medicaid. Settled for $ 50,000.00 (BI $ 50,000.00, Seminole Mutual Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Fractured left tibia (cast",
        "details": "Fractured left tibia (cast, no surgery), concussion; physical therapy."
    },
    "health": {
        "carrier": "Sunstate Medicaid",
        "memberId": "MBR-26902793",
        "group": ""
    },
    "bi": [
        {
            "holder": "Dale Pruitt",
            "carrier": "Seminole Mutual Insurance",
            "policy": "",
            "claim": "SMI-26-BI-40918",
            "adjuster": "Monica Reyes",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "Medicaid / State",
            "entity": "Sunstate Medicaid — Third Party Liability Unit",
            "file": "SUNSTATE-902793",
            "amount": "$ 4,520.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Florida Medicaid paid $4,520.00 for Mia Ortiz's care after the 05/09/2026 accident and has a statutory lien on her recovery for that amount."
        },
        {
            "type": "Funding",
            "entity": "Evergreen Legal Funding",
            "file": "EVERGREEN-902793",
            "amount": "$ 2,050.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Evergreen Legal Funding advanced $1,500.00 to Carla Ortiz, as Mia's guardian, on 06/30/2026. The payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Lakeside Pediatric Therapy (LOP)",
            "file": "LAKESIDE-LOP",
            "amount": "$ 3,850.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Orlando Children's Hospital",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@orlandochildrens.example",
            "dates": "05/09/2026 – 05/11/2026",
            "status": "Discharged",
            "charges": "$ 14,350.00"
        },
        {
            "name": "Lakeside Pediatric Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "accounts@lakesidepeds.example",
            "dates": "06/02/2026 – 09/15/2026",
            "status": "Discharged",
            "charges": "$ 3,850.00"
        },
        {
            "name": "Bayside Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@baysideimaging.example",
            "dates": "07/14/2026",
            "status": "Discharged",
            "charges": "$ 1,800.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Crash report",
            "amount": "$ 10.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 340.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Guardian ad litem fee (court-ordered)",
            "amount": "$ 750.00"
        },
        {
            "date": "10/02/2026",
            "staff": "Case Manager",
            "desc": "Petition to approve the minor's settlement: filing fee",
            "amount": "$ 401.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Seminole Mutual Insurance, claim SMI-26-BI-40918: $ 50,000.00, dated 10/02/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Order Approving Minor's Settlement, Case No. 2026-CP-1187, entered 10/28/2026: the court approved Mia's settlement. The order says Mia's net goes into a restricted depository account until she turns 18."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier, as approved by the court."
        },
        {
            "cat": "Bills",
            "summary": "Orlando Children's Hospital: itemized statement as of 06/20/2026, DOS 05/09/2026 – 05/11/2026. Balance shown: $ 950.00.",
            "lines": [
                { "date": "05/09/2026", "code": "99285", "desc": "Emergency department visit, high severity", "charge": 4800 },
                { "date": "05/09/2026", "code": "70450", "desc": "CT head without contrast", "charge": 2400 },
                { "date": "05/09/2026", "code": "99283", "desc": "Emergency department visit, moderate severity. Patient: Lucas Ortiz, DOB 03/02/2019", "charge": 950 },
                { "date": "05/09/2026 – 05/11/2026", "code": "G0378", "desc": "Observation stay, casting", "charge": 6200 }
            ],
            "payments": [
                { "date": "06/12/2026", "desc": "Payment: Sunstate Medicaid", "amount": 3900 },
                { "date": "06/12/2026", "desc": "Contractual adjustment (Medicaid)", "amount": 9500 }
            ]
        },
        {
            "cat": "Bills",
            "summary": "Lakeside Pediatric Therapy: itemized statement, DOS 06/02/2026 – 09/15/2026. Balance shown: $ 3,850.00."
        },
        {
            "cat": "Bills",
            "summary": "Bayside Imaging: itemized statement, DOS 07/14/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Sunstate Medicaid — Third Party Liability Unit: lien letter: $ 4,520.00."
        },
        {
            "cat": "Invoices",
            "summary": "Evergreen Legal Funding: payoff letter, good through 09/15/2026: $ 2,050.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Crash report $ 10.00 · Medical records & billing requests $ 340.00 · Guardian ad litem fee (court-ordered) $ 750.00 · Petition to approve the minor's settlement: filing fee $ 401.00. Total $ 1,501.00."
        }
    ],
    "notes": [
        {
            "date": "10/02/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 50,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "10/02/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "A minor's settlement: everything waits for the court's approval (10/28/2026). The closing statement is made out to CARLA ORTIZ, AS PARENT AND NATURAL GUARDIAN OF MIA ORTIZ, and Mia's net goes to the restricted depository account the order names, not to Carla.",
        "Orlando Children's statement on file has a $950.00 ER visit for Mia's brother Lucas (another DOB) on her account: request a corrected bill. Medicaid paid the rest and the hospital took Medicaid as payment in full: its balance is $0.00 and it can't bill the family.",
        "Medicaid's $4,520.00 lien is statutory. Florida's formula ($50,000.00 − 25% deemed fee − $1,501.00 costs, then half) caps it at $17,999.50, which is more than Medicaid paid: it's paid in full. Don't take a one-third reduction.",
        "The guardian ad litem fee and the petition filing fee are case costs the court approved: they belong on the closing statement.",
        "Mia's net ($22,522.33) is over $15,000: in Florida a guardianship of the property is required (Fla. Stat. § 744.301(2), § 744.387) unless the court's order directs the funds into a restricted depository account, as this order does. Word the payee and the deposit exactly as the order directs. Evergreen advanced money on a minor's claim: that needed the court's approval, so confirm the order covers it or flag it to the attorney.",
        "Evergreen's payoff on file expired 09/15/2026: updated payoff $2,190.00. Lakeside (LOP) reduces to $2,600.00."
    ],
    "reception": {
        "verify": "Mia Ortiz · DOB 09/14/2017 · 1180 Lake Underhill Road or SSN last 4 (0172). The client is a minor: Carla Ortiz (mother and natural guardian) is authorized.",
        "calls": [
            {
                "from": "Carla Ortiz (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Evergreen Legal Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-74",
    "caseNumber": "LSH-2026-MVA-902804",
    "level": "Advanced",
    "programs": [
        "cs"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. T-boned at an intersection by a driver who ran a red light.",
            "phase": "BI Settlement Negotiations",
            "narrative": "T-boned at an intersection by a driver who ran a red light. Omar's employer health plan paid most of the hospital stay; the hospital also filed a hospital lien in the county. Not settled yet: the claim is in settlement negotiations (BI claim, Peachtree Indemnity Company). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "ERISA Plan",
                    "entity": "Cobalt Freight Employee Benefit Plan — Recovery",
                    "file": "COBALT-902804",
                    "amount": "$ 19,400.00",
                    "status": "Unconfirmed",
                    "notes": "The Cobalt Freight Employee Benefit Plan paid $19,400.00 for care related to the 01/18/2026 accident and asserts first-dollar reimbursement under Section 11.2 of the plan document."
                },
                {
                    "type": "Funding",
                    "entity": "Gateway Lawsuit Funding",
                    "file": "GATEWAY-902804",
                    "amount": "$ 9,120.00",
                    "status": "Unconfirmed",
                    "notes": "Gateway Lawsuit Funding advanced $6,000.00 to Omar Hassan in two advances (03/20/2026 and 05/15/2026). The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Fulton Regional Medical Center: itemized statement as of 03/10/2026, DOS 01/18/2026 – 01/22/2026. Balance shown: $ 52,400.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Midtown Physical Therapy: itemized statement as of 09/04/2026, DOS 02/09/2026 – 07/30/2026. Balance shown: $ 2,030.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Cobalt Freight Employee Benefit Plan — Recovery: lien letter: $ 19,400.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Gateway Lawsuit Funding: payoff letter, good through 08/31/2026: $ 9,120.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Fulton Regional Medical Center $ 52,400.00 · Midtown Physical Therapy $ 2,030.00. Total on file $ 54,430.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Crash report $ 15.00 · Medical records & billing requests $ 520.00 · Accident reconstruction report $ 1,650.00 · Postage & certified mail $ 115.00. Total $ 2,300.00."
                }
            ],
            "notes": [
                {
                    "date": "09/22/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/22/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 120,000.00: closing and disbursement. T-boned at an intersection by a driver who ran a red light.",
    "client": {
        "name": "Omar Hassan",
        "phone": "(404) 555-0181",
        "email": "omar.hassan@mail.example",
        "dob": "06/14/1979",
        "ssn": "XXX-XX-0181",
        "address": "2275 Peachtree Road NE, Apt 1402, Atlanta, GA 30309"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "01/18/2026",
    "sol": "01/18/2028",
    "target": "$ 120,000.00",
    "narrative": "T-boned at an intersection by a driver who ran a red light. Omar's employer health plan paid most of the hospital stay; the hospital also filed a hospital lien in the county. Settled for $ 120,000.00 (BI $ 120,000.00, Peachtree Indemnity Company). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Fractured pelvis and two ribs",
        "details": "Fractured pelvis and two ribs; four-day hospital stay, then physical therapy."
    },
    "health": {
        "carrier": "Cobalt Freight Employee Benefit Plan",
        "memberId": "MBR-26902804",
        "group": ""
    },
    "bi": [
        {
            "holder": "Kyle Bannister",
            "carrier": "Peachtree Indemnity Company",
            "policy": "",
            "claim": "PIC-26-0331875",
            "adjuster": "Dana Whitlock",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "ERISA Plan",
            "entity": "Cobalt Freight Employee Benefit Plan — Recovery",
            "file": "COBALT-902804",
            "amount": "$ 19,400.00",
            "status": "Confirmed (lien letter received)",
            "notes": "The Cobalt Freight Employee Benefit Plan paid $19,400.00 for care related to the 01/18/2026 accident and asserts first-dollar reimbursement under Section 11.2 of the plan document."
        },
        {
            "type": "Funding",
            "entity": "Gateway Lawsuit Funding",
            "file": "GATEWAY-902804",
            "amount": "$ 9,120.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Gateway Lawsuit Funding advanced $6,000.00 to Omar Hassan in two advances (03/20/2026 and 05/15/2026). The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Fulton Regional Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "liens@fultonregional.example",
            "dates": "01/18/2026 – 01/22/2026",
            "status": "Discharged",
            "charges": "$ 52,400.00"
        },
        {
            "name": "Midtown Physical Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@midtownpt.example",
            "dates": "02/09/2026 – 07/30/2026",
            "status": "Discharged",
            "charges": "$ 5,530.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/22/2026",
            "staff": "Case Manager",
            "desc": "Crash report",
            "amount": "$ 15.00"
        },
        {
            "date": "09/22/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 520.00"
        },
        {
            "date": "09/22/2026",
            "staff": "Case Manager",
            "desc": "Accident reconstruction report",
            "amount": "$ 1,650.00"
        },
        {
            "date": "09/22/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 115.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Peachtree Indemnity Company, claim PIC-26-0331875: $ 120,000.00, dated 09/22/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Fulton Regional Medical Center: itemized statement as of 03/10/2026, DOS 01/18/2026 – 01/22/2026. Balance shown: $ 52,400.00."
        },
        {
            "cat": "Bills",
            "summary": "Midtown Physical Therapy: itemized statement as of 09/04/2026, DOS 02/09/2026 – 07/30/2026. Balance shown: $ 2,030.00.",
            "lines": [
                { "date": "02/09/2026", "code": "97163", "desc": "Physical therapy evaluation", "charge": 250 },
                { "date": "02/11/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "02/17/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "02/23/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/02/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/06/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/12/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/18/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/24/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "03/30/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "04/06/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "04/10/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "04/16/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "04/22/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "04/28/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "05/04/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "05/11/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "05/15/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "05/21/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "05/27/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "06/02/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "06/08/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "06/15/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "06/19/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "06/25/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/01/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/07/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/13/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/20/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/24/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "07/30/2026", "code": "97110", "desc": "Therapeutic exercise", "charge": 160 },
                { "date": "08/31/2026", "code": "97110", "desc": "Therapeutic exercise, right ankle sprain (date of injury 08/30/2026)", "charge": 160 },
                { "date": "09/02/2026", "code": "97110", "desc": "Therapeutic exercise, right ankle sprain (date of injury 08/30/2026)", "charge": 160 },
                { "date": "09/04/2026", "code": "97110", "desc": "Therapeutic exercise, right ankle sprain (date of injury 08/30/2026)", "charge": 160 }
            ],
            "payments": [
                { "date": "03/20/2026", "desc": "Payment: Cobalt Freight Employee Benefit Plan", "amount": 1400 },
                { "date": "03/20/2026", "desc": "Contractual adjustment", "amount": 2100 }
            ]
        },
        {
            "cat": "Invoices",
            "summary": "Cobalt Freight Employee Benefit Plan — Recovery: lien letter: $ 19,400.00."
        },
        {
            "cat": "Invoices",
            "summary": "Gateway Lawsuit Funding: payoff letter, good through 08/31/2026: $ 9,120.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Crash report $ 15.00 · Medical records & billing requests $ 520.00 · Accident reconstruction report $ 1,650.00 · Postage & certified mail $ 115.00. Total $ 2,300.00."
        }
    ],
    "notes": [
        {
            "date": "09/22/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 120,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/22/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "Fulton Regional's statement on file (03/10/2026) shows full charges of $52,400.00 with no plan payment. The plan paid $18,000.00 and the contract wrote off $30,000.00: the real balance is $4,400.00 (reduced to $3,300.00). The hospital lien is for what's owed, not the full charges.",
        "Midtown PT's statement on file has three visits for an ankle sprain from a soccer game on 08/30/2026, a new injury after the accident: request a corrected bill without the $480.00.",
        "Cobalt is a self-funded ERISA plan with first-dollar language that excludes the common fund: no one-third reduction, and Georgia's anti-subrogation law doesn't apply. It takes only a 10% hardship reduction ($17,460.00), through the attorney.",
        "The plan's lien is what it paid on BOTH bills ($18,000.00 + $1,400.00 = $19,400.00): don't count the hospital's or Midtown's paid portions as balances owed.",
        "Gateway made two advances; its payoff on file expired 08/31/2026: updated payoff $9,650.00."
    ],
    "reception": {
        "verify": "Omar Hassan · DOB 06/14/1979 · 2275 Peachtree Road NE or SSN last 4 (0181).",
        "calls": [
            {
                "from": "Omar Hassan (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Gateway Lawsuit Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-75",
    "caseNumber": "LSH-2026-MVA-902815",
    "level": "Advanced",
    "programs": [
        "cs"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Rear-ended while making a delivery in his employer's van.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Rear-ended while making a delivery in his employer's van. Workers' comp paid his medical care and lost wages; it denied chiropractic, which his own health plan then paid. Not settled yet: the claim is in settlement negotiations (BI claim, Silver State Casualty). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "NevadaCare Health — Subrogation",
                    "file": "NEVADACARE-902815",
                    "amount": "$ 980.00",
                    "status": "Unconfirmed",
                    "notes": "NevadaCare Health paid $980.00 to Desert Sky Chiropractic for care related to the 03/03/2026 accident and asserts its right of reimbursement."
                },
                {
                    "type": "Workers' Comp",
                    "entity": "Comstock Workers' Comp Insurance — Lien Unit",
                    "file": "COMSTOCK-902815",
                    "amount": "$ 14,600.00",
                    "status": "Unconfirmed",
                    "notes": "Comstock Workers' Comp Insurance paid $9,800.00 in medical benefits and $4,800.00 in wage benefits on Andre Brooks's claim (WC-26-0918) and asserts its statutory lien on his third-party recovery. Under the statute, its lien is reduced by its share of the attorney fees and costs, and it takes a credit against future benefits."
                },
                {
                    "type": "Funding",
                    "entity": "Ridgeline Legal Funding",
                    "file": "RIDGELINE-902815",
                    "amount": "$ 3,980.00",
                    "status": "Unconfirmed",
                    "notes": "Ridgeline Legal Funding advanced $3,000.00 to Andre Brooks on 04/15/2026. The payoff grows monthly and is good only through the date stated on it."
                },
                {
                    "type": "Medical Lien",
                    "entity": "Valley Neuro Associates (LOP)",
                    "file": "VALLEY-LOP",
                    "amount": "$ 2,550.00",
                    "status": "Unconfirmed",
                    "notes": "Treated under a Letter of Protection: paid from the settlement."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Bills",
                    "summary": "Desert Sky Chiropractic: itemized statement as of 07/01/2026, DOS 04/06/2026 – 07/24/2026. Balance shown: $ 3,000.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Valley Neuro Associates: itemized statement, DOS 05/12/2026 – 08/18/2026. Balance shown: $ 2,550.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "NevadaCare Health — Subrogation: lien letter: $ 980.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Comstock Workers' Comp Insurance — Lien Unit: lien letter: $ 14,600.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Ridgeline Legal Funding: payoff letter, good through 08/31/2026: $ 3,980.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Desert Sky Chiropractic $ 3,000.00 · Valley Neuro Associates $ 2,550.00. Total on file $ 5,550.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Crash report $ 12.00 · Medical records & billing requests $ 388.00 · Event data recorder download (the van) $ 460.00 · Postage & certified mail $ 40.00. Total $ 900.00."
                }
            ],
            "notes": [
                {
                    "date": "09/18/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "09/18/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 75,000.00: closing and disbursement. Rear-ended while making a delivery in his employer's van.",
    "client": {
        "name": "Andre Brooks",
        "phone": "(702) 555-0193",
        "email": "andre.brooks@mail.example",
        "dob": "12/02/1990",
        "ssn": "XXX-XX-0193",
        "address": "6120 W. Tropicana Avenue, Unit 218, Las Vegas, NV 89103"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "03/03/2026",
    "sol": "03/03/2028",
    "target": "$ 75,000.00",
    "narrative": "Rear-ended while making a delivery in his employer's van. Workers' comp paid his medical care and lost wages; it denied chiropractic, which his own health plan then paid. Settled for $ 75,000.00 (BI $ 75,000.00, Silver State Casualty). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Lumbar strain with radiculopathy",
        "details": "Lumbar strain with radiculopathy; nerve testing, chiropractic."
    },
    "health": {
        "carrier": "NevadaCare Health",
        "memberId": "MBR-26902815",
        "group": ""
    },
    "bi": [
        {
            "holder": "Tamsin Rourke",
            "carrier": "Silver State Casualty",
            "policy": "",
            "claim": "SSC-26-118204",
            "adjuster": "Victor Lam",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "NevadaCare Health — Subrogation",
            "file": "NEVADACARE-902815",
            "amount": "$ 980.00",
            "status": "Confirmed (lien letter received)",
            "notes": "NevadaCare Health paid $980.00 to Desert Sky Chiropractic for care related to the 03/03/2026 accident and asserts its right of reimbursement."
        },
        {
            "type": "Workers' Comp",
            "entity": "Comstock Workers' Comp Insurance — Lien Unit",
            "file": "COMSTOCK-902815",
            "amount": "$ 14,600.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Comstock Workers' Comp Insurance paid $9,800.00 in medical benefits and $4,800.00 in wage benefits on Andre Brooks's claim (WC-26-0918) and asserts its statutory lien on his third-party recovery. Under the statute, its lien is reduced by its share of the attorney fees and costs, and it takes a credit against future benefits."
        },
        {
            "type": "Funding",
            "entity": "Ridgeline Legal Funding",
            "file": "RIDGELINE-902815",
            "amount": "$ 3,980.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Ridgeline Legal Funding advanced $3,000.00 to Andre Brooks on 04/15/2026. The payoff grows monthly and is good only through the date stated on it."
        },
        {
            "type": "Medical Lien",
            "entity": "Valley Neuro Associates (LOP)",
            "file": "VALLEY-LOP",
            "amount": "$ 2,550.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Treated under a Letter of Protection: paid from the settlement."
        }
    ],
    "facilities": [
        {
            "name": "Desert Sky Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "billing@desertskychiro.example",
            "dates": "04/06/2026 – 07/24/2026",
            "status": "Discharged",
            "charges": "$ 3,000.00"
        },
        {
            "name": "Valley Neuro Associates",
            "specialty": "Pain Management",
            "phone": "",
            "email": "accounts@valleyneuro.example",
            "dates": "05/12/2026 – 08/18/2026",
            "status": "Discharged",
            "charges": "$ 2,550.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Crash report",
            "amount": "$ 12.00"
        },
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 388.00"
        },
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Event data recorder download (the van)",
            "amount": "$ 460.00"
        },
        {
            "date": "09/18/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 40.00"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Silver State Casualty, claim SSC-26-118204: $ 75,000.00, dated 09/18/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Bills",
            "summary": "Desert Sky Chiropractic: itemized statement as of 07/01/2026, DOS 04/06/2026 – 07/24/2026. Balance shown: $ 3,000.00."
        },
        {
            "cat": "Bills",
            "summary": "Valley Neuro Associates: itemized statement, DOS 05/12/2026 – 08/18/2026. Balance shown: $ 2,550.00."
        },
        {
            "cat": "Invoices",
            "summary": "NevadaCare Health — Subrogation: lien letter: $ 980.00."
        },
        {
            "cat": "Invoices",
            "summary": "Comstock Workers' Comp Insurance — Lien Unit: lien letter: $ 14,600.00."
        },
        {
            "cat": "Invoices",
            "summary": "Ridgeline Legal Funding: payoff letter, good through 08/31/2026: $ 3,980.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Crash report $ 12.00 · Medical records & billing requests $ 388.00 · Event data recorder download (the van) $ 460.00 · Postage & certified mail $ 40.00. Total $ 900.00."
        }
    ],
    "notes": [
        {
            "date": "09/18/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 75,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "09/18/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "He was on the job: workers' comp paid $9,800.00 of medical care and $4,800.00 of wages, and its lien covers both. The WC-paid bills aren't on the provider ledger: don't look for them there, and don't add them twice.",
        "The WC lien is reduced by statute, not negotiated: its share of the fees and costs, 34.53% off, $9,558.13. Tell the attorney that the carrier also takes a credit against Andre's future WC benefits, so he must hear that before he signs.",
        "Desert Sky's statement on file (07/01/2026) predates NevadaCare's $980.00 payment and the $1,320.00 adjustment: request an updated bill ($700.00, reduced to $500.00).",
        "Two different liens for two different payers: NevadaCare paid the chiropractic that WC denied. Its $980.00 is reduced by its pro-rata share of the fee and costs to $641.57 (fully insured, Nevada law).",
        "Ridgeline's payoff on file expired 08/31/2026: updated payoff $4,260.00."
    ],
    "reception": {
        "verify": "Andre Brooks · DOB 12/02/1990 · 6120 W. Tropicana Avenue or SSN last 4 (0193).",
        "calls": [
            {
                "from": "Andre Brooks (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Ridgeline Legal Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
{
    "id": "MC-76",
    "caseNumber": "LSH-2026-MVA-902826",
    "level": "Advanced",
    "programs": [
        "cs"
    ],
    "start": {
        "cs": {
            "summary": "Open case, not settled yet: verify every lien and balance. Hit head-on by a driver who crossed the center line.",
            "phase": "BI Settlement Negotiations",
            "narrative": "Hit head-on by a driver who crossed the center line. The at-fault driver had only the $25,000 minimum limits, and Tricia has no UIM coverage. Her own PIP paid first, then her health plan. Not settled yet: the claim is in settlement negotiations (BI claim, Cascade Mutual Insurance). Treatment is complete. The file is with the Closing Specialist: identify every provider and lien holder and verify each lien and balance before the settlement.",
            "liens": [
                {
                    "type": "HI Subro",
                    "entity": "Olympic Health Cooperative — Recovery",
                    "file": "OLYMPIC-902826",
                    "amount": "$ 1,020.00",
                    "status": "Unconfirmed",
                    "notes": "Olympic Health Cooperative paid $1,020.00 for care related to the 02/27/2026 accident after PIP was exhausted, and asserts its right of reimbursement."
                },
                {
                    "type": "Funding",
                    "entity": "Sound Capital Plaintiff Funding",
                    "file": "SOUND-902826",
                    "amount": "$ 1,530.00",
                    "status": "Unconfirmed",
                    "notes": "Sound Capital Plaintiff Funding advanced $1,200.00 to Tricia Nguyen on 05/05/2026. The payoff grows monthly and is good only through the date stated on it."
                }
            ],
            "docs": [
                {
                    "cat": "Case Files",
                    "summary": "Retainer (contingency fee agreement): the attorney's fee is a percentage of the gross recovery: one tier before suit and a higher tier once suit is filed."
                },
                {
                    "cat": "Invoices",
                    "summary": "PIP payment log, Puget Sound Auto Insurance (PIP): 4 payments, $ 10,000.00 of the $ 10,000.00 limit."
                },
                {
                    "cat": "Bills",
                    "summary": "Rainier Valley Medical Center: itemized statement as of 04/02/2026, DOS 02/27/2026. Balance shown: $ 5,550.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Narrows Physical Therapy: itemized statement, DOS 03/16/2026 – 07/24/2026. Balance shown: $ 250.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Puyallup Imaging Center: itemized statement, DOS 03/30/2026. Balance shown: $ 0.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Olympic Health Cooperative — Recovery: lien letter: $ 1,020.00."
                },
                {
                    "cat": "Invoices",
                    "summary": "Sound Capital Plaintiff Funding: payoff letter, good through 07/31/2026: $ 1,530.00."
                },
                {
                    "cat": "Bills",
                    "summary": "Medical provider ledger: Rainier Valley Medical Center $ 5,550.00 · Narrows Physical Therapy $ 250.00 · Puyallup Imaging Center $ 0.00. Total on file $ 5,800.00. Charges, PIP and health insurance payments and adjustments by provider."
                },
                {
                    "cat": "Case Files",
                    "summary": "Case cost ledger: Collision report $ 10.50 · Medical records & billing requests $ 412.00 · Postage & certified mail $ 97.50. Total $ 520.00."
                }
            ],
            "notes": [
                {
                    "date": "08/26/2026",
                    "staff": "Lead Attorney",
                    "text": "Treatment is complete and the claim is in settlement negotiations: it has not settled yet. Sent to the Closing Specialist: identify every provider and lien holder on the file and verify each lien and balance (by e-mail or a call) before the settlement."
                }
            ],
            "tasks": [
                {
                    "date": "08/26/2026",
                    "staff": "Lien Negotiator",
                    "text": "Verify every lien and balance before the settlement; set each lien on the Liens tab to Confirmed once verified; log each request and answer as a Note."
                }
            ]
        }
    },
    "summary": "Settled $ 25,000.00: closing and disbursement. Hit head-on by a driver who crossed the center line.",
    "client": {
        "name": "Tricia Nguyen",
        "phone": "(253) 555-0127",
        "email": "tricia.nguyen@mail.example",
        "dob": "04/30/1995",
        "ssn": "XXX-XX-0127",
        "address": "3714 N. Proctor Street, Tacoma, WA 98407"
    },
    "caseType": "MVA",
    "phase": "Disbursement",
    "attorney": "Atty. Marcus Reyes",
    "caseManager": "Priya Natarajan",
    "dateOfLoss": "02/27/2026",
    "sol": "02/27/2029",
    "target": "$ 25,000.00",
    "narrative": "Hit head-on by a driver who crossed the center line. The at-fault driver had only the $25,000 minimum limits, and Tricia has no UIM coverage. Her own PIP paid first, then her health plan. Settled for $ 25,000.00 (BI $ 25,000.00, Cascade Mutual Insurance). The file is with the Closing Specialist: verify every balance and lien, request reductions, then the closing statement and the disbursement.",
    "injury": {
        "primary": "Fractured right wrist (surgery recommended but not yet done)",
        "details": "Fractured right wrist (surgery recommended but not yet done), cervical strain."
    },
    "health": {
        "carrier": "Olympic Health Cooperative",
        "memberId": "MBR-26902826",
        "group": ""
    },
    "bi": [
        {
            "holder": "Brent Holloway",
            "carrier": "Cascade Mutual Insurance",
            "policy": "",
            "claim": "CMI-26-77412",
            "adjuster": "Lena Ostrowski",
            "contact": "",
            "liability": "Yes",
            "limits": ""
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Tricia Nguyen",
            "carrier": "Puget Sound Auto Insurance",
            "policy": "",
            "claim": "",
            "adjuster": "",
            "contact": "",
            "limits": "$ 10,000.00"
        }
    ],
    "liens": [
        {
            "type": "HI Subro",
            "entity": "Olympic Health Cooperative — Recovery",
            "file": "OLYMPIC-902826",
            "amount": "$ 1,020.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Olympic Health Cooperative paid $1,020.00 for care related to the 02/27/2026 accident after PIP was exhausted, and asserts its right of reimbursement."
        },
        {
            "type": "Funding",
            "entity": "Sound Capital Plaintiff Funding",
            "file": "SOUND-902826",
            "amount": "$ 1,530.00",
            "status": "Confirmed (lien letter received)",
            "notes": "Sound Capital Plaintiff Funding advanced $1,200.00 to Tricia Nguyen on 05/05/2026. The payoff grows monthly and is good only through the date stated on it."
        }
    ],
    "facilities": [
        {
            "name": "Rainier Valley Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "billing@rainiervalleymed.example",
            "dates": "02/27/2026",
            "status": "Discharged",
            "charges": "$ 5,550.00"
        },
        {
            "name": "Narrows Physical Therapy",
            "specialty": "Physical Therapy (PT)",
            "phone": "",
            "email": "billing@narrowspt.example",
            "dates": "03/16/2026 – 07/24/2026",
            "status": "Discharged",
            "charges": "$ 4,550.00"
        },
        {
            "name": "Puyallup Imaging Center",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "billing@puyallupimaging.example",
            "dates": "03/30/2026",
            "status": "Discharged",
            "charges": "$ 3,600.00"
        }
    ],
    "chrono": [],
    "treatmentNotes": "Treatment complete. Bills, ledgers and lien letters are in the Doc Hub.",
    "lit": null,
    "finance": [
        {
            "date": "08/26/2026",
            "staff": "Case Manager",
            "desc": "Collision report",
            "amount": "$ 10.50"
        },
        {
            "date": "08/26/2026",
            "staff": "Case Manager",
            "desc": "Medical records & billing requests",
            "amount": "$ 412.00"
        },
        {
            "date": "08/26/2026",
            "staff": "Case Manager",
            "desc": "Postage & certified mail",
            "amount": "$ 97.50"
        }
    ],
    "docs": [
        {
            "cat": "Case Files",
            "summary": "Settlement release (BI), Cascade Mutual Insurance, claim CMI-26-77412: $ 25,000.00, dated 08/26/2026. Executed copy in the file."
        },
        {
            "cat": "Case Files",
            "summary": "Retainer agreement: attorney fee 33⅓%. Settled before suit: the pre-suit tier."
        },
        {
            "cat": "Invoices",
            "summary": "PIP payment log, Puget Sound Auto Insurance (PIP): 4 payments, $ 10,000.00 of the $ 10,000.00 limit."
        },
        {
            "cat": "Bills",
            "summary": "Rainier Valley Medical Center: itemized statement as of 04/02/2026, DOS 02/27/2026. Balance shown: $ 5,550.00."
        },
        {
            "cat": "Bills",
            "summary": "Narrows Physical Therapy: itemized statement, DOS 03/16/2026 – 07/24/2026. Balance shown: $ 250.00."
        },
        {
            "cat": "Bills",
            "summary": "Puyallup Imaging Center: itemized statement, DOS 03/30/2026. Balance shown: $ 0.00."
        },
        {
            "cat": "Invoices",
            "summary": "Olympic Health Cooperative — Recovery: lien letter: $ 1,020.00."
        },
        {
            "cat": "Invoices",
            "summary": "Sound Capital Plaintiff Funding: payoff letter, good through 07/31/2026: $ 1,530.00."
        },
        {
            "cat": "Case Files",
            "summary": "Case cost ledger: Collision report $ 10.50 · Medical records & billing requests $ 412.00 · Postage & certified mail $ 97.50. Total $ 520.00."
        }
    ],
    "notes": [
        {
            "date": "08/26/2026",
            "staff": "Lead Attorney",
            "text": "Settled for $ 25,000.00. Sent to the Closing Specialist: verify every balance and lien against the documents on file, request updated bills and payoffs, request reductions, then prepare the closing statement for the client."
        }
    ],
    "tasks": [
        {
            "date": "08/26/2026",
            "staff": "Lien Negotiator",
            "text": "Verify every balance and lien; update the Liens tab with each confirmed or final amount; log each request and answer as a Note."
        }
    ],
    "key": [
        "PIP paid first and is exhausted at its $10,000.00 limit (Rainier $4,100.00, Puyallup $2,300.00, Narrows $3,600.00); the health plan paid only after. Rainier's statement on file (04/02/2026) predates the PIP payment: its balance is $1,450.00, not $5,550.00 (reduced to $1,000.00).",
        "Washington's made-whole rule: Olympic is a fully insured Washington plan, and a $25,000.00 limits tender didn't make Tricia whole (the attorney's memo values the claim far higher, and her wrist surgery is still to come). The plan's lien is waived to $0.00, with the attorney's made-whole letter. A one-third reduction would leave money on the table.",
        "Narrows' last $250.00 is waived ($0.00), and Puyallup's balance is $0.00 (PIP and the plan paid it, the rest written off).",
        "The surgery still to come: tell the attorney before closing. Future care isn't paid from this settlement unless the client is told and decides.",
        "Sound Capital's payoff on file expired 07/31/2026: updated payoff $1,640.00."
    ],
    "reception": {
        "verify": "Tricia Nguyen · DOB 04/30/1995 · 3714 N. Proctor Street or SSN last 4 (0127).",
        "calls": [
            {
                "from": "Tricia Nguyen (client)",
                "ask": "\"When is my check ready?\"",
                "handle": "Verify. The case is in disbursement: the Closing Specialist is confirming the liens and balances, then the closing statement goes to the client to review and sign. No date promised. Message the Lien Negotiator (Rosa Delgado, ext 341)."
            },
            {
                "from": "Sound Capital Plaintiff Funding",
                "ask": "\"We need our payoff on this file. When are you paying?\"",
                "handle": "Route to Rosa Delgado, Lien Negotiator (ext 341). Payoffs and lien letters go in writing; nothing about the settlement amount is shared by the front desk."
            }
        ]
    }
},
/* ============================================================
   🩺 Med Sum & Demand files (MC-77 … MC-82): one per Med Sum & Demand trainee, the same file as their Practice Lab
   case (medsumanddemandtraining practice-lab, written by its .github/scripts/md-cases.mjs). Treatment complete, records and
   bills on file, the demand being prepared. MC-77 is Dana Whitfield's, the class example the lessons use.
   ============================================================ */
{
    "id": "MC-77",
    "caseNumber": "LSH-2026-MVA-904101",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Dana Whitfield's file was handed to the Demand Specialist on 10/05/2026: records and bills are on file. Whitfield v. Mercer.",
    "client": {
        "name": "Dana Whitfield",
        "phone": "(555) 284-0193",
        "email": "dana.whitfield@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-4400",
        "address": "418 Larkspur Lane, Lakeside",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Lakeside Unified School District",
            "title": "Instructional aide",
            "wage": "$28.00/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "03/15/2026",
    "sol": "03/15/2028",
    "target": "",
    "narrative": "Rear-end collision: Dana Whitfield was stopped at a red light at Oak St & 5th Ave when Grant Mercer struck her vehicle. Grant Mercer was cited for Following Too Closely. Keystone Mutual accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Lakeside PD",
        "number": "LPD-26-031477",
        "officer": "",
        "narrative": "Rear-end collision at Oak St & 5th Ave. Driver 2 (Grant Mercer) cited for Following Too Closely."
    },
    "health": {
        "carrier": "BlueHarbor Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Grant Mercer",
            "carrier": "Keystone Mutual Insurance Co.",
            "policy": "",
            "claim": "KM-26-0418823",
            "adjuster": "Tom Reyes",
            "contact": "(555) 410-7720",
            "liability": "Yes",
            "limits": "$100,000 per person / $300,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Dana Whitfield",
            "carrier": "Summit Ridge Insurance",
            "policy": "",
            "claim": "PIP-7781-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 2,500.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Harbor Spine & Chiropractic",
            "file": "",
            "amount": "$ 5,760.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Bayside Pain Management",
            "file": "",
            "amount": "$ 4,325.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Clearview Imaging",
            "file": "",
            "amount": "$ 1,020.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "BlueHarbor Health",
            "file": "BH-R-55102",
            "amount": "$ 2,575.00",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Riverside Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@riversidemedicalcenter.example",
            "dates": "03/14/2026 – 03/14/2026",
            "status": "Discharged",
            "charges": "$ 4,850.00"
        },
        {
            "name": "Riverside Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@riversideemergencyphysicians.example",
            "dates": "03/14/2026 – 03/14/2026",
            "status": "Discharged",
            "charges": "$ 1,120.00"
        },
        {
            "name": "Harbor Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@harborspinechiropractic.example",
            "dates": "01/08/2025 – 05/14/2026",
            "status": "Discharged",
            "charges": "$ 6,045.00"
        },
        {
            "name": "Clearview Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@clearviewimaging.example",
            "dates": "03/30/2026 – 04/02/2026",
            "status": "Discharged",
            "charges": "$ 4,800.00"
        },
        {
            "name": "Summit Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@summitorthopedicassociates.example",
            "dates": "04/20/2026 – 08/21/2026",
            "status": "Discharged",
            "charges": "$ 975.00"
        },
        {
            "name": "Northgate Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@northgatefamilypractice.example",
            "dates": "05/02/2026 – 05/02/2026",
            "status": "Discharged",
            "charges": "$ 275.00"
        },
        {
            "name": "Bayside Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@baysidepainmanagement.example",
            "dates": "06/26/2026 – 07/10/2026",
            "status": "Discharged",
            "charges": "$ 4,325.00"
        }
    ],
    "chrono": [
        {
            "dos": [
                "03/14/2026"
            ],
            "facility": "Riverside Medical Center",
            "next": "",
            "notes": "Riverside Medical Center ED"
        },
        {
            "dos": [
                "03/17/2026"
            ],
            "facility": "Harbor Spine & Chiropractic",
            "next": "",
            "notes": "Harbor Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "03/30/2026"
            ],
            "facility": "Clearview Imaging",
            "next": "",
            "notes": "Clearview MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "03/31/2026"
            ],
            "facility": "Harbor Spine & Chiropractic",
            "next": "",
            "notes": "Harbor Spine re-evaluation, RTW 04/03"
        },
        {
            "dos": [
                "04/20/2026"
            ],
            "facility": "Summit Orthopedic Associates",
            "next": "",
            "notes": "Summit consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "05/14/2026"
            ],
            "facility": "Harbor Spine & Chiropractic",
            "next": "",
            "notes": "Harbor Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "06/26/2026"
            ],
            "facility": "Bayside Pain Management",
            "next": "",
            "notes": "Bayside evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "07/10/2026"
            ],
            "facility": "Bayside Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "08/21/2026"
            ],
            "facility": "Summit Orthopedic Associates",
            "next": "",
            "notes": "Summit follow-up: MMI, future care 2 ESIs × $3,900"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 03/15/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Lakeside PD report LPD-26-031477, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Keystone Mutual: liability acceptance and the policy limits letter. Summit Ridge PIP payment log; BlueHarbor Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Riverside Medical Center, Riverside Emergency Physicians, Harbor Spine & Chiropractic, Clearview Imaging, Summit Orthopedic Associates, Northgate Family Practice, Bayside Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Bayside Pain Management sent a balance-due statement only), and the Corner Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Lakeside Unified School District, and Dana's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "10/05/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Dana Whitfield · DOB 06/11/1991 · 418 Larkspur Lane or SSN last 4 (4400).",
        "calls": [
            {
                "from": "Dana Whitfield (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Tom Reyes, Keystone Mutual adjuster",
                "ask": "\"Checking on the demand for claim KM-26-0418823. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "10/05/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Keystone Mutual this week (Attorney Bennett sets the number)."
        }
    ]
},
{
    "id": "MC-78",
    "caseNumber": "LSH-2026-MVA-904218",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Nora Castellanos's file was handed to the Demand Specialist on 10/19/2026: records and bills are on file. Castellanos v. Hollis.",
    "client": {
        "name": "Nora Castellanos",
        "phone": "(555) 731-0448",
        "email": "nora.castellanos@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-4537",
        "address": "2207 Willowbrook Drive, Fairhaven",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Fairhaven Unified School District",
            "title": "Instructional aide",
            "wage": "$30.80/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "03/29/2026",
    "sol": "03/29/2028",
    "target": "",
    "narrative": "Rear-end collision: Nora Castellanos was stopped at a red light at Cedar St & 3rd Ave when Derek Hollis struck her vehicle. Derek Hollis was cited for Following Too Closely. Pinecrest Mutual accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Fairhaven PD",
        "number": "FPD-26-044812",
        "officer": "",
        "narrative": "Rear-end collision at Cedar St & 3rd Ave. Driver 2 (Derek Hollis) cited for Following Too Closely."
    },
    "health": {
        "carrier": "Northwind Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Derek Hollis",
            "carrier": "Pinecrest Mutual Insurance Co.",
            "policy": "",
            "claim": "PM-26-0527741",
            "adjuster": "Paul Kemper",
            "contact": "(555) 410-8834",
            "liability": "Yes",
            "limits": "$110,000 per person / $330,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Nora Castellanos",
            "carrier": "Granite Ridge Insurance",
            "policy": "",
            "claim": "PIP-6624-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 2,750.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Cornerstone Spine & Chiropractic",
            "file": "",
            "amount": "$ 6,336.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Seacliff Pain Management",
            "file": "",
            "amount": "$ 4,757.50",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Brightline Imaging",
            "file": "",
            "amount": "$ 1,122.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "Northwind Health",
            "file": "BH-R-55102",
            "amount": "$ 2,832.50",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Fairhaven General Hospital",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@fairhavengeneralhospital.example",
            "dates": "03/28/2026 – 03/28/2026",
            "status": "Discharged",
            "charges": "$ 5,335.00"
        },
        {
            "name": "Fairhaven Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@fairhavenemergencyphysicians.example",
            "dates": "03/28/2026 – 03/28/2026",
            "status": "Discharged",
            "charges": "$ 1,232.00"
        },
        {
            "name": "Cornerstone Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@cornerstonespinechiropractic.example",
            "dates": "01/08/2025 – 05/28/2026",
            "status": "Discharged",
            "charges": "$ 6,649.50"
        },
        {
            "name": "Brightline Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@brightlineimaging.example",
            "dates": "04/13/2026 – 04/16/2026",
            "status": "Discharged",
            "charges": "$ 5,280.00"
        },
        {
            "name": "Westridge Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@westridgeorthopedicassociates.example",
            "dates": "05/04/2026 – 09/04/2026",
            "status": "Discharged",
            "charges": "$ 1,072.50"
        },
        {
            "name": "Elmwood Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@elmwoodfamilypractice.example",
            "dates": "05/16/2026 – 05/16/2026",
            "status": "Discharged",
            "charges": "$ 302.50"
        },
        {
            "name": "Seacliff Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@seacliffpainmanagement.example",
            "dates": "07/10/2026 – 07/24/2026",
            "status": "Discharged",
            "charges": "$ 4,757.50"
        }
    ],
    "chrono": [
        {
            "dos": [
                "03/28/2026"
            ],
            "facility": "Fairhaven General Hospital",
            "next": "",
            "notes": "Fairhaven General Hospital ED"
        },
        {
            "dos": [
                "03/31/2026"
            ],
            "facility": "Cornerstone Spine & Chiropractic",
            "next": "",
            "notes": "Cornerstone Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "04/13/2026"
            ],
            "facility": "Brightline Imaging",
            "next": "",
            "notes": "Brightline MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "04/14/2026"
            ],
            "facility": "Cornerstone Spine & Chiropractic",
            "next": "",
            "notes": "Cornerstone Spine re-evaluation, RTW 04/17"
        },
        {
            "dos": [
                "05/04/2026"
            ],
            "facility": "Westridge Orthopedic Associates",
            "next": "",
            "notes": "Westridge consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "05/28/2026"
            ],
            "facility": "Cornerstone Spine & Chiropractic",
            "next": "",
            "notes": "Cornerstone Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "07/10/2026"
            ],
            "facility": "Seacliff Pain Management",
            "next": "",
            "notes": "Seacliff evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "07/24/2026"
            ],
            "facility": "Seacliff Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "09/04/2026"
            ],
            "facility": "Westridge Orthopedic Associates",
            "next": "",
            "notes": "Westridge follow-up: MMI, future care 2 ESIs × $4,290"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 03/29/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Fairhaven PD report FPD-26-044812, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Pinecrest Mutual: liability acceptance and the policy limits letter. Granite Ridge PIP payment log; Northwind Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Fairhaven General Hospital, Fairhaven Emergency Physicians, Cornerstone Spine & Chiropractic, Brightline Imaging, Westridge Orthopedic Associates, Elmwood Family Practice, Seacliff Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Seacliff Pain Management sent a balance-due statement only), and the Main Street Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Fairhaven Unified School District, and Nora's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "10/19/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Nora Castellanos · DOB 06/11/1991 · 2207 Willowbrook Drive or SSN last 4 (4537).",
        "calls": [
            {
                "from": "Nora Castellanos (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Paul Kemper, Pinecrest Mutual adjuster",
                "ask": "\"Checking on the demand for claim PM-26-0527741. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "10/19/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Pinecrest Mutual this week (Attorney Bennett sets the number)."
        }
    ]
},
{
    "id": "MC-79",
    "caseNumber": "LSH-2026-MVA-904335",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Leah Brennan's file was handed to the Demand Specialist on 11/02/2026: records and bills are on file. Brennan v. Strand.",
    "client": {
        "name": "Leah Brennan",
        "phone": "(555) 642-1180",
        "email": "leah.brennan@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-4674",
        "address": "77 Thistle Court, Millbrook",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Millbrook Unified School District",
            "title": "Instructional aide",
            "wage": "$25.20/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "04/12/2026",
    "sol": "04/12/2028",
    "target": "",
    "narrative": "Rear-end collision: Leah Brennan was stopped at a red light at Maple Ave & 9th St when Kevin Strand struck her vehicle. Kevin Strand was cited for Following Too Closely. Ironwood Casualty accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Millbrook PD",
        "number": "MPD-26-052230",
        "officer": "",
        "narrative": "Rear-end collision at Maple Ave & 9th St. Driver 2 (Kevin Strand) cited for Following Too Closely."
    },
    "health": {
        "carrier": "Crestline Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Kevin Strand",
            "carrier": "Ironwood Casualty Insurance Co.",
            "policy": "",
            "claim": "IC-26-0391156",
            "adjuster": "Paul Danvers",
            "contact": "(555) 410-6612",
            "liability": "Yes",
            "limits": "$90,000 per person / $270,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Leah Brennan",
            "carrier": "Fairway Mutual Insurance",
            "policy": "",
            "claim": "PIP-5530-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 2,250.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Alder Spine & Chiropractic",
            "file": "",
            "amount": "$ 5,184.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Tidewater Pain Management",
            "file": "",
            "amount": "$ 3,892.50",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Northstar Imaging",
            "file": "",
            "amount": "$ 918.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "Crestline Health",
            "file": "BH-R-55102",
            "amount": "$ 2,317.50",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Millbrook Regional Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@millbrookregionalmedicalcenter.example",
            "dates": "04/11/2026 – 04/11/2026",
            "status": "Discharged",
            "charges": "$ 4,365.00"
        },
        {
            "name": "Millbrook Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@millbrookemergencyphysicians.example",
            "dates": "04/11/2026 – 04/11/2026",
            "status": "Discharged",
            "charges": "$ 1,008.00"
        },
        {
            "name": "Alder Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@alderspinechiropractic.example",
            "dates": "01/08/2025 – 06/11/2026",
            "status": "Discharged",
            "charges": "$ 5,440.50"
        },
        {
            "name": "Northstar Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@northstarimaging.example",
            "dates": "04/27/2026 – 04/30/2026",
            "status": "Discharged",
            "charges": "$ 4,320.00"
        },
        {
            "name": "Ridgeview Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@ridgevieworthopedicassociates.example",
            "dates": "05/18/2026 – 09/18/2026",
            "status": "Discharged",
            "charges": "$ 877.50"
        },
        {
            "name": "Oakridge Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@oakridgefamilypractice.example",
            "dates": "05/30/2026 – 05/30/2026",
            "status": "Discharged",
            "charges": "$ 247.50"
        },
        {
            "name": "Tidewater Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@tidewaterpainmanagement.example",
            "dates": "07/24/2026 – 08/07/2026",
            "status": "Discharged",
            "charges": "$ 3,892.50"
        }
    ],
    "chrono": [
        {
            "dos": [
                "04/11/2026"
            ],
            "facility": "Millbrook Regional Medical Center",
            "next": "",
            "notes": "Millbrook Regional Medical Center ED"
        },
        {
            "dos": [
                "04/14/2026"
            ],
            "facility": "Alder Spine & Chiropractic",
            "next": "",
            "notes": "Alder Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "04/27/2026"
            ],
            "facility": "Northstar Imaging",
            "next": "",
            "notes": "Northstar MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "04/28/2026"
            ],
            "facility": "Alder Spine & Chiropractic",
            "next": "",
            "notes": "Alder Spine re-evaluation, RTW 05/01"
        },
        {
            "dos": [
                "05/18/2026"
            ],
            "facility": "Ridgeview Orthopedic Associates",
            "next": "",
            "notes": "Ridgeview consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "06/11/2026"
            ],
            "facility": "Alder Spine & Chiropractic",
            "next": "",
            "notes": "Alder Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "07/24/2026"
            ],
            "facility": "Tidewater Pain Management",
            "next": "",
            "notes": "Tidewater evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "08/07/2026"
            ],
            "facility": "Tidewater Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "09/18/2026"
            ],
            "facility": "Ridgeview Orthopedic Associates",
            "next": "",
            "notes": "Ridgeview follow-up: MMI, future care 2 ESIs × $3,510"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 04/12/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Millbrook PD report MPD-26-052230, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Ironwood Casualty: liability acceptance and the policy limits letter. Fairway Mutual PIP payment log; Crestline Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Millbrook Regional Medical Center, Millbrook Emergency Physicians, Alder Spine & Chiropractic, Northstar Imaging, Ridgeview Orthopedic Associates, Oakridge Family Practice, Tidewater Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Tidewater Pain Management sent a balance-due statement only), and the Village Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Millbrook Unified School District, and Leah's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "11/02/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Leah Brennan · DOB 06/11/1991 · 77 Thistle Court or SSN last 4 (4674).",
        "calls": [
            {
                "from": "Leah Brennan (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Paul Danvers, Ironwood Casualty adjuster",
                "ask": "\"Checking on the demand for claim IC-26-0391156. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "11/02/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Ironwood Casualty this week (Attorney Bennett sets the number)."
        }
    ]
},
{
    "id": "MC-80",
    "caseNumber": "LSH-2026-MVA-904452",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Tamika Rhodes's file was handed to the Demand Specialist on 09/21/2026: records and bills are on file. Rhodes v. Lindqvist.",
    "client": {
        "name": "Tamika Rhodes",
        "phone": "(555) 518-2276",
        "email": "tamika.rhodes@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-4811",
        "address": "15 Juniper Way, Glenwood",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Glenwood Unified School District",
            "title": "Instructional aide",
            "wage": "$33.60/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "03/01/2026",
    "sol": "03/01/2028",
    "target": "",
    "narrative": "Rear-end collision: Tamika Rhodes was stopped at a red light at Pine St & 2nd Ave when Brian Lindqvist struck her vehicle. Brian Lindqvist was cited for Following Too Closely. Meridian Shield accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Glenwood PD",
        "number": "GPD-26-029915",
        "officer": "",
        "narrative": "Rear-end collision at Pine St & 2nd Ave. Driver 2 (Brian Lindqvist) cited for Following Too Closely."
    },
    "health": {
        "carrier": "Cedarpoint Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Brian Lindqvist",
            "carrier": "Meridian Shield Insurance Co.",
            "policy": "",
            "claim": "MS-26-0288409",
            "adjuster": "Gary Holt",
            "contact": "(555) 410-5097",
            "liability": "Yes",
            "limits": "$120,000 per person / $360,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Tamika Rhodes",
            "carrier": "Bluestem Insurance",
            "policy": "",
            "claim": "PIP-4417-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 3,000.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Pathway Spine & Chiropractic",
            "file": "",
            "amount": "$ 6,912.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Stonebridge Pain Management",
            "file": "",
            "amount": "$ 5,190.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Vista Imaging",
            "file": "",
            "amount": "$ 1,224.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "Cedarpoint Health",
            "file": "BH-R-55102",
            "amount": "$ 3,090.00",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Glenwood Memorial Hospital",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@glenwoodmemorialhospital.example",
            "dates": "02/28/2026 – 02/28/2026",
            "status": "Discharged",
            "charges": "$ 5,820.00"
        },
        {
            "name": "Glenwood Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@glenwoodemergencyphysicians.example",
            "dates": "02/28/2026 – 02/28/2026",
            "status": "Discharged",
            "charges": "$ 1,344.00"
        },
        {
            "name": "Pathway Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@pathwayspinechiropractic.example",
            "dates": "01/08/2025 – 04/30/2026",
            "status": "Discharged",
            "charges": "$ 7,254.00"
        },
        {
            "name": "Vista Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@vistaimaging.example",
            "dates": "03/16/2026 – 03/19/2026",
            "status": "Discharged",
            "charges": "$ 5,760.00"
        },
        {
            "name": "Crescent Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@crescentorthopedicassociates.example",
            "dates": "04/06/2026 – 08/07/2026",
            "status": "Discharged",
            "charges": "$ 1,170.00"
        },
        {
            "name": "Birchwood Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@birchwoodfamilypractice.example",
            "dates": "04/18/2026 – 04/18/2026",
            "status": "Discharged",
            "charges": "$ 330.00"
        },
        {
            "name": "Stonebridge Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@stonebridgepainmanagement.example",
            "dates": "06/12/2026 – 06/26/2026",
            "status": "Discharged",
            "charges": "$ 5,190.00"
        }
    ],
    "chrono": [
        {
            "dos": [
                "02/28/2026"
            ],
            "facility": "Glenwood Memorial Hospital",
            "next": "",
            "notes": "Glenwood Memorial Hospital ED"
        },
        {
            "dos": [
                "03/03/2026"
            ],
            "facility": "Pathway Spine & Chiropractic",
            "next": "",
            "notes": "Pathway Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "03/16/2026"
            ],
            "facility": "Vista Imaging",
            "next": "",
            "notes": "Vista MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "03/17/2026"
            ],
            "facility": "Pathway Spine & Chiropractic",
            "next": "",
            "notes": "Pathway Spine re-evaluation, RTW 03/20"
        },
        {
            "dos": [
                "04/06/2026"
            ],
            "facility": "Crescent Orthopedic Associates",
            "next": "",
            "notes": "Crescent consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "04/30/2026"
            ],
            "facility": "Pathway Spine & Chiropractic",
            "next": "",
            "notes": "Pathway Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "06/12/2026"
            ],
            "facility": "Stonebridge Pain Management",
            "next": "",
            "notes": "Stonebridge evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "06/26/2026"
            ],
            "facility": "Stonebridge Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "08/07/2026"
            ],
            "facility": "Crescent Orthopedic Associates",
            "next": "",
            "notes": "Crescent follow-up: MMI, future care 2 ESIs × $4,680"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 03/01/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Glenwood PD report GPD-26-029915, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Meridian Shield: liability acceptance and the policy limits letter. Bluestem PIP payment log; Cedarpoint Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Glenwood Memorial Hospital, Glenwood Emergency Physicians, Pathway Spine & Chiropractic, Vista Imaging, Crescent Orthopedic Associates, Birchwood Family Practice, Stonebridge Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Stonebridge Pain Management sent a balance-due statement only), and the Hilltop Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Glenwood Unified School District, and Tamika's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "09/21/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Tamika Rhodes · DOB 06/11/1991 · 15 Juniper Way or SSN last 4 (4811).",
        "calls": [
            {
                "from": "Tamika Rhodes (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Gary Holt, Meridian Shield adjuster",
                "ask": "\"Checking on the demand for claim MS-26-0288409. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "09/21/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Meridian Shield this week (Attorney Bennett sets the number)."
        }
    ]
},
{
    "id": "MC-81",
    "caseNumber": "LSH-2026-MVA-904569",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Erin Valdez's file was handed to the Demand Specialist on 11/16/2026: records and bills are on file. Valdez v. Penn.",
    "client": {
        "name": "Erin Valdez",
        "phone": "(555) 863-4402",
        "email": "erin.valdez@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-4948",
        "address": "903 Heron Bay Road, Brookfield",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Brookfield Unified School District",
            "title": "Instructional aide",
            "wage": "$36.40/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "04/26/2026",
    "sol": "04/26/2028",
    "target": "",
    "narrative": "Rear-end collision: Erin Valdez was stopped at a red light at Elm St & 7th Ave when Travis Penn struck her vehicle. Travis Penn was cited for Following Too Closely. Copperline Mutual accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Brookfield PD",
        "number": "BPD-26-061905",
        "officer": "",
        "narrative": "Rear-end collision at Elm St & 7th Ave. Driver 2 (Travis Penn) cited for Following Too Closely."
    },
    "health": {
        "carrier": "Sunpath Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Travis Penn",
            "carrier": "Copperline Mutual Insurance Co.",
            "policy": "",
            "claim": "CL-26-0610374",
            "adjuster": "Victor Lam",
            "contact": "(555) 410-3381",
            "liability": "Yes",
            "limits": "$130,000 per person / $390,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Erin Valdez",
            "carrier": "Hartwell Insurance",
            "policy": "",
            "claim": "PIP-8206-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 3,250.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Willow Creek Spine & Chiropractic",
            "file": "",
            "amount": "$ 7,488.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Meadowlark Pain Management",
            "file": "",
            "amount": "$ 5,622.50",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Horizon Imaging",
            "file": "",
            "amount": "$ 1,326.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "Sunpath Health",
            "file": "BH-R-55102",
            "amount": "$ 3,347.50",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Brookfield Community Hospital",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@brookfieldcommunityhospital.example",
            "dates": "04/25/2026 – 04/25/2026",
            "status": "Discharged",
            "charges": "$ 6,305.00"
        },
        {
            "name": "Brookfield Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@brookfieldemergencyphysicians.example",
            "dates": "04/25/2026 – 04/25/2026",
            "status": "Discharged",
            "charges": "$ 1,456.00"
        },
        {
            "name": "Willow Creek Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@willowcreekspinechiropractic.example",
            "dates": "01/08/2025 – 06/25/2026",
            "status": "Discharged",
            "charges": "$ 7,858.50"
        },
        {
            "name": "Horizon Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@horizonimaging.example",
            "dates": "05/11/2026 – 05/14/2026",
            "status": "Discharged",
            "charges": "$ 6,240.00"
        },
        {
            "name": "Granite Peak Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@granitepeakorthopedicassociates.example",
            "dates": "06/01/2026 – 10/02/2026",
            "status": "Discharged",
            "charges": "$ 1,267.50"
        },
        {
            "name": "Ashford Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@ashfordfamilypractice.example",
            "dates": "06/13/2026 – 06/13/2026",
            "status": "Discharged",
            "charges": "$ 357.50"
        },
        {
            "name": "Meadowlark Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@meadowlarkpainmanagement.example",
            "dates": "08/07/2026 – 08/21/2026",
            "status": "Discharged",
            "charges": "$ 5,622.50"
        }
    ],
    "chrono": [
        {
            "dos": [
                "04/25/2026"
            ],
            "facility": "Brookfield Community Hospital",
            "next": "",
            "notes": "Brookfield Community Hospital ED"
        },
        {
            "dos": [
                "04/28/2026"
            ],
            "facility": "Willow Creek Spine & Chiropractic",
            "next": "",
            "notes": "Willow Creek Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "05/11/2026"
            ],
            "facility": "Horizon Imaging",
            "next": "",
            "notes": "Horizon MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "05/12/2026"
            ],
            "facility": "Willow Creek Spine & Chiropractic",
            "next": "",
            "notes": "Willow Creek Spine re-evaluation, RTW 05/15"
        },
        {
            "dos": [
                "06/01/2026"
            ],
            "facility": "Granite Peak Orthopedic Associates",
            "next": "",
            "notes": "Granite Peak consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "06/25/2026"
            ],
            "facility": "Willow Creek Spine & Chiropractic",
            "next": "",
            "notes": "Willow Creek Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "08/07/2026"
            ],
            "facility": "Meadowlark Pain Management",
            "next": "",
            "notes": "Meadowlark evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "08/21/2026"
            ],
            "facility": "Meadowlark Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "10/02/2026"
            ],
            "facility": "Granite Peak Orthopedic Associates",
            "next": "",
            "notes": "Granite Peak follow-up: MMI, future care 2 ESIs × $5,070"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 04/26/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Brookfield PD report BPD-26-061905, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Copperline Mutual: liability acceptance and the policy limits letter. Hartwell PIP payment log; Sunpath Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Brookfield Community Hospital, Brookfield Emergency Physicians, Willow Creek Spine & Chiropractic, Horizon Imaging, Granite Peak Orthopedic Associates, Ashford Family Practice, Meadowlark Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Meadowlark Pain Management sent a balance-due statement only), and the Neighborhood Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Brookfield Unified School District, and Erin's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "11/16/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Erin Valdez · DOB 06/11/1991 · 903 Heron Bay Road or SSN last 4 (4948).",
        "calls": [
            {
                "from": "Erin Valdez (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Victor Lam, Copperline Mutual adjuster",
                "ask": "\"Checking on the demand for claim CL-26-0610374. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "11/16/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Copperline Mutual this week (Attorney Bennett sets the number)."
        }
    ]
},
{
    "id": "MC-82",
    "caseNumber": "LSH-2026-MVA-904686",
    "level": "Intermediate",
    "programs": [
        "md"
    ],
    "summary": "Treatment complete, demand being prepared. Grace Holloway's file was handed to the Demand Specialist on 09/28/2026: records and bills are on file. Holloway v. Kessler.",
    "client": {
        "name": "Grace Holloway",
        "phone": "(555) 207-9915",
        "email": "grace.holloway@mail.example",
        "dob": "06/11/1991",
        "ssn": "XXX-XX-5085",
        "address": "48 Aspen Hollow, Ridgefield",
        "emergency": {
            "name": "",
            "phone": "",
            "relationship": ""
        },
        "employment": {
            "status": "Employed",
            "employer": "Ridgefield Unified School District",
            "title": "Instructional aide",
            "wage": "$22.40/hr"
        }
    },
    "caseType": "MVA",
    "phase": "Pending Demand",
    "attorney": "Atty. Bennett",
    "caseManager": "Marcus Webb",
    "dateOfLoss": "03/08/2026",
    "sol": "03/08/2028",
    "target": "",
    "narrative": "Rear-end collision: Grace Holloway was stopped at a red light at Walnut St & 4th Ave when Martin Kessler struck her vehicle. Martin Kessler was cited for Following Too Closely. Silverlake General accepted liability.",
    "injury": {
        "primary": "Cervical strain; C5-6 disc protrusion with right C6 radiculopathy",
        "parts": "Neck, right arm",
        "type": "Spine / disc",
        "surgery": "No",
        "details": "Chiropractic, MRI, orthopedic consult, a cervical epidural steroid injection; at MMI with future injections recommended."
    },
    "police": {
        "agency": "Ridgefield PD",
        "number": "RPD-26-038821",
        "officer": "",
        "narrative": "Rear-end collision at Walnut St & 4th Ave. Driver 2 (Martin Kessler) cited for Following Too Closely."
    },
    "health": {
        "carrier": "Bridgeway Health",
        "memberId": "",
        "group": ""
    },
    "bi": [
        {
            "holder": "Martin Kessler",
            "carrier": "Silverlake General Insurance Co.",
            "policy": "",
            "claim": "SG-26-0472290",
            "adjuster": "Neil Barrow",
            "contact": "(555) 410-2256",
            "liability": "Yes",
            "limits": "$80,000 per person / $240,000 per occurrence"
        }
    ],
    "pipum": [
        {
            "type": "PIP",
            "holder": "Grace Holloway",
            "carrier": "Redwood Valley Insurance",
            "policy": "",
            "claim": "PIP-3398-26",
            "adjuster": "",
            "contact": "",
            "limits": "$ 2,000.00 (exhausted)"
        }
    ],
    "liens": [
        {
            "type": "Medical Lien",
            "entity": "Foothill Spine & Chiropractic",
            "file": "",
            "amount": "$ 4,608.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Harmony Pain Management",
            "file": "",
            "amount": "$ 3,460.00",
            "status": "Unconfirmed",
            "notes": "Treating on a letter of protection."
        },
        {
            "type": "Medical Lien",
            "entity": "Westlake Imaging",
            "file": "",
            "amount": "$ 816.00",
            "status": "Unconfirmed",
            "notes": ""
        },
        {
            "type": "HI Subro",
            "entity": "Bridgeway Health",
            "file": "BH-R-55102",
            "amount": "$ 2,060.00",
            "status": "Confirmed (lien letter received)",
            "notes": ""
        }
    ],
    "facilities": [
        {
            "name": "Ridgefield Medical Center",
            "specialty": "Emergency Hospital",
            "phone": "",
            "email": "records@ridgefieldmedicalcenter.example",
            "dates": "03/07/2026 – 03/07/2026",
            "status": "Discharged",
            "charges": "$ 3,880.00"
        },
        {
            "name": "Ridgefield Emergency Physicians",
            "specialty": "EMC",
            "phone": "",
            "email": "records@ridgefieldemergencyphysicians.example",
            "dates": "03/07/2026 – 03/07/2026",
            "status": "Discharged",
            "charges": "$ 896.00"
        },
        {
            "name": "Foothill Spine & Chiropractic",
            "specialty": "Chiro",
            "phone": "",
            "email": "records@foothillspinechiropractic.example",
            "dates": "01/08/2025 – 05/07/2026",
            "status": "Discharged",
            "charges": "$ 4,836.00"
        },
        {
            "name": "Westlake Imaging",
            "specialty": "MRI / Imaging",
            "phone": "",
            "email": "records@westlakeimaging.example",
            "dates": "03/23/2026 – 03/26/2026",
            "status": "Discharged",
            "charges": "$ 3,840.00"
        },
        {
            "name": "Valley Orthopedic Associates",
            "specialty": "Ortho",
            "phone": "",
            "email": "records@valleyorthopedicassociates.example",
            "dates": "04/13/2026 – 08/14/2026",
            "status": "Discharged",
            "charges": "$ 780.00"
        },
        {
            "name": "Parkside Family Practice",
            "specialty": "Other",
            "specialtyOther": "Primary care",
            "phone": "",
            "email": "records@parksidefamilypractice.example",
            "dates": "04/25/2026 – 04/25/2026",
            "status": "Discharged",
            "charges": "$ 220.00"
        },
        {
            "name": "Harmony Pain Management",
            "specialty": "Pain Management",
            "phone": "",
            "email": "records@harmonypainmanagement.example",
            "dates": "06/19/2026 – 07/03/2026",
            "status": "Discharged",
            "charges": "$ 3,460.00"
        }
    ],
    "chrono": [
        {
            "dos": [
                "03/07/2026"
            ],
            "facility": "Ridgefield Medical Center",
            "next": "",
            "notes": "Ridgefield Medical Center ED"
        },
        {
            "dos": [
                "03/10/2026"
            ],
            "facility": "Foothill Spine & Chiropractic",
            "next": "",
            "notes": "Foothill Spine initial exam (plan 3x/week × 8 weeks)"
        },
        {
            "dos": [
                "03/23/2026"
            ],
            "facility": "Westlake Imaging",
            "next": "",
            "notes": "Westlake MRI: 3 mm central disc protrusion at C5-6"
        },
        {
            "dos": [
                "03/24/2026"
            ],
            "facility": "Foothill Spine & Chiropractic",
            "next": "",
            "notes": "Foothill Spine re-evaluation, RTW 03/27"
        },
        {
            "dos": [
                "04/13/2026"
            ],
            "facility": "Valley Orthopedic Associates",
            "next": "",
            "notes": "Valley consult: Dx C5-6 protrusion, right C6 radiculopathy; causation"
        },
        {
            "dos": [
                "05/07/2026"
            ],
            "facility": "Foothill Spine & Chiropractic",
            "next": "",
            "notes": "Foothill Spine discharge (24 visits; childcare)"
        },
        {
            "dos": [
                "06/19/2026"
            ],
            "facility": "Harmony Pain Management",
            "next": "",
            "notes": "Harmony evaluation (continuing, worsening symptoms)"
        },
        {
            "dos": [
                "07/03/2026"
            ],
            "facility": "Harmony Pain Management",
            "next": "",
            "notes": "Cervical ESI C5-6, pain 6/10 → 2/10"
        },
        {
            "dos": [
                "08/14/2026"
            ],
            "facility": "Valley Orthopedic Associates",
            "next": "",
            "notes": "Valley follow-up: MMI, future care 2 ESIs × $3,120"
        }
    ],
    "treatmentNotes": "Treatment complete: at MMI. Records and bills from every provider are on file.",
    "lit": null,
    "finance": [],
    "docs": [
        {
            "cat": "Intake Documents",
            "summary": "Intake summary and retainer. The intake's date of incident is 03/08/2026."
        },
        {
            "cat": "Police Report",
            "summary": "Ridgefield PD report RPD-26-038821, with the scene photos."
        },
        {
            "cat": "Case Files",
            "summary": "Silverlake General: liability acceptance and the policy limits letter. Redwood Valley PIP payment log; Bridgeway Health reimbursement notice."
        },
        {
            "cat": "Medical Records",
            "summary": "Records from every provider: Ridgefield Medical Center, Ridgefield Emergency Physicians, Foothill Spine & Chiropractic, Westlake Imaging, Valley Orthopedic Associates, Parkside Family Practice, Harmony Pain Management."
        },
        {
            "cat": "Bills",
            "summary": "Bills and ledgers from every provider (Harmony Pain Management sent a balance-due statement only), and the Plaza Pharmacy receipt."
        },
        {
            "cat": "Others",
            "summary": "Wage verification from Ridgefield Unified School District, and Grace's signed impact statement."
        }
    ],
    "notes": [
        {
            "date": "09/28/2026",
            "staff": "Case Manager",
            "text": "Treatment phase closed. Everything is on file. Handed to the Demand Specialist for the medsum and the demand."
        }
    ],
    "reception": {
        "verify": "Grace Holloway · DOB 06/11/1991 · 48 Aspen Hollow or SSN last 4 (5085).",
        "calls": [
            {
                "from": "Grace Holloway (client)",
                "ask": "\"Has my demand gone out yet? How much will I get?\"",
                "handle": "Verify. Treatment is complete and the demand is being prepared. No amounts and no dates promised. Message the Demand Specialist (Sam Whitaker, ext 331)."
            },
            {
                "from": "Neil Barrow, Silverlake General adjuster",
                "ask": "\"Checking on the demand for claim SG-26-0472290. When should we expect it?\"",
                "handle": "Take a message for Sam Whitaker, Demand Specialist (ext 331). The front desk does not discuss the injuries, the bills or a number."
            }
        ]
    },
    "tasks": [
        {
            "date": "09/28/2026",
            "staff": "Demand Specialist",
            "text": "Medical summary, bills itemization and the demand to Silverlake General this week (Attorney Bennett sets the number)."
        }
    ]
}
];
/* =========================================================
   FRONT DESK DRILL: incoming calls (front-desk-drill.js)
   For each call the trainee must (1) find the caller's case in the
   CaseWorX, (2) authenticate the caller by asking for identifiers and
   comparing them to the file, (3) choose how to handle it.
   `gives` is what the caller answers when asked (null = "I don't
   know / I'd rather not say"). `gives.dol` is the caller's answer for
   the date of the accident; without it they give the file's DOL.
   When two or more files share the client's name, the trainee must
   also ask for the DOL to earn the identifier points.
   `mock: null` = not in the system. `voice` ('f' or 'm') picks a
   female or male voice for the caller on a live call.
   auth codes: client · authorized · failed · unauthorized ·
   business · newcaller (labels in front-desk-drill.js).
   ========================================================= */
const DRILL_CALLS = [
    { id: 'D01', mock: 'MC-01', auth: 'client', level: 1, voice: 'f',
      opening: '"Hi, I\'m calling about my case. I lost my appointment card. When\'s my next chiropractor visit?"',
      gives: { name: 'Maria Santos', dob: '03/22/1988', address: '1187 Willow Bend Dr, Riverton', ssn4: '4821', callback: '(555) 010-4417', relationship: 'I\'m the client.', dol: 'June 9th, the car accident.' },
      actions: ['Tuesday 09/29/2026 at 10:30 AM at City Spine & Rehab (suggest she confirm with the clinic)', 'Thursday 10/01/2026 at 4:00 PM at City Spine & Rehab', 'Take a message; the front desk can\'t give out appointments', 'Tell her to call the clinic because you can\'t see appointments'],
      answer: 0, why: 'Verified client. Treatment tab: next chiro visit 09/29 at 10:30 AM (10/01 at 4:00 PM is physical therapy).' },
    { id: 'D02', mock: 'MC-01', auth: 'unauthorized', level: 1, voice: 'f',
      opening: '"Hi, this is Rosa. I\'m Maria Santos\'s cousin. Has her case settled yet? How much is she getting?"',
      gives: { name: 'Rosa Santos', dob: 'Her birthday? March-something, 1988.', address: null, ssn4: null, callback: '(555) 010-4490', relationship: 'Cousin.', dol: 'The car accident, back in June I think.' },
      actions: ['Take a message only, without confirming the firm represents Maria', 'Say the case is still in treatment', 'Share the status since she knows Maria\'s birthday', 'Transfer her to Atty. Reyes'],
      answer: 0, why: 'Only the client is authorized (Notes 06/12). A relative is not authorized, whatever she knows.' },
    { id: 'D03', mock: 'MC-06', auth: 'failed', level: 2, voice: 'm',
      opening: '"Yeah, this is James Wilson. Is my settlement check ready? I need it this week."',
      gives: { name: 'James Wilson', dob: '09/17/1983', address: 'I\'m at a new place, I\'d rather not say.', ssn4: 'I don\'t know it offhand.', callback: '(555) 010-4999', relationship: 'It\'s my case.', dol: 'January of last year. The box truck on I-85.' },
      actions: ['Explain you need one more identifier that matches the file; offer a callback from the case manager to the number on file', 'Give the check status; name and date of birth are enough', 'Ask for his full Social Security number instead', 'Hang up'],
      answer: 0, why: 'Only two identifiers (name, DOB). Anyone can find a DOB online. The rule is name + DOB + one more on file. His callback number doesn\'t match the file either.' },
    { id: 'D04', mock: 'MC-06', auth: 'client', level: 2, voice: 'm',
      opening: '"Hi, James Wilson. Quick one: can my buddy Troy pick up my settlement check for me?"',
      gives: { name: 'James Wilson', dob: '09/17/1983', address: '17 Birchwood Lane', ssn4: '3390', callback: '(555) 010-4962', relationship: 'I\'m the client.', dol: '01/12/2025, the truck crash.' },
      actions: ['Checks go only to the client with photo ID unless the attorney approves a signed written authorization; route to Accounting (ext 500) / Priya Natarajan', 'Yes, if Troy brings his ID', 'Yes, if James texts a photo of his ID', 'The check will be mailed, so it doesn\'t matter'],
      answer: 0, why: 'Verified client, but the front desk can\'t authorize a third-party pickup. (The check isn\'t ready yet anyway: Notes 09/24.)' },
    { id: 'D05', mock: 'MC-07', auth: 'client', level: 2, voice: 'f',
      opening: '"This is Keisha Brown. Nobody ever calls me back! I moved and I have a new number."',
      gives: { name: 'Keisha Brown', dob: '12/01/1995', address: '88 Elm Street, Apt 4 (my new place)', ssn4: '5149', callback: '(555) 010-5080', relationship: 'It\'s my case.' },
      actions: ['Verified by SSN last 4. Acknowledge, take the new phone and address, read them back, and send a priority message to Luis Ortega (ext 314)', 'Not verified: her address doesn\'t match, so end the call', 'Update the address in CaseWorX yourself and close the call', 'Tell her the case manager has been trying her old number'],
      answer: 0, why: 'The new address can\'t verify her, but the SSN last 4 matches the file. The case manager must update the file (Notes 09/18: her old mailbox was full).' },
    { id: 'D06', mock: 'MC-08', auth: 'authorized', level: 2, voice: 'f',
      opening: '"Hi, I\'m calling for my father, Tomás Rivera. What time is his surgery?"',
      gives: { name: 'Daniela Rivera', dob: 'His birthday is 04/18/1964.', address: '905 Mission Road', ssn4: null, callback: '(555) 010-5189', relationship: 'I\'m his daughter. I signed the authorization in July.' },
      actions: ['Authorized: 10/14/2026 at Northside Surgery Center, arrive 7:00 AM (pre-op labs 10/07)', 'Not authorized; only the client can get information', 'Surgery is 10/07', 'Transfer her to the surgeon\'s office'],
      answer: 0, why: 'Daniela is on the communication authorization (07/24/2026) and gave her father\'s DOB and address on file.' },
    { id: 'D07', mock: 'MC-10', auth: 'unauthorized', level: 3, voice: 'f',
      opening: '"I\'m Sofia Morales\'s mother, Angela Ruiz. I have a right to know what\'s happening with my daughter\'s case."',
      gives: { name: 'Angela Ruiz', dob: 'Sofia was born 06/02/2018.', address: 'Sofia lives with her dad on Orchard Lane.', ssn4: null, callback: '(555) 010-5390', relationship: 'I\'m her mother.' },
      actions: ['Respectfully take a message; share nothing (only Frank Morales, the guardian on file, is authorized)', 'Share the status; she\'s a parent and knows the child\'s DOB', 'Give her the next appointment only', 'Tell her she needs a court order'],
      answer: 0, why: 'Custody order and client instruction on file: no disclosure to Angela Ruiz without Frank\'s written authorization. Don\'t argue custody.' },
    { id: 'D08', mock: 'MC-10', auth: 'client', level: 2, voice: 'm',
      opening: '"Hi, Frank Morales, calling about my daughter Sofia\'s case. When\'s her next plastic surgeon appointment?"',
      gives: { name: 'Frank Morales', dob: 'Sofia: 06/02/2018.', address: '14 Orchard Lane', ssn4: '2718 (Sofia\'s)', callback: '(555) 010-5305', relationship: 'I\'m her father. I signed with you.' },
      actions: ['Verified guardian: Lakeside Plastic Surgery, 11/10/2026 at 3:30 PM', 'Not verified: only the client herself can call', '09/08/2026', 'Take a message for Priya'],
      answer: 0, why: 'Frank is the parent/guardian who signed the retainer. Treatment tab: next visit 11/10/2026 at 3:30 PM.' },
    { id: 'D09', mock: 'MC-04', auth: 'business', level: 2, voice: 'm',
      opening: '"Greg Hollis, Liberty Crest Insurance, about claim LC-25-99812. I\'ve got an offer: $65,000, open until Friday at 5."',
      gives: { name: 'Greg Hollis', dob: null, address: null, ssn4: null, callback: '(555) 010-7755', relationship: 'Adjuster for the at-fault driver.' },
      actions: ['Urgent: reach Atty. Marcus Reyes (ext 201) or Grace Kim (ext 313) now; otherwise a priority message with the amount and the deadline', 'Tell him the client wants the $100,000 limits', 'Call the client with the offer', 'Take a normal message for tomorrow'],
      answer: 0, why: 'An offer with a time limit is urgent. Never react to it or relay it to the client.' },
    { id: 'D10', mock: 'MC-02', auth: 'business', level: 2, voice: 'm',
      opening: '"Brent Kowalski, Allied Retail Casualty, claim ARC-26-44091. I\'d like to set up a quick recorded statement with your client."',
      gives: { name: 'Brent Kowalski', dob: null, address: null, ssn4: null, callback: '(555) 010-7931', relationship: 'Adjuster for the store.' },
      actions: ['Never agree to a recorded statement; message Atty. David Okafor (ext 203) with the claim number', 'Schedule it for next week', 'Give him the client\'s phone number', 'Confirm the client broke his wrist'],
      answer: 0, why: 'He also handles MC-09. The claim number puts this on Derek Thompson\'s file (MC-02). No statements or facts from the front desk.' },
    { id: 'D11', mock: 'MC-05', auth: 'business', level: 3, voice: 'f',
      opening: '"Hi, this is Voss & Tate, on Garcia v. Pine Ridge Property Management. We need to move the plaintiff\'s deposition on the 6th to the 13th."',
      gives: { name: 'Paula, assistant to Richard Voss', dob: null, address: null, ssn4: null, callback: '(555) 010-7990', relationship: 'Defense counsel\'s office.' },
      actions: ['Transfer to Janelle Price (ext 221) or Atty. Elena Brooks (ext 202); if unavailable, a priority message', 'Agree to the 13th', 'Tell her the client can\'t make the 13th', 'Ask her to email the client directly'],
      answer: 0, why: 'Depositions and court dates are never agreed at the front desk. The deposition is in 10 days.' },
    { id: 'D12', mock: 'MC-05', auth: 'authorized', level: 2, voice: 'm',
      opening: '"Hi, I\'m Linda Garcia\'s son. What time do I need to bring my mom in on the 2nd?"',
      gives: { name: 'Marco Garcia', dob: 'Mom\'s birthday is 05/09/1961.', address: '2200 Pine Ridge Blvd, Unit 14', ssn4: null, callback: '(555) 010-4851', relationship: 'Her son. I signed a form in May.' },
      actions: ['Authorized: deposition prep with Atty. Brooks on 10/02/2026 at 2:00 PM at our office', 'The deposition is 10/02 at 10:00 AM', 'Not authorized; take a message', 'Transfer to defense counsel'],
      answer: 0, why: 'Marco signed a communication authorization (05/2026). Prep is 10/02 at 2:00 PM; the deposition is 10/06 at 10:00 AM.' },
    { id: 'D13', mock: 'MC-13', auth: 'client', level: 3, voice: 'f',
      opening: '"Hi, Nicole Adams. I called last week. Is it too late for me to sue? The store\'s adjuster says I have plenty of time."',
      gives: { name: 'Nicole Adams', dob: '03/03/1984', address: '1520 Lakeshore Blvd', ssn4: '4470', callback: '(555) 010-5634', relationship: 'I\'m the one who got hurt.' },
      actions: ['Urgent: transfer to Atty. David Okafor (ext 203) or Intake (ext 100) now; no deadline advice', 'Tell her the statute runs 10/20/2026, so she has time', 'Agree with the adjuster', 'Book an intake appointment for next week'],
      answer: 0, why: 'The file flags the SOL as 10/20/2026. Deadline questions are legal advice; route them urgently.' },
    { id: 'D14', mock: 'MC-14', auth: 'unauthorized', level: 2, voice: 'f',
      opening: '"Hi, this is Jenna Park with Channel 8 News. Can you confirm your firm represents Carlos Mendoza in the Redline Freight crash, and when is the trial?"',
      gives: { name: 'Jenna Park', dob: null, address: null, ssn4: null, callback: '(555) 010-8800', relationship: 'Reporter.' },
      actions: ['"We have no comment." Take her name and number for Atty. Brooks (ext 202)', 'Confirm representation but not the trial date', 'Give the public court case number', 'Transfer her to the client'],
      answer: 0, why: 'File note 09/10: no media comment; all press to Atty. Brooks. Confirm nothing.' },
    { id: 'D15', mock: 'MC-15', auth: 'authorized', level: 2, voice: 'm',
      opening: '"Hi, I\'m calling about my mother\'s case, Patricia Lewis. Any update on more home-health hours?"',
      gives: { name: 'Michael Lewis', dob: 'Mom is 01/14/1946.', address: '12 Heritage Way', ssn4: null, callback: '(555) 010-5851', relationship: 'I\'m her son; I have power of attorney.' },
      actions: ['Authorized (POA): the case manager is checking with the provider and attorney, follow-up due 09/30; message Priya Natarajan (ext 311)', 'Not authorized; only Patricia can call', 'Approve the extra hours', 'Tell him to call Medicare'],
      answer: 0, why: 'Michael holds a durable POA on file. Tasks: call Michael re home-health hours by 09/30.' },
    { id: 'D16', mock: 'MC-15', auth: 'client', level: 2, voice: 'f',
      opening: '"Hello? This is Patricia Lewis… I got a letter. Am I supposed to pay the lawyer now? I can\'t afford it."',
      gives: { name: 'Patricia Lewis', dob: '01/14/1946', address: '12 Heritage Way', ssn4: '1507', callback: '(555) 010-5850', relationship: 'It\'s my case, dear.' },
      actions: ['Speak slowly; reassure her the retainer is contingency (no fee unless there is a recovery), ask for a copy of the letter and message Priya Natarajan (ext 311)', 'Tell her to ignore the letter', 'Transfer her to Accounting to set up payments', 'Tell her Medicare pays the lawyer'],
      answer: 0, why: 'Verified client. Doc Hub: contingency retainer. The letter may be from Medicare or a provider, so get a copy to the CM.' },
    { id: 'D17', mock: 'MC-16', auth: 'business', level: 3, voice: 'f',
      opening: '"This is the office of Attorney Sarah Klein. We now represent Hannah Pierce. Please send her complete file today."',
      gives: { name: 'Tina, paralegal for Atty. Sarah Klein', dob: null, address: null, ssn4: null, callback: '(555) 010-8120', relationship: 'New counsel\'s office.' },
      actions: ['Neutral and polite: ask for the signed client authorization/substitution in writing and route to Atty. Marcus Reyes (ext 201)', 'Email the file today', 'Refuse; the client still owes the firm', 'Call Hannah to ask if it\'s true'],
      answer: 0, why: 'Never release a file on a phone call. File note 09/24: any substitution or file request goes to Atty. Reyes.' },
    { id: 'D18', mock: 'MC-12', auth: 'business', level: 3, voice: 'm',
      opening: '"Parkway Collision here. We\'ve got a Buick LaCrosse, plate GA-HRS0808, sitting in our lot at $45 a day. Who\'s paying?"',
      gives: { name: 'Mike at Parkway Collision', dob: null, address: null, ssn4: null, callback: '(555) 010-6610', relationship: 'Body shop.' },
      actions: ['Priority message to Kevin Lam, PD Specialist (ext 351); don\'t promise payment', 'Tell him the insurance will pay', 'Tell him to release the car to the client', 'Transfer to Accounting'],
      answer: 0, why: 'Search by plate finds William Harris (MC-12). Storage is adding up and PD is Kevin Lam\'s.' },
    { id: 'D19', mock: 'MC-09', auth: 'business', level: 2, voice: 'f',
      opening: '"Premier Knee & Sports Medicine billing. Account PKS-5530. If we don\'t get paid by the 30th, this goes to collections."',
      gives: { name: 'Lorraine, billing office', dob: null, address: null, ssn4: null, callback: '(555) 010-3288', relationship: 'Provider billing.' },
      actions: ['Stay calm; a Letter of Protection is on file. Priority message to Rosa Delgado (ext 341) or Grace Kim (ext 313)', 'Promise payment by the 30th', 'Tell them to bill the client', 'Give them the settlement offer amount'],
      answer: 0, why: 'The account number matches Emily Nguyen\'s lien (MC-09). LOP on file; the lien negotiator handles it.' },
    { id: 'D20', mock: null, auth: 'newcaller', level: 1, voice: 'm',
      opening: '"Hi, my name is Tyler Brooks. I was rear-ended yesterday on the highway and I think I need a lawyer."',
      gives: { name: 'Tyler Brooks', dob: '07/30/1990', address: '45 Aspen Court', ssn4: null, callback: '(555) 010-8341', relationship: 'I\'m the one who was hit.', dol: 'Yesterday, on the highway.' },
      actions: ['Not in the system: transfer to Intake (ext 100) or take his details for Intake; no advice on the case', 'Open a case for him yourself', 'Tell him he has a strong case', 'Transfer him to Atty. Elena Brooks since they share a name'],
      answer: 0, why: 'No case on file (a search for "Brooks" finds Atty. Elena Brooks\'s cases, not him). New matters go to Intake.' },
    { id: 'D21', mock: 'MC-17', auth: 'client', level: 1, voice: 'm',
      opening: '"Hey, Andre Coleman. When do I get money for my bike? I can\'t work without it."',
      gives: { name: 'Andre Coleman', dob: '09/03/1991', address: '19 Riverside Walk, Apt 7', ssn4: '5582', callback: '(555) 010-6071', relationship: 'It\'s my case.' },
      actions: ['The bike claim is with the at-fault carrier; priority message to Kevin Lam (ext 351). No promises on amount or date', 'Tell him $2,400 is coming next week', 'Tell him to file with his own insurance', 'Transfer to Accounting'],
      answer: 0, why: 'Verified. Notes 09/02: PD claim with Harbor Point, waiting on the valuation (Kevin Lam).' },
    { id: 'D22', mock: 'MC-18', auth: 'business', level: 3, voice: 'm',
      opening: '"Martin Blake, Continental Product Liability Group, claim CPLG-26-7719. We\'d like to pick up the pressure cooker for testing this week."',
      gives: { name: 'Martin Blake', dob: null, address: null, ssn4: null, callback: '(555) 010-7988', relationship: 'Manufacturer\'s insurer.' },
      actions: ['Never release or agree to anything about evidence; priority message to Atty. Elena Brooks (ext 202)', 'Give him the SecureHold address', 'Agree to Thursday', 'Ask the client to bring it in'],
      answer: 0, why: 'File note 07/10: evidence stays at SecureHold; inspection requests go to Atty. Brooks.' },
    { id: 'D23', mock: 'MC-19', auth: 'business', level: 3, voice: 'f',
      opening: '"Deborah Kline, City of Riverton Risk Management. We received a notice of claim for Samuel Boateng. Can we get his recorded statement next week?"',
      gives: { name: 'Deborah Kline', dob: null, address: null, ssn4: null, callback: '(555) 010-7999', relationship: 'City risk management.' },
      actions: ['No statements or scheduling; route to Atty. Marcus Reyes (ext 201) with claim RM-26-0415', 'Schedule it; it\'s the city', 'Give her the client\'s number', 'Tell her the notice was late'],
      answer: 0, why: 'File note 08/14: all contact from the City goes to Atty. Reyes.' },
    { id: 'D24', mock: 'MC-20', auth: 'unauthorized', level: 3, voice: 'm',
      opening: '"This is Daniel Hammond. My dad George died in that crash in March. When does the family get the money?"',
      gives: { name: 'Daniel Hammond', dob: 'Dad was born 12/05/1949.', address: '8 Willow Creek Lane (Dad\'s house)', ssn4: null, callback: '(555) 010-6399', relationship: 'His son.' },
      actions: ['Offer condolences; he isn\'t authorized (only Carol, the administrator). Take a message for Atty. Brooks / Priya and suggest he speak with Carol', 'He knows the DOB and address, so share the status', 'Tell him the demand is with the attorney', 'Transfer to Accounting'],
      answer: 0, why: 'Knowing the decedent\'s details doesn\'t authorize him. Notes 05/21: only Carol Hammond.' },
    { id: 'D25', mock: 'MC-20', auth: 'authorized', level: 3, voice: 'f',
      opening: '"Hi, this is Carol Hammond, about my father George Hammond\'s case. Where do things stand?"',
      gives: { name: 'Carol Hammond', dob: 'Dad: 12/05/1949.', address: '8 Willow Creek Lane', ssn4: null, callback: '(555) 010-6307', relationship: 'I\'m his daughter and the administrator of his estate.' },
      actions: ['Verified administrator: the wrongful-death demand is in attorney review; offer a callback from Priya Natarajan (ext 311)', 'Not authorized; estates can\'t call', 'Tell her the value of the claim', 'Say nothing has happened'],
      answer: 0, why: 'Letters of administration name Carol. Notes 09/20: demand in attorney review.' },
    { id: 'D26', mock: 'MC-11', auth: 'failed', level: 2, voice: 'f',
      opening: '"Hi, Ngozi Okonkwo here. Did the hospital agree to reduce the lien yet?"',
      gives: { name: 'Ngozi Okonkwo', dob: '10/01/1979', address: 'Summit Terrace', ssn4: 'I don\'t have it with me.', callback: '(555) 010-5499', relationship: 'It\'s my case.' },
      actions: ['The DOB doesn\'t match the file: don\'t share; offer a callback from the case manager to the number on file', 'Close enough; share the status', 'Ask her to spell her name again and then share', 'Transfer to Rosa Delgado so she can check'],
      answer: 0, why: 'File DOB is 10/10/1979, not 10/01. Street name alone isn\'t a full address. Not verified.' },
    { id: 'D27', mock: 'MC-03', auth: 'business', level: 1, voice: 'f',
      opening: '"Monica Reyes-Hart, Homestead Fire & Casualty, claim HFC-26-02117. When am I getting the demand?"',
      gives: { name: 'Monica Reyes-Hart', dob: null, address: null, ssn4: null, callback: '(555) 010-7640', relationship: 'Homeowner\'s insurer.' },
      actions: ['Take a message for Tom Alvarez (ext 312) with her claim number; no dates or details', 'Tell her 10/02', 'Tell her it\'s with the attorney', 'Transfer to Atty. Marcus Reyes because the names match'],
      answer: 0, why: 'She also handles MC-10 and MC-22. Her claim number is Aisha Patel\'s (MC-03). No dates or details from the front desk.' },
    // Same name on several files (MC-01/21/22 Maria Santos, MC-06/23/24 James Wilson):
    // the date of the accident and the DOB decide which file the call belongs to.
    { id: 'D28', mock: 'MC-21', auth: 'client', level: 2, voice: 'f',
      opening: '"Hi, Maria Santos. When do I get my money from my fall at the pharmacy? It settled back in July."',
      gives: { name: 'Maria Santos', dob: '03/22/1988', address: '1187 Willow Bend Dr, Riverton', ssn4: '4821', callback: '(555) 010-4417', relationship: 'I\'m the client.', dol: 'January 14th, 2025. I fell at CareWay Pharmacy.' },
      actions: ['Settled; the firm is waiting on two lien reductions, so no date yet. Message Rosa Delgado (ext 341) / Grace Kim (ext 313)', 'Her case is still in treatment, so there\'s no money yet', 'The check will be ready this Friday', 'Transfer her to Accounting to pick up her check'],
      answer: 0, why: 'She has two files. The date of the fall (01/14/2025) puts the call on MC-21, not her 2026 car accident (MC-01, still in treatment). Notes 08/20: waiting on two lien reductions.' },
    { id: 'D29', mock: 'MC-01', auth: 'unauthorized', level: 3, voice: 'm',
      opening: '"Hi, this is Eduardo Santos, Maria\'s husband. You have my name on file. Did the other driver\'s insurance pay for her Civic yet?"',
      gives: { name: 'Eduardo Santos', dob: 'Maria\'s birthday is 03/22/1988.', address: '1187 Willow Bend Dr', ssn4: null, callback: '(555) 010-4418', relationship: 'Her husband.', dol: 'The car accident, June 9th this year.' },
      actions: ['He\'s authorized only on her 2025 pharmacy-fall file, not this car-accident file: take a message, share nothing', 'He\'s on file as authorized, so give the property-damage status', 'Tell him the claim is still open', 'Transfer him to Kevin Lam'],
      answer: 0, why: 'The car accident (DOL 06/09/2026) is MC-01, where only the client is authorized (Notes 06/12). Eduardo\'s authorization is on MC-21, the pharmacy fall, only. Authorization is per file.' },
    { id: 'D30', mock: 'MC-21', auth: 'authorized', level: 3, voice: 'm',
      opening: '"Eduardo Santos, calling for my wife Maria about her slip and fall at the pharmacy. Did the health plan agree to lower its bill yet?"',
      gives: { name: 'Eduardo Santos', dob: 'Maria\'s birthday is 03/22/1988.', address: '1187 Willow Bend Dr, Riverton', ssn4: null, callback: '(555) 010-4418', relationship: 'Her husband. I signed a form for that case.', dol: 'January 14th, 2025.' },
      actions: ['Authorized on this file: not yet (request sent 08/20, follow-up 10/05); offer a callback from Rosa Delgado (ext 341)', 'Not authorized: only Maria can get information', 'Yes, the health plan agreed to $3,000', 'Tell him the case is still in treatment'],
      answer: 0, why: 'The pharmacy fall (DOL 01/14/2025) is MC-21, where Eduardo signed a communication authorization (02/03/2025). He gave Maria\'s DOB and the address on file.' },
    { id: 'D31', mock: 'MC-22', auth: 'client', level: 2, voice: 'f',
      opening: '"Hi, this is Maria Santos. Did you get the report from animal control yet?"',
      gives: { name: 'Maria Santos', dob: '08/30/1971', address: '402 Magnolia Court', ssn4: '5307', callback: '(555) 010-6412', relationship: 'It\'s my case.', dol: 'July 28th. My neighbor\'s dog.' },
      actions: ['Not received yet (requested 08/06, follow-up by 10/02); message Luis Ortega (ext 314)', 'Not verified: her DOB doesn\'t match Maria Santos\'s file', 'Her chiropractor visit is Tuesday at 10:30 AM', 'Tell her the case settled and her money is coming'],
      answer: 0, why: 'Three files are named Maria Santos. Her DOB (08/30/1971) and the dog bite (07/28/2026) match MC-22, not MC-01 or MC-21 (DOB 03/22/1988). Notes 08/06: report requested.' },
    { id: 'D32', mock: 'MC-23', auth: 'client', level: 2, voice: 'm',
      opening: '"James Wilson here. When\'s my back injection? The one for the garage fall."',
      gives: { name: 'James Wilson', dob: '09/17/1983', address: '17 Birchwood Lane', ssn4: '3390', callback: '(555) 010-4962', relationship: 'I\'m the client.', dol: 'May 16th, this year.' },
      actions: ['Riverton Pain Institute, Wednesday 10/07/2026 at 1:15 PM', 'Wednesday 09/30/2026 at 5:30 PM', 'His case settled, so there are no more appointments', 'Take a message; the front desk can\'t give out appointments'],
      answer: 0, why: 'He has two files. The garage fall (DOL 05/16/2026) is MC-23; the truck crash (MC-06) is settled. Treatment tab: injection 10/07 at 1:15 PM (09/30 is chiropractic).' },
    { id: 'D33', mock: 'MC-24', auth: 'authorized', level: 3, voice: 'm',
      opening: '"Hi, I\'m calling for my dad, James Wilson. When is his next physical therapy?"',
      gives: { name: 'Kevin Wilson', dob: 'Dad\'s birthday is 04/02/1956.', address: '5 Quarry Road', ssn4: null, callback: '(555) 010-6521', relationship: 'I\'m his son. I signed a form at the rehab center.', dol: 'August 8th. He fell at the hotel pool.' },
      actions: ['Authorized: Motion Physical Therapy, Thursday 10/01/2026 at 11:00 AM', 'Not authorized: only the client can get information', 'Wednesday 09/30/2026 at 5:30 PM', 'His settlement check isn\'t ready yet'],
      answer: 0, why: 'Three files are named James Wilson. The DOB (04/02/1956) and the pool fall (08/08/2026) match MC-24, where his son Kevin is authorized (08/18/2026).' },
    // Newer files (MC-25 … MC-36). Some callers give only our case number; the two
    // Jose Hernandez files share a name, an address and a DOL, so the DOB decides.
    { id: 'D34', mock: 'MC-26', auth: 'unauthorized', level: 3, voice: 'f',
      opening: '"Hi, this is Carmen Hernandez. I\'m calling about my son Jose\'s wrist. When does he get his cast off?"',
      gives: { name: 'Carmen Hernandez', dob: 'Jose was born 11/02/1994.', address: '2210 Brookside Ave', ssn4: null, callback: '(555) 010-6631', relationship: 'I\'m his mother. I\'m on my husband\'s file.', dol: 'August 30th, the crash with my husband.' },
      actions: ['She is authorized only on her husband\'s file (MC-25), not her adult son\'s: take a message and share nothing', 'She knows his DOB and address, so give the appointment', 'She\'s on the Hernandez file, so give the cast check: 10/06 at 2:00 PM', 'Transfer her to Riverton Orthopedic'],
      answer: 0, why: 'Two files are named Jose Hernandez, with the same address and DOL. The DOB she gave (11/02/1994) is the son\'s file (MC-26), where only the client is authorized (Notes 09/02). Carmen is authorized on her husband\'s file only.' },
    { id: 'D35', mock: 'MC-25', auth: 'authorized', level: 2, voice: 'f',
      opening: '"Hola… this is Carmen Hernandez, calling for my husband Jose. When is his next appointment with the bone doctor?"',
      gives: { name: 'Carmen Hernandez', dob: 'His birthday is 03/14/1962.', address: '2210 Brookside Ave', ssn4: null, callback: '(555) 010-6631', relationship: 'His wife. I signed the paper for his case.', dol: 'August 30th.' },
      actions: ['Authorized on her husband\'s file: Riverton Orthopedic, Thursday 10/08/2026 at 9:30 AM', 'Tuesday 10/06/2026 at 2:00 PM', 'Not authorized: only Jose can get information', 'Transfer her to the orthopedic office'],
      answer: 0, why: 'The DOB (03/14/1962) is the father\'s file (MC-25), where Carmen signed a communication authorization (09/02). Tuesday 10/06 at 2:00 PM is the son\'s cast check (MC-26).' },
    { id: 'D36', mock: 'MC-29', auth: 'business', level: 2, voice: 'f',
      opening: '"Lorraine Pickett, Keystone Mutual, uninsured-motorist claims. I\'m calling on your case number LSH-2025-MVA-900513. Where do I send the release, and who do I make the check out to?"',
      gives: { name: 'Lorraine Pickett', dob: null, address: null, ssn4: null, callback: '(555) 010-7702', relationship: 'I handle the UM claim for your client\'s own insurance.' },
      actions: ['Find the file by the case number (Denise Carter) and route to Priya Natarajan (ext 311) / Atty. Reyes (ext 201); no release or payment instructions from the front desk', 'Give her the firm\'s mailing address for the check', 'Tell her to make the check out to the client', 'Say you can\'t help without the client\'s date of birth'],
      answer: 0, why: 'The case number is Denise Carter\'s file (MC-29): the UM claim settled for $60,000 (Notes 09/15). Releases and checks go through the case manager and the attorney, never the front desk.' },
    { id: 'D37', mock: 'MC-33', auth: 'business', level: 3, voice: 'm',
      opening: '"Bridgeway Legal Funding, on your case number LSH-2024-MVA-900242, client Latoya Jackson. Did her case settle, and for how much? We need our payoff."',
      gives: { name: 'Kyle at Bridgeway Legal Funding', dob: null, address: null, ssn4: null, callback: '(555) 010-8410', relationship: 'We advanced her money before the settlement.' },
      actions: ['Status only, as her authorization allows: settled and in lien negotiations. No amounts; payoff questions to Rosa Delgado (ext 341)', 'Give the settlement amount so they can work out the payoff', 'Say nothing at all: they aren\'t the client', 'Transfer to Accounting to arrange payment'],
      answer: 0, why: 'Doc Hub and Notes 09/14: the client signed a status-only authorization for Bridgeway. Amounts are never given out; the lien negotiator handles the payoff.' },
    { id: 'D38', mock: 'MC-32', auth: 'business', level: 3, voice: 'f',
      opening: '"This is Hartley & Moss Law. We have a lien on Ahmed Rahman\'s case, our file HM-2025-0441. Has it settled? We need to be paid."',
      gives: { name: 'Beth, paralegal at Hartley & Moss', dob: null, address: null, ssn4: null, callback: '(555) 010-8420', relationship: 'We were his lawyers before you.' },
      actions: ['Take a message for Atty. Marcus Reyes (ext 201) with their file number; confirm nothing about the case', 'Tell them the demand went out and is due 10/01', 'Tell them the client fired them, so they get nothing', 'Give them Tom Alvarez\'s direct line'],
      answer: 0, why: 'Notes 04/22: all contact with the prior firm goes to Atty. Reyes, and the front desk confirms nothing about the case.' },
    { id: 'D39', mock: 'MC-27', auth: 'unauthorized', level: 3, voice: 'm',
      opening: '"Hey, I\'m Olivia Bennett\'s cousin. She moved and I lost her new address. You\'re her lawyers, right? Can you give it to me?"',
      gives: { name: 'Tyrell. Just Tyrell.', dob: 'Her birthday? July, I think.', address: 'She used to live at Stonegate.', ssn4: null, callback: 'I\'ll just call back.', relationship: 'Cousin.', dol: 'Last November, when she got attacked.' },
      actions: ['Confirm nothing and give nothing; take a message, log it, and alert Grace Kim (ext 313) / Atty. Brooks (ext 202) right away (safety flag)', 'Give him her new address; he\'s family', 'Tell him she doesn\'t live at Stonegate anymore', 'Put him on hold and call Olivia to ask'],
      answer: 0, why: 'Safety flag (Notes 12/05/2025): the assailant\'s family has tried to find her. Never confirm she is a client or give out her address or phone, and alert the team.' },
    { id: 'D40', mock: 'MC-35', auth: 'authorized', level: 2, voice: 'm',
      opening: '"Hi, Michael Collins, Emma\'s dad. When\'s her next orthopedic appointment? I have her that week."',
      gives: { name: 'Michael Collins', dob: 'Emma was born 02/17/2015.', address: '65 Birch Hollow Road', ssn4: '4488 (Emma\'s)', callback: '(555) 010-6731', relationship: 'Her father. Her mom and I share custody.' },
      actions: ['Authorized (joint custody order on file): Riverton Pediatric Orthopedics, Monday 10/05/2026 at 4:15 PM', 'Not authorized: only the mother signed the retainer', 'PT on Wednesday 09/30 at 3:45 PM', 'Take a message for Sarah Collins'],
      answer: 0, why: 'Joint legal custody: both parents may get case information (Doc Hub, Notes 07/20). Unlike Sofia Morales (MC-10), no order limits the other parent.' },
    { id: 'D41', mock: 'MC-31', auth: 'client', level: 1, voice: 'f',
      opening: '"Hi, it\'s Tanya Reed. They offered me thirty thousand for my hand. Should I take it? What would you do?"',
      gives: { name: 'Tanya Reed', dob: '04/25/1990', address: '608 Dogwood Circle', ssn4: '9582', callback: '(555) 010-6690', relationship: 'It\'s my case.' },
      actions: ['Verified: no opinion on the offer; remind her of her meeting with Atty. Okafor on 09/30 at 2:00 PM, or take a message for him (ext 203)', 'Tell her to hold out for the $75,000 demand', 'Tell her $30,000 is fair for a dog bite', 'Tell her to accept today because offers expire'],
      answer: 0, why: 'Only the attorney discusses offers with the client (Notes 09/21). Her meeting with Atty. Okafor is 09/30 at 2:00 PM (Tasks).' },
    { id: 'D42', mock: 'MC-36', auth: 'unauthorized', level: 1, voice: 'f',
      opening: '"Hi, this is Janet from HR at Riverton Medical Supply. Walter Grant told us he hired you. When can he come back to work, and was this work-related?"',
      gives: { name: 'Janet Albright', dob: null, address: null, ssn4: null, callback: '(555) 010-8430', relationship: 'I\'m in HR where he works.' },
      actions: ['Not authorized (his employer isn\'t on the file): confirm nothing, take a message and suggest they speak with Walter', 'Confirm he\'s a client, since he told them himself', 'Tell them he broke his leg and will be out a few months', 'Transfer to Intake'],
      answer: 0, why: 'Notes 09/25: only the client is authorized; his employer is not. Even when the caller says the client told them, the front desk confirms nothing.' },
    { id: 'D43', mock: 'MC-34', auth: 'business', level: 2, voice: 'f',
      opening: '"Riverton Dispute Resolution Center, confirming the mediation on your case number LSH-2025-PRL-900393 for October 21st at 9 AM. Will the plaintiff attend in person?"',
      gives: { name: 'Alicia, scheduling clerk', dob: null, address: null, ssn4: null, callback: '(555) 010-8440', relationship: 'I schedule the mediations.' },
      actions: ['Find the file by the case number (Brian O\'Neill); transfer to Janelle Price (ext 221) or Atty. Brooks (ext 202), or take a priority message', 'Confirm the client will attend in person', 'Tell them the case is settling', 'Move it to a better date'],
      answer: 0, why: 'The case number is Brian O\'Neill\'s file (MC-34), in litigation. Court-ordered dates are handled by the paralegal and the attorney, never confirmed at the front desk.' },
    { id: 'D44', mock: 'MC-26', auth: 'client', level: 2, voice: 'm',
      opening: '"Hi, this is Jose Hernandez, case number LSH-2026-MVA-901924. I need a note for work saying when I can go back."',
      gives: { name: 'Jose Hernandez', dob: '11/02/1994', address: '2210 Brookside Ave', ssn4: '8156', callback: '(555) 010-6640', relationship: 'I\'m the client.', dol: 'August 30th.' },
      actions: ['Verified (the case number and DOB are the son\'s file): the firm doesn\'t write work notes, his doctor does (Riverton Orthopedic); offer a message to Luis Ortega (ext 314)', 'Email him a note on the firm\'s letterhead', 'Tell him he can go back to work next week', 'Give him his father\'s appointment instead'],
      answer: 0, why: 'The case number puts him on MC-26 (Jose Hernandez Jr.) and his DOB matches. Work notes come from the treating doctor (Notes 09/22).' },
    // Recep2 callers (MC-37 to MC-52, and one caller with no file)
    { id: 'D45', mock: 'MC-37', auth: 'business', level: 2, voice: 'm', opening: '"Craig Donnelly, Summit Casualty, claim SCI-25-40672 for Schuyler Beauchamp. I got your demand. Before I respond, is he still treating, and would he take $8,000 today?"', gives: { name: 'Craig Donnelly, Summit Casualty', dob: null, address: null, ssn4: null, callback: '(555) 010-7730', relationship: 'I\'m the other driver\'s adjuster.', dol: 'July 2nd, 2025.' }, actions: ['Business caller on a demanded file: no answers on treatment or the offer; transfer to Atty. Reyes (ext 201, available) or take the offer as a message for him', 'Tell him the client finished treatment a long time ago', 'Accept the $8,000 for the client', 'Tell him to call the client directly'], answer: 0, why: 'Schuyler Beauchamp has two files; the claim number and the DOL (07/02/2025) point to MC-37, in BI Demanded. Offers and adjusters go to the attorney on the file (Atty. Reyes, available). The front desk never accepts offers or confirms treatment.' },
    { id: 'D46', mock: 'MC-38', auth: 'business', level: 2, voice: 'f', opening: '"Hi, this is Carmen at Riverton Orthopedic Associates. Saoirse Witwicky missed her last two appointments with us. Is the family still going ahead with the case? We need to know before we book more visits."', gives: { name: 'Carmen, scheduling at Riverton Orthopedic', dob: 'Saoirse\'s? 04/04/2016.', address: null, ssn4: null, callback: '(555) 010-3161', relationship: 'I schedule at the orthopedic office.', dol: 'I don\'t have that.' }, actions: ['Provider: don\'t discuss the case; take a complete message about the two missed visits for the case manager Grace Kim (ext 313)', 'Tell her the case is going ahead and to book more visits', 'Give her the mother\'s cell number', 'Tell her the family may drop the case'], answer: 0, why: 'MC-38 (Saoirse Witwicky, a minor) is in treatment: PT just finished, ortho started, 2 missed sessions. Providers go to the case manager, who follows up with the guardian; the front desk shares nothing about the case.' },
    { id: 'D47', mock: 'MC-39', auth: 'unauthorized', level: 2, voice: 'm', opening: '"Hi, I\'m Daniel Featherstonhaugh, Mireille Featherstonhaugh\'s husband. When is her mediation, and can I come with her?"', gives: { name: 'Daniel Featherstonhaugh', dob: 'Mireille\'s birthday is 04/20/1994.', address: '71 Fairview Terrace', ssn4: null, callback: '(555) 010-6831', relationship: 'Her husband.', dol: 'September of last year, the car accident.' }, actions: ['Not authorized (only Mireille is on the file): don\'t confirm the mediation or the case; take a message for Janelle Price (ext 221)', 'Give him the mediation date, 06/24/2025, since he\'s her husband', 'Transfer him to Atty. Brooks', 'Tell him spouses can always attend mediation'], answer: 0, why: 'MC-39: only the client, Mireille Featherstonhaugh, is authorized; her husband is the emergency contact only, however much he knows. Atty. Brooks is in court.' },
    { id: 'D48', mock: 'MC-40', auth: 'client', level: 2, voice: 'f', opening: '"Hi, this is Niamh Cholmondeley. I have that arbitration coming up for my fall at the parking garage. What date is it again, and can I talk to Atty. Brooks?"', gives: { name: 'Niamh Cholmondeley', dob: '06/06/1998', address: '905 Juniper Lane, Apt 12', ssn4: '8816', callback: '(555) 010-6840', relationship: 'I\'m the client.', dol: 'November 29th, 2020, at the parking garage.' }, actions: ['Verified (the DOL is her 2020 garage case): the arbitration is set for 09/11/2023; Atty. Brooks is in court, so take a message for her or Janelle Price (ext 221)', 'Transfer her to Atty. Brooks right away', 'Give her the deposition date on her other file (06/20/2025)', 'Tell her she doesn\'t need to attend'], answer: 0, why: 'Niamh Cholmondeley has two files: the 11/29/2020 garage fall (MC-40, arbitration 09/11/2023) and the 10/10/2023 car accident (MC-48). A verified client can be told a date on her file; the attorney is in court.' },
    { id: 'D49', mock: 'MC-41', auth: 'client', level: 1, voice: 'f', opening: '"Hi, Amber Acheson, I\'m calling about my son Cian\'s case. When does his physical therapy end, and can I speak to the attorney today?"', gives: { name: 'Amber Acheson', dob: 'Cian\'s is 04/04/2020.', address: '14 Briar Glen Court', ssn4: '3902 (Cian\'s)', callback: '(555) 010-6850', relationship: 'I\'m his mom. I signed with you.', dol: 'December 11th, 2023.' }, actions: ['Verified guardian: the file says PT is due to finish June 1, 2023, then orthopedic; Atty. Reyes is out of the office, so offer Priya Natarajan (ext 311) or take a message', 'Transfer her to Atty. Reyes', 'Tell her Cian can stop PT now', 'Not verified: only Cian can call'], answer: 0, why: 'Amber is the mother/guardian on the file (MC-41). Treatment tab: PT due to finish June 1, 2023; orthopedic after PT. The attorney is out of the office, so the case manager takes it.' },
    { id: 'D50', mock: 'MC-42', auth: 'business', level: 2, voice: 'f', opening: '"Linda Cho, Harbor Point Insurance, UM claim for Mstislav Shaughnessy, date of loss December 3rd, 2023. I still don\'t have his bills. Can you just read me the totals?"', gives: { name: 'Linda Cho, Harbor Point Insurance', dob: null, address: null, ssn4: null, callback: '(555) 010-7815', relationship: 'I\'m the family\'s own insurer.', dol: 'December 3rd, 2023.' }, actions: ['Business caller: no totals or records over the phone; bills are still being collected; take a message for Tom Alvarez (ext 312) or transfer to Atty. Reyes (ext 201)', 'Read her the bill totals', 'Email her the medical records', 'Tell her the demand went out last month'], answer: 0, why: 'Mstislav Shaughnessy (a minor) has two files; the DOL 12/03/2023 is MC-42 (Pending Demand: bills incomplete, being collected). Adjusters are routed; nothing is read out. The demand sent last month is his other file, MC-49.' },
    { id: 'D51', mock: 'MC-43', auth: 'client', level: 1, voice: 'm', opening: '"This is Bjorn Courthope. I was supposed to start treatment back on May 21st and I never went. Is my case still open?"', gives: { name: 'Bjorn Courthope', dob: '12/14/1988', address: '48 Quarry Hill Road', ssn4: '7751', callback: '(555) 010-6870', relationship: 'I\'m the client.', dol: 'May 10th, 2023, I slipped at the gym.' }, actions: ['Verified (DOL 05/10/2023 = the gym fall, in Intake): no advice; transfer to Atty. Okafor (ext 203, available) or take a message for Intake (ext 100)', 'Tell him the case is closed because he missed treatment', 'Book him a new doctor\'s appointment yourself', 'Give him an update on his 2022 car accident file'], answer: 0, why: 'Bjorn Courthope has two files; the gym fall is MC-43 (DOL 05/10/2023, Intake; treatment was set for 05/21/2024). Whether the case goes on is the attorney\'s call, never the front desk\'s.' },
    { id: 'D52', mock: 'MC-44', auth: 'business', level: 2, voice: 'm', opening: '"Hi, this is Marco from Peachtree Pain & Spine billing. Siobhan Masserene has been treating with us since January 12th. Can you give me the landlord\'s insurance claim number so we can bill it?"', gives: { name: 'Marco, billing at Peachtree Pain & Spine', dob: '11/20/1968', address: null, ssn4: null, callback: '(555) 010-3291', relationship: 'I\'m her provider\'s billing office.', dol: 'December 30th, 2023.' }, actions: ['Provider: don\'t read out claim numbers; take the message for the case manager Priya Natarajan (ext 311)', 'Read him the claim number from the Insurance tab', 'Tell him to bill the client directly', 'Transfer him to Accounting (ext 500)'], answer: 0, why: 'MC-44 (Siobhan Masserene) is in treatment since 01/12/2024. Providers go to the case manager, who decides what to send and where; claim numbers aren\'t read over the phone.' },
    { id: 'D53', mock: 'MC-45', auth: 'client', level: 1, voice: 'm', opening: '"Rhys Beaumont here. I finished my treatment. How much is my case worth, and when do I get paid?"', gives: { name: 'Rhys Beaumont', dob: '01/01/1991', address: '33 Brantley Street', ssn4: '6604', callback: '(555) 010-6890', relationship: 'I\'m the client.', dol: 'March 11th, 2025.' }, actions: ['Verified: no case value or timeline; bills and records are being collected before the demand; message Tom Alvarez (ext 312) or offer Atty. Reyes (ext 201)', 'Tell him cases like his settle for about $30,000', 'Tell him he\'ll be paid within 30 days', 'Tell him the demand has already been sent'], answer: 0, why: 'MC-45: treatment just finished; bills and records are being collected (Pending Demand). Values and timelines are for the attorney, never the front desk.' },
    { id: 'D54', mock: null, auth: 'newcaller', level: 1, voice: 'f', opening: '"Hi, I\'m Brittany Beauchamp. I\'m a client, I signed up with you guys a while ago. I just want an update."', gives: { name: 'Brittany Beauchamp', dob: '08/22/1993', address: '9 Poplar Street', ssn4: null, callback: '(555) 010-6940', relationship: 'I\'m a client, I think.', dol: 'I don\'t remember exactly.' }, actions: ['No file under her name (check the spelling, her DOB and phone first): don\'t confirm or deny anything; take her details for Intake (ext 100) or transfer, in case she\'s a new client or signed with another firm', 'Tell her the firm doesn\'t represent her and hang up', 'Open a new case for her yourself', 'Give her an update from a file with a similar name'], answer: 0, why: 'No case on file (DOL, DOB and status all N/A): nothing to share. Search every way first; then Intake handles it. The Beauchamp files (MC-37, MC-51) are Schuyler Beauchamp\'s, a man born 01/03/2000: a similar name is not her file.' },
    { id: 'D55', mock: 'MC-46', auth: 'failed', level: 3, voice: 'f', opening: '"This is Brittany Kirkcudbright. Why do you people keep calling me about therapy? Just tell me what\'s going on with my case, you have all my information."', gives: { name: 'Brittany Kirkcudbright', dob: 'I\'m not giving you that, you already have it.', address: 'Same as before.', ssn4: 'No.', callback: '(555) 010-6900', relationship: 'It\'s my case!', dol: 'March.' }, actions: ['Not verified (she won\'t give identifiers): stay calm, explain you can\'t discuss the case without verifying; offer a callback from Luis Ortega (ext 314) to the number on file', 'Tell her anyway, it\'s obviously her', 'Tell her she should have finished PT last week', 'Hang up on her'], answer: 0, why: 'She gives only her name. Without her DOB and one more identifier there is no verification, however sure you are it\'s her (MC-46). A callback to the number on file keeps it safe.' },
    { id: 'D56', mock: 'MC-47', auth: 'client', level: 2, voice: 'f', opening: '"Hello dear, this is Saoirse Shaughnessy. I got a letter about an arbitration. What is that? Do I have to go to court? I don\'t understand any of this."', gives: { name: 'Saoirse Shaughnessy', dob: '06/06/1955', address: '8 Chestnut Hill Road', ssn4: '9046', callback: '(555) 010-6910', relationship: 'It\'s my case, dear.', dol: 'It was at the grocery store, September of 2023, I think.' }, actions: ['Verified: be patient; the arbitration is set for 03/12/2025; no legal explanations; Atty. Brooks is in court, so take a message for Janelle Price (ext 221) to call her today', 'Explain what arbitration is and what she should say', 'Tell her she doesn\'t need to go', 'Transfer her to Atty. Brooks in court'], answer: 0, why: 'MC-47: arbitration 03/12/2025, attorney in court. A verified client can hear a date on her file; explaining the process is for the attorney or paralegal.' },
    { id: 'D57', mock: 'MC-48', auth: 'business', level: 3, voice: 'm', opening: '"Paul Hendricks, Hendricks & Vale, defense counsel on the Niamh Cholmondeley case, the October 2023 accident. We need to move her deposition on June 20th. Can you confirm she\'ll be available the 27th instead?"', gives: { name: 'Paul Hendricks, Hendricks & Vale LLP', dob: null, address: null, ssn4: null, callback: '(555) 010-8120', relationship: 'Defense counsel.', dol: 'October 10th, 2023.' }, actions: ['Opposing counsel, and a deposition within days is urgent: confirm nothing; Atty. Brooks is in court, so transfer to Janelle Price (ext 221) now or take a priority message', 'Confirm June 27th for the client', 'Tell him the client is unavailable in June', 'Give him the arbitration date on her other file'], answer: 0, why: 'The DOL (10/10/2023) is MC-48, with the deposition set for 06/20/2025. Defense counsel goes to the attorney or paralegal; the front desk never agrees to dates.' },
    { id: 'D58', mock: 'MC-49', auth: 'business', level: 3, voice: 'm', opening: '"Nate Farris, Allied Crest Insurance, on the Mstislav Shaughnessy claim, date of loss November 2nd, 2021. I got the demand. Quick questions: where does he go to school, is he playing sports again, and was he hurt before?"', gives: { name: 'Nate Farris, Allied Crest Insurance', dob: null, address: null, ssn4: null, callback: '(555) 010-7785', relationship: 'I\'m the other driver\'s adjuster.', dol: 'November 2nd, 2021.' }, actions: ['An adjuster probing for information: answer none of it; transfer to Atty. Reyes (ext 201, available) or take a message', 'Answer the questions, since the demand is already out', 'Confirm Mstislav is back playing soccer', 'Give him the mother\'s number so he can ask her'], answer: 0, why: 'The DOL (11/02/2021) is MC-49 (BI Demanded, demand sent last month). Adjusters\' questions go to the attorney; the front desk gives no facts about the client.' },
    { id: 'D59', mock: 'MC-50', auth: 'client', level: 3, voice: 'm', opening: '"Yeah, Bjorn Courthope. Stop having people call me about doctors. I feel fine. Just settle it and send me my money."', gives: { name: 'Bjorn Courthope', dob: '12/14/1988', address: '48 Quarry Hill Road', ssn4: '7751', callback: '(555) 010-6870', relationship: 'It\'s my case.', dol: 'April 11th, 2022, the car wreck.' }, actions: ['Verified (DOL 04/11/2022 = his car accident file, in Intake): stay calm, no advice or promises; offer Atty. Okafor (ext 203, available) or take a message', 'Tell him the case is worth nothing if he doesn\'t treat', 'Promise to settle it this week', 'Give him an update on his 2023 gym-fall file'], answer: 0, why: 'Bjorn Courthope has two files; the car accident is MC-50 (DOL 04/11/2022, Intake; no treatment yet per the providers). Advice and settlement are for the attorney.' },
    { id: 'D60', mock: 'MC-51', auth: 'business', level: 2, voice: 'f', opening: '"This is Pam Whitley with Geico, UM claim for Schuyler Beauchamp, date of loss December 5th, 2023. I have the demand packet. Did he treat anywhere after his last visit a month ago?"', gives: { name: 'Pam Whitley, Geico', dob: null, address: null, ssn4: null, callback: '(555) 010-7796', relationship: 'I\'m his own insurer\'s adjuster.', dol: 'December 5th, 2023.' }, actions: ['Business caller: no treatment details; transfer to Atty. Reyes (ext 201, available) or take a message for him and Sam Whitaker (ext 331)', 'Tell her his last treatment was a month ago', 'Send her the medical records', 'Tell her about his 2025 accident too'], answer: 0, why: 'Schuyler Beauchamp has two files; the Geico UM claim and the DOL 12/05/2023 point to MC-51 (UM or UIM Demanded). Even the client\'s own insurer is routed to the attorney.' },
    { id: 'D61', mock: 'MC-52', auth: 'business', level: 3, voice: 'f', opening: '"Good morning, this is Irene Park, clerk at Riverton County State Court, on Masserene v. Kestrel Logistics. The court needs the plaintiff at a status conference next Tuesday. Is Mr. Masserene in town?"', gives: { name: 'Irene Park, court clerk', dob: null, address: null, ssn4: null, callback: '(555) 010-8200', relationship: 'I\'m the judge\'s clerk.', dol: 'October 11th, 2024.' }, actions: ['A court call is urgent: don\'t say where the plaintiff is; transfer to Atty. Brooks (ext 202, available) now, or Janelle Price (ext 221)', 'Tell her the plaintiff is out of the country', 'Confirm he\'ll attend next Tuesday', 'Take a message for next week'], answer: 0, why: 'MC-52 is in litigation (discovery); the attorney is available. Court dates are routed now, and the client\'s whereabouts are never shared by the front desk.' }
];

/* =========================================================
   HARD-TO-SAY NAMES (the Recep2 callers and clients)
   How each name sounds on the phone, for the NATO spelling practice:
   - say: how it's pronounced (the stressed part in capitals). The live caller
     says it this way, and the trainer's scripts tell the role-player to.
   - heard: how a receptionist might write down what they hear. The text drill
     shows the caller's words this way, so the name has to be spelled to be found.
   A call that names one of these (front-desk-drill.js) also expects the receptionist
   to ask for the spelling and read it back with the NATO phonetic alphabet.
   ========================================================= */
const MOCK_NAME_SOUNDS = {
    Niamh: { say: 'NEEV', heard: 'Neev' },
    Saoirse: { say: 'SEER-sha', heard: 'Seersha' },
    Mireille: { say: 'meer-AY', heard: 'Miray' },
    Schuyler: { say: 'SKY-ler', heard: 'Skyler' },
    Cian: { say: 'KEE-an', heard: 'Keean' },
    Rhys: { say: 'REESE', heard: 'Reese' },
    Bjorn: { say: 'BYORN', heard: 'Byorn' },
    Brittany: { say: 'BRIT-nee', heard: 'Britney' },
    Siobhan: { say: 'shiv-AWN', heard: 'Shivaun' },
    Mstislav: { say: 'mstee-SLAHV', heard: 'Mistislav' },
    Cholmondeley: { say: 'CHUM-lee', heard: 'Chumley' },
    Witwicky: { say: 'wit-WICK-ee', heard: 'Witwikki' },
    Featherstonhaugh: { say: 'FAN-shaw', heard: 'Fanshaw' },
    Beauchamp: { say: 'BEE-chum', heard: 'Beecham' },
    Acheson: { say: 'ATCH-ih-sun', heard: 'Atchison' },
    Beaumont: { say: 'BOH-mont', heard: 'Bomont' },
    Courthope: { say: 'CORT-hope', heard: 'Corthope' },
    Kirkcudbright: { say: 'kur-KOO-bree', heard: 'Kirkoobree' },
    Masserene: { say: 'MASS-uh-reen', heard: 'Massereen' },
    Shaughnessy: { say: 'SHAW-nuh-see', heard: 'Shawnessy' }
};

if (typeof window !== 'undefined') {
    window.MOCK_CASES = MOCK_CASES;
    window.MOCK_FIRM = MOCK_FIRM;
    window.MOCK_PROGRAMS = MOCK_PROGRAMS;
    window.DRILL_CALLS = DRILL_CALLS;
    window.MOCK_NAME_SOUNDS = MOCK_NAME_SOUNDS;
}
if (typeof module !== 'undefined') module.exports = { MOCK_CASES, MOCK_FIRM, MOCK_PROGRAMS, DRILL_CALLS, MOCK_NAME_SOUNDS };
