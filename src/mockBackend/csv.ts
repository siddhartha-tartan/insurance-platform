import { isValidDDMMYYYY } from "./utils";

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      // Handle escaped quotes ("")
      const next = line[i + 1];
      if (inQuotes && next === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseCsv(text: string): ParsedCsv {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const row: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      row[headers[i]] = (cols[i] ?? "").trim();
    }
    return row;
  });
  return { headers, rows };
}

export function toCsv(headers: string[], rows: Record<string, string | number | null | undefined>[]): string {
  const escape = (v: string) => {
    if (v.includes('"')) v = v.replaceAll('"', '""');
    const needsQuotes = v.includes(",") || v.includes("\n") || v.includes("\r") || v.includes('"');
    return needsQuotes ? `"${v}"` : v;
  };
  const headerLine = headers.map((h) => escape(String(h))).join(",");
  const lines = rows.map((r) =>
    headers
      .map((h) => {
        const raw = r[h];
        const s = raw === null || raw === undefined ? "" : String(raw);
        return escape(s);
      })
      .join(","),
  );
  return [headerLine, ...lines].join("\n");
}

export type QuoteCsvValidationResult = {
  valid: boolean;
  errors: string[];
};

const REL_KEYS = {
  employeeId: ["Employee ID", "EmployeeId", "EmployeeID", "Emp ID", "EmpId", "EMPLOYEE_ID", "employee_id", "employeeId"],
  relationship: ["Relationship", "RELATIONSHIP", "relation", "Relation"],
  memberName: ["Member Name", "MemberName", "Name", "MEMBER_NAME", "member_name"],
  dob: ["DOB", "Date of Birth", "DateOfBirth", "DATE_OF_BIRTH", "dob"],
  gender: ["Gender", "GENDER", "gender"],
  sumInsured: ["Sum Insured", "SumInsured", "SI", "SUM_INSURED", "sum_insured"],
  email: ["Email", "EMAIL", "email"],
  mobile: ["Mobile", "Mobile Number", "Phone", "PHONE", "MOBILE", "mobile"],
  joiningDate: ["Joining Date", "JoiningDate", "DOJ", "DATE_OF_JOINING", "joining_date"],
} as const;

function pickField(row: Record<string, string>, keys: readonly string[]): string {
  for (const k of keys) {
    if (k in row) return (row[k] ?? "").trim();
  }
  return "";
}

function normalizeRelationship(raw: string): "Self" | "Spouse" | "Child" | "Parent" | null {
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  if (v === "self") return "Self";
  if (v === "spouse" || v === "wife" || v === "husband") return "Spouse";
  if (v === "child" || v === "son" || v === "daughter") return "Child";
  if (v === "parent" || v === "father" || v === "mother") return "Parent";
  return null;
}

function normalizeGender(raw: string): "Male" | "Female" | "Other" | null {
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  if (v === "m" || v === "male") return "Male";
  if (v === "f" || v === "female") return "Female";
  if (v === "o" || v === "other") return "Other";
  return null;
}

