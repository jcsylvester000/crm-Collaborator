import type {
  Company,
  OpportunityWithRelations,
  PersonWithRelations,
  RecordTarget,
} from "./data/types";

// Shared resolver that turns a record's polymorphic targets into display
// links. Used by the Notes and Tasks list pages so the logic lives in one
// place rather than being duplicated per page.

export type TargetLink = { label: string; href: string };

type TargetCollections = {
  people: PersonWithRelations[];
  companies: Company[];
  opportunities: OpportunityWithRelations[];
};

function resolveOne(
  target: RecordTarget,
  { people, companies, opportunities }: TargetCollections,
): TargetLink | null {
  if (target.targetType === "person") {
    const person = people.find((p) => p.id === target.targetId);
    return person
      ? {
          label: `${person.firstName} ${person.lastName}`,
          href: `/people/${person.id}`,
        }
      : null;
  }
  if (target.targetType === "company") {
    const company = companies.find((c) => c.id === target.targetId);
    return company ? { label: company.name, href: `/companies/${company.id}` } : null;
  }
  const opportunity = opportunities.find((o) => o.id === target.targetId);
  return opportunity
    ? { label: opportunity.name, href: `/opportunities/${opportunity.id}` }
    : null;
}

export function resolveTargets(
  targets: RecordTarget[],
  collections: TargetCollections,
): TargetLink[] {
  return targets
    .map((target) => resolveOne(target, collections))
    .filter((link): link is TargetLink => link !== null);
}

// Flatten all records into "type:id" options for the Notes/Tasks create
// dialogs, grouped by type and labelled with a type suffix for clarity.
export type RecordOption = { value: string; label: string };

export function recordOptions({
  people,
  companies,
  opportunities,
}: TargetCollections): RecordOption[] {
  return [
    ...people.map((p) => ({
      value: `person:${p.id}`,
      label: `${p.firstName} ${p.lastName} · Person`,
    })),
    ...companies.map((c) => ({
      value: `company:${c.id}`,
      label: `${c.name} · Company`,
    })),
    ...opportunities.map((o) => ({
      value: `opportunity:${o.id}`,
      label: `${o.name} · Opportunity`,
    })),
  ];
}
