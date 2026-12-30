# LSH CommX

A training phone system (VOIP) for the **Receptionist** and **Intake** mock calls in the LSH Foundational Training program, and the home of the LSH **📞 Call Sim**: every program's mock calls are taken on this phone (see *On the LSH Training Portal*).

The trainer rings a trainee's phone in the browser and plays the caller over live audio. The trainee answers and handles the call like a real one:

- greets the caller, verifies them, looks the case up;
- uses **Hold** (the caller hears hold music) and **Transfer** (the trainer decides whether the extension picks up);
- takes the message or intake note, which the trainer sees as it's typed.

The call is recorded (the trainer can play and download it), and it's graded on the program's **Mock Calls Metrics** for its line: Reception, Calendar Management or Intake. The AI **autogrades** the call from the recording; the trainer checks the grade, edits it if needed, and sends it. The trainee reads the scorecard in **🗂 Call Logs**, and **📋 Graded Calls** shows every trainee's grades, with a CSV export.

When no trainer is free, trainees can **practice** the same calls with an **AI caller** that talks back out loud. The AI scores those calls with the same rubric.

Everything runs in the browser; there are no phone numbers and no phone bills. It's a Cloudflare Worker with two Durable Objects: the Switchboard and the Grader. The audio goes straight between the two browsers over WebRTC, through a TURN relay when a network blocks direct audio.

## On the LSH Training Portal

LSH CommX opens from the **LSH Training Portal** (`cm-training-activity.pages.dev`, the Training-Portal repo), like 🗂 LSH CaseWorX and 📚 LSH Atlas: **☎ LSH CommX** is on 🎓 LSH Academy Index, on the home page's 🛠 LSH Elev8, on **🛠 LSH Elev8**, and in the admin menu. Each opens `/api/launch?tool=ringchannel`.

There's **no sign-in form**: everyone comes in from the Portal, signed in there.

- **Trainees** land on their phone, signed in as their Portal name and batch (the same `name--batch` id as every LSH platform). The Portal sends them with a signed ticket that's good for 5 minutes (`?ticket=…`).
- **🛡 No copying for trainees:** while a trainee is signed in, `public/js/lsh-no-copy.js` (the same file on every LSH platform; `public/js/lsh-no-copy-wire.js` tells it who is signed in) lays a faint watermark with their name and the date over the page and turns off copying, right-click, printing and the screenshot keys the page can see. Typing and pasting into the call note and every field still work; trainers and the signed-out page are unrestricted (`tests/e2e-nocopy.js`).
- **Administrators** land on the console, as trainers, under their Portal name. The Portal makes these admin tickets for LSH CommX only; the other platforms still ask admins for their password.
- **Each ticket works once** (the Switchboard keeps the used ones until they expire), and it leaves the address bar at once, so a link from history or another browser is no use.
- **The ticket check:** with `PORTAL_SSO_SECRET` set on this Worker (the same value as the Portal's), LSH CommX checks the ticket itself. Without it, it asks the Portal (`POST /api/verify-ticket`), as LSH CaseWorX does, so it works with no secret to copy. `PORTAL_URL` changes which Portal it asks (default `https://cm-training-activity.pages.dev`).
- **📞 The Call Sim is LSH CommX's.** Every Call Sim link on the Portal, in a course and in a program opens this phone, so a mock call is a real call on a real line instead of a panel in another platform: the Portal's `/simulators/call.html` and its 🛠 LSH Elev8 card go through `/api/launch?tool=ringchannel&to=calls` and land on **🎧 Practice**, signed in. The link may say which line and which course, and LSH CommX opens on it:
  - `?track=reception|calendar|intake` (an older `?flow=calendaring` and `?line=Reception Mock Calls` are read too) → 🎧 Practice opens on that line;
  - `?program=FT|CM|PD|EA` → the course the call counts in;
  - `?graded=1` → a **graded call** rings at once, with a caller the trainee doesn't see first (the same as 🎲 Surprise me), graded on the line's Mock Calls Metrics.
  These leave the address bar with the ticket (`public/js/app.js` `fromPortal`, `App.callLink`).
- **💬 The Client Messaging Sim is LSH CommX's.** The texting the firm does with its own clients, and the Portal's 💬 Client Messaging card: a client (or someone saying they are one) texts the firm's number first and the trainee answers it from the file in their program's role — a client who lost an appointment card, a "cousin" who isn't on the file, an unknown number, a client in danger, storage fees at the body shop, an offer they want you to decide, a mediation time. No automation is on these threads at all; everything else is the Automated Messaging engine (the firm's texting policy, 🔎 Case lookup, the Client Messaging Metrics, the AI client). Trainees take a thread on **🗂 Call Logs & Scenario Picker → 💬 Client Messaging**; trainers see every trainee's threads on **🛡 Admin → 💬 Client Messaging**. A Portal link opens one straight away:
  - `?messages=1` → 💬 Client Messaging (`#/logs/clientmessaging`);
  - `&program=reception|intake|cm|md|pd|ea` → the program tab the link opens on (its threads first in the picker; `MESSAGE_ROLES` in `src/messaging.js`), which also decides the course a graded thread counts in (`ROLE_PROGRAM`: reception and intake → FT);
  - `&thread=<id>` → that thread opens at once (`rc_apptcard`, `in_unknown`, `cm_cousin`, `cm_danger`, `pd_storage`, `md_offer`, `ea_mediation`: `CLIENT_THREADS`; anything else is ignored); `&mode=graded` (or `&graded=1`) → a **graded thread**, counted on the course's **Client Messaging** line.
  **On the Portal side**: **💬 Client Messaging** on 🛠 LSH Elev8 opens `/api/launch?tool=ringchannel&to=messages`, which passes on only `?program=`, `?thread=` and `?mode=graded` (`messagesQuery` in the Training-Portal repo's `functions/api/launch.js`). It used to point at LSH CaseWorX, which never carried the simulator.
- **💬 The Automated Messaging Sim is LSH CommX's too.** The texting half of the training phone, joined to the Portal's 💬 messaging Sim: the firm's automation texts a client (an appointment reminder, the intake auto-responder, a records chaser, a settlement-check notice), the client texts back, and the trainee answers the thread under the firm's texting policy. The automation keeps sending on its own schedule whether or not the trainee has replied, which is what makes it automated messaging and not a chat. Trainees take a thread on **🗂 Call Logs & Scenario Picker → 💬 Automated Messaging**; trainers see every trainee's threads on **🛡 Admin → 🤖 Automated Messaging**. A Portal link opens one straight away, reading the parameters the Portal's messaging links already use:
  - `?messaging=1` → 💬 Automated Messaging (`#/logs/messaging`);
  - `&thread=<id>` → that thread opens at once (`am_reminder`, `am_intake`, `am_records`, `am_settlement`: `THREADS` in `src/messaging.js`; anything else is ignored);
  - `&program=FT|CM|PD|EA|MD` → the course the thread counts in; `&mode=graded` (or `&graded=1`) → a **graded thread**.
  These leave the address bar with the ticket, like a Call Sim link (`App.msgLink` in `public/js/app.js`). A thread is scored when it is closed, on the **Client Messaging Metrics** (seven metrics: verification, policy and confidentiality, accuracy, responsiveness to the automation, tone, resolution and next step, escalation and logging — `MSG_RUBRIC`), with its own checklist, and the client's replies come from the same Gemini key pool as the AI callers. The threads are kept apart from the calls (their own `msgs` table), so a thread is never a call in the Call Logs, in 📋 Graded calls or in Trainee Monitoring.
  **On the Portal side** it has its own landing and card (Training-Portal): **🤖 Automated Messaging** on 🛠 LSH Elev8 opens `/api/launch?tool=ringchannel&to=automessages`, which reads `?thread=`, `?program=` and `?mode=graded` and passes on only those (`autoMessagesQuery` in `functions/api/launch.js`; `to=messages` is 💬 Client Messaging, above). A course or program link can name a thread the same way.
- **📊 Graded threads count in the trainee's course as messaging conversations.** A graded thread goes to the Portal the way a graded call does: the same `POST <PORTAL_URL>/api/call-results` with **`kind: 'message'`**, which the Portal files as its Client Messaging simulator on the thread's own course line — **Client Messaging** for a thread a client started, **Automated Messaging** for the automation's (`lineOfThread` in `src/messaging.js`, `reportMsgThread` in `src/switchboard.js`). It needs the same `AI_GATEWAY_SECRET`; without it the score stays on LSH CommX, as a call's does. Practice threads are the trainee's own and are never sent.
- **📊 Graded calls count in the trainee's course.** When the trainee has a score they can see — the AI graded their practice call, or the trainer sent the review — LSH CommX sends the call to the Portal, server to server: `POST <PORTAL_URL>/api/call-results`, header `X-Gateway-Key` = **`AI_GATEWAY_SECRET`** (the Portal's shared gateway secret; `src/portal.js` `reportGradedCall`, `src/switchboard.js` `reportCall`). The Portal keeps it on the trainee's Portal account and in the course's own store, so the course shows it on their progress: Standard Training counts a call by its lesson (Reception 4, Calendar Management 5, Intake 6), the other programs by LSH CaseWorX line of the call played (`courseCall` in `src/scenarios.js`). Each call is sent once per score, never for a trainer's own practice, and if the secret isn't set here (or the Portal can't be reached) the call simply stays on LSH CommX — why is kept on the call record. (`/api/stats` still reports whether it's configured, as `setup.courseResults`.)
- **Opening LSH CommX's own link**, or signing out, shows **🏠 Open LSH CommX from the LSH Training Portal** with a button there. Trainers get **🏠 Main Portal**, the last button on the top bar, back to the Portal's LSH Academy Index.
- **If the Portal is down**, *Trainer: is the Portal down?* (folded away on that page) opens the console with the trainer passphrase (`ADMIN_PASSPHRASE`). Trainees wait for the Portal.

