# Aprendoso 学熊 · Language learning app

The name is Spanish: *aprendo* (I learn) + *oso* (bear). The Chinese name, 学熊, sounds like 雪熊 (snow bear), so the
bear is white. It is drawn in `src/components/Bear.tsx`; the colours are in `src/lib/theme.ts`. The slug, the URL scheme and
the app ids keep the old name `xuezhongwen`, so installed copies and links still work.

Three courses in one app, switched by tapping the title in the header: Chinese for English and Spanish speakers, and
English and Spanish for Chinese speakers. Each course keeps its own level, lessons and missed words; XP and streak are shared.

Expo (React Native) app for Android and iPhone: word paths for the whole new HSK, levels 1–9 (10,896 words; HSK 1
in 29 themed units, the rest in lessons of 10 words), each word with
pinyin, English and Spanish meaning and an example
sentence; flashcards with audio,
quizzes, daily spaced review of words and mock exam mistakes, weekly friends ranking, live PK, group game rooms, quiz alarm, and
speaking practice that hears wrong sounds and tones.

## Content

The headword lists follow the new HSK syllabus (中文水平考试 HSK 考试大纲, published November 2025, in use since
July 2026). `content/syllabus/hsk1.txt` … `hsk6.txt` and `hsk7-9.txt` hold its headwords per level in the official order.

The lessons are in `content/hsk1.txt` … `content/hsk7.txt` (7 is the joint 7–9 band), one word per line:
`hanzi|pinyin|english|spanish|example|example English|example Spanish`. A line `#zh|en|es` starts a named lesson.
A word that the syllabus lists more than once (another reading or a later level) has one card, at its first level.
All meanings and examples were written for this app. After editing, run `node scripts/build-content.mjs` to
regenerate `src/lib/content.ts`.

Progress is saved by lesson id. `src/lib/legacy.ts` keeps the lessons of the old HSK 2.0 course so that
`src/lib/migrate.ts` can carry old progress over. If words move between lessons again, that needs a new migration.

### Words that go together

`content/pairs/hskN.txt`, `enN.txt` and `esN.txt` say what a word is often used with: 喝 + 水, transfer + money, una camisa + roja.
One line per word, the partner in `[ ]`: `word|phrase|english|spanish|phrase|…` in the Chinese course (spaces between the words, only
words up to that level) and `word|phrase|chinese|phrase|…` in the others. A reading that
differs from the word list goes in braces: `[种{zhòng}] 树`. Words without a natural partner (的, the) have no line. The
card of the word shows its phrases, and a lesson ends with up to three questions about them; the wrong answers come from other
phrases of the level, except words that share a meaning with the right one. Run `node scripts/build-content.mjs` after editing. New phrases need recordings; until then the phone's voice
reads them.

### Pictures of words

In 20 moving pictures the bear acts out verbs of HSK 1. A lesson card shows the picture with the word; a quiz shows it only after the
answer. `src/lib/actions.ts` says which word has which picture, `src/components/ActionPic.tsx` draws them in code, without files.
For harder words it plays short films of 6 to 8 seconds (`src/components/BearFilms.tsx` and `BearFilms2.tsx`, drawn with the bear and the motion helpers of `filmKit.tsx`): 犹豫, 后悔, 告别, 逃跑, 误会, 道歉, 排队, 浪费, 放弃, 害羞, 迷路, 失眠, 安慰, 拥抱, 冒险 and 吵架.
The pictures have no text, so words of the English and Spanish courses can use them too: add their ids (`en:…`, see `key` in
`src/lib/data.ts`) to the list.

Things such as 苹果 have a still picture from Fluent Emoji, shown at the same moments. They are in `PIC_OF` in the same file; run
`node scripts/build-pics.mjs` after a change.

### English and Spanish courses

The English course is paused: `coursesFor` in `src/components/CourseSheet.tsx` offers it only to learners who are already in it.
To bring it back, remove that condition.

