# Team Learning Lab

Live, team-based escape-room lab. Teacher hosts on the projector, students join with a code, the whole team must clear each room before it unlocks.

- Student page: `/` (index.html)
- Teacher page: `/host`

## Setup (one time, ~10 minutes)

1. **Supabase**: create a new project. Open **SQL Editor → New query**, paste everything in `setup.sql`, click **Run**.
2. In Supabase go to **Project Settings → API** and copy the **Project URL** and the **anon public** key. Paste them into `config.js`.
3. **GitHub**: create a new repository, click **uploading an existing file**, and drag in everything inside this folder (not the folder itself). Commit.
4. **Vercel**: **Add New → Project**, pick the repo, click **Deploy**. No settings to change.

With no keys in `config.js` the site runs in **demo mode**: it works only inside one browser (open `/host` in one tab and `/` in others) so you can preview it.

## Running class

1. Open `yoursite.vercel.app/host` on the projector → **Host new game**.
2. Students go to `yoursite.vercel.app`, type the code and their name.
3. Drag students into teams (or click a student, then click a team), or set a team size and hit **Auto-assign**.
4. **Start lab**. Use **Pause all**, **Send hint**, **Unlock next room** (if a kid is absent/stuck), and **×** to remove a student.
5. **Results** shows team rankings and every exit ticket. **Download spreadsheet** saves a CSV.

Each class period = a new game (**New game** button).

## Making a new lab

Copy `lab-road-to-rio-grande.js`, change the `id`, title, rooms, and exit ticket, then add a `<script>` line for the new file in both `index.html` and `host.html`. It will show up in the Lab dropdown on the host page.

Question types: `mc`, `multi`, `text`, `order`, `match`, `highlight` (tap the sentence in the reading), `map`, and `response` (exit ticket only).
