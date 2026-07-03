"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Plus } from "lucide-react";
import {
  createCompanyAction,
  createOpportunityAction,
  createPersonAction,
} from "@/lib/actions";
import {
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  type TargetType,
} from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Option = { id: string; label: string };

const fieldStyles =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TITLES: Record<TargetType, string> = {
  person: "New person",
  company: "New company",
  opportunity: "New opportunity",
};

const ACTIONS = {
  person: createPersonAction,
  company: createCompanyAction,
  opportunity: createOpportunityAction,
} as const;

export function CreateRecordDialog({
  type,
  companies = [],
  people = [],
}: {
  type: TargetType;
  companies?: Option[];
  people?: Option[];
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" /> New
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TITLES[type]}</DialogTitle>
        </DialogHeader>
        <form action={ACTIONS[type]} className="space-y-4">
          {type === "person" && <PersonFields companies={companies} />}
          {type === "company" && <CompanyFields />}
          {type === "opportunity" && (
            <OpportunityFields companies={companies} people={people} />
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Creating…" : "Create"}
    </Button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function PersonFields({ companies }: { companies: Option[] }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name">
          <Input name="firstName" autoFocus required />
        </Field>
        <Field label="Last name">
          <Input name="lastName" />
        </Field>
      </div>
      <Field label="Job title">
        <Input name="jobTitle" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Email">
          <Input name="email" type="email" />
        </Field>
        <Field label="Phone">
          <Input name="phone" />
        </Field>
      </div>
      <Field label="Company">
        <CompanySelect companies={companies} />
      </Field>
    </>
  );
}

function CompanyFields() {
  return (
    <>
      <Field label="Name">
        <Input name="name" autoFocus required />
      </Field>
      <Field label="Domain">
        <Input name="domainName" placeholder="example.com" />
      </Field>
      <Field label="Address">
        <Input name="address" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Employees">
          <Input name="employees" type="number" min="0" />
        </Field>
        <Field label="Annual revenue">
          <Input name="annualRevenue" type="number" min="0" />
        </Field>
      </div>
    </>
  );
}

function OpportunityFields({
  companies,
  people,
}: {
  companies: Option[];
  people: Option[];
}) {
  return (
    <>
      <Field label="Name">
        <Input name="name" autoFocus required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount">
          <Input name="amount" type="number" min="0" placeholder="0" />
        </Field>
        <Field label="Stage">
          <select name="stage" className={fieldStyles} defaultValue="new">
            {OPPORTUNITY_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Close date">
        <Input name="closeDate" type="date" />
      </Field>
      <Field label="Company">
        <CompanySelect companies={companies} />
      </Field>
      <Field label="Point of contact">
        <select name="pointOfContactId" className={fieldStyles} defaultValue="">
          <option value="">— None —</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

function CompanySelect({ companies }: { companies: Option[] }) {
  return (
    <select name="companyId" className={fieldStyles} defaultValue="">
      <option value="">— None —</option>
      {companies.map((c) => (
        <option key={c.id} value={c.id}>
          {c.label}
        </option>
      ))}
    </select>
  );
}