`content/en1.txt` … `en6.txt` (A1, A2 Key, B1 Preliminary, B2 First, C1 Advanced, IELTS; about 2,600 words) and
`content/es1.txt` … `es5.txt` (DELE A1 to C1; 770, 773, 1,415, 1,705 and 1,746 words, 6,409 in all), one word per line:
`word|sounds|chinese|example|example Chinese`. A line `#zh` starts a named lesson. Spanish nouns carry their article.
Lessons after the first `#` line are as long as they are written; words before it are cut into lessons of 10. A `#` alone starts a
lesson without a name ("Lesson 12"), so a word can move to another level without shifting the lessons after it. New lessons go at
the end of a file, because progress is saved by lesson number and, for review, by word.

These are not the official exam word lists. A1 and IELTS were written for this app; the other levels reuse the words and
example sentences of the Chinese course. Their level is an estimate: English from the CEFR level of the word (cefrpy) and
its frequency (wordfreq), Spanish only from frequency and the HSK level.
The named lessons of `es2` to `es5`, and `es1` from "数字 11 到 20" on, were written later: their topics and levels follow the word
lists of the *Plan Curricular* of the Instituto Cervantes (which gives no number of words); sentences and translations are our own. Phonetics come from eSpeak NG (British English,
Spanish from Spain), with corrections. Spanish examples lean towards Latin American usage, which DELE accepts.

## Mock exams

Every level of the three courses has one, in `content/mock/`: `hskN.txt` (HSK), `deleN.txt` (DELE A1 to C1) and `engN.txt`
(Cambridge A1 to C1, then IELTS), N being the level in the course. The questions are our own, in the parts of the official
exam; its texts are often shorter here, and the A1 English exam is only modelled on Cambridge's. The format is described in
`scripts/build-mock.mjs`, which checks the files, adds the pinyin for HSK 1 and 2 and writes `src/lib/mockData.ts`. Run it
after editing. The emoji in the files (and in the stories) are shown as drawings from Microsoft's Fluent Emoji (MIT), or our own from
`content/pics/` where the file has `:name:`: `scripts/build-pics.mjs` writes them to `src/lib/pics.ts`. Listening texts are read aloud as described under Recordings. Learners rate their own texts and spoken answers next to an example.

HSK 3 to 6 also have speaking tests (`src/app/speaking.tsx`), two per level in `content/mock/speakN.txt`; run `node scripts/build-speak.mjs` and
`node scripts/build-pics.mjs` after editing. Parts, numbers and times are those of the sample tests of 2026, as four guides describe them alike; the official page could not
be opened from here. Answers are recorded on the device only. The app checks the repeated sentences of HSK 3; for free answers learners tick what they did, and no official score is claimed.

## Stages: grammar, conversations, texts and tests

A level can have stages: some word lessons, then grammar, one or two conversations or texts and a test. 80% opens the next step,
and a test of the whole level comes last. HSK 1 to 6, HSK 7–9 (one course, `content/teach/hsk7.txt`) and DELE A1 to C1 have them; English is still words only. The grammar
points of HSK 2 to 6 come from the official syllabus (November 2025); sentences and texts are our own. They are in
`content/teach/hskN.txt` and `content/teach/esN.txt` and go into `src/lib/teachData.ts` with the same build script:

- `== lessons|title` starts a stage and says how many word lessons it covers. The Chinese course has every text as
  `chinese|english|spanish`, the Spanish and English courses as `sentence|chinese`.
- `G title` starts a grammar point: `!` explanation (`¡` for the Spanish one), `e` example, `f` sentence with `____` and three
  choices, the first one right, `o` sentence to put in order (other right orders after ` / `).
- `D title` starts a conversation: `A` and `B` lines, `?` a question with three answers, the first one right.
- `T title` starts a text to read: `-` lines and `?` questions.
- Chinese sentences have a space between words. That gives the pinyin (from the word list) and the tiles to put in order.

`node scripts/check-teach.mjs N` checks the Chinese file of level N: words that are in no list or belong to a higher level (these
need a reading in `EXTRA` in `src/lib/teach.ts` or another word), words taught later in the level, spaces and answers.

### Films of grammar points

