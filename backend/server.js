require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { sendMail, checkMailer } = require("./mailer");

mongoose.connect(process.env.MONGO_URI)
.then(() => {
  console.log("MongoDB connected");
  return refreshLeaderboard();
})
.catch(err => console.error("MongoDB error:", err));

const combinationSchema = new mongoose.Schema({
  email: String,
  combination: [String],
  username: String,
  savedAt: { type: Date, default: Date.now }
});
const Combination = mongoose.model("Combination", combinationSchema);

const app = express();
app.use(cors());
app.use(express.json());

const isFullDeck = (combination) =>
  Array.isArray(combination) &&
  combination.length === 52 &&
  new Set(combination).size === 52 &&
  combination.every(code => typeof code === "string" && /^[A2-90JQK][SHDC]$/.test(code));

app.post("/save-combination", async (req, res) => {
  const { email, combination, username } = req.body || {};

  if (typeof email !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email" });
  }
  if (typeof username !== "string" || !username.trim() || username.length > 24) {
    return res.status(400).json({ error: "Please enter a username of up to 24 characters" });
  }
  if (!isFullDeck(combination)) {
    return res.status(400).json({ error: "The deck must have all 52 cards" });
  }

  try {
    const [existing, matchingUser] = await Promise.all([
      Combination.findOne({ email }),
      Combination.findOne({ email: { $ne: email }, combination, username: { $exists: true } })
    ]);
    let isSelfWin = false;

    if (existing) {
      if (JSON.stringify(existing.combination) === JSON.stringify(combination)) {
        isSelfWin = true;
      } else {
        existing.username = username;
        existing.combination = combination;
        existing.savedAt = new Date();
        await existing.save();
      }
    } else {
      await Combination.create({ email, combination, username });
    }

    refreshLeaderboard().catch(err => console.error("Leaderboard error:", err.message));

    const rarityMessage = getRarityMessage(combination.length);
    const emailNote = isSelfWin
      ? "This should not have been probable, but it really happened. You matched your previous combination! This counts as a WIN."
      : "\nNote: Any new combination you save with this same email will overwrite your previous one.";

    const mails = [{
      to: email,
      subject: "Card Permutation DNA",
      text: `Your Combination:\n${combination.join(", ")} \nYou are under the username, ${username}.\n\n${rarityMessage}\n\n${emailNote}`
    }];

    if (matchingUser) {
      const winMessage = `This should not have been probable, but it really happened. MATCH FOUND! Your combination matches with another user.\n\nCombination:\n${combination.join(", ")}\n\nYou will be added to the leaderboard soon.`;

      [email, matchingUser.email].forEach(to => {
        mails.push({ to, subject: "Card Combination Match Found!", text: winMessage });
      });
    }

    mails.forEach(mail => sendMail(mail).catch(err => console.error("Email error:", err.message)));

    res.json({
      message: isSelfWin
        ? "This should not have been probable, but it really happened. You matched your previous combination! YOU WIN."
        : matchingUser
          ? "Combination saved. MATCH FOUND with another user!"
          : "Combination saved! Your e-mail is on its way."
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save the combination" });
  }
});


function getRarityMessage(n) {
  if (n > 20) {
    return `The odds of randomly getting this exact sequence are astronomically small (less than 1 in 80,658,175,170,943,878,571,660,636,856,403,766,975,289,505,440,883,277,824,000,000,000,000) \n That's 5,767,965,995,186,426,835,969,569,168,845,168,370,013,557,489,664,000,000,000,000 times harder than winning the lottery.`;
  }
  return `The odds of randomly getting this exact sequence are 1 in ${factorial(n).toLocaleString()}.`;
}

function factorial(num) {
  let result = 1n;
  for (let i = 2n; i <= BigInt(num); i++) {
    result *= i;
  }
  return result;
}

app.get("/health", async (req, res) => {
  try {
    await Combination.exists({});
    res.json({ ok: true });
  } catch (err) {
    console.error("Health check error:", err.message);
    res.status(503).json({ ok: false });
  }
});

app.get("/api/leaderboard", async (req, res) => {
  try {
    res.json(await (leaderboardCache || refreshLeaderboard()));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

let leaderboardCache = null;

function refreshLeaderboard() {
  const building = buildLeaderboard();
  leaderboardCache = building;
  building.catch(() => {
    if (leaderboardCache === building) leaderboardCache = null;
  });
  return building;
}

async function buildLeaderboard() {
  const allCombinations = await Combination.find({}, "username combination savedAt").lean();
  const positions = allCombinations.map(({ combination }) => getPositions(combination));
  const userBestMatch = new Map();

  const updateBest = (user, other, match) => {
    const prev = userBestMatch.get(user.username);
    if (!prev || match.length > prev.length || (match.length === prev.length && other.savedAt < prev.savedAt)) {
      userBestMatch.set(user.username, { otherUser: other.username, match, length: match.length, savedAt: other.savedAt });
    }
  };

  for (let i = 0; i < allCombinations.length; i++) {
    for (let j = i + 1; j < allCombinations.length; j++) {
      const user1 = allCombinations[i];
      const user2 = allCombinations[j];
      const match = findMatches(user1.combination, user2.combination, positions[j]);

      if (match.length > 1) {
        updateBest(user1, user2, match);
        updateBest(user2, user1, match);
      }
    }
  }

  const seenPairs = new Set();
  const leaderboard = [];

  for (const [user, data] of userBestMatch.entries()) {
    const pairKey = [user, data.otherUser].sort().join(",");
    if (!seenPairs.has(pairKey)) {
      seenPairs.add(pairKey);
      leaderboard.push({ users: [user, data.otherUser], combination: data.match, length: data.length, savedAt: data.savedAt });
    }
  }

  leaderboard.sort((a, b) => b.length - a.length || a.savedAt - b.savedAt);

  return leaderboard.slice(0, 10).map((entry, idx) => ({
    rank: idx + 1,
    users: entry.users,
    combination: entry.combination
  }));
}

function getPositions(deck) {
  const positions = new Map();
  deck.forEach((card, i) => {
    if (positions.has(card)) positions.get(card).push(i);
    else positions.set(card, [i]);
  });
  return positions;
}

function findMatches(deck1, deck2, positions2) {
  let start = 0;
  let longest = 0;

  for (let i = 0; i < deck1.length - longest; i++) {
    for (const j of positions2.get(deck1[i]) || []) {
      let k = 1;
      while (i + k < deck1.length && j + k < deck2.length && deck1[i + k] === deck2[j + k]) {
        k++;
      }
      if (k > longest) {
        longest = k;
        start = i;
      }
    }
  }
  return deck1.slice(start, start + longest);
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  checkMailer();
});
