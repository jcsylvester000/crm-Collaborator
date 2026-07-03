"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Upload } from "lucide-react";
import { importCompaniesAction, importPeopleAction } from "@/lib/actions";
import type { CompanyImportRow, PersonImportRow } from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

type ImportType = "people" | "companies";

type FieldDef = { key: string; label: string; aliases: string[] };

const PEOPLE_FIELDS: FieldDef[] = [
  { key: "firstName", label: "First name", aliases: ["first", "firstname", "first name", "given name"] },
  { key: "lastName", label: "Last name", aliases: ["last", "lastname", "last name", "surname", "family name"] },
  { key: "email", label: "Email", aliases: ["email", "e-mail", "mail"] },
  { key: "phone", label: "Phone", aliases: ["phone", "telephone", "mobile", "cell"] },
  { key: "jobTitle", label: "Job title", aliases: ["title", "job", "jobtitle", "job title", "role", "position"] },
  { key: "city", label: "City", aliases: ["city", "town", "location"] },
  { key: "company", label: "Company", aliases: ["company", "organization", "organisation", "employer", "account"] },
];

const COMPANY_FIELDS: FieldDef[] = [
  { key: "name", label: "Name", aliases: ["name", "company", "company name", "organization"] },
  { key: "domainName", label: "Domain", aliases: ["domain", "website", "url", "domain name", "web"] },
  { key: "address", label: "Address", aliases: ["address", "location", "street"] },
  { key: "employees", label: "Employees", aliases: ["employees", "headcount", "size", "staff"] },
  { key: "annualRevenue", label: "Annual revenue", aliases: ["revenue", "annual revenue", "arr", "turnover"] },
];

const fieldStyles =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Minimal RFC-4180-ish CSV parser: handles quoted fields, escaped quotes,
// and commas / newlines inside quotes. Good enough for typical exports.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

function guessMapping(headers: string[], fields: FieldDef[]): Record<string, number> {
  const map: Record<string, number> = {};
  const norm = headers.map((h) => h.trim().toLowerCase());
  for (const field of fields) {
    const idx = norm.findIndex(
      (h) => h === field.key.toLowerCase() || field.aliases.includes(h),
    );
    map[field.key] = idx;
  }
  return map;
}

export function CsvImporter() {
  const [type, setType] = React.useState<ImportType>("people");
  const [raw, setRaw] = React.useState("");
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [dataRows, setDataRows] = React.useState<string[][]>([]);
  const [mapping, setMapping] = React.useState<Record<string, number>>({});
  const [result, setResult] = React.useState<{ imported: number; skipped: number } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const fields = type === "people" ? PEOPLE_FIELDS : COMPANY_FIELDS;

  function reset() {
    setHeaders([]);
    setDataRows([]);
    setMapping({});
    setResult(null);
    setError(null);
  }

  function handleParse(text: string) {
    setError(null);
    setResult(null);
    const parsed = parseCsv(text);
    if (parsed.length < 2) {
      setError("Need a header row and at least one data row.");
      setHeaders([]);
      setDataRows([]);
      return;
    }
    const [head, ...rest] = parsed;
    setHeaders(head);
    setDataRows(rest);
    setMapping(guessMapping(head, fields));
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      setRaw(text);
      handleParse(text);
    };
    reader.readAsText(file);
  }

  function buildRows(): Record<string, string>[] {
    return dataRows.map((cells) => {
      const obj: Record<string, string> = {};
      for (const field of fields) {
        const idx = mapping[field.key];
        obj[field.key] = idx != null && idx >= 0 ? (cells[idx] ?? "").trim() : "";
      }
      return obj;
    });
  }

  function onImport() {
    setError(null);
    const rows = buildRows();
    startTransition(async () => {
      const res =
        type === "people"
          ? await importPeopleAction(rows as PersonImportRow[])
          : await importCompaniesAction(rows as CompanyImportRow[]);
      setResult(res);
    });
  }

  const requiredKey = type === "people" ? "firstName" : "name";
  const requiredMapped = (mapping[requiredKey] ?? -1) >= 0;

  return (
    <div className="space-y-6">
      {/* Step 1 — choose type */}
      <Card className="p-5">
        <Label className="mb-2 block">1. What are you importing?</Label>
        <div className="flex gap-2">
          {(["people", "companies"] as ImportType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                reset();
                setRaw("");
              }}
              className={`rounded-md border px-4 py-2 text-sm font-medium capitalize transition-colors ${
                type === t
                  ? "border-primary bg-primary/10 text-primary"
                  : "hover:bg-accent"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </Card>

      {/* Step 2 — provide data */}
      <Card className="p-5">
        <Label className="mb-2 block">2. Upload a CSV or paste rows</Label>
        <label className="mb-3 inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-4 py-2 text-sm hover:bg-accent">
          <Upload className="h-4 w-4" />
          Choose CSV file
          <input type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
        </label>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onBlur={() => raw.trim() && handleParse(raw)}
          placeholder={
            type === "people"
              ? "first name,last name,email,company\nAda,Lovelace,ada@analytical.co,Analytical Engines"
              : "name,domain,employees\nAcme,acme.com,120"
          }
          className="min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {raw.trim() && headers.length === 0 ? (
          <Button size="sm" variant="outline" className="mt-3" onClick={() => handleParse(raw)}>
            Parse rows
          </Button>
        ) : null}
        {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      </Card>

      {/* Step 3 — map columns + preview */}
      {headers.length > 0 && !result ? (
        <Card className="p-5">
          <Label className="mb-1 block">
            3. Map columns ({dataRows.length} row{dataRows.length === 1 ? "" : "s"})
          </Label>
          <p className="mb-3 text-sm text-muted-foreground">
            We matched columns automatically — adjust any that look wrong.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label>
                  {field.label}
                  {field.key === requiredKey ? (
                    <span className="text-destructive"> *</span>
                  ) : null}
                </Label>
                <select
                  className={fieldStyles}
                  value={mapping[field.key] ?? -1}
                  onChange={(e) =>
                    setMapping((m) => ({ ...m, [field.key]: Number(e.target.value) }))
                  }
                >
                  <option value={-1}>— Ignore —</option>
                  {headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Column ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="mt-5 overflow-x-auto rounded-lg border">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                  {fields.map((f) => (
                    <th key={f.key} className="px-3 py-2 font-medium">
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {buildRows()
                  .slice(0, 5)
                  .map((row, i) => (
                    <tr key={i}>
                      {fields.map((f) => (
                        <td key={f.key} className="px-3 py-2 text-muted-foreground">
                          {row[f.key] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Button onClick={onImport} disabled={pending || !requiredMapped}>
              {pending
                ? "Importing…"
                : `Import ${dataRows.length} ${type}`}
            </Button>
            {!requiredMapped ? (
              <span className="text-sm text-destructive">
                Map the required “{fields.find((f) => f.key === requiredKey)?.label}” column first.
              </span>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* Step 4 — result */}
      {result ? (
        <Card className="p-5">
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-5 w-5" />
            <p className="font-medium">
              Imported {result.imported} {type}
              {result.skipped > 0 ? ` · skipped ${result.skipped} empty row${result.skipped === 1 ? "" : "s"}` : ""}.
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <Button asChild size="sm">
              <Link href={type === "people" ? "/people" : "/companies"}>
                View {type}
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                reset();
                setRaw("");
              }}
            >
              Import more
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