## As an app (its own window)

LSH CommX installs as an app from Chrome or Edge: its own window with no browser bars, its own icon, and an entry in the Start menu, Dock or taskbar. It's still the same site underneath, so updates arrive by themselves.
- **⬇ Install** in the top bar (or on the "Open LSH CommX from the LSH Training Portal" page), or the browser menu (⋮) → **Install LSH CommX** (Edge: **Apps → Install this site as an app**).
- **Opening it** goes straight in while the sign-in lasts. Trainees are never signed out for being idle (30 days, started again each time they use it); a trainer is signed out after 8 hours with no activity (closing the tab or the browser doesn't sign anyone out; an open page keeps it going, `src/auth.js`, `public/js/api.js`). Log out, or a trainer archiving the trainee, still ends it at once. After that, **Go to the LSH Training Portal** opens the Portal in the app window, and opening LSH CommX there comes back signed in.
- The files: `public/manifest.webmanifest`, `public/sw.js` (no offline caching, since calls need the network; just a "you're offline" page) and `public/icons/`.

## 🧭 The screens: what the top bar opens

The top bar is the whole of the platform, and it is short on purpose: the phone is the main screen, and everything else is one button away on the next screen.

**Trainer view**

| Button | What it opens |
|---|---|
| 🎛 **Console** | **☎ The switchboard joined to the dialer**, one piece of equipment, with **how the next call is placed** at the board's foot: 📋 Graded · Record · 🙈 Hide ID · 🤖 AI caller · 🎭 Choose… · **🎭 Call to play** (which opens the Scenario Picker **in a tab of its own**, so the Console is never left behind) · 📺 Class view. Nothing else sits beside them — the calls to play and the call picked are a screen of their own. On a call the dialer is joined by what the trainer needs to play the caller: the script, the live checklist, the trainee's note and the case file they opened. |
| 🛡 **Admin** | **🗂 Call Logs** (every call, its recording and its scorecard; **🧹 Clear this batch's call logs** deletes the logs and recordings of the batch picked in the batch filter, and no other batch's) **· 📊 Trainee Monitoring · 📋 Graded Calls**, then the trainer's own tools: **🎭 Scenario Picker** (every call to play, by line and level: **☎ Play on the Console** puts one on the dialer, and ＋ Write a new call writes your own), **💬 Client Messaging**, **🤖 Automated Messaging**, **🤖 AI calls** (with **🎧 Try one yourself** on it: the trainer takes a practice call the way a trainee does) and **⚙️ Setup** (today's numbers, the grading settings, the audio check and the network test). A trainer has no separate 🗂 Call Logs & Scenario Picker button: those tabs are here, and an old `#/logs/…` address opens the same tab under 🛡 Admin. |
| 🎛 **Mode** | What shows beside the dialer while the trainer plays the caller: **☎ Reception · Intake (🗂 LSH CaseWorX)**, the trainee's LSH CaseWorX screen live as soon as they open it (as before), or **📅 Calendaring (Calendar Sim)**, the trainee on the call's **Google Calendar Sim** on the Portal — the Portal's trainer view of their calendar as they save it, with its automated check and the Calendar Management Mock Call scorecard to fill in — split-screen beside the dialer, read again every 20 s (⟳ Auto) or on ↻, with 🎭 Script, ↗ New tab and ✕ Close as on LSH CaseWorX watch. Kept per browser. The calendar opens signed in as the trainer (an admin ticket); the trainee's Portal account is found by name and Batch ID from the Portal's `/api/calsim-scorecard`, server to server with `AI_GATEWAY_SECRET` (`/api/cal-link`, `calendarLink` in `src/portal.js`, `watchCal` in `public/js/console.js`). |
| 🏠 **Main Portal** | Back to the LSH Training Portal's LSH Academy Index. |

**Trainee view**

