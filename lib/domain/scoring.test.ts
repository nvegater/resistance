// The golden test. It feeds the client's 15 real answers through the scoring module
// and checks that we get his sheet back, row for row.

import { describe, expect, it } from "vitest";
import { EXAMPLE_RUN } from "./example-run";
import { evaluateSurvey, type ParticipantInput } from "./scoring";
import {
  ALL_ORDERED_PAIR_KEYS,
  ALL_PAIR_KEYS,
  MAPPING,
  MUSTER,
  lookupMapping,
  lookupMuster,
  orderedPairKey,
} from "./mapping";
import { PROFILE_CODES, type ProfileCode } from "./profiles";
import { ITEMS, type Answers } from "./questionnaire";
// The German file, so the pattern names can be checked no matter which language the
// app is currently set to in lib/i18n.
import german from "../i18n/de.json";

const INPUTS: ParticipantInput[] = EXAMPLE_RUN.map((response, position) => ({
  id: `p${position + 1}`,
  name: null,
  submittedAt: response.submittedAt,
  answers: response.answers,
}));

const EXPECTED = [
  { dominant: "E", second: "D", ampel: "GELB" },
  { dominant: "E", second: "C", ampel: "GELB" },
  { dominant: "A", second: "E", ampel: "ROT" },
  { dominant: "E", second: "C", ampel: "GELB" },
  { dominant: "C", second: "F", ampel: "GRÜN" },
  { dominant: "A", second: "F", ampel: "ROT" },
  { dominant: "C", second: "A", ampel: "GELB" },
  { dominant: "F", second: "B", ampel: "GELB" },
  { dominant: "D", second: "A", ampel: "ROT" },
  { dominant: "F", second: "D", ampel: "GELB" },
  { dominant: "A", second: "B", ampel: "GELB" },
  { dominant: "E", second: "C", ampel: "GELB" },
  { dominant: "E", second: "F", ampel: "ROT" },
  { dominant: "E", second: "F", ampel: "ROT" },
  { dominant: "E", second: "F", ampel: "ROT" },
] as const;

const results = evaluateSurvey(INPUTS);

describe("scoring the example run", () => {
  it("finds the same dominant profile, second profile and Ampel as the sheet", () => {
    const actual = results.participants.map((participant) => ({
      dominant: participant.dominant,
      second: participant.second,
      ampel: participant.ampel,
    }));
    expect(actual).toEqual(EXPECTED.map((row) => ({ ...row })));
  });

  it("reproduces the weighted scores of participant 1", () => {
    const rounded = results.participants[0].scores;
    expect(rounded.A.weightedRounded).toBe(11.7);
    expect(rounded.B.weightedRounded).toBe(9.6);
    expect(rounded.C.weightedRounded).toBe(9.9);
    expect(rounded.D.weightedRounded).toBe(13);
    expect(rounded.E.weightedRounded).toBe(13.2);
    expect(rounded.F.weightedRounded).toBe(9.4);
  });

  it("keeps the raw block sums of participant 1", () => {
    const scores = results.participants[0].scores;
    expect(scores.A.blockSum).toBe(9);
    expect(scores.B.blockSum).toBe(12);
    expect(scores.C.blockSum).toBe(11);
    expect(scores.D.blockSum).toBe(13);
    expect(scores.E.blockSum).toBe(11);
    expect(scores.F.blockSum).toBe(11);
  });

  it("separates F from B for participant 8, which only works with the factor 0.85", () => {
    const scores = results.participants[7].scores;
    expect(scores.F.weightedRounded).toBe(8.5);
    expect(scores.B.weightedRounded).toBe(8);
    expect(results.participants[7].dominant).toBe("F");
    expect(results.participants[7].second).toBe("B");
  });

  it("aggregates to 6 ROT, 8 GELB and 1 GRÜN", () => {
    expect(results.total).toBe(15);
    expect(results.ampelCounts).toEqual([
      { ampel: "ROT", count: 6, percent: 40 },
      { ampel: "GELB", count: 8, percent: 53.3 },
      { ampel: "GRÜN", count: 1, percent: 6.7 },
    ]);
  });

  it("shows the brodelnde Phase for the organization, because GELB is the largest group", () => {
    expect(results.overallAmpel).toBe("GELB");
  });

  it("counts how often each profile is dominant", () => {
    const dominantCounts = Object.fromEntries(
      results.profileDistribution.map((entry) => [entry.code, entry.dominantCount]),
    );
    expect(dominantCounts).toEqual({ A: 3, B: 0, C: 2, D: 1, E: 7, F: 2 });
  });

  it("groups the participants into Roadmap cards with ROT first", () => {
    expect(results.roadmap[0].mapping.ampel).toBe("ROT");
    const counts = Object.fromEntries(
      results.roadmap.map((card) => [card.orderedPair, card.count]),
    );
    expect(counts["E>F"]).toBe(3);
    expect(counts["C>F"]).toBe(1);
    expect(results.roadmap.reduce((sum, card) => sum + card.count, 0)).toBe(15);
  });

  it("makes one workshop group per pair, because no pair occurs in both orders", () => {
    expect(results.workshopGroups).toHaveLength(11);
    expect(results.workshopGroups[0].intervention).toBe(lookupMapping("E", "F").intervention);
    expect(results.workshopGroups[0].count).toBe(3);
    expect(results.workshopGroups.reduce((sum, group) => sum + group.count, 0)).toBe(15);
  });

  it("puts the three E to F participants first and names their pattern", () => {
    const first = results.roadmap[0];
    expect(first.orderedPair).toBe("E>F");
    expect(first.count).toBe(3);
    expect(first.muster.name).toBe(MUSTER["E>F"].name);
    expect(first.rollen.map((entry) => entry.code)).toEqual(["E", "F"]);
  });

  it("gives every participant the Profil-Mustername of the client's Roadmap export", () => {
    const pairs = results.participants.map((participant) =>
      orderedPairKey(participant.dominant, participant.second),
    );
    expect(pairs[2]).toBe("A>E");
    expect(pairs[7]).toBe("F>B");
    expect(pairs[12]).toBe("E>F");
    // The names themselves are checked against the German export, so this test keeps
    // working when the app language is switched in lib/i18n.
    expect(german.muster["A>E"].name).toBe("Der Bedeutsamkeits-Ängstliche");
    expect(german.muster["F>B"].name).toBe("Der Überlastete Stabilitäts-Sucher");
    expect(german.muster["E>F"].name).toBe("Der Druck-Überlastete Performer");
    expect(
      lookupMuster(results.participants[2].dominant, results.participants[2].second).name,
    ).toBe(MUSTER["A>E"].name);
  });

  it("summarizes every statement", () => {
    expect(results.itemStats).toHaveLength(18);
    const a1 = results.itemStats[0];
    expect(a1.code).toBe("A1");
    expect(a1.distribution.reduce((sum, count) => sum + count, 0)).toBe(15);
    expect(a1.mean).toBe(2.2);
  });
});

