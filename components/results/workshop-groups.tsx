"use client";

import { AmpelBadge } from "@/components/domain/ampel";
import { ProfileTag } from "@/components/domain/profile";
import { listParticipants } from "@/components/results/roadmap";
import { ResultsSection } from "@/components/results/results-section";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SurveyResults } from "@/lib/domain/scoring";
import { t } from "@/lib/i18n";

/**
 * The Mischprofile of the Roadmap grouped by their intervention, one row per workshop
 * (protocol item 25). Mischprofile share a row only when their intervention text is
 * identical.
 */
export function WorkshopGroups({
  results,
  mode,
}: {
  results: SurveyResults;
  mode: "anonymous" | "named";
}) {
  return (
    <ResultsSection
      id="workshop-gruppen-titel"
      title={t.results.workshops.title}
      description={t.results.workshops.description}
    >
      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableCaption>{t.results.workshops.tableCaption}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t.results.workshops.colWorkshop}</TableHead>
                <TableHead scope="col">{t.results.workshops.colMischprofile}</TableHead>
                <TableHead scope="col">{t.results.workshops.colAmpel}</TableHead>
                <TableHead scope="col">{t.results.workshops.colParticipants}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.workshopGroups.map((group) => (
                <TableRow key={group.intervention}>
                  <TableCell className="min-w-56 align-top font-medium whitespace-normal">
                    {group.intervention}
                  </TableCell>
                  <TableCell className="min-w-56 align-top whitespace-normal">
                    <ul className="space-y-2">
                      {group.mischprofile.map((entry) => (
                        <li key={entry.orderedPair}>
                          <span className="block">
                            {entry.name} ({entry.count})
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1.5 text-muted-foreground">
                            <ProfileTag code={entry.dominant} withName={false} withIcon={false} />
                            <span aria-hidden="true">→</span>
                            <ProfileTag code={entry.second} withName={false} withIcon={false} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                  <TableCell className="align-top">
                    <AmpelBadge ampel={group.ampel} />
                  </TableCell>
                  <TableCell className="min-w-40 align-top whitespace-normal">
                    <span className="block font-medium tabular-nums">{group.count}</span>
                    <span className="text-muted-foreground">
                      {listParticipants(group.participantIndexes, group.participantNames, mode)}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </ResultsSection>
  );
}