| Button | What it opens |
|---|---|
| ☎ **Console** | **☎ The switchboard joined to the phone**, built as the trainer's console is — the LSH mark over the board, the same dark case as the phone, no gap between them and both ending on the same line, so the two read as one piece of equipment (« minimizes the board to a rail) — the phone itself, built band for band as the trainer's dialer is: their line and desk extension, the screen, **● Available / ◌ Away** where the dialer has its line keys, then **✋ Ask for a call · 🔔 Alert me · 🎭 Practice**, then **🔎 Case lookup · 📝 Note · ↪ Transfer** greyed until a call connects (as the dialer's ⏸ 👥 ↪ are), and the volume and 🎧 Audio check at its foot — and on the right **how a live mock call goes**, with their recent calls. Every call they take runs here: their trainer's live calls, the AI calls a trainer sends, and their own practice calls. Once a call is on the line the panes it needs (🔎 Case lookup, 📝 Note, 📇 Directory, 📘 Rules) take the right-hand side. |
| 🗂 **Call Logs & Scenario Picker** | The next screen, two tabs: **📞 Call Logs** (their calls and scorecards) and **🎭 Scenario Picker** (🎧 Practice: pick a call and an AI caller rings their Console). |

**One home per page.** Each page belongs to one screen, and an old address opens that screen on the right tab: `#/calls` → 🗂 Call Logs, `#/scenarios` → 🎭 Scenario Picker, `#/graded` → 🛡 Admin → 📋 Graded Calls, `#/trainees` → 🛡 Admin → 📊 Trainee Monitoring, `#/setup` and `#/aicalls` likewise. The address always says which tab is open (`#/admin/graded`), so the browser's Back button and a pasted link both work. It's `App.navItems`, `App.screenOf` and `App.ALIAS` in `public/js/app.js`, and the two screens themselves are `public/js/screens.js`.

## 📊 Trainee Monitoring (Utilization)

**🛡 Admin → 📊 Trainee Monitoring** is how much of the phone each trainee has actually used, a row per trainee with a batch filter, ⬇ Export CSV, and the batch totalled above the table:

- **Live calls** their trainer rang and they answered, and how many of those are graded;
- **On the line**: the time they spent on live calls, and the average call;
- **Rang out**: the calls they missed or declined;
- **Holds** and **Transfers**: how often they used those keys, and holds per call;
- **Live average**: reviewed live calls only (with the Pass / Below badge where a pass mark is set);
- **Practice**: their own AI practice calls, their average and their time — **kept apart from the live figures**, because a practice call is self-practice, not live work.

Trainees appear here the first time they open LSH CommX from the LSH Training Portal, and this is where they're archived and restored. It's the page that was 👥 Trainees. The figures come from `/api/utilization` (`utilization()` in `src/switchboard.js`): the counts and the time from the call records' own columns, the holds and transfers from each call's metrics.

## 🤖 AI calls: the AI plays the caller

A trainee can take a call where the AI plays the caller, two ways:
- **The trainee starts it:** **🎧 Practice** (see *AI practice callers*).
- **The trainer sends it:** on the dialer, dial the trainee's extension and press **🤖 AI caller**, or **🎭 Choose…** (also **🎭 Send AI callers…** on 🤖 AI calls) for the setup:
  - **🎚 The caller's voice**: the voice the AI speaks with (Kore, Aoede, Leda, Zephyr, Puck, Charon, Fenrir, Orus), or left to suit the caller. The same call, a different person on the line; the AI calls list shows the voice each call used. Trainees get the same 🎚 list on 🎧 Practice.
  - **🎭 The calls the AI may play**: tick one, or a few for it to draw from; with none ticked it plays any call on the line.
  - **👥 Who to ring**: tick any number of trainees who are free (or **Everyone free**), and each gets a call drawn from what you ticked, graded or not.
  - The AI plays the call picked under the dialer, or a random call on the line when none is picked. Live-only calls can't be sent.
  - **The trainee's own phone (☎ their Console) rings** like any call, with the caller ID on the line. They answer and talk out loud (Hold, Transfer, Case lookup and the note all work), and **AI CALLER** shows once they answer. It rings out after 45 seconds.
  - **🤖 AI calls** (🛡 Admin → 🤖 AI calls) lists them: ringing, on the call (with the time), missed or declined, then the AI's score. Trainers can send AI callers to several trainees at once.
  - **👂 Follow** shows what's being said (both sides, as it's transcribed) and the trainee's note, live. **⏹** ends the call.
  - **The AI reviews it** when the trainee submits the note (from the recording), on the line's Mock Calls Metrics. The trainee sees the scorecard straight away; the trainer can review it too (**📋 Review**) and send their own. With **📋 Graded** on, it's in **📋 Graded calls**.
- Both need the Gemini keys (`GEMINI_API_KEY5` … `9`); without them, 🎧 Practice and 🤖 AI caller are off.
- **From the Portal:** the 🛠 LSH Elev8 link **🤖 Take an AI call** opens LSH CommX on the trainee's Scenario Picker, and **🎛 Send AI callers** opens the console.

## How a live mock call works

**Trainee** (☎ Console)
1. Opens **☎ LSH CommX** from the LSH Training Portal and lands on **☎ Console**, their phone, signed in (see *On the LSH Training Portal*). They keep it open with a headset on. **🎧 Audio check** tests the microphone, the headset and the speaker.
   Each trainee gets a **desk extension** (7001, 7002, … in the order they first open LSH CommX), shown on their phone; it's the number the trainer dials.
   **☎ The switchboard** is joined to the phone, in the same dark case and built as the trainer's console is — one piece of equipment, the two ending on the same line however long the batch is (whichever is shorter stretches to the other). It holds their own line (name, batch, extension, available or away), the trainers who are on with their extensions, and the rest of their batch. **«** folds it away to a rail, and the rail brings it back; it stays as they left it on that computer.
2. Sets **● Available** (or **◌ Away**). **✋ Ask for a call** raises a hand on the trainer's switchboard.
3. When the phone rings, it shows the line (Main Line or Intake Line) and the caller ID. The trainee answers within 3 rings.
4. During the call the panes come up beside the phone (**🔎 Case lookup** opens first on a live call, as at the real front desk: look the caller up, then take the note):
   - **🔎 Case lookup**: the LSH CaseWorX Training Library case files, searched by name, phone, DOB or MC number (nothing shows until you search, like the real front desk). A hit opens as a **preview** of the file, with **✅ This is the case file** (the trainer sees which file they chose, and the grade says whether it was the right one for the call) and **🗂 Open in LSH CaseWorX ↗**, which opens that case in the LSH CaseWorX Training Library **signed in as them** (a fresh one-use Portal ticket, as the Portal opens LSH CaseWorX; it needs `PORTAL_SSO_SECRET` here, otherwise LSH CaseWorX asks them to come in from the Portal);
   - **📝 Note**: the message slip, the calendar entry or the intake note, by line;
   - **📇 Directory**: the firm's extensions, with Transfer buttons;
   - **📘 Rules**: the front-desk rules and the line's reminders.
