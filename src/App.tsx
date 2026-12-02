
import { useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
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
const currentYear = new Date().getFullYear();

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

interface Match {
  id: string;
  display_name: string;
  self_location: string;
  self_age: number;
  score: number;
}

interface SubmitResult {
  profile_id: string;
  matches: Match[];
}

function App() {
  const [form, setForm] = useState<FormData>(initial);
  const [matches, setMatches] = useState<Match[]>([]);
  const [profileId, setProfileId] = useState("");
  const [deletionToken, setDeletionToken] = useState("");
  const [deletionInput, setDeletionInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [error, setError] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const [copied, setCopied] = useState(false);

  function update(key: keyof FormData, value: string) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMatches([]);

    try {
      // This token is shown once to the user.
      // Supabase stores only its SHA-256 hash.
      const token = crypto.randomUUID();

      const payload = {
        ...form,
        display_name: form.display_name.trim(),
        self_location: form.self_location.trim(),
        twin_location: form.twin_location.trim(),
        self_age: Number(form.self_age),
        twin_age: Number(form.twin_age),
      };

      const { data, error: submitError } = await supabase.rpc(
        "submit_profile",
        {
          p_profile: payload,
          p_deletion_token: token,
        },
      );

      if (submitError) throw submitError;

      const result = data as SubmitResult;

      setProfileId(result.profile_id);
      setMatches(result.matches ?? []);
      setDeletionToken(token);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshMatches() {
    if (!profileId || !deletionToken) return;

    setLoading(true);
    setError("");

    try {
      const { data, error: refreshError } = await supabase.rpc(
        "refresh_my_matches",
        {
          p_profile_id: profileId,
          p_deletion_token: deletionToken,
        },
      );

      if (refreshError) throw refreshError;

      setMatches((data as Match[]) ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh matches.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyDeletionCode() {
    try {
      await navigator.clipboard.writeText(deletionToken);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the code. Please select and copy it manually.");
    }
  }

  async function deleteProfile() {
    const token = deletionInput.trim();

    if (!token) {
      setDeleteMessage("Enter your deletion code.");
      return;
    }

    const confirmed = window.confirm(
      "Permanently delete this submission? This cannot be undone.",
    );

    if (!confirmed) return;

    setDeleting(true);
    setDeleteMessage("");
    setError("");

    try {
      const { data, error: deleteError } = await supabase.rpc(
        "delete_my_profile",
        {
          p_token: token,
        },
      );

      if (deleteError) throw deleteError;

      if (!data) {
        setDeleteMessage(
          "That deletion code is invalid or the submission has already been deleted.",
        );
        return;
      }

      resetForm();
    } catch (err) {
      setDeleteMessage(
        err instanceof Error
          ? err.message
          : "Unable to delete your submission.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function textField(
    label: string,
    key: keyof FormData,
    type = "text",
    placeholder = "",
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
          step={type === "number" ? 1 : undefined}
          maxLength={type === "text" ? 100 : undefined}
          onChange={(e) => update(key, e.target.value)}
        />
      </label>
    );
  }

  function selectField(
    label: string,
    key: keyof FormData,
    options: string[],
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

  function monthYearField(
    label: string,
    key: "self_joined" | "twin_joined",
  ) {
    return (
      <label className="field">
        <span>{label}</span>

        <input
          type="month"
          required
          min="2008-01"
          max={`${currentYear}-${String(
            new Date().getMonth() + 1,
          ).padStart(2, "0")}`}
          value={form[key]}
          onChange={(e) => update(key, e.target.value)}
        />
      </label>
    );
  }

  function profileFields(prefix: "self" | "twin") {
    const locationKey =
      prefix === "self" ? "self_location" : "twin_location";

    const ageKey =
      prefix === "self" ? "self_age" : "twin_age";

    const zodiacKey =
      prefix === "self" ? "self_zodiac" : "twin_zodiac";

    const timeKey =
      prefix === "self"
        ? "self_listening_time"
        : "twin_listening_time";

    const joinedKey =
      prefix === "self" ? "self_joined" : "twin_joined";

    return (
      <div className="fields">
        {textField(
          "Location",
          locationKey,
          "text",
          "e.g. Quebec, Canada",
        )}

        {textField("Age", ageKey, "number", "25")}

        {selectField("Zodiac sign", zodiacKey, zodiac)}

        {selectField(
          "Usual listening time",
          timeKey,
          times,
        )}

        {monthYearField("Spotify joined", joinedKey)}
      </div>
    );
  }

  function resetForm() {
    setForm(initial);
    setMatches([]);
    setProfileId("");
    setDeletionToken("");
    setDeletionInput("");
    setDeleteMessage("");
    setSubmitted(false);
    setError("");
    setCopied(false);
  }

  return (
    <main className="app">
      <nav className="nav">
        <a href="/" className="logo">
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
              "What should we call you?",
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
            profile clues are used to find reciprocal matches.
            You can delete your submission using the private
            deletion code shown after submitting.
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
            <article className="match" key={match.id}>
              <div>
                <span className="match-label">
                  RECIPROCAL MATCH
                </span>

                <h3>{match.display_name}</h3>

                <p>
                  {match.self_location} · Age {match.self_age}
                </p>
              </div>

              <div className="score">
                {match.score}%
              </div>
            </article>
          ))}

          <button
            type="button"
            className="submit"
            disabled={loading}
            onClick={refreshMatches}
          >
            {loading ? "Checking..." : "↻ Refresh matches"}
          </button>

          <div className="section deletion-section">
            <div className="section-heading">
              <span>03</span>

              <div>
                <h2>Your deletion code</h2>
                <p>Save this code somewhere safe</p>
              </div>
            </div>

            <p>
              This code is the only way to delete your
              submission without an account. We cannot
              recover it if you lose it.
            </p>

            <code className="deletion-code">
              {deletionToken}
            </code>

            <button
              type="button"
              className="submit"
              onClick={copyDeletionCode}
            >
              {copied ? "Copied!" : "Copy deletion code"}
            </button>

            <label className="field">
              <span>Delete a submission</span>

              <input
                type="text"
                autoComplete="off"
                placeholder="Paste your deletion code"
                value={deletionInput}
                onChange={(e) => setDeletionInput(e.target.value)}
              />
            </label>

            {deleteMessage && (
              <p className="error">{deleteMessage}</p>
            )}

            <button
              type="button"
              className="submit delete-submit"
              disabled={deleting}
              onClick={deleteProfile}
            >
              {deleting
                ? "Deleting..."
                : "Permanently delete my submission"}
            </button>
          </div>

          <button
            type="button"
            className="submit secondary-submit"
            onClick={resetForm}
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

