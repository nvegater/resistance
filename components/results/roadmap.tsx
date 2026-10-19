"use client";

import type { ReactNode } from "react";
import { RouteIcon, ScanSearchIcon, type LucideIcon } from "lucide-react";
import { AmpelBadge } from "@/components/domain/ampel";
import { ProfileTag } from "@/components/domain/profile";
import { ResultsSection } from "@/components/results/results-section";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PROFILES } from "@/lib/domain/profiles";
import type { RoadmapCard, SurveyResults } from "@/lib/domain/scoring";
import { fill, t } from "@/lib/i18n";

export function Roadmap({
  results,
  mode,
}: {
  results: SurveyResults;
  mode: "anonymous" | "named";
}) {
  return (
    <ResultsSection
      id="roadmap-titel"
      title={t.results.roadmap.title}
      description={t.results.roadmap.description}
    >
      {results.roadmap.length === 0 ? (
        <p className="text-muted-foreground">{t.results.roadmap.pending}</p>
      ) : (
        <ul className="space-y-4">
          {results.roadmap.map((card) => (
            <li key={card.orderedPair}>
              <RoadmapEntry card={card} mode={mode} />
            </li>
          ))}
        </ul>
      )}
    </ResultsSection>
  );
}

/**
 * One Mischprofil as two chapters side by side, the way the client sketched it
 * (protocol items 18 and 24): the risk analysis on the left, the development path on
 * the right. The first row of each chapter is the profile change itself: „vom
 * Status-Ängstlichen“ on the left becomes „zum Beziehungs-Gestalter“ on the right.
 * Below the md breakpoint the two chapters stack, left chapter first.
 */
export function RoadmapEntry({
  card,
  mode,
  compact = false,
}: {
  card: RoadmapCard;
  mode: "anonymous" | "named";
  compact?: boolean;
}) {
  const { mapping, muster } = card;
  const people = listParticipants(card.participantIndexes, card.participantNames, mode);
  const peopleTerm =
    mode === "named" ? t.results.roadmap.rowAffectedNamed : t.results.roadmap.rowAffected;

  const body = (
    <div className="grid gap-4 md:grid-cols-2">
      <Chapter title={t.results.roadmap.chapterRisk} icon={ScanSearchIcon}>
        <div>
          <dt className="font-medium">{t.results.roadmap.rowProfiles}</dt>
          <dd className="mt-1 flex flex-col gap-1 text-muted-foreground">
            {card.rollen.map((entry) => (
              <span key={entry.code} className="inline-flex flex-wrap items-center gap-x-1.5">
                <span>{t.results.roadmap.from}</span>
                <ProfileTag code={entry.code} name={PROFILES[entry.code].nameDative} />
              </span>
            ))}
          </dd>
        </div>
        <Row term={t.results.roadmap.rowThreat} detail={mapping.bedrohung} />
        <Row term={t.results.roadmap.rowIntervention} detail={mapping.intervention} />
        <Row term={t.results.roadmap.rowResponsible} detail={mapping.verantwortung} />
        <Row term={t.results.roadmap.rowGoal} detail={mapping.ziel} />
      </Chapter>

      <Chapter title={t.results.roadmap.chapterJourney} icon={RouteIcon}>
        <div>
          <dt className="font-medium">{t.results.roadmap.rowRoles}</dt>
          <dd className="mt-1 flex flex-col gap-1 text-muted-foreground">
            {card.rollen.map((entry) => (
              <span key={entry.code} className="inline-flex flex-wrap items-center gap-x-1.5">
                <span>{t.results.roadmap.to}</span>
                <ProfileTag
                  code={entry.code}
                  withIcon={false}
                  name={PROFILES[entry.code].rolleDative}
                />
              </span>
            ))}
          </dd>
        </div>
        <Row term={t.results.roadmap.rowStory} detail={muster.story} />
        <Row term={t.results.roadmap.rowKpis} detail={mapping.kpis} />
        <Row term={`${peopleTerm} (${card.count})`} detail={people} />
        <Row term={t.results.roadmap.rowTimeframe} detail={mapping.zeitraum} />
      </Chapter>
    </div>
  );

  if (compact) return body;

  return (
    <Card>
      <CardHeader>
        {/* The badge stands right beside the title, not at the far end (protocol item 24). */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="text-lg font-medium">
            {fill(t.results.roadmap.cardTitle, { name: muster.name })}
          </h3>
          <AmpelBadge ampel={mapping.ampel} />
        </div>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}

/** „Anna, Ben“ in named mode, otherwise „Teilnehmer 3, Teilnehmer 7“. */
export function listParticipants(
  indexes: number[],
  names: string[],
  mode: "anonymous" | "named",
): string {
  if (mode === "named" && names.length > 0) return names.join(", ");
  return indexes
    .map((index) => fill(t.results.participants.participantLabel, { index }))
    .join(", ");
}

/**
 * One of the two chapters of a Roadmap card, in a frame of its own with the heading in
 * a grey bar. The client asked that the risk analysis and the development path be
 * clearly separate (protocol item 24).
 */
function Chapter({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <h4 className="flex items-center gap-2 border-b bg-muted px-4 py-2 font-semibold">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {title}
      </h4>
      <dl className="space-y-3 p-4 text-sm">{children}</dl>
    </div>
  );
}

function Row({ term, detail }: { term: string; detail: string }) {
  return (
    <div>
      <dt className="font-medium">{term}</dt>
      <dd className="text-muted-foreground">{detail}</dd>
    </div>
  );
}
