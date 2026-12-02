export interface Profile {
  id: string;
  display_name: string;

  self_location: string;
  self_age: number;
  self_zodiac: string;
  self_listening_time: string;
  self_joined: string;

  twin_location: string;
  twin_age: number;
  twin_zodiac: string;
  twin_listening_time: string;
  twin_joined: string;
}

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ");
}

function compareLocation(a: string, b: string) {
  return normalize(a) === normalize(b) ? 25 : 0;
}

function compareAge(a: number, b: number) {
  const difference = Math.abs(a - b);

  if (difference === 0) return 20;
  if (difference === 1) return 10;

  return 0;
}

function compareExact(a: string, b: string, points: number) {
  return normalize(a) === normalize(b) ? points : 0;
}

// How closely does one person's actual profile
// resemble another person's reported Audio Twin?
export function directionalScore(
  target: Profile,
  candidate: Profile
) {
  return (
    compareLocation(target.twin_location, candidate.self_location) +
    compareAge(target.twin_age, candidate.self_age) +
    compareExact(target.twin_zodiac, candidate.self_zodiac, 10) +
    compareExact(
      target.twin_listening_time,
      candidate.self_listening_time,
      20
    ) +
    compareExact(target.twin_joined, candidate.self_joined, 25)
  );
}

export interface Match {
  profile: Profile;
  forwardScore: number;
  reverseScore: number;
  score: number;
}

export function findMatches(
  current: Profile,
  profiles: Profile[]
): Match[] {
  return profiles
    .filter((candidate) => candidate.id !== current.id)
    .map((candidate) => {
      const forwardScore = directionalScore(current, candidate);
      const reverseScore = directionalScore(candidate, current);

      return {
        profile: candidate,
        forwardScore,
        reverseScore,
        score: Math.min(forwardScore, reverseScore),
      };
    })
    .filter(
      (match) =>
        match.forwardScore >= 90 &&
        match.reverseScore >= 90
    )
    .sort((a, b) => b.score - a.score);
}