5. The phone keys are **Mute**, **🔊 Speaker** (see *The speaker key*), **Hold** (hold music plays to the caller), **👥 Merge**, **Transfer** and **Hang up** (see *↪ The trainee's own transfers* below).
   - **🤝 Practice with a classmate:** with no call on, dial another trainee's extension on the keypad (or type it) and press **📞**. Their phone rings with your name on the caller ID; you play the caller and they take the call as at the front desk (Hold, Transfer to a firm extension, Case lookup, the note). You get a 🎭 caller's card beside the phone (play a client from a case file, or a caller of your own) and see their note as they type it. It isn't graded or recorded, it's kept in the call logs as 🤝 Practice, and it ends if either phone closes. Dialing a trainer's extension asks them for a mock call (✋).
6. After the call, the trainee finishes the note and **submits** it. The trainer's review appears in **🗂 Call Logs & Scenario Picker → 📞 Call Logs**.

**Trainer** (🎛 Console)
1. Opens **☎ LSH CommX** from the Portal (LSH Academy Index or Master Control) and lands on the console, signed in under their Portal name.
2. **The console is one desk:** ☎ the switchboard in the same dark case as the dialer, joined to it on the left with nothing between them — one piece of equipment, the board's case reaching down to the foot of the phone however short the batch is and following it when the phone reflows (it never scrolls inside itself). Nothing sits beside them: the calls to play are a screen of their own.
   - **☎ Switchboard** (left, under the LSH mark, part of the dialer and always open): the trainer's own line with **their own extension** (8001, 8002, … one per trainer account, so a batch with two trainers on sees which line each is calling from), the other trainers who are on, and every trainee online by batch with their extension: available, away, on a call, or ✋ asking for a call. It works as the phone's contact list: clicking a trainee puts their extension on the dialer.
   - **🎭 Call to play**, at the foot of the board, opens the **Scenario Picker** (🛡 Admin → 🎭 Scenario Picker) **in a tab of its own**, so a trainer never loses the Console mid-session: the calls on each line, one card each, with **☎ Play on the Console** — the opening line, what the caller knows and how they act, what a good call does and the situation. The call picked comes straight back to the dialer's own screen and its 🎭 key, and **✓ Done** closes the picker's tab. It's one tab, reused and brought to the front, and the two tabs agree because the call picked is kept on that computer (`mcv_play`) and the browser's own storage event tells the Console the moment it changes.
   - **🤖 AI calls** is a tab of 🛡 Admin (see *🤖 AI calls*): those calls run on the trainees' phones, not the trainer's line.
3. The **☎ dialer** is a desk phone on screen:
   - **Dial the trainee's extension** on the keypad (or type it; Backspace deletes, Esc clears). The screen says who it reaches: *Ready to call* with the trainee's name, *Not signed in*, a firm extension (201 is Atty. Reyes), or *No such extension*.
   - The **line keys** under the screen pick the line: Reception, Calendar (both ring the Main Line) or Intake (the Intake Line). The line decides the note the trainee takes and the metrics the call is graded on.
   - **🎭 The call to play** is optional, picked on the Scenario Picker (Beginner to Advanced, by line), or leave it at **🎙 Open call: no script** and play any caller you like. The dialer's screen shows the caller ID the trainee will see (WIRELESS CALLER on an open call), the line, and the call.
   - **How the next call is placed**, at the foot of the switchboard: **📋 Graded** (on by default; see *Graded mock calls and autograding*; a graded call is always recorded), **Record** (on by default), **🙈 Hide ID** (the trainee sees PRIVATE CALLER), **🤖 AI caller** and **🎭 Choose…** (see *🤖 AI calls*), **🎭 Call to play** and **📺 Class view**. The dialer keeps the keypad and the keys for the call on the line, so the board and the phone end at the same line.
   - Under the keypad, the keys for the call on the line — **⏸ Coaching time-out**, **👥 Merge call**, **↪ Transfer on** — sit greyed until a call connects.
   - **📞** (or Enter) rings the trainee. The trainer hears the ringback. After a call the screen clears; 📞 on an empty screen brings back the last number (redial).
4. On the call, the dialer shows who's on the line, the timer, 📋 GRADED, REC, the trainee's hold / mute, the connection quality (and whether it's going through the relay), and 🔊 SPEAKER. Its keys are **Mute**, **🔊 Speaker**, **⏸ Coaching time-out**, **👥 Merge call**, **↪ Transfer on** (see *↪ Transfer the caller on*) and **End call**. Beside it:
   - **🎭 You are the caller**: the opening line, what the caller knows and how they act, the situation, who is out of the office (on an open call: any case file to play a client from);
   - **✅ Live checklist**: the call's goals, ticked as they happen;
   - **📝 The trainee's note**, live;
   - **📁 the case file the trainee opened** in 🔎 Case lookup, and whether it's the one this call is about.
5. When the trainee transfers, a panel asks what happens: **Picks up** (the call is handed over and ends), **No answer** or **Voicemail**. The scenario says who is out.
6. **⏸ Coaching time-out** pauses the role-play so the trainer can coach as themselves; the trainee's phone shows it. **▶ Resume** goes back to the role-play.
   **📺 Class view** opens a tab to present in Google Meet, so the batch can listen (see *In a Google Meet class*).
7. After the call, the recording uploads and the AI grades the call on its own. **📋 Score this call** opens the scorecard:
   - each metric of the line's Mock Calls Metrics, 1 to 5 (or n/a) with feedback, and the weighted average;
   - each goal ✓ / ~ / ✗ / n/a (the live ticks are already filled in);
   - a verdict, a summary and "next time" tips.

   When the AI's grade is in, the scorecard holds it: **✅ Approve the AI grade & send**, or change any score or feedback and **📨 Send to the trainee**. **✨ Grade again with AI** re-grades the call.

## ↪ Transfer the caller on, 👥 or merge the call

Two keys on the dialer, both for seeing how a trainee hands a call over:

**↪ Transfer on** passes the caller to another trainee, the way a switchboard does. Their phone rings like any call; when they answer, **the first trainee's call ends** and the trainer carries on as the same caller with the new one.
- The first trainee's call is **scored as it stands**, so how they handed the call over counts in their grade; the new trainee's call is a graded, recorded call of their own.
- The new trainee's phone says who the caller was transferred from, so they know to pick up where the last person left off.
- The trainee's own **Transfer** (on their phone, to a firm extension) still works as before: the trainer answers it with **Picks up**, **No answer** or **Voicemail** (and, on a 🗣 warm transfer, **Picks up: talk to the trainee as …**).

## ↪ The trainee's own transfers: warm, cold and 👥 merge

On a call from the trainer, the trainee's **Transfer** key opens the other trainees on their switchboard and the firm's extensions; **👥 Merge** opens the trainees. On the keypad, keying in an extension and pressing **↪** does the same (a trainee's extension asks how).

- **↪ Cold** (blind): the caller is put on hold and the other phone rings. When it's answered the caller goes straight through and this trainee's call ends ("Transferred to …"). If nobody answers or they decline, the trainee is told, the caller is still on hold, and **Resume** takes them back.
- **🗣 Warm** (attended): the caller holds while the trainee speaks to the other end first. To another trainee, only the two trainees hear each other (the trainer, as the caller, hears hold music); to a firm extension, the trainer chooses **🗣 Picks up: talk to the trainee as …** and answers as that person. Then the trainee presses **↪ Complete the transfer** (the caller is handed over), **👥 Merge all three** (to another trainee: everyone on one call) or **⏸ Back to the caller**.
- **👥 Merge**: the other trainee is rung straight into the call; once they answer everyone hears everyone, as with the trainer's **👥 Merge call**.
- The trainer's console is the bridge for all of them, so the trainer stays the caller throughout; the console says who is transferring whom. A transferred call is graded and recorded as its own call (like the trainer's **↪ Transfer on**); a merged trainee's leg is part of the conference. Each transfer (cold or warm, to whom, how it ended) is kept on the call for the scorecard.
- On a 🤝 practice call between trainees there's no bridge for a third phone: a transfer goes to a firm extension, which answers as the call says (no answer if the scenario has them out).

## 👥 Merge calls (a conference)

**👥 Merge call** on the dialer rings a second trainee into the call that's already on the line, and up to two can be merged in. Their phone rings like any call and they answer it the same way; once they're in, **everyone hears everyone**: the trainer's browser mixes the voices and sends each person the trainer's microphone plus the others, never their own voice back.

- The console lists who is on the line under **👥 Conference**, with **⏏ Drop** to take one off; the dialer's screen shows **👥 CONFERENCE**. Each merged trainee's phone says who else is on the call.
- The conference is **one call**: it's recorded and graded as the first trainee's call (every voice is in the recording), and a merged leg isn't graded of its own. On a conference there's no extension to ring, so a merged trainee's **Transfer** comes back as no answer.
- In the call log, a merged trainee's call reads **👥 Conference** (it's graded with the call they joined), and it never waits in the trainer's *Needs review* queue.
- Ending the call, or dropping the last one merged in, puts the first call back on the plain microphone. A conference ends if the console's page reloads (the trainer is told); the first call carries on.

## Sound

- **Live calls** use Opus in full band at 64 kbps with loss recovery and without DTX (which clips word starts and makes a voice sound muffled and far away).
- **The AI caller's voice** goes through a gentle compressor and is lifted, so it sounds close and clear.
- The microphone keeps echo cancellation and noise suppression on (needed on a speaker). A headset still sounds best.

## The speaker key

**🔊 Speaker**, on the trainer's dialer and on the trainee's phone, works like a desk phone's speaker key: the call moves from the headset to the computer's speakers (so a training room can listen), and back when pressed again.
- Everything on the phone follows it: the call, the ringing and ringback, the keypad tones, and the AI practice caller. The screen shows 🔊 SPEAKER while it's on.
- The phone finds the speakers by their name ("Speakers", "Built-in", "Realtek"…). **🎧 Audio check** lists the outputs: choose the headset and the speaker there, and play a test tone on each.
- **💻 Laptops:** the Console steps down with the screen. Below 1500 px it has less room at the sides and a narrower phone and board; below 1300 px they shrink again. A screen under 820 px tall gets a compact phone. The first time a laptop user opens LSH CaseWorX, the switchboard folds away. LSH CaseWorX frame has **− / +** zoom (click the % to fit it again) and fits itself to its space, never under 70 %. **🎧 Audio check** lists the outputs: choose the headset and the speaker there, and play a test tone on each.
- The setting is kept on that computer.
- It needs Chrome or Edge (they can choose where sound plays) and the microphone allowed, so the phone can see the outputs' names. If the computer has only one output, the screen says the call already plays there.
- On speaker, the microphone hears the room: Chrome's echo cancellation removes the call's own sound, but a headset is still best for graded calls.
- **📺 In a Meet class** the Class view plays the call (your console goes quiet), so it follows your 🔊 Speaker key too: the call, and the ringback, move to the speakers and back with it. On speakers your Meet mic hears the trainee from the room and the class hears them twice, so the console reminds you to keep your headset on for a class in Meet.

## In a Google Meet class

To let the batch listen to a mock call in your Google Meet (and record it with Meet), present the **📺 Class view**:

1. On the console, click **📺 Class view**. A window opens; allow pop-ups for the site if the browser asks.
2. In that window, click **🔊 Start class audio**. The Class view now plays the call, and your console goes quiet so you don't hear the trainee twice.
3. In Meet, go to **Present now → A tab**, pick the Class view tab, turn on **Also share tab audio**, and click **Share**.
4. Keep your **Meet mic on** and wear a headset.
   - Your voice (the caller) reaches the class through Meet.
   - The trainee's voice, hold music and the ringback reach the class from the Class view tab.
     The Class view plays them through its own audio (not an `<audio>` element, which Chrome would sound from the console's tab), so the class hears the trainee with their Meet mic muted.
5. The trainee on the call **mutes their Meet mic and the Meet tab** (right-click the tab → *Mute site*) until the call ends, so they don't hear an echo. Their phone reminds them while the class is listening.
6. **Record** in Meet captures both voices and the Class view. Meet recording needs a Google Workspace plan that includes it.

**What the class sees:**
- who is taking the call, the line and the caller ID, the timer;
- hold, transfers and coaching time-outs;
- the trainee's note as it's typed.

They never see the caller's script or the goals, and the call's title only shows once the call is over. The Class view follows your console from call to call, so keep it open for the whole session. Present it from Chrome or Edge, where Meet can share a tab's audio.

This is separate from the platform's own recording: every live call is still recorded on the console and kept with its scorecard.

**👁 Watching the trainee's LSH CaseWorX.** Whenever a trainee opens LSH CaseWorX from LSH CommX (🔎 Case lookup → 🗂 Open LSH CaseWorX, or in its own tab), on a call or not, your console shows their LSH CaseWorX beside your dialer: LSH CaseWorX' own **👁 Watch live** on them (Master Control → Monitoring → Watch) under the dialer, signed in with your Portal ticket (LSH CaseWorX' `?watch=` link). Their LSH CaseWorX screen shows there about a second behind.
- On a call, it's the trainee on your call, in the caller script's place: **🎭 Script** brings the script, checklist and note back (LSH CaseWorX stays loaded), and **👁 THEIR LSH CASEWORX** on your phone's screen goes back to it. While you're on a call with someone else, another trainee opening LSH CaseWorX doesn't take the panel: you get a note, and **👁** on their switchboard row.
- Off a call, it follows the latest trainee to open LSH CaseWorX. **👁** on any switchboard row watches a trainee who has it open.
- The line over it says when they close LSH CaseWorX (or leave). **✕ Close** keeps it closed until they open LSH CaseWorX again. On another page, the Console shows it when you go back.
- Their phone reports a CMS tab it opened until that tab is closed; a CMS opened some other way (from the Portal) can't be seen from LSH CommX.

**Timings the phone measures for the scorecard:** rings before the answer (the standard is 3), call length, each hold and its length, and each transfer and how it ended.

**If a connection drops:** a phone that loses its connection has 30 seconds to come back before the call ends, and the call audio usually keeps going meanwhile.

- **Reloading either page during a call reconnects it.** The trainee clicks **🔊 Reconnect the call**; the trainer's console picks the call back up on its own. Hold (with its music), a transfer waiting for an answer, mute and a coaching time-out come back as they were.
- **A call belongs to the browser tab that took it.** Another tab (or a second window) shows "You're on a call in another tab" and only takes the call if you click **Take the call here** / **Move the call here**.
- **An unanswered call** rings out after 45 seconds and shows as *Missed*.
- **A trainee on a practice call** can't take a live call. Their trainer is told they're busy, and the trainee sees that the trainer rang.

## Graded mock calls and autograding

Trainer-facilitated mock calls are graded on the program's **Mock Calls Metrics** (Foundational Training, Days 4, 6 and 9), each metric scored 1 to 5 with feedback:

| Line | Sheet | Metrics |
|---|---|---|
| Reception | Reception Mock Calls Metrics | 14: Introduction of Law Firm and Name · Authentication (Name, DOL, DOB, Claim No, Case No.) · Customer Service · Assertiveness · Listening Skills · Comprehension · Attention to Details · Resolution · Transfer Procedure · Closing Spiel · Time Management · Dead Air/Fillers · Clarity of Speech · Tone of Voice |
| Calendar | Calendar Management Mock Calls Metrics | 7: Professional Introduction & Call Control · Client Comprehension & Flow Control · Information Verification & Accuracy · Slot Identification & Scheduling Rule Compliance · Alternative Time Offering · Calendar Creation & Attorney Reminder Setup · Notes, Recap & Call Closing (graded against the Day 6 scheduling rules) |
| Intake | Intake Mock Calls Metrics | 16: the Reception metrics plus Setting Proper Expectations · Explaining the Process · Answering Client's Inquiries · Commitment |
| 🛡 Claims | Claims Mock Calls Metrics | 8: LSH CaseWorX Claims line's own rubric (Opening & Identifiers · Claim Facts & Liability · Protecting the Client · Commitments & Call Log) plus Listening Skills, Dead Air/Fillers, Clarity of Speech and Tone of Voice |

**🛡 Claims Mock Calls** (Standard Training, mirrored from LSH CaseWorX' line of that name) are calls the trainee places to an insurance carrier: opening a claim, checking liability, updating the adjuster. The trainer (or the AI) plays the carrier who answers. The trainee writes LSH CaseWorX' **Claim call log**, and the file in 🔎 Case lookup carries its **CLAIMS** paragraph (carriers, claim numbers, adjusters, limits). A graded Claims call counts on the Portal as Standard Training, line Claims Mock Calls (it has no lesson number).

An **open call** (no script) is graded the same way, on the line's metrics; there's no checklist, and the AI works out from the recording who called and what they needed.

The grade is the **weighted average** of the scored metrics (n/a doesn't count), shown out of 5 and as a percentage (average × 20).

**How a graded call goes:**
1. The trainer leaves **📋 Graded** on, on the dialer (it's on by default), and rings. The dialer shows 📋 GRADED, and the call is recorded.
2. When the call ends, the console uploads the recording (to play and download) and a phone-quality copy for grading (8 kHz WAV, both voices, up to 15 minutes, with the dead air the phone measured).
3. The **Grader** grades the call once the grading copy is in and the trainee has submitted the note. If either never comes, it grades anyway: 3 minutes after the call without the recording, 10 minutes after without the note. The AI listens to the recording and reads:
   - the line's metrics (and, for Calendar, the scheduling rules);
   - the call's goals and the case file;
   - the trainee's note;
   - what the phone measured: rings before the answer, holds, transfers, dead air.

   It scores every metric with feedback in the LSH facilitator's voice, checks the goals, and writes a transcript.
4. The call's page shows each step (waiting for the recording or the note, grading, autograded). The trainer can:
   - **✅ Approve the AI grade & send** as it is;
   - change any score or feedback, then **📨 Send to the trainee**;
   - **💾 Save draft** to keep editing later (the trainee sees nothing until it's sent);
   - **✨ Grade again with AI**.

   A grade that lands while the trainer is typing never overwrites their edits; they get a button to load it instead. A failed grading is retried twice, then shows **Grade again**.
5. The trainee sees "waiting for your trainer's review" until the grade is sent, then the full scorecard in **🗂 Call Logs & Scenario Picker → 📞 Call Logs**: each metric's score and feedback, and the weighted average.

**📋 Graded Calls** (🛡 Admin → 📋 Graded Calls):
- a table of trainees by batch, with each trainee's latest graded Reception, Calendar and Intake call: the score, the number of attempts, and whether it's ✅ sent, 🤖 waiting for approval or ⏳ not graded yet;
- every graded call in a list below the table;
- click a score to open the call;
- **⬇ Export CSV**: one row per graded call, with each metric's score and feedback (opens in Excel or Google Sheets).

**🛡 Admin → ⚙️ Setup → 📋 Graded mock calls and autograding:**
- **Autograde every live call** (on by default; needs the Gemini keys);
- **Send AI grades to trainees without my approval** (off by default). When on, the AI's grade goes to the trainee as soon as it's ready, signed "AI grader"; the trainer can still change it and resend;
- **New live calls start as 📋 graded**;
- **Pass mark** (optional), for Pass / Below badges in the scorecard and the report;
- **Metric weights**: per line, 1 = normal, 2 = counts double, 0 = left out.

**Downloads:**
- **⬇ Download the recording** on the call's page (see *Recordings* below);
- **⬇ Export CSV** in 📋 Graded Calls, and in 📊 Trainee Monitoring.

**Without Gemini keys:** graded calls work the same, but the trainer scores every metric by hand.

**Costs:** each grading is one Gemini request with the call's audio (about 32 tokens a second of audio, so a 6-minute call is about 12,000 tokens) and runs on the same key pool as the rest of the AI.

## The calls

**The calls are LSH CaseWorX'.** Every call on LSH CommX is a call of LSH CaseWorX' 📞 Call Sim (`CaseManagementTraining/call-packs.js`): the same caller, opening line, script, goals and case file, so a trainer's manual mock call on the Console and a trainee's call in LSH CaseWorX are the same call, on the same case. All four programs' calls are here (87 today):

- **📘 Standard Training**: Reception, Calendar Management and Intake Mock Calls, on LSH CaseWorX' Training Library files (MC-01 …, `CaseManagementTraining/mock-cases.js`; the text of each file a call is about is LSH CaseWorX' own);
- **🗂 Case Management** (John Doe v. Apex Delivery Services, and the Nguyen case calls), **🚗 Property Damage** (Angela Carter's claim) and **🧑‍💼 EA / PA** (Elias Thorne): each on the case summary LSH CaseWorX plays it on, which is in **🔎 Case lookup** as `CMS-CM`, `CMS-PD` and `CMS-EA`.

How a CMS call plays on the phone:

- **The metrics:** a call on a calendaring line is graded on the Calendar Management Mock Calls Metrics, a call on an intake line on the Intake metrics, every other line on the Reception metrics (the phone skills every line shares). For the other programs the grader also gets what LSH CaseWorX weighs on that line.
- **📤 Calls the trainee places** (in LSH CaseWorX, the trainee phones an adjuster, a provider, Elias…): the trainer rings the trainee's phone and plays the person they phoned; when the trainee picks up they are through, and open the call as the one calling. The AI caller answers the phone the same way.
- **Where a graded call counts:** Standard Training by its lesson; the other programs by the call's CMS line, as LSH CaseWorX counts them.
- **What only a phone has** (the caller ID, who doesn't pick up a transfer, a first caller hidden from Case lookup) is `RING` in `src/scenarios.js`, by the call's id. A call without it rings as WIRELESS CALLER (or, on a call the trainee places, the name of the person they phoned).

On a first intake call nothing is on file, so the case is hidden from **Case lookup**. After the call, the review shows the finished case file to compare with the note.

**🔁 Keeping them the same:** `src/cms/call-packs.js` is LSH CaseWorX' file, copied unchanged by `scripts/sync-cms-calls.mjs`. The **Sync CMS calls** workflow (`.github/workflows/sync-cms-calls.yml`) runs it every hour (and on Run workflow), checks LSH CommX still builds its calls from it (`tests/cms-unit.mjs`, a Worker dry run), and commits the change to main, so a call changed or added in LSH CaseWorX reaches the Console on its own. **Change a call in LSH CaseWorX, never here.** To sync by hand:

```bash
node scripts/sync-cms-calls.mjs
```

**🎭 The Scenario Picker** (🛡 Admin → 🎭 Scenario Picker) lists every call, by program (📘 🗂 🚗 🧑‍💼, opening on the program the Portal link named) and line, and **☎ Play on the Console** puts one on the dialer for the trainer's next call. **⧉ Copy** a built-in call to change it, or **＋ Write a new call**: the caller and caller ID, the case, the opening line, the caller's script, the situation, the goals, who is out of the office, and whether trainees can practice it with the AI. Written calls are saved in the Switchboard and appear on the Console and in Practice.


## AI practice callers and AI scoring (optional)

- **🎧 Practice** (trainees: 🗂 Call Logs & Scenario Picker → 🎭 Scenario Picker, and the call runs on ☎ their Console; trainers: 🛡 Admin → 🤖 AI calls → **🎧 Try one yourself**):
  - pick a call, or **🎲 Surprise me** for a random call on a line (the trainee doesn't see which call it is until after);
  - the practice phone rings, and the caller talks back out loud in a natural voice (Gemini Live), following the same script the trainer plays;
  - Hold and Transfer work: the AI is told it's on hold, and a transfer to someone who is out doesn't go through;
  - both sides are transcribed and recorded.

  **Show the live transcript** is optional. **Type instead of talking** runs the call as text, for when there's no microphone or live voice isn't available.
- When the trainee submits the note, the AI grades the practice call on the same Mock Calls Metrics and the goals, in the LSH facilitator's voice (the same feedback DNA as the Foundational platform), from the recording of a voice call. Trainers can override it with their own review.
- Live calls are autograded from their recording (see *Graded mock calls and autograding*).
- **Keys:** the same Gemini key pool as the Foundational Worker, `GEMINI_API_KEY5` … `GEMINI_API_KEY9`, then `GEMINI_API_KEY`, `_KEY1` and `_KEY2`.
  - **🔑 The Portal's keys as the fallback:** with `AI_GATEWAY_SECRET` set, a request that every key here has failed (out of credits, at their limit, rejected), or every request when this Worker has no key of its own, goes to the LSH Training Portal's shared AI gateway (`<PORTAL_URL>/api/ai-gateway`, on its own `ringchannel` line of the Portal's budget), which answers from the Portal's Gemini keys. Text (typed calls, the messaging Sims) and Gemini Live voice tokens go there; grading a recording needs a key here, as the gateway takes text only (`src/gemini.js`).
  - Each request starts on the next key; a key at its limit rests while the others take over.
  - Keys from different Google Cloud projects add capacity; keys from the same project share one allowance.
  - The key never reaches the browser: live voice uses a single-use token with the caller's script locked in.
  - Without keys, live calls work as normal; Practice and autograding are off.
- **Limits (enforced by the server):**
  - each practice call runs at most `AI_MAX_MINUTES` (default 8); the Switchboard closes it even if the tab was closed;
  - each trainee gets 30 practice calls, 60 live-voice connections and 40 scorings an hour.
- **Practice scores are self-practice.** The trainee's browser runs the call, so **📊 Trainee Monitoring** shows the practice figures apart from the live ones (the live average counts reviewed live calls only). A typed practice call's conversation is kept on the server.


## 🧭 Blueprint (how LSH CommX works, for trainees and for trainers)

The **No Blueprint rule:** LSH CommX shows no 🧭 Blueprint button. The blueprints live on the Main Portal's 🧭 Blueprint page; its "📚 Program blueprints…" menu (admins) opens this full-screen slide deck through `#/blueprint` (a trainee who follows that address gets no deck).
- **Trainee blueprint** (a cover and 9 slides), for trainees: what LSH CommX is, opening it from the Portal, ☎ the Console, answering a call, the tools during a call, the phone's keys (Mute, Speaker, Hold, Transfer, Hang up), after the call, practice with an AI caller, and when the class is listening.
- **Trainer blueprint** (trainers only; a cover and 9 slides): opening the console from the Portal, the dialer and the Switchboard, on the call, transfers and coaching time-outs, Class view in Meet, graded calls and autograding, Call Logs and Trainee Monitoring, the Scenario Picker, and Setup and AI practice.
- A trainer gets both decks as tabs. Neither shows in the 📺 Class view.
- **Moving around:** ◀ ▶, the ← → keys or the contents strip. Esc closes it.
- **Numbering:** the cover is ★ Cover (the counter says "Cover · 9 slides"); the slides are 1 to 9 everywhere: the contents strip, the counter ("9 / 9" on the last), the slide's heading and footer, and the PDF's page footers.
- **⬇ Download PDF:** the deck that's showing, as a landscape PDF with one page per slide. It's made from the deployed site each time, stamped with the deploy (the page's ETag) and the date.
- **Files:** the slides are in `public/js/blueprint-content.js`. `public/js/lsh-blueprint.js` (the page and the PDFs) is the same file on every LSH platform: change it in one, copy it to all. Test: `tests/blueprint.cjs`.

## Deploy (Cloudflare)

1. **Create the Worker from this repo:** in Cloudflare, go to **Workers & Pages → Create → Import a repository**, pick `team-litigation-lab/lshringchannel`, and keep the defaults: `npx wrangler deploy` deploys `wrangler.json`. From a computer instead: `npm install`, then `npx wrangler deploy`.
   - The **Durable Objects** are created on deploy: the Switchboard (migration `v1`) and the Grader (migration `v2`). They're SQLite-backed, which the Workers Free plan supports.
   - **Recordings** go in the shared **`LSH_KV`** namespace (the same one as the other LSH courses), under `voip:`. They delete themselves after `RECORDING_DAYS` (default 90). The grading copies (`voip:wav:`) delete themselves after 14 days.
2. **Add the secrets:** in the Worker, go to **Settings → Variables and Secrets** (or `npx wrangler secret put <NAME>`):

   | Secret | What it does |
   |---|---|
   | `ADMIN_PASSPHRASE` | **Required.** Signs the sign-in tokens, and opens the console when the Portal is down (the trainers' fallback). |
   | `SESSION_SECRET` | Optional. Signs the sign-in tokens instead of `ADMIN_PASSPHRASE` (changing it signs everyone out). |
   | `PORTAL_SSO_SECRET` | Optional. The LSH Training Portal's sign-in secret: LSH CommX then checks the Portal's tickets itself instead of asking the Portal (see *On the LSH Training Portal*). |
   | `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | **Recommended.** Cloudflare's TURN relay (step 3). |
   | `GEMINI_API_KEY5` … `GEMINI_API_KEY9` | Optional. AI practice callers and autograding. |
   | `AI_GATEWAY_SECRET` | **Recommended.** The LSH Training Portal's shared gateway secret (the same value as the Portal's): every graded call here is then sent to the Portal's `/api/call-results` and counts in the trainee's course (see *On the LSH Training Portal*), and when the keys here run out the Portal's own Gemini keys take over (see *AI practice callers*). Without it, graded calls stay on LSH CommX. |

3. **Set up the TURN relay:** in Cloudflare, go to **Realtime → TURN Server → Create**, then copy the **Turn Token ID** into `TURN_KEY_ID` and the **API Token** into `TURN_KEY_API_TOKEN`.
   - Without it, most calls still connect directly. Trainees on strict home routers, mobile data or office networks may get no audio: their phone says "Still connecting the audio…".
   - The relay is paid by traffic, with a free monthly allowance; a voice call uses well under 1 MB a minute.
   - **🛡 Admin → ⚙️ Setup → 🌐 Network test** shows whether a computer gets relay candidates.
4. **Check the setup:** open LSH CommX from the Portal as an administrator and go to **🛡 Admin → ⚙️ Setup**. It shows today's numbers and the grading settings, plus an audio check and a network test (the 🌐 Network test shows whether the TURN relay works).

**Browsers:** Chrome or Edge on a computer, with a headset (that's what the tests run on). Other current browsers with WebRTC should work but aren't tested. Pages must be served over https, which Cloudflare does; browsers only allow the microphone on https.

**🚀 PR previews:** Cloudflare Workers Builds deploys a **Preview** of every branch that isn't `main`, and comments the preview's URL on the pull request — so a branch can be opened and tried before it's merged. A Preview needs `wrangler.json`'s **`previews`** block, which says what it binds to; without it the build fails with *"Your Wrangler configuration needs a `previews` block to run this command"* and the PR's **Workers Builds** check goes red. The block is there now, and it points at the **same** `LSH_KV` namespace and the same settings as production, so a preview's recordings live beside the real ones. To keep them apart, make a second KV namespace (`npx wrangler kv namespace create LSH_KV_PREVIEW`) and put its id in `previews.kv_namespaces[0].id`.

**Workers limits:** Each open phone pings the Switchboard every 20 seconds and idle phones hibernate, so a training class should stay well inside the free plan's Durable Object allowance. To try a branch without deploying it at all, run `npx wrangler dev` locally.

## Local development and tests

```
npm install
cp .dev.vars.example .dev.vars      # ADMIN_PASSPHRASE, and PORTAL_SSO_SECRET=portal-test-secret for local sign-in links
npx wrangler dev                    # http://localhost:8787
node tests/portal-ticket.js trainee "Jamie Cruz" B093026   # prints a one-time sign-in link, as the Portal makes
node tests/portal-ticket.js trainer "Coach Ana"
```

Open the two links in two browser windows (or one normal and one private window), and ring the trainee. `localhost` counts as secure, so the microphone works.

**Tests** (`tests/`): two headless Chrome windows with fake microphones run through a local `wrangler dev` with a stand-in for Google's Gemini API (`tests/mock-gemini.js`).

```
npm test        # or: cd tests && npm install && npx playwright install chromium && bash run.sh
```

`SHOTS=<folder>` keeps the screenshots the tests take; `LIVE_ONLY=1` runs only the live-call test; `ONLY=<test file>` runs just that one (e.g. `ONLY=e2e-portal.js`); `PORT=<port>` if 8799 is taken. Google Meet itself can't be driven in a test: the tests check that the Class view plays the call's audio, which is what Meet's "share tab audio" sends.

- `e2e-live.js`: the trainer picks the call to play (🎭 Call to play, at the foot of the switchboard, opens the Scenario Picker in its own tab; the Console stays put and the call picked there reaches the dialer), dials the trainee's extension (7001) on the keypad and rings, the trainee answers, and audio flows both ways. Then it runs:
  - 🔊 Speaker on the dialer and on the trainee's phone (the call keeps playing), and the audio check's output choices;
  - the ✋ request, the live note, hold with hold music, a transfer answered "no answer", a coaching time-out;
  - the 📺 Class view: it plays the call (the console goes quiet), the trainee is told the class is listening, it shows the live note and hold but never the script, and closing it brings the audio back to the console;
  - both open LSH CommX from the Portal (tickets); its own link has no sign-in form;
  - a second trainer tab opened mid-call leaves the call alone;
  - a reload of the trainee's page and of the trainer's console mid-call (both reconnect);
  - a 📋 graded call: hang up, the recording and its grading copy uploaded, the note submitted, then the call autograded from the recording with no clicks (all 14 Reception metrics, the transcript);
  - the recording played and downloaded, the AI grade approved and sent with one click;
  - "Save draft" after sending keeps the edits from the trainee;
  - 📋 Graded calls and its CSV (every metric's score and feedback);
  - the trainee reads the scorecard and the weighted average (the caller's script and unsent drafts never reach the trainee);
  - an open call with no script on the Intake line (WIRELESS CALLER on the Intake Line, the open-call card with the case files, the Intake note);
  - dialing on the keyboard (201 is a firm extension, Esc clears, 7001 + Enter rings) and a declined call.
- `e2e-trainee.js`: the trainee's own phone (three trainees and a trainer): a 🤝 practice call dialed from the keypad (audio both ways, hold, a transfer to a firm extension, kept as an ungraded practice call); on a call from the trainer, 👥 Merge from the trainee's phone, a 🗣 warm transfer to another trainee (the two speak privately while the trainer hears hold music: the trainer's microphone is left out of the mix), then 👥 Merge all three, a warm transfer completed, one declined (the caller back on hold until Resume), a ↪ cold transfer keyed in on the keypad, and a warm transfer to a firm extension the trainer answers as the attorney.
- `gemini-unit.mjs`: the Portal's Gemini keys as the fallback (out of credits here → the Portal answers text and live voice; recordings stay here).
- `blueprint.cjs`: the 🧭 Blueprint. No 🧭 button for anyone; `#/blueprint` opens it for a trainer only, with both decks; every slide fits on a laptop and on a phone; both PDFs have a page per slide; the numbers match everywhere (Cover, then 1 to n, never n + 1).
- `e2e-portal.js`: opening LSH CommX from the LSH Training Portal (`mock-gemini.js` stands in for the Portal's `/api/verify-ticket`). It checks that:
  - a trainee's ticket lands them on their phone, and the ticket leaves the address;
  - a used ticket signs nobody in, and expired and forged tickets are refused;
  - signed out, the page shows the way to the Portal, with no sign-in form;
  - an administrator's ticket lands them on the console under their Portal name, and 🏠 goes back to the Portal;
  - the trainer's top bar is the three buttons (🎛 Console, 🛡 Admin, 🏠 Main Portal), 🛡 Admin's tabs are in order (with the Scenario Picker and both messaging tabs), a trainer's `#/logs/scenarios` opens 🛡 Admin → 🎭 Scenario Picker, and 🎧 Try practice is a button on 🤖 AI calls rather than a tab of its own;
  - the trainees are on the switchboard and in 🛡 Admin → 📊 Trainee Monitoring;
  - the trainers' passphrase fallback still opens the console.
- `portal-unit.mjs`: the Portal's ticket checked with the shared secret (a trainee, an administrator, the wrong secret, expired, too long, tampered).
- `e2e-ai.js`: the trainer's **🤖 AI caller** (it rings the trainee's own phone; they answer and talk with the AI; the trainer follows the transcript and the note live; the AI's review reaches both, and 📋 Graded calls); a voice practice call over the Gemini Live stand-in (microphone audio up, the caller's audio and transcripts back), hold, hang up, autograding, a typed practice call, the trainer's **Grade again with AI**, and a live-only call that can't be practiced.

**Checks on GitHub** (`.github/workflows/checks.yml`): every pull request and every push to `main` builds the Worker without deploying (`npm run check`) and runs all of the tests above (`tests/run.sh`). A red **Checks** status means something broke; the log says which step.

## Files

| Path | What it is |
|---|---|
| `src/worker.js` | The Worker: sign-in, the API, recordings (KV), TURN credentials, AI practice and scoring. |
| `src/switchboard.js` | The Switchboard Durable Object: every phone's WebSocket (presence, ringing, WebRTC signaling, hold, transfer, notes, coaching), the reconnect grace period and ring timeout (alarms), the call records, trainees, written scenarios, 💬 messaging threads and grading settings (SQLite), and when a call is ready to grade. |
| `src/grader.js` | The Grader Durable Object: the queue of calls to autograde, one at a time, with retries. |
| `src/scenarios.js` | The firm (directory, rules), the case files, the note forms, the Mock Calls Metrics, and the calls, built from LSH CaseWorX' (`src/cms/call-packs.js`). |
| `src/cms/call-packs.js` | LSH CaseWorX' Call Sim calls, mirrored unchanged (`scripts/sync-cms-calls.mjs`, the Sync CMS calls workflow). Don't edit it here. |
| `src/prompts.js` | The AI caller's instructions and the grader's (the metrics, the facilitator's voice). |
| `src/gemini.js` | The Gemini key pool, text and audio scoring, and Gemini Live tokens. |
| `src/messaging.js` | 💬 The Client Messaging and Automated Messaging Sims: their threads (the automation's own sequence, who texts back), the firm's texting policy, the Client Messaging Metrics, and the AI's instructions for the client and the scorer. |
| `src/portal.js` | The LSH Training Portal's sign-in: checks its ticket (with the shared secret, or by asking the Portal), and the graded calls and threads it sends to the course. |
| `src/auth.js` | Sign-in tokens and trainee ids (the same shapes as the other LSH platforms). |
| `public/index.html`, `public/css/app.css` | The app shell and its look (LSH navy and orange, IBM Plex). |
| `public/_headers` | Response headers for the app's files (microphone allowed on this site only, no caching of the page). |
| `public/js/phone.js` | The VOIP engine: the Switchboard connection, the WebRTC call (with ICE restart and a clear Opus voice), the call recorder, the mic, and the 🔊 speaker key (which audio output the call plays on). |
| `public/manifest.webmanifest`, `public/sw.js`, `public/icons/` | LSH CommX as an installable app (its own window and icon). |
| `public/js/sounds.js` | Ringing, ringback, the keypad tones, the hang-up tone and hold music, all synthesized. |
| `public/js/ai-call.js` | The AI practice caller (Gemini Live voice, or typed). |
| `public/js/app.js` | Sign-in, pages, the phone screen, the note form, case lookup, the directory. |
| `public/js/trainee.js` | ☎ The trainee's Console: the switchboard, their phone (live calls, the AI calls a trainer sends, and their own practice calls) and the workspace beside it, plus the 🎧 Practice picker. |
| `public/js/console.js` | 🎛 The trainer's Console: the switchboard joined to ☎ the dialer, and the call (script, checklist, live note). |
| `public/js/review.js` | 🗂 Call Logs, a call's review and scorecard (recording playback and download, approving the AI's grade), 📋 Graded Calls (and the CSV), 🎭 the Scenario Picker, 📊 Trainee Monitoring (and its CSV), ⚙️ Setup. |
| `public/js/blueprint-content.js` | 🧭 The Blueprint's slides: the trainee deck and the trainer deck. |
| `public/js/lsh-blueprint.js` | 🧭 The Blueprint page and its PDFs (the same file on every LSH platform). |
| `public/js/messaging.js` | 💬 Client Messaging and 💬 Automated Messaging (one page, `KIND` says which): the thread picker, the conversation (the automation's messages, the client's and the trainee's), 🔎 Case lookup and 📘 Policy beside it, and the scorecard. A trainer's list of every trainee's threads. |
| `public/js/screens.js` | The two screens the top bar opens: 🗂 Call Logs & Scenario Picker for trainees (📞 Call Logs, 🎭 Scenario Picker, 💬 Client Messaging, 🤖 Automated Messaging) and 🛡 Admin for trainers (the same tabs and the admin ones) — a strip of tabs, with the open tab's own page under it. |
| `public/js/classview.js` | 📺 The Class view: a tab to present in Google Meet (plays the call, shows the live note, never the script). |
| `tests/` | The end-to-end tests. |
| `.github/workflows/checks.yml` | The checks GitHub runs on every pull request and push to `main`. |

**Data:**
- Durable Object SQLite: trainees (with their desk extensions), the Portal tickets already used, calls (timings, the note, the transcript, the AI's grade and the reviews), written scenarios, grading settings, usage counts for the AI and sign-in limits, and the Grader's queue.
- KV (`LSH_KV`, prefix `voip:`): recordings, and their grading copies.

Trainee ids match the other LSH platforms (`name--batch`). Trainers can archive trainees in **🛡 Admin → 📊 Trainee Monitoring**.

**Recordings:**
- Live calls are recorded on the trainer's console, both voices in one file; the trainee sees ● REC.
- If the trainer's page reloads mid-call, the recording restarts from that point.
- Practice calls are recorded on the trainee's phone.
- Trainees can play their own recordings; trainers can play and delete any.
- **⬇ Download the recording** saves it as, for example, `Mock call - Jamie Cruz - An Offer With a Deadline - 2026-09-30.webm` (plays in Chrome, Edge and VLC; upload it to the trainee's folder next to the Meet recording).
