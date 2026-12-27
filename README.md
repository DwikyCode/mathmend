# MathMend

Check the foundations before the next chapter.

MathMend is a website for junior high school math teachers in Indonesia who use Kurikulum Merdeka. Before a new chapter, the class takes a short quiz on the earlier topics that the chapter needs. The teacher sees who needs help and which topic to review first.

## Features

- **Classes and students.** Create a class and paste the student names from a spreadsheet. Nicknames or initials are fine.
- **Three steps for every class.** 1. Share the quiz, 2. See results, 3. Share practice. The home page and the class page use the same steps, colors, and pictures. A class opens at the step that needs attention now, finished steps get a check mark, and each step has one main button.
- **New quiz in two clicks.** Pick the next grade 7 chapter, then create the quiz. MathMend picks three earlier topics, and the teacher can change them. Nine questions, about five minutes.
- **Two versions of every question.** Versions A and B use the same wording and the same number of steps, with different numbers. Each student gets one of them at random, so students who sit together rarely see the same quiz. The teacher can see both versions with their answer keys.
- **One student link.** Students open a link and pick their name. They do not need an account. The same link shows the quiz first and the practice later. Between the two, one screen says what is finished, what comes next, and why. Practice never opens by itself. Answers are kept on the phone and sent again when the connection comes back.
- **Results.** Once half of the class has finished, the page shows one conclusion: the topic to review before the new chapter. Students are grouped by what the teacher should do: needs help, practice alone, ready, or not finished. Press a student to see what to do, the result after practice, and the quiz score per topic.
- **The thinking behind wrong answers.** Every wrong choice was written to match one specific mistake. When at least 5 students choose the same mistake in one question, and they are at least 60% of the wrong answers to it, the results page says which approach their answers match and gives one question to ask the class. In the practice, each student sees a worked example first, then a short explanation based on their own quiz answer. After the practice, the page says how many answers still match. A match is not proof of what a student was thinking: a wrong answer can also be a guess or a slip.
- **Practice.** About 10 minutes for each topic, with explanations, examples, and questions. The teacher can edit it before sharing. After the teacher shares it, each student who finished the quiz can start the practice for the topic they need to review, on the page that is already open. “Why this way?” tells the teacher the reason for the method, with links to research.
- **After practice.** Two questions at the end of each practice are scored automatically, and the student moves to the group that matches the result: ready, practice alone with the next topic, or needs help.
- **Live status.** While a quiz or practice is running, the teacher sees how many students have finished, are working, or have not opened it. The page checks for changes every few seconds and updates by itself.
- **Paper quiz.** The teacher can print version A of the questions with one answer table. Students cross a box for each question. The table has black corner marks and a student number, but no name.
- **Photograph answers (hidden until tested, `PHOTO_ANSWERS=on` shows it).** The teacher chooses a student and photographs the printed answer table. The browser reads the crosses without AI, and the photo is never sent or saved. Unclear answers are left for the teacher to choose, and nothing is stored until the teacher saves. The server scores the answers.
- **Scores from paper.** For students without a phone, the teacher types the number of correct answers for each topic. Answers sent through the link are never replaced. Paper scores have no answer choices, so they do not count toward answer patterns.
- **Try the demo.** The button on the home page opens a sample class with 24 made-up students and their quiz results. When the visitor shares the practice, the made-up students complete it right away, so the change is visible. A guide shows one step at a time, next to the part to press. No sign-up. Every visitor gets a separate copy, and copies older than 7 days are deleted.
- **About page.** How to read the results, the Eedi data and the textbook we used, and how AI was used.
- **Two languages.** English by default, with a switch to Indonesian on every page.
- **Teacher accounts.** Teachers sign up with a name, email, and password, and can start right away. Each teacher sees only their own classes; the server and the database both check this. Classes made in a browser before accounts existed can be moved into an account.
- **One admin account.** The admin sees the list of teachers and how many classes each one has, and can turn an account off, turn it on again, or delete it. The admin cannot see class names, student names, or results. While an account is off, its student links are closed and answers stay on the students' phones.
- **Deleting data.** A teacher can delete a class together with all of its students, quizzes, and answers, or delete their account with all of its classes.

Questions and practice are ready for all six grade 7 chapters. The keys are recalculated by code; no person has reviewed every item.

## Run it on your computer

You need Node.js 22.18 or newer and a Supabase project.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the three Supabase values. Never commit `.env.local`.
3. In the Supabase SQL Editor, run the files in `supabase/migrations/` in order.
4. In the Supabase dashboard, turn off “Allow new users to sign up” (the website creates the accounts), turn on “Enable IP address forwarding” under Authentication > Rate Limits, and set the minimum password length to 8.
5. Check the connection: `npm run check:supabase`
6. Create the admin account: `npm run create:admin`. Run it again to change the admin email or password.
7. Start the website: `npm run dev`, then open http://localhost:3000

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run check:content` | Recalculates every answer key, checks that every wrong choice follows from its intended mistake, compares versions A and B, and checks that both languages are complete |
| `npm run create:admin` | Creates the one admin account, or changes its email or password. It asks for them in the terminal and never shows the password |
| `npm run build` | Builds the production version |

While `npm run dev` is running, http://localhost:3000/review shows every question and practice with its answer key and review status. A reviewer can mark an item as correct or write what needs fixing. The page does not exist in the production version.

## How it is organized

- `app/` pages, server actions, and the endpoint that saves student answers
- `components/` interface parts
- `content/` chapters, earlier topics, quiz questions, practice, the question blueprint, the intended mistake behind every wrong choice, and sources as JSON files
- `lib/` scoring, content checks, and database access
- `messages/` interface text in English and Indonesian
- `supabase/migrations/` database tables and access rules
- `tests/` unit tests

## Limits

- The quiz is short. Its result is an estimate, and the teacher knows the students best. Results with two or more blank answers, a quiz page that was left, or a much longer time are marked “not certain yet”. The result after practice comes from only two questions, so it does not prove that a topic is mastered.
- MathMend has not been tested in a classroom, so there is no evidence yet that it improves learning. Its teaching methods are supported by the research linked in the app, but the sheets themselves have not been studied.
- Versions A and B of a question match in wording, steps, number size, and intended mistakes. They have not been tested with students, so one may still be slightly harder.
- Every question passes an automatic check of its answer key. Questions and practice that a person has not reviewed yet are marked that way for the teacher.
- Sign-up does not send a confirmation email, so an email address is not proven to belong to the teacher. “Forgot password” stays closed until an email service is set up (`PASSWORD_RESET_EMAIL=on`).
- Reading crosses from a photo has only been tested with simulated photos made from the printed sheet, not with real photos yet.
- Only grade 7 is covered, following *Matematika untuk SMP/MTs Kelas VII* (Kemendikbudristek, 2022).