40 grammar points (25 of HSK 1 to 4, 15 of Spanish) start with a film of one to three sentences: each word lights up when the picture
shows what it means, then the sentence is read aloud. `src/components/TeachFilm.tsx` plays them, `TeachFilms1.tsx` to `TeachFilms4.tsx`
draw them with the things in `teachKit.tsx`, and the lists at the end of those files say which point has which film. The sentences
are the lesson's own examples or questions, which have a translation and mostly a recording. After changing a film or a text in `content/teach/`, run
`node scripts/check-films.mjs`. With less motion set on the phone, only the last picture is shown.

"Find my level" asks a few words of each level and suggests where to start. Nothing is locked between levels. Whoever knows a stage already can
take its test at once from the stage heading (`canJump` in `src/lib/path.ts`): with 80% the whole stage is open and the next one begins.
After a passed step the result page leads straight on to the next one (`NextStep.tsx`).

## Short stories

A1 and HSK 1 have six stories each, in `content/stories/`. Each comes after some lessons in the path and is open from the start; the
"Short stories" button lists them all. Resting the mouse on a word, or tapping it, shows its meaning and sound, and adds it to
Review. The meanings come from the app's own word lists, or from the file for names, verb forms and words that mean something
else there, so no outside dictionary is needed. The format is described in `scripts/build-stories.mjs`, which stops when a word
has no meaning and writes `src/lib/storyData.ts`. Run it after editing, and `scripts/build-pics.mjs` after adding an emoji.

## How a lesson teaches

Cards come in groups of about five (`GROUP` in `src/app/lesson/[unit].tsx`), each with a short check where the word is picked. At the end every
word is asked once more in a harder way: typed from memory (pinyin in the Chinese course, `src/lib/typed.ts`), in its example sentence, or by its sound.
Chinese examples have a gap only where the word is not a part of a longer one (`gapped` in `src/lib/quiz.ts`). Nothing here needs new recordings.

"Write it" on a Chinese card shows the strokes in order; then the learner traces them and writes from memory (`src/components/WriteSheet.tsx`, the
check is `isStroke` in `src/lib/strokes.ts`). The strokes are Make Me a Hanzi, in the npm package `hanzi-writer-data`. `npm run build:web` copies
the 3,088 characters that the lists need to `public/strokes/`, unchanged and with their license. The installed app loads them from the website, so
publish the website first. For `npx expo start --web`, run `node scripts/build-strokes.mjs` once.

"Tones and sounds" (`src/app/tones.tsx`, `src/lib/tones.ts`) comes before the first lesson of HSK 1: the four tones with their pitch as a moving line, then 24
questions by ear about single words, pairs of tones and sounds such as zh and z. It uses the words of HSK 1 to 3, which nearly all have recordings of real people.

## Long conversations

HSK 1 to 6 and Spanish A1 to C1 have two longer conversations each (`content/listen/`, same format as the conversations in
`content/teach/`). They open from Learn and hold no lesson up: listen with the text covered, answer four questions, then read along or
take a part. The conversations inside the lessons start covered too. Check the words of a level with
`node scripts/check-teach.mjs 4 listen`, then run `node scripts/build-content.mjs`.

## Memory check

Once 8 words have not been seen for a week, Review and Me offer a check of up to 20 of them, half to recognise and half to write
(`src/lib/memory.ts`). Every word is asked once, and the two results are kept apart. They show what has stayed, which the score of a
lesson does not. There is a new check at most once a week. The results are saved with the learner's progress only.

## Speaking

"Say it" on a lesson card, the Speak page and the role play of conversations record the learner and mark every Chinese character as right,
wrong tone, wrong sound or not heard (`src/components/SayIt.tsx`). This runs in the browser; the recording is not sent anywhere. In `src/lib/hear/`:

- The model is a 3M-parameter zipformer transducer from [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0; 5.4 MB, in
  `public/hear/zh-1/`). Its units are pinyin initials and finals **with the tone**, so it can be asked how well "mǎ" fits compared with "má".
  Ordinary speech recognition writes the usual characters and hides a wrong tone. `scripts/build-hear.mjs` copies ONNX Runtime Web next to it
  (14.8 MB, about 4 MB compressed).
