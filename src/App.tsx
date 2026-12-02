
import { useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { findMatches, type Profile } from "./lib/matching";
import "./App.css";

const zodiac = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

const times = ["Morning", "Afternoon", "Evening", "Night"];

const initial = {
  display_name: "",
  self_location: "",
  self_age: "",
  self_zodiac: "",
  self_listening_time: "",
  self_joined: "",
  twin_location: "",
  twin_age: "",
  twin_zodiac: "",
  twin_listening_time: "",
  twin_joined: "",
};

type FormData = typeof initial;

function App() {
  const [form, setForm] = useState<FormData>(initial);
  const [matches, setMatches] = useState<
    ReturnType<typeof findMatches>
  >([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [currentProfile, setCurrentProfile] =
    useState<Profile | null>(null);

  function update(key: keyof FormData, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMatches([]);

    try {
      const payload = {
        ...form,
        self_age: Number(form.self_age),
        twin_age: Number(form.twin_age),
      };

      const { data: inserted, error: insertError } = await supabase
        .from("profiles")
        .insert(payload)
        .select()
        .single();

      if (insertError) throw insertError;

      const profile = inserted as Profile;
      setCurrentProfile(profile);

      const { data: profiles, error: fetchError } = await supabase
        .from("profiles")
        .select("*");

      if (fetchError) throw fetchError;

      const results = findMatches(
        profile,
        profiles as Profile[]
      );

      setMatches(results);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshMatches() {
    if (!currentProfile) return;

    setLoading(true);
    setError("");

    try {
      const { data: profiles, error: fetchError } = await supabase
        .from("profiles")
        .select("*");

      if (fetchError) throw fetchError;

      const results = findMatches(
        currentProfile,
        profiles as Profile[]
      );

      setMatches(results);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh matches."
      );
    } finally {
      setLoading(false);
    }
  }

  function textField(
    label: string,
    key: keyof FormData,
    type = "text",
    placeholder = ""
  ) {
    return (
      <label className="field">
        <span>{label}</span>
        <input
          required
          type={type}
          placeholder={placeholder}
          value={form[key]}
          min={type === "number" ? 13 : undefined}
          max={type === "number" ? 100 : undefined}
          onChange={(e) => update(key, e.target.value)}
        />
      </label>
    );
  }

  function selectField(
    label: string,
    key: keyof FormData,
    options: string[]
  ) {
    return (
      <label className="field">
        <span>{label}</span>
        <select
          required
          value={form[key]}
          onChange={(e) => update(key, e.target.value)}
        >
          <option value="">
            Select {label.toLowerCase()}
          </option>

          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }

  function profileFields(prefix: "self" | "twin") {
    return (
      <div className="fields">
        {textField(
          "Location",
          `${prefix}_location` as keyof FormData,
          "text",
          "e.g. Quebec, Canada"
        )}

        {textField(
          "Age",
          `${prefix}_age` as keyof FormData,
          "number",
          "25"
        )}

        {selectField(
          "Zodiac sign",
          `${prefix}_zodiac` as keyof FormData,
          zodiac
        )}

        {selectField(
          "Usual listening time",
          `${prefix}_listening_time` as keyof FormData,
          times
        )}

        {textField(
          "Spotify joined",
          `${prefix}_joined` as keyof FormData,
          "month",
        )}
      </div>
    );
  }

  return (
    <main className="app">
      <nav className="nav">
        <a href="#" className="logo">
          twinseek<span>.</span>
        </a>

        <span className="nav-note">
          THE AUDIO TWIN FINDER
        </span>
      </nav>

      <header className="hero">
        <div className="eyebrow">
          <span className="dot" />
          SPOTIFY WRAPPED 2026
        </div>

        <h1>
          Somewhere out there,
          <br />
          <span>your twin exists.</span>
        </h1>

        <p>
          Spotify showed you your Audio Twin. Now let's find
          the actual person.
        </p>
      </header>

      {!submitted ? (
        <form className="form" onSubmit={submit}>
          <div className="section">
            <div className="section-heading">
              <span>01</span>

              <div>
                <h2>First, who are you?</h2>
                <p>Your own Spotify clues</p>
              </div>
            </div>

            {textField(
              "Display name",
              "display_name",
              "text",
              "What should we call you?"
            )}

            {profileFields("self")}
          </div>

          <div className="section">
            <div className="section-heading">
              <span>02</span>

              <div>
                <h2>Now, your Audio Twin</h2>
                <p>Enter exactly what Spotify showed you</p>
              </div>
            </div>

            {profileFields("twin")}
          </div>

          <p className="privacy">
            Use a nickname and approximate location. Your
            submitted clues are searchable by other users.
          </p>

          {error && <p className="error">{error}</p>}

          <button className="submit" disabled={loading}>
            {loading
              ? "Finding your twin..."
              : "Find my musical twin ↗"}
          </button>
        </form>
      ) : (
        <section className="results">
          <div className="result-heading">
            <div className="eyebrow">
              <span className="dot" />
              SEARCH COMPLETE
            </div>

            <h2>
              {matches.length
                ? "We found a potential twin."
                : "No twin found. Yet."}
            </h2>

            <p>
              {matches.length
                ? "These profiles match in both directions."
                : "Your profile is live. Other people can now match with you."}
            </p>
          </div>

          {error && <p className="error">{error}</p>}

          {matches.map((match) => (
            <article className="match" key={match.profile.id}>
              <div>
                <span className="match-label">
                  RECIPROCAL MATCH
                </span>

                <h3>{match.profile.display_name}</h3>

                <p>
                  {match.profile.self_location} · Age{" "}
                  {match.profile.self_age}
                </p>
              </div>

              <div className="score">
                {match.score}%
              </div>
            </article>
          ))}

          <button
            className="submit"
            disabled={loading}
            onClick={refreshMatches}
          >
            {loading ? "Checking..." : "↻ Refresh matches"}
          </button>

          <button
            className="submit"
            style={{
              marginTop: "12px",
              background: "#252d26",
              color: "#f5f5f2",
            }}
            onClick={() => {
              setSubmitted(false);
              setMatches([]);
              setCurrentProfile(null);
              setForm(initial);
              setError("");
            }}
          >
            Submit another profile
          </button>
        </section>
      )}

      <footer>
        <span>twinseek.</span>
        <span>
          Made for music people. Not affiliated with Spotify.
        </span>
      </footer>
    </main>
  );
}

export default App;