describe("the mapping table", () => {
  it("covers all 15 pairs of profiles", () => {
    expect(Object.keys(MAPPING).sort()).toEqual([...ALL_PAIR_KEYS].sort());
  });

  it("uses every profile code", () => {
    expect(PROFILE_CODES).toHaveLength(6);
  });
});

describe("the Profil-Mustername and the Entwicklungsstory", () => {
  it("covers all 30 ordered pairs", () => {
    expect(ALL_ORDERED_PAIR_KEYS).toHaveLength(30);
    expect(Object.keys(MUSTER).sort()).toEqual([...ALL_ORDERED_PAIR_KEYS].sort());
  });

  it("has a name and a story in every row", () => {
    for (const key of ALL_ORDERED_PAIR_KEYS) {
      expect(MUSTER[key].name.length).toBeGreaterThan(0);
      expect(MUSTER[key].story.length).toBeGreaterThan(0);
    }
  });

  it("keeps Ampel and intervention the same in both orders", () => {
    for (const key of ALL_ORDERED_PAIR_KEYS) {
      const [dominant, second] = key.split(">") as [ProfileCode, ProfileCode];
      expect(lookupMapping(dominant, second)).toBe(lookupMapping(second, dominant));
    }
  });
});

describe("both orders of one pair", () => {
  // Two invented participants: the first is strongest in A, the second in E, so they
  // land on the same pair from opposite sides.
  const answers = (high: ProfileCode, middle: ProfileCode) =>
    Object.fromEntries(
      ITEMS.map((item) => [
        item.code,
        item.profile === high ? 5 : item.profile === middle ? 4 : 1,
      ]),
    ) as Answers;

  const both = evaluateSurvey([
    {
      id: "x1",
      name: null,
      submittedAt: "2026-09-08T09:00:00.000Z",
      answers: answers("A", "E"),
    },
    {
      id: "x2",
      name: null,
      submittedAt: "2026-09-08T09:05:00.000Z",
      answers: answers("E", "A"),
    },
  ]);

  it("makes two Roadmap cards out of A to E and E to A", () => {
    expect(both.roadmap).toHaveLength(2);
    expect(both.roadmap.map((card) => card.orderedPair).sort()).toEqual(["A>E", "E>A"]);
    expect(both.combinations).toHaveLength(2);
  });

  it("shares the intervention but not the name", () => {
    const [first, secondCard] = both.roadmap;
    expect(first.mapping).toBe(secondCard.mapping);
    expect(first.mapping.ampel).toBe("ROT");
    expect(first.muster.name).not.toBe(secondCard.muster.name);
  });

  it("puts A to E and E to A into one workshop group, because they share the intervention", () => {
    expect(both.workshopGroups).toHaveLength(1);
    const [group] = both.workshopGroups;
    expect(group.intervention).toBe(lookupMapping("A", "E").intervention);
    expect(group.ampel).toBe("ROT");
    expect(group.count).toBe(2);
    expect(group.mischprofile.map((entry) => entry.orderedPair).sort()).toEqual([
      "A>E",
      "E>A",
    ]);
  });

  it("lists the dominant profile's Entwicklungsrolle first", () => {
    const aFirst = both.roadmap.find((card) => card.orderedPair === "A>E");
    expect(aFirst?.rollen.map((entry) => entry.code)).toEqual(["A", "E"]);
    const eFirst = both.roadmap.find((card) => card.orderedPair === "E>A");
    expect(eFirst?.rollen.map((entry) => entry.code)).toEqual(["E", "A"]);
  });
});

describe("an empty survey", () => {
  it("returns zeroes instead of failing", () => {
    const empty = evaluateSurvey([]);
    expect(empty.total).toBe(0);
    expect(empty.overallAmpel).toBeNull();
    expect(empty.ampelCounts.every((entry) => entry.count === 0)).toBe(true);
    expect(empty.roadmap).toEqual([]);
  });
});