- `fbank.ts` makes the same features as Kaldi, `model.ts` runs the model, `score.ts` compares what was heard with the other tones and with
  sounds that are easy to mix up, `readings.ts` says which readings are right (the 3-3 rule, light syllables, 一 and 不).
- Measured with Audio-CMN: 92% of the words said by a native speaker are accepted whole, another word of the same length never (0 of 221).
  It notices about 84% of single syllables really said with a wrong tone. Learners and children have not been measured; the screen says it can be wrong.
- The constants in `score.ts` come from these measurements. A frequent word pulls the model to its usual tone (any "ni" sounds like nǐ), so
  part of that expectation is taken off.

Spanish (`spanish.ts`) is marked word by word with QuartzNet 15x5 by NVIDIA (CC BY 4.0), a recognizer that writes letters, so what it writes
is close to what was said. `public/hear/es-1/` holds it with 8-bit weights (20 MB, made by `scripts/hear-es.py`). A word is right when what was
heard has the same sounds (b = v, ll = y, z = s), or when it is likely enough next to words with one changed sound (pero, perro).
Measured with 80 sentences of Latin American speakers (FLEURS) and 104 of our own recordings: about 96% of the words are accepted, another word never,
and 98% of texts with one changed sound in a word are noticed (the text was changed, not the voice). A missing accent is not noticed.

The English course records and compares by ear. So does the installed app, or it scores with Azure when
`EXPO_PUBLIC_SPEECH_TOKEN_URL` is set: the models would need a native module there.

## Daily review

Everything learned comes back after 1, 3, 7, 14, 30, 60 and then every 120 days (`src/lib/srs.ts`). A mistake, in a lesson, a game,
an exam or the review itself, is due the same day and starts again. A review round has up to 20 words, and a missed one is asked
again at the end of the round. A word that was right twice in a row is no longer picked from four answers but typed or put in
its sentence. Grammar points come back in the same way, one question each (`src/lib/grams.ts`). "Words that stuck" on My page counts the words that were right
three times in a row with days in between. The plan is `cards` in the saved progress and follows the account.

Questions answered wrong in a mock exam are planned the same way (`src/lib/mistakes.ts`) and practised on their own screen, with the
explanation. Their key is a hash of the question, so an edited question drops out. Open answers and questions left empty are not saved.

Progress from versions before this plan is converted when it is loaded: old mistakes are due at once, words of finished lessons
come in portions of 20 a day.

## Recordings

