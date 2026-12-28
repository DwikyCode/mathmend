# MathMend

MathMend helps grade 7 math teachers in Indonesia check earlier topics before a new chapter and see the thinking behind wrong answers.

**Try it:** open https://mathmend.vercel.app and press "Try the demo". You do not need an account, and all demo students are made up.

## What it does

1. **Share a quiz.** The teacher picks the next chapter. Students open one link and answer 9 short questions about 3 earlier topics.
2. **See the results.** The teacher sees which topic to review first, who needs help, and which mistakes many students share.
3. **Share the practice.** Students get a short practice for the topic they need. Its last 2 questions show the teacher what to do next.

## Features

- All six grade 7 chapters of Kurikulum Merdeka, with 102 quiz questions. They come in 51 pairs: the same steps with different numbers, so students who sit together rarely see the same quiz.
- Every wrong choice matches one specific mistake. A class pattern appears when at least 5 students choose the same mistake in one question, and they are at least 60% of the wrong answers.
- One question for the teacher to ask the class about that pattern.
- Students do not need an account. Answers stay on the phone and are sent again when the connection returns.
- A paper option: print the quiz, then type in the scores.
- Results update by themselves while students work.
- English and Indonesian on every page.
- Teacher accounts, and one admin account that cannot see class names, student names, or results.

## Tech

Next.js, React, TypeScript, and Supabase (database and accounts). Vitest runs the tests, and Vercel hosts the website. Questions and practice are JSON files in `content/`.

## Run it locally

You need Node.js 22.18 or newer and a Supabase project.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the values below. Never commit `.env.local`.
3. In the Supabase SQL Editor, run the files in `supabase/migrations/` in order.
4. In Supabase, turn off "Allow new users to sign up", turn on "Enable IP address forwarding" under Authentication > Rate Limits, and set the minimum password length to 8.
5. Run `npm run check:supabase` to check the connection.
6. Run `npm run create:admin` to create the admin account.
7. Run `npm run dev` and open http://localhost:3000.

| Variable | Needed | Use |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Address of the Supabase project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Yes | Supabase secret key, used only on the server |
| `ADMIN_CONTACT_EMAIL` | No | Contact shown to teachers whose account is turned off |
| `PASSWORD_RESET_EMAIL` | No | `on` opens "Forgot password" after an email service is set up |
| `PHOTO_ANSWERS` | No | `on` shows the unfinished photo feature |

## Tests

- `npm test` runs the unit tests.
- `npm run typecheck` checks the types.
- `npm run check:content` recalculates every answer key and checks that both languages are complete.

## How AI was used

- Reze worked alone on this project, chose the problem, decided what the product does, and directed the screens and the wording.
- Claude helped with planning, data analysis, and writing.
- Claude Code wrote the code and the math content.
- Separate AI reviewers answered the 88 questions of the four newest chapters (2, 3, 5, and 6) without seeing the answer key. All of their answers matched the key. No person has checked every question.
- The website does not use an AI service. Student names, scores, and answers are not sent to AI.

## Data and sources

- Eedi data from the NeurIPS 2020 Education Challenge ([Wang et al., 2020](https://arxiv.org/abs/2007.12061)) was used to test the score limits. The data is not in this repository.
- The practice shows worked examples first, a method supported by [Barbieri et al., 2023](https://doi.org/10.1007/s10648-023-09745-1).
- The chapters follow *Matematika untuk SMP/MTs Kelas VII* (Kemendikbudristek, 2022). MathMend is not an official product of Kemendikbudristek or Eedi.

## Known limits

- MathMend has not been tested in a classroom with teachers or students, so there is no evidence yet that it improves learning.
- The quiz is short. Its result is an estimate, and a matching mistake does not prove what a student was thinking.
- When students share one phone, the first student must finish before the next one starts.

## Planned

- Another chapter: AI writes a quiz for a chapter that is not in the list.
- Photos of answer sheets: the browser reads the crosses on the printed sheet. The code is here but hidden, because it has not been tested with real photos.
