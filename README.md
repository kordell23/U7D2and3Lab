# Barwise Live Labs

Students: the main page. Teachers: "Teacher login" on the main page (or /host), PIN required.

## First-time setup
1. Supabase SQL Editor: run setup.sql, then update-v2.sql.
2. Upload every file in this folder to the GitHub repo (no folders). Vercel redeploys on its own.

## Hosting
- Pick a lab, Teams (2-12 teams) or Solo race, power-ups on/off, then Host new game.
- Students type the code, their name, and pick a team number.
- Drag students between teams any time.
- "+ 3 bots" / "+ 8 bots" fills the game with test players so you can try it alone.

## Scoring
- 100 for a right answer on the first try, 50 after a miss, -20 for a hint.
- 5-second wait after every miss. Hint button appears after the first miss.
- Finish bonus: 1st +300, 2nd +200, 3rd +100.
- Team points = average of the members' points + finish bonus.

## Power-ups (3 first-try answers in a row earns one, hold up to 2)
Skip, Rewind (another team back 1 question), Freeze (another team, 15s), Shield, Double Points (next 3).

## Adding labs
Ask Claude for a new lab file (.json). On the host start screen, click "+ Add lab file" and pick it.
It is checked, saved to your database, and shows up in the Lab list.

## Department setup (v4)
- Run update-v4.sql once. It adds the teacher list, labs by grade, and teacher-owned games.
- Teachers: department password, tap your name, make a 4-digit PIN the first time.
- Each teacher only sees their own grade's labs and their own game history.
- Dorman is admin: Admin button = add/remove teachers, reset PINs, move/delete labs, see all games.
- "Copy AI lab prompt" gives teachers a prompt to make their own lab files with any AI.
