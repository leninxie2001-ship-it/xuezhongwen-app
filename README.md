# 学中文 · Chinese learning app

Expo (React Native) app for Android and iPhone: word paths for the whole new HSK, levels 1–9 (10,896 words; HSK 1
in 29 themed units, the rest in lessons of 10 words), each word with
pinyin, English and Spanish meaning and an example
sentence; flashcards with audio,
quizzes, review of missed words, weekly friends leaderboard (sample friends for now), quiz alarm, and
speaking practice with pronunciation scores from Azure AI Speech.

## Content

The headword lists follow the new HSK syllabus (中文水平考试 HSK 考试大纲, published November 2025, in use since
July 2026). `content/syllabus/hsk1.txt` … `hsk6.txt` and `hsk7-9.txt` hold its headwords per level in the official order.

The lessons are in `content/hsk1.txt` … `content/hsk7.txt` (7 is the joint 7–9 band), one word per line:
`hanzi|pinyin|english|spanish|example|example English|example Spanish`. A line `#zh|en|es` starts a named lesson.
A word that the syllabus lists more than once (another reading or a later level) has one card, at its first level.
All meanings and examples were written for this app. After editing, run `node scripts/build-content.mjs` to
regenerate `src/lib/content.ts`.

Mock exams are in `content/mock/hskN.txt` (HSK 1 for now): 40 questions of our own in the eight parts of the new exam.
The format is described in `scripts/build-mock.mjs`, which also adds the pinyin, checks that every word belongs to the
level, and writes `src/lib/mockData.ts`. Run it after editing. Recordings are read by the phone's Chinese voice.

Progress is saved by lesson id. `src/lib/legacy.ts` keeps the lessons of the old HSK 2.0 course so that
`src/lib/migrate.ts` can carry old progress over. If words move between lessons again, that needs a new migration.

## Languages

Spanish first: the app opens in Spanish when the phone is set to Spanish, otherwise in English (switch any
time in the header). The home-screen name is localized through `locales/es.json` and `locales/en.json`
("Aprende Chino" / "Learn Chinese"). Store listing texts are in `store/listing-es.md` and `store/listing-en.md`.

## Try it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. On a computer with Node.js 22: `npm install` then `npx expo start`.
3. Scan the QR code with the phone camera (iPhone) or Expo Go (Android).

## Turn on pronunciation scoring

The Azure key never goes in the app. A small Firebase function trades it for a 10-minute token.

1. In the Azure portal, create a **Speech** resource (the free F0 tier gives 5 audio hours a month). Copy its key and region.
2. In `server/`: `firebase functions:secrets:set AZURE_SPEECH_KEY`, then `AZURE_SPEECH_REGION`, then `firebase deploy --only functions --project <your-project>`.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SPEECH_TOKEN_URL` to the deployed `speechToken` URL. Restart `npx expo start`.

Without it, the Speak tab still records and plays back your voice next to the model voice.

## Layout

- `src/app/` screens (Expo Router): `(tabs)/` Learn, Review, Speak, Friends, Alarm; `lesson/[unit]`, `mock`, `review-quiz`, `ring`.
- `src/lib/` data (word list), i18n (English and Spanish), store (progress saved on the phone), quiz helpers, `pron.ts` (Azure scoring).
- `server/functions/` the token function.

## Known limits

- The alarm is a daily notification; tapping it opens the quiz that stops it. A full-screen alarm that can't be swiped away needs a development build with native alarm code (Android) or AlarmKit (iOS 26), planned next.
- Friends are samples until accounts are added (Firebase Auth + Firestore).
