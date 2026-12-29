import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import { API_URL } from "../api";
import "./Leaderboard.css";

const symbols = { S: "\u2660\uFE0E", H: "\u2665\uFE0E", D: "\u2666\uFE0E", C: "\u2663\uFE0E" };

const Leaderboard = ({ onClose }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await fetch(`${API_URL}/api/leaderboard`);
        if (!res.ok) throw new Error("Failed to fetch leaderboard");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  return (
    <Modal title="MOST CONSECUTIVE CARD MATCHES" onClose={onClose}>
      {loading && (
        <div className="leaderboard-status">
          <div className="loading-spinner"></div>
          <p>Loading... This might take up to a minute at first.</p>
        </div>
      )}
      {error && <p className="leaderboard-status">Couldn't load the leaderboard. Close this and try again in a minute.</p>}
      {!loading && !error && data.length === 0 && <p className="leaderboard-status">No matches yet. Save a deck to be the first.</p>}
      {data.length > 0 && (
        <ol className="leaderboard-list">
          {data.map((entry) => (
            <li key={entry.rank + "-" + entry.users.join(",")}>
              <span className="leaderboard-rank">{entry.rank}</span>
              <span className="leaderboard-users">{entry.users.join(" & ")}</span>
              <span className="leaderboard-cards">
                {entry.combination.map((code, i) => (
                  <span key={i} className={/[HD]$/.test(code) ? "mini-card red" : "mini-card"}>
                    {code[0] === "0" ? "10" : code[0]}{symbols[code[1]]}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
};

export default Leaderboard;
