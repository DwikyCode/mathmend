# MathMend

Check the foundations before the next chapter.

MathMend is a website for junior high school math teachers in Indonesia who use Kurikulum Merdeka. Before a new chapter, the class takes a short quiz on the basic topics that the chapter builds on. The teacher sees who needs help first and which basic topic to start with.

## Features

- **Classes and students.** Create a class and paste the student names from a spreadsheet. Nicknames or initials are fine.
- **Chapter and basic topics.** Pick the next grade 7 chapter. MathMend suggests three or four basic topics for it, and the teacher can change them.
- **Foundation quiz.** Nine questions, three for each basic topic, about five minutes.
- **Student link.** Students open a link and pick their name. They do not need an account. Answers are kept on the phone and sent again when the connection comes back.
- **Results.** Each student gets a support level from the total score: help first, monitor, or ready. The class and each student also get a basic topic to start with, with the reason in one sentence.
- **Bridge sheets.** A sheet of about 10 minutes for each basic topic, with explanations, examples, and practice. The teacher can edit a sheet before sharing it. Each student opens one link, picks their name, and gets the sheet for their own starting topic.
- **Re-check.** Two questions at the end of each bridge sheet are scored automatically. The teacher sees the result before and after, and one of three next steps: ready, try another topic, or needs the teacher.
- **Try the demo.** The button on the home page opens a sample class with 24 made-up students, quiz results, bridge sheets, and re-check results. No sign-up. Every visitor gets a separate copy, and copies older than 7 days are deleted.
- **Two languages.** English by default, with a switch to Indonesian on every page.
- **Deleting data.** A teacher can delete a class together with all of its students, quizzes, and answers.

Questions and bridge sheets are ready for Chapter 1 (Integers) and Chapter 4 (Algebraic Expressions). The other grade 7 chapters are listed, but their questions are not written yet.

## Run it on your computer

You need Node.js 22.18 or newer and a Supabase project.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the three Supabase values. Never commit `.env.local`.
3. In the Supabase SQL Editor, run the files in `supabase/migrations/` in order.
4. Check the connection: `npm run check:supabase`
5. Start the website: `npm run dev`, then open http://localhost:3000

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run check:content` | Recalculates every answer key and checks that both languages are complete |
| `npm run build` | Builds the production version |

While `npm run dev` is running, http://localhost:3000/review lists every question and bridge sheet in both languages with its answer key and review status. A reviewer can mark an item as correct or write what needs fixing. The page does not exist in the production version.

## How it is organized

- `app/` pages, server actions, and the endpoint that saves student answers
- `components/` interface parts
- `content/` chapters, basic topics, quiz questions, and bridge sheets as JSON files
- `lib/` scoring, content checks, and database access
- `messages/` interface text in English and Indonesian
- `supabase/migrations/` database tables and access rules
- `tests/` unit tests

## Limits

- The quiz is short. Its result is a first hint for the teacher, not a diagnosis. Results with two or more blank answers, a quiz page that was left, or a much longer time are marked “not certain yet”. The re-check has only two questions, so it is a second hint, not proof that a topic is mastered.
- MathMend has not been tested in a classroom, so there is no evidence yet that it improves learning.
- Every question passes an automatic check of its answer key. Questions and bridge sheets that a person has not reviewed yet are marked that way for the teacher.
- There are no teacher accounts yet. A class opens only in the browser that created it.
- Only grade 7 is covered, following *Matematika untuk SMP/MTs Kelas VII* (Kemendikbudristek, 2022).