Everything the app reads aloud (about 33,600 words and texts) is recorded, except the newer Spanish words and the A1 stages from "日期和问候" on. Spanish and English: [Supertonic 3](https://github.com/supertone-inc/supertonic)
(`scripts/audio/supertonic.py`; its OpenRAIL-M license wants the app to say that the voice is made by a computer, which My account does).
Chinese sentences: [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS). Chinese words without a native recording: [CosyVoice 3](https://github.com/FunAudioLLM/CosyVoice), told the pinyin (both Apache 2.0). A woman reads, and a man speaks in conversations and exams. The files are not in this repository. They are on a
hosting site of their own, https://xuezhongwen-audio.web.app, so publishing the app leaves them alone; phones keep the ones they have
played. When a recording does not load, the voice of the phone reads the text (`src/lib/voice.ts`). To publish recordings, put the
folders `zh`, `en` and `es` with **all** files in `server/audio/files`, then in `server/audio/`:
`firebase deploy --only hosting --project xuezhongwen-app`. Files that are missing there disappear from the site.

About 7,050 single Chinese characters and short words are native speakers from Audio-CMN (CC BY-SA 4.0, credits in
`public/licenses.txt`): `scripts/audio/human.py` cuts them and writes them over the computer voice, `human.tsv` says which file is used.
About 300 more words are from Wikimedia Commons; `commons.tsv` lists file, author and license, and has to stay on the recordings site.
After publishing changed recordings, raise `TAKE` in `src/lib/voice.ts` and publish the app, so nobody keeps hearing the old ones.

A file is named after its text (`src/lib/audioId.ts`), so a changed text needs a new recording:
`node scripts/audio/list.mjs lines.jsonl` lists all texts, and the scripts skip those that have a file already.
`scripts/audio/record.py` is the older way with Kokoro; it shows how a recording is checked with Whisper.

## Languages

The English and Spanish courses have a Chinese interface. A phone set to Chinese opens in the English course.

Spanish first: the app opens in Spanish when the phone is set to Spanish, otherwise in English (switch any
time in the header). The home-screen name is "Aprendoso", and "学熊" on a phone set to simplified Chinese (`locales/`). Store listing texts are in `store/listing-es.md` and `store/listing-en.md`.

## Try it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. On a computer with Node.js 22: `npm install` then `npx expo start`.
3. Scan the QR code with the phone camera (iPhone) or Expo Go (Android).

## Let friends try it in a browser

`npm run build:web`, then in `server/`: `firebase deploy --only hosting --project <your-project>`. Friends open the link on
any phone. The browser version has lessons, review, speaking, PK and game rooms; the alarm needs the installed app. Progress is kept
in that browser. Set up friends and live PK first, so its settings are in the build. (Expo Go on an iPhone only opens a project when
phone and computer use the same Expo account, so it does not work for sharing with friends.)

In a browser window 900 px or wider the app uses a computer layout (`src/lib/wide.ts`): menu at the side, lessons in two
columns, and lessons, games and forms in a centred column. Phones and the installed app keep the phone layout.

### The page around the app

`public/index.html` is the page that the app runs in: it keeps browsers from translating it (that would translate the words to learn and break the
page), picks fonts with simplified characters, and holds the picture for shared links (`share.png`). With `manifest.webmanifest` and `icons/` the site can be put on the home screen; My page >
Settings explains how (`InstallRow.tsx`). After a new version is published, a page that is still open asks for files that are gone. `Crash.tsx` then
loads the page again, and `server/firebase.json` keeps browsers from holding on to the old start page and answers missing files with an error instead
of the start page. Close screens with `goBack()` from `src/lib/back.ts`, not `router.back()`: after a reload there is nothing to go back to.

The last step of `npm run build:web`, `scripts/split-texts.mjs`, moves the texts of the courses out of the app's script into `server/web/texts/`. Their names
change only with their content, so a browser that has them downloads only the changed parts after an update. The phrases and mock exams arrive after the
start (`texts` in `src/lib/store.tsx` goes up then). A part that the start needs and that does not arrive gives a message with a button to try again. If the
script finds something it does not expect, it prints a warning and leaves everything in one script, which also works.

### The address

The browser version is at https://aprendoso.web.app. The old address, https://xuezhongwen-app.web.app, only has
`server/moved/index.html`: it opens the same page at the new address and hands over what the browser had saved (progress, friend
code, sign-in), which `src/lib/move.ts` takes in once. Never publish the app to the old address again, and keep that page online:
whoever has not come back yet still has their progress there. `server/firebase.json` publishes both. The Google sign-in window
and the links in account emails still use xuezhongwen-app.firebaseapp.com. A new address has to be added to the authorised
domains of Firebase Authentication, or Google sign-in is refused there.

## Friends and live PK

The Friends tab ranks you and your friends by XP earned since Monday. Each phone publishes its own weekly XP in its
profile (`users/{uid}/week`), a few seconds after it changes. Publish `server/database.rules.json` before or together with
the app: older rules refuse the profile. Without the Firebase settings the tab shows only you.

Games > Play with a friend shows your PK friends and who is online. Tap Invite; the friend gets a pop-up on whatever screen is
open, and accepting starts the game on both phones: the same 10 questions at the same moment, only from lessons both have
finished. Friends are added once with a friend code. Invitations reach friends who have the app open; waking a closed app
would need push notifications. It uses Firebase Realtime Database. Guests are signed in
anonymously, so without an account (next section) reinstalling the app means a new friend code.

Games > Find now needs no friend (`src/lib/match.ts`). Everyone who is looking opens a room and lists it in `match/{uid}`; the
one who came later joins the other. The points (`pkScore`) must be within 100 points at first, 250 after 8 seconds, and after 18 seconds anyone with a finished
lesson in common will do. While it searches, the screen says why the others who are looking do not fit (`WhyNot`). After 90 seconds without anybody it stops. Leaving a matched game in the middle costs 30 points
(`leftGame`); two within half an hour mean a pause of 3 minutes, more of them 10. A lost
connection is not leaving: the game goes on, and a closed page returns to it when the app opens again before the last question. Accounts of children cannot use it, also when a parent agreed: the
consent form does not mention strangers.

Each level of a course has its own PK points, shown as "Spanish A1 · 120": they start at 100, +20 for a win, +5 for a tie, −10 for a loss,
between 0 and 999. The level is the one of the last stage with a finished lesson. Games with friends count, games with the computer do not.
They are in `games.rec.pts` of the saved progress; PKs from before there were points are converted once, into the level open then. Each
phone counts its own, which is fine for matching but not for a public ranking. Publish `server/database.rules.json` before the app.

1. In the [Firebase console](https://console.firebase.google.com), create a project and add a **Web app** to it.
2. Authentication > Sign-in method: turn on **Anonymous**, **Email/Password** and **Google** (it asks for a support email, which
   people see when they sign in). `firebase deploy --only auth` in `server/` turns on the first two.
3. Realtime Database: create a database in locked mode, then publish `server/database.rules.json` in its Rules tab
   (or run `firebase deploy --only database --project <your-project>` in `server/`).
4. Copy the web app's `apiKey`, `databaseURL`, `projectId` and `appId` into `.env` (see `.env.example`). Restart `npx expo start`.

Each phone works out its own points; the rules only check that they are in range and sent once per question, in time.
PK wins are counted on the phone too. That is fine between friends, but a public ranking would need scoring on a server.

## Accounts

The 我 button opens the account page: create an account or sign in with an email or with Google. The app also works without one.
A guest who creates an account keeps lessons, friends and friend code. Progress is saved in `progress/{uid}`, readable only by
its owner, about two seconds after it changes, and follows the learner to other devices. If two devices changed while apart, the
best of both is kept (`mergeState` in `src/lib/store.tsx`). Signing out empties the device for the next person. The language and
the alarm belong to the device. Publish `server/database.rules.json` before the app, or progress is not saved.

### Children

Before creating an account and before Friends, PK and game rooms, the app asks the month and year of birth. Signing in to an account does not ask: the device remembers the answer for the accounts used on it (`past` in `src/lib/account.tsx`), and a new device asks when Friends opens. Under 15 (`KID_AGE`), Google
sign-in is hidden and a parent creates the account with their own email. `kids/{uid}` then blocks everything social, in the app
and in the database rules, until an admin sets `ok` on the "Children to approve" page (account page, admins only). Approve only
with the signed `public/consent.html` in hand. Make someone an admin by adding `admins/{their account ID}: true` in the Firebase
console; the ID is at the bottom of the account page. Nobody can add themselves. For an admin every lesson is open and every piece for
the bear can be worn (nothing is added to `got`), and My page has a list to open any lesson, story, test or mock exam directly (`src/app/admin.tsx`). Fill in the operator and contact in both pages in `public/` first.

Google sign-in works in the browser version only. The installed app needs a native Google sign-in module first, and Apple then
asks for an equal private option such as Sign in with Apple (guideline 4.8). The free Firebase plan allows 100 open connections.

### Game rooms

Games > Open a room. One player opens a room and shares its 6-digit number (or, in the browser, a link); the
others join with a name, no friend code needed. The host can also invite friends who are online, and picks the game:

- **Quiz race**, 2 to 6 players: everyone gets the same question, faster right answers score more (500 to 1000), a ranking after each
  question and a podium at the end. Questions come from what everyone has learned, from an HSK level or from chosen lessons.
- **Guess the action** (动作竞猜), 2 to 6 players: the bear acts out a word (`src/lib/actions.ts`) and everyone picks it from
  four, scored like the quiz race. Pictures that fit two words are never offered together (`ALIKE` in the same file).
- **Undercover** (谁是卧底), 3 to 12 players: everyone gets the same word except one (two from 7 players), who gets a similar
  one from `src/lib/spyPairs.ts`. Players describe their word in turn, typed or out loud, then vote.
- **Draw and guess** (你画我猜), 2 to 12 players: players take turns to draw one of three words from `src/lib/drawWords.ts`
  with a finger, and the others see it live and write it. Faster guesses score more; whoever draws earns the average of the
  others. In the second half of the time four options help.

How many can play is in `SEATS` in `src/lib/party.ts`. The first two games open with all players: one half of the screen
each for two, a card each for more, then a countdown (`src/components/Versus.tsx`).

The word games run in the course the host has open, and both files have a list per course. Answers must be in that language:
characters in Chinese (pinyin does not count), the exact spelling in English, and accents and ñ in Spanish (the article is
optional). A guess that is nearly right gets a hint that only that player sees.

The host's phone moves the game on, so it pauses while the host is offline and the room closes when the host leaves. Secret
words are stored apart from the room (`partySecrets`), where each player can read only their own. The host's phone deals
the words, so it can read them all. The drawing on screen is in `partyInk` and is deleted with each new turn. A room is good for 3 hours; after that its number can be used again. These rooms need the current `server/database.rules.json`.

### Start screen and my page

Someone new on a phone first sees the start screen (`src/components/Welcome.tsx`): Dr. Snow Bear (`Doctor.tsx`)
greets in the language of the chosen course, out loud after a tap, and the learner picks a course and starts, or signs in. It is shown in place
of the tabs until they start (`begun`, kept on the phone), sign in or have any progress, so nobody who already learns here sees it, and links to a
game room do not pass through it. After signing out it comes back for the next person. The small pictures of the tabs, games and steps are in `Icon.tsx`. My page is the last tab (`src/app/(tabs)/me.tsx`):
streak, XP, words, progress per course, games won and the settings.

### The bear family (avatars)

Everyone picks a bear and dresses it (`src/app/look.tsx`). Bears and backgrounds are free; fur colours, hats, glasses and
neckwear are earned by learning. What each piece asks for is in `GOALS` in `src/lib/look.ts`, the drawings are in
`src/components/Avatar.tsx`. Earned pieces are saved with the progress (`got`) and stay, also when a streak ends.
Some pieces are for winning games: PKs, question races, and draw and guess (also several in a row). The wins are in `games` of the
progress. Only an unshared first place counts, and draw and guess needs three players, because with two it is always a tie.
Each exam passed (the level test, or the target score in the mock exam) gives a title such as "Spanish B2", which friends see beside
the name (`src/components/TitleTag.tsx`), and the levels unlock a flower and a frame each, from grass to a garden (`src/lib/flowers.ts`).
Frames for opening the app during a festival have their dates in `FESTS` in `src/lib/look.ts`. An admin can give a title without an exam:
`grants/{uid}/es4 = true` in the database (course and level).

Friends receive the bear as six to eight characters in `users/{uid}/look`, and other players in the same field of their room. Until the current
`server/database.rules.json` is published, the server refuses only that field: everything else works and others see a letter.

### Streak cards, the quest for two and the next piece

All three are in `src/lib/keep.ts` and `src/components/Keep.tsx`. A streak card saves one missed day. It is earned with 10 PK wins in all or 5 in a row,
never against the computer; leaving a game ends the row. Cards are used when the first lesson after the missed days is finished, and only if there
are enough for all of those days.

Bear level: a line from the level now to the next, worked out from all XP ever earned (`src/lib/level.ts`), so it never goes down. Level n takes
`min(300, 30 + 30n)` XP to leave. Levels give backgrounds and one fur colour (goal kind `bear` in `src/lib/look.ts`). It is separate from the
course level (A1, HSK 1) and from the PK points. Weekly goal: a finished lesson on any 5 days, Monday to Sunday. Day 3 gives 50 XP and day 5
gives 100 XP, outside the daily limit and the weekly ranking.

Tasks of the day, on the Learn page: one lesson, and one task that fits the open level (`src/lib/daily.ts`, screen `src/app/daily.tsx`). HSK 1–2 and A1
practise 10 words (those due for review first), HSK 3–4 and A2–B1 say 3 sentences, and above that the learner tells a short story: hear it, say it
line by line, then tell it freely from the meaning. The speech check only knows given texts, so the free telling is not recorded or marked. A sentence
counts once it was recorded, right or not. Another kind can be picked. The task gives 20 XP like the first lesson of a day. Only lessons count for the streak
and the week.

Quest with a friend: when two friends each earn 300 XP in the same week, both get 50 XP (outside the ranking), and pieces for the bear after 1, 3, 6
and 10 such weeks. Each phone works this out from the weekly XP in both profiles. `users/{uid}/prev` holds the week before, so that whoever opens the
app only after Sunday still gets the reward; it needs the current `server/database.rules.json`, and older rules refuse only that field.

"Almost there" on Learn and on My page shows what is left to do for the nearest pieces.

### Sharing a result and inviting friends

After a PK played to the end, "Share my result" makes a picture of 1080 × 1350 (`src/components/PkCard.tsx`, one SVG drawing) and hands it to the share
window of the phone, where WhatsApp, WeChat or Instagram can be picked (`src/lib/shareFile.ts`; browsers use the Web Share API, and
where that is missing the picture can be saved). The opponent's name and bear are never on it. Adults can leave out their own name and
the QR code with their invitation; the pictures of children never have either.

The invitation is a link with the friend code, `/invite?from=12345678` (`src/lib/invite.ts`). It only counts for somebody without any
progress. After the first lesson the new learner answers the age question and picks a name; then `invited/{uid}` is written once and both
get the frame `pair` and the hat `posy`. The rules ask for a finished lesson and one inviter per person. A child who may not meet
others yet gets the pieces on the phone only, and the inviter gets nothing. Links open the browser version; somebody who
installs the app from a store after tapping one is not counted. Publish `server/database.rules.json` before the app.

### Reporting, blocking and deleting data

Names, clues and guesses pass a word filter (`src/lib/safety.ts`). Players can report and block from every room and from the
Friends tab: blocks stay on the phone, reports go to `reports` in the database, which only the project owner can read, in the
Firebase console. "Delete my online data" on the Friends tab removes the profile, friend code and friendships. The privacy policy
is `public/privacy.html`; set its contact address before publishing. App Store steps are in `store/app-store.md` (Chinese).

## Turn on pronunciation scoring

The Azure key never goes in the app. A small Firebase function trades it for a 10-minute token.

1. In the Azure portal, create a **Speech** resource (the free F0 tier gives 5 audio hours a month). Copy its key and region.
2. In `server/`: `firebase functions:secrets:set AZURE_SPEECH_KEY`, then `AZURE_SPEECH_REGION`, then `firebase deploy --only functions --project <your-project>`.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SPEECH_TOKEN_URL` to the deployed `speechToken` URL. Restart `npx expo start`.

Without it, the Speak tab still records and plays back your voice next to the model voice.

## Layout

- `src/app/` screens (Expo Router): `(tabs)/` Learn, Review, Games (matching, a friend, a room), Friends and Me at the bottom, Speak (opened from Learn) and Alarm (from Me); `account`, `lesson/[unit]`, `stage`, `stories`, `story`, `place`, `mock`, `review-quiz`, `duel` (PK), `party` (game rooms), `ring`.
- `src/lib/` data (word list), i18n (English and Spanish), store (progress saved on the phone), quiz helpers, `pron.ts` (Azure scoring).
- `server/functions/` the token function.

## Known limits

- The alarm is a daily notification; tapping it opens the quiz that stops it. A full-screen alarm that can't be swiped away needs a development build with native alarm code (Android) or AlarmKit (iOS 26), planned next.
- Friends have no accounts: they are tied to the phone, so reinstalling the app means a new friend code. Each phone reports its own weekly XP, which is fine between friends but not for a public ranking.
