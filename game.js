// Shared game rules: points, streaks, power-ups. Used by student pages and by the host's test bots.
(function () {
  const PTS = { first: 100, retry: 50, hint: 20, finish: [300, 200, 100], streakFor: 3, maxHeld: 2, freezeMs: 15000, doubleCount: 3 };

  const POWERS = {
    skip:   { name: "Skip",          icon: "⏭", target: false, desc: "Skip the question you're on (no points)." },
    rewind: { name: "Rewind",        icon: "↺", target: true,  desc: "Knock another team back 1 question." },
    freeze: { name: "Freeze",        icon: "❄", target: true,  desc: "Lock another team's answers for 15 seconds." },
    shield: { name: "Shield",        icon: "⛨", target: false, desc: "Block the next Rewind or Freeze on your team." },
    double: { name: "Double Points", icon: "×2", target: false, desc: "Your next 3 right answers are worth double." },
  };
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  function roomQs(lab, sec) { return (lab.rooms[sec] || { questions: [] }).questions; }

  // Patch for a correct answer (or a skip).
  function correctPatch(p, lab, sec, qid, opts) {
    opts = opts || {};
    const answers = Object.assign({}, p.answers || {});
    const qs = Object.assign({}, p.qstate || {});
    const st = qs[qid] || {};
    let pts = 0, streak = p.streak || 0, dbl = p.double_left || 0;
    const powerups = (p.powerups || []).slice();
    let earned = null;
    if (!opts.skip) {
      pts = st.m ? PTS.retry : PTS.first;
      if (dbl > 0) { pts *= 2; dbl -= 1; }
      if (!st.m) {
        streak += 1;
        if (streak >= PTS.streakFor) {
          streak = 0;
          if (opts.powerupsOn && powerups.length < PTS.maxHeld) {
            const keys = Object.keys(POWERS);
            earned = keys[Math.floor(Math.random() * keys.length)];
            powerups.push(earned);
          }
        }
      } else streak = 0;
    }
    answers[qid] = pts;
    const patch = { answers, score: (p.score || 0) + pts, streak, double_left: dbl, powerups };
    const all = roomQs(lab, sec).every((q) => has(answers, q.id));
    if (all) patch.done_section = Math.max(p.done_section ?? -1, sec);
    return { patch, pts, earned };
  }
  function missPatch(p, qid) {
    const qs = Object.assign({}, p.qstate || {});
    qs[qid] = Object.assign({}, qs[qid], { m: 1 });
    return { qstate: qs, streak: 0 };
  }
  function hintPatch(p, qid) {
    const qs = Object.assign({}, p.qstate || {});
    if (qs[qid] && qs[qid].h) return null;
    qs[qid] = Object.assign({}, qs[qid], { h: 1 });
    return { qstate: qs, score: (p.score || 0) - PTS.hint };
  }
  // A Rewind hit the player's team: undo their most recent answer in the current room.
  function rewindPatch(p, team, lab) {
    if ((team.rewinds || 0) <= (p.rewinds_applied || 0)) return null;
    const patch = { rewinds_applied: team.rewinds || 0 };
    const sec = team.section;
    if (sec >= lab.rooms.length) return patch;
    const qs = roomQs(lab, sec);
    const answers = Object.assign({}, p.answers || {});
    for (let i = qs.length - 1; i >= 0; i--) {
      if (has(answers, qs[i].id)) {
        patch.score = (p.score || 0) - (answers[qs[i].id] || 0);
        delete answers[qs[i].id];
        patch.answers = answers;
        if ((p.done_section ?? -1) >= sec) patch.done_section = sec - 1;
        break;
      }
    }
    return patch;
  }
  const frozen = (team) => !!(team && team.frozen_until && new Date(team.frozen_until).getTime() > Date.now());

  // Use a held power-up. Returns a short message for the user.
  async function usePower(Store, me, myTeam, type, target) {
    const held = (me.powerups || []).slice();
    const i = held.indexOf(type); if (i < 0) return { msg: "You don't have that power-up." };
    held.splice(i, 1);
    await Store.update("players", { id: me.id }, { powerups: held });
    me.powerups = held;
    const from = myTeam ? myTeam.name : me.name;
    const at = new Date().toISOString();
    if (type === "shield") { await Store.update("teams", { id: myTeam.id }, { shield: true }); return { msg: "Shield is up. The next attack on your team gets blocked." }; }
    if (type === "double") { await Store.update("players", { id: me.id }, { double_left: (me.double_left || 0) + PTS.doubleCount }); me.double_left = (me.double_left || 0) + PTS.doubleCount; return { msg: "Double points on your next 3 right answers." }; }
    if (type === "skip") return { msg: "skip" };
    if (!target) return { msg: "No target." };
    if (target.shield) {
      await Store.update("teams", { id: target.id }, { shield: false, last_attack: { type: "blocked", by: from, power: type, at } });
      return { msg: `${target.name} had a Shield. Blocked!` };
    }
    if (type === "freeze") {
      await Store.update("teams", { id: target.id }, { frozen_until: new Date(Date.now() + PTS.freezeMs).toISOString(), last_attack: { type: "freeze", by: from, at } });
      return { msg: `You froze ${target.name}!` };
    }
    if (type === "rewind") {
      await Store.update("teams", { id: target.id }, { rewinds: (target.rewinds || 0) + 1, last_attack: { type: "rewind", by: from, at } });
      return { msg: `You rewound ${target.name} one question!` };
    }
    return { msg: "" };
  }

  // Scores. Team points = average of members (fair when team sizes differ) + finish bonus.
  function finishOrder(teams) { return teams.filter((t) => t.finished_at).sort((a, b) => (a.finished_at < b.finished_at ? -1 : 1)); }
  function bonusFor(team, teams) { const i = finishOrder(teams).findIndex((t) => t.id === team.id); return i >= 0 && i < PTS.finish.length ? PTS.finish[i] : 0; }
  function teamScore(team, members, teams) {
    const avg = members.length ? Math.round(members.reduce((a, p) => a + (p.score || 0), 0) / members.length) : 0;
    return avg + bonusFor(team, teams);
  }
  function rankTeams(teams, players) {
    return teams.map((t) => {
      const m = players.filter((p) => p.team_id === t.id);
      return { team: t, members: m, score: teamScore(t, m, teams), bonus: bonusFor(t, teams) };
    }).sort((a, b) => b.score - a.score || (b.team.section - a.team.section));
  }

  // Validate an uploaded lab file. Returns a list of problems (empty = good).
  function validateLab(lab) {
    const errs = [];
    const TYPES = ["mc", "multi", "text", "order", "match", "highlight", "map"];
    if (!lab || typeof lab !== "object") return ["The file isn't a lab."];
    if (!lab.title) errs.push("Missing a title.");
    if (!Array.isArray(lab.rooms) || !lab.rooms.length) errs.push("Needs at least one room.");
    const ids = new Set();
    (lab.rooms || []).forEach((r, ri) => {
      const where = `Room ${ri + 1}`;
      if (!r.title) errs.push(`${where} is missing a title.`);
      if (!Array.isArray(r.reading) || !r.reading.length) errs.push(`${where} needs a reading.`);
      if (!Array.isArray(r.questions) || !r.questions.length) errs.push(`${where} needs questions.`);
      (r.questions || []).forEach((q, qi) => {
        const w = `${where}, question ${qi + 1}`;
        if (!q.id || ids.has(q.id)) errs.push(`${w} needs a unique id.`); ids.add(q.id);
        if (!TYPES.includes(q.type)) errs.push(`${w} has an unknown type "${q.type}".`);
        if ((q.type === "mc" || q.type === "multi") && (!Array.isArray(q.options) || q.answer == null)) errs.push(`${w} needs options and an answer.`);
        if (q.type === "text" && !Array.isArray(q.accept)) errs.push(`${w} needs accepted answers.`);
        if (q.type === "order" && !Array.isArray(q.items)) errs.push(`${w} needs items.`);
        if (q.type === "match" && !Array.isArray(q.pairs)) errs.push(`${w} needs pairs.`);
        if (q.type === "highlight") {
          const text = (r.reading || []).map((x) => (typeof x === "string" ? x : x.quote || "")).join(" ");
          (q.find || []).forEach((f) => { if (!text.includes(f)) errs.push(`${w}: can't find "${f.slice(0, 40)}" in the reading.`); });
          if (!Array.isArray(q.find) || !q.find.length) errs.push(`${w} needs the sentence to find.`);
        }
        if (q.type === "map" && !r.map) errs.push(`${w} is a map question but the room has no map.`);
      });
      if (r.es && Array.isArray(r.es.reading) && window.UI && window.UI.sentences) {
        const UI = window.UI;
        r.reading.forEach((para, pi) => {
          const alt = r.es.reading[pi];
          if (typeof para === "string" && Array.isArray(alt) && alt.length !== UI.sentences(para).length)
            errs.push(`${where} Spanish paragraph ${pi + 1} needs ${UI.sentences(para).length} sentences (it has ${alt.length}).`);
        });
      }
    });
    if (lab.exit && !Array.isArray(lab.exit)) errs.push("Exit ticket must be a list.");
    return errs;
  }

  window.Game = { PTS, POWERS, has, correctPatch, missPatch, hintPatch, rewindPatch, frozen, usePower, teamScore, rankTeams, bonusFor, finishOrder, validateLab };
})();