export function validateQuoteEmployeeCsv(
  rows: Record<string, string>[],
  opts: { requireSumInsuredColumn: boolean },
): QuoteCsvValidationResult {
  const errors: string[] = [];
  if (rows.length === 0) return { valid: false, errors: ["CSV has no data rows."] };

  const byEmpId = new Map<string, Array<{ idx: number; rel: string | null; gender: string | null }>>();

  rows.forEach((row, idx) => {
    const employeeId = pickField(row, REL_KEYS.employeeId);
    const relationshipRaw = pickField(row, REL_KEYS.relationship);
    const memberName = pickField(row, REL_KEYS.memberName);
    const dob = pickField(row, REL_KEYS.dob);
    const genderRaw = pickField(row, REL_KEYS.gender);
    const sumInsuredRaw = pickField(row, REL_KEYS.sumInsured);

    if (!employeeId) errors.push(`Row ${idx + 2}: Missing Employee ID.`);
    if (!memberName) errors.push(`Row ${idx + 2}: Missing Member Name.`);

    const rel = normalizeRelationship(relationshipRaw);
    if (!rel) errors.push(`Row ${idx + 2}: Invalid Relationship "${relationshipRaw}".`);

    if (!dob) errors.push(`Row ${idx + 2}: Missing DOB.`);
    else if (!isValidDDMMYYYY(dob)) errors.push(`Row ${idx + 2}: DOB must be in DD-MM-YYYY format.`);

    const gender = normalizeGender(genderRaw);
    if (!gender) errors.push(`Row ${idx + 2}: Invalid Gender "${genderRaw}".`);

    if (opts.requireSumInsuredColumn) {
      if (rel === "Self") {
        if (!sumInsuredRaw) errors.push(`Row ${idx + 2}: Missing Sum Insured for "Self".`);
        else if (!Number.isFinite(Number(sumInsuredRaw))) errors.push(`Row ${idx + 2}: Sum Insured must be a number.`);
      } else if (sumInsuredRaw && !Number.isFinite(Number(sumInsuredRaw))) {
        errors.push(`Row ${idx + 2}: Sum Insured must be a number (or left blank for dependents).`);
      }
    }

    if (employeeId) {
      const list = byEmpId.get(employeeId) ?? [];
      list.push({ idx, rel, gender });
      byEmpId.set(employeeId, list);
    }
  });

  // Group-level validation
  for (const [empId, list] of byEmpId.entries()) {
    if (list.length > 7) errors.push(`Employee ID ${empId}: Maximum 7 rows allowed, found ${list.length}.`);
    const selfRows = list.filter((r) => r.rel === "Self");
    const spouseRows = list.filter((r) => r.rel === "Spouse");
    const parentRows = list.filter((r) => r.rel === "Parent");
    const childRows = list.filter((r) => r.rel === "Child");

    if (selfRows.length !== 1) errors.push(`Employee ID ${empId}: Exactly one "Self" row is required, found ${selfRows.length}.`);
    if (spouseRows.length > 1) errors.push(`Employee ID ${empId}: Only one spouse is allowed, found ${spouseRows.length}.`);
    if (parentRows.length > 2) errors.push(`Employee ID ${empId}: Maximum two parents allowed, found ${parentRows.length}.`);
    if (childRows.length > 3) errors.push(`Employee ID ${empId}: Maximum three children allowed, found ${childRows.length}.`);

    if (parentRows.length === 2) {
      const g1 = parentRows[0].gender ? normalizeGender(parentRows[0].gender) : null;
      const g2 = parentRows[1].gender ? normalizeGender(parentRows[1].gender) : null;
      if (g1 && g2 && g1 === g2) errors.push(`Employee ID ${empId}: Both parents cannot be of the same gender (${g1}).`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export type BulkEmployeeAddRow = {
  employeeId: string;
  email: string;
  mobile: string;
  joiningDate: string; // DD-MM-YYYY or YYYY-MM-DD accepted
  relationship: "Self";
  memberName: string;
  dob: string; // DD-MM-YYYY
  gender: "Male" | "Female" | "Other";
  sumInsured: number;
};

export function validateBulkEmployeeAddCsv(rows: Record<string, string>[]): { valid: boolean; errors: string[]; parsed: BulkEmployeeAddRow[] } {
  const errors: string[] = [];
  const parsed: BulkEmployeeAddRow[] = [];
  if (rows.length === 0) return { valid: false, errors: ["CSV has no data rows."], parsed: [] };

  rows.forEach((row, idx) => {
    const rowErrors: string[] = [];
    const employeeId = pickField(row, REL_KEYS.employeeId);
    const email = pickField(row, REL_KEYS.email);
    const mobile = pickField(row, REL_KEYS.mobile);
    const joiningDate = pickField(row, REL_KEYS.joiningDate);
    const rel = normalizeRelationship(pickField(row, REL_KEYS.relationship));
    const memberName = pickField(row, REL_KEYS.memberName);
    const dob = pickField(row, REL_KEYS.dob);
    const gender = normalizeGender(pickField(row, REL_KEYS.gender));
    const siRaw = pickField(row, REL_KEYS.sumInsured);

    if (!employeeId) rowErrors.push(`Row ${idx + 2}: Missing Employee ID.`);
    if (!email) rowErrors.push(`Row ${idx + 2}: Missing Email.`);
    if (!mobile) rowErrors.push(`Row ${idx + 2}: Missing Mobile.`);
    if (!joiningDate) rowErrors.push(`Row ${idx + 2}: Missing Joining Date.`);
    if (!memberName) rowErrors.push(`Row ${idx + 2}: Missing Member Name.`);
    if (!dob) rowErrors.push(`Row ${idx + 2}: Missing DOB.`);
    else if (!isValidDDMMYYYY(dob)) rowErrors.push(`Row ${idx + 2}: DOB must be in DD-MM-YYYY format.`);
    if (!gender) rowErrors.push(`Row ${idx + 2}: Invalid Gender.`);
    if (!siRaw) rowErrors.push(`Row ${idx + 2}: Missing Sum Insured.`);
    if (rel !== "Self") rowErrors.push(`Row ${idx + 2}: Relationship must be "Self" for bulk employee add.`);

    const si = Number(siRaw);
    if (siRaw && !Number.isFinite(si)) rowErrors.push(`Row ${idx + 2}: Sum Insured must be numeric.`);

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    parsed.push({
      employeeId,
      email,
      mobile,
      joiningDate,
      relationship: "Self",
      memberName,
      dob,
      gender: gender!,
      sumInsured: si,
    });
  });

  return { valid: errors.length === 0, errors, parsed };
}

export type BulkEmployeeRemoveRow = {
  employeeId: string;
  leavingDate: string; // DD-MM-YYYY or YYYY-MM-DD accepted
  reason: string;
};

export function validateBulkEmployeeRemoveCsv(
  rows: Record<string, string>[],
): { valid: boolean; errors: string[]; parsed: BulkEmployeeRemoveRow[] } {
  const errors: string[] = [];
  const parsed: BulkEmployeeRemoveRow[] = [];
  if (rows.length === 0) return { valid: false, errors: ["CSV has no data rows."], parsed: [] };

  const employeeIdKeys = REL_KEYS.employeeId;
  const leavingDateKeys = ["Date of Leaving", "Leaving Date", "DOL", "date_of_leaving", "leaving_date"];
  const reasonKeys = ["Reason", "Exit Reason", "exit_reason", "reason"];

  rows.forEach((row, idx) => {
    const employeeId = pickField(row, employeeIdKeys);
    const leavingDate = pickField(row, leavingDateKeys);
    const reason = pickField(row, reasonKeys);
    if (!employeeId) errors.push(`Row ${idx + 2}: Missing Employee ID.`);
    if (!leavingDate) errors.push(`Row ${idx + 2}: Missing Date of Leaving.`);
    if (!reason) errors.push(`Row ${idx + 2}: Missing Reason.`);
    if (employeeId && leavingDate && reason) parsed.push({ employeeId, leavingDate, reason });
  });

  return { valid: errors.length === 0, errors, parsed };
}

