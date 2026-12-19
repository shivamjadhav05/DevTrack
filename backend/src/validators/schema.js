import mongoose from "mongoose";
import { DATE_ONLY_REGEX, EMAIL_REGEX } from "../models/constants.js";

// Builds a request-body validator from a simple field spec, e.g.
//   { name: { type: "string", required: true, max: 100 },
//     status: { type: "enum", values: [...] } }
//
// mode "create": required fields must be present.
// mode "update": every field is optional, but at least one must be sent.
//
// Only fields in the spec are kept, so clients can never set owner, _id,
// timestamps or anything else that is not listed.
//
// Supported types: string, enum, date ("YYYY-MM-DD"), objectId, email
// (stored lowercase), stringArray (see cleanStringArray).
// Add `nullable: true` to allow null / "" (stored as null).
export function buildValidator(spec, mode = "create") {
  return (body) => {
    const value = {};
    const errors = {};

    if (typeof body !== "object" || Array.isArray(body)) {
      return { value, errors: { body: "Request body must be a JSON object" } };
    }

    for (const [field, rule] of Object.entries(spec)) {
      const label = rule.label || field;
      const raw = body[field];

      if (raw === undefined) {
        if (mode === "create" && rule.required) errors[field] = `${label} is required`;
        continue;
      }

      if (rule.nullable && (raw === null || raw === "")) {
        value[field] = null;
        continue;
      }

      if (rule.type === "stringArray") {
        const result = cleanStringArray(raw, rule, label);
        if (result.error) errors[field] = result.error;
        else value[field] = result.list;
        continue;
      }

      if (typeof raw !== "string") {
        errors[field] = `${label} must be a string`;
        continue;
      }

      let str = rule.type === "string" ? raw.trim() : raw;
      if (rule.type === "email") str = raw.trim().toLowerCase();

      if (rule.required && str.trim() === "") {
        errors[field] = `${label} is required`;
        continue;
      }

      switch (rule.type) {
        case "string":
          if (rule.max && str.length > rule.max) {
            errors[field] = `${label} cannot exceed ${rule.max} characters`;
            continue;
          }
          break;
        case "enum":
          if (!rule.values.includes(str)) {
            errors[field] = `${label} must be one of: ${rule.values.join(", ")}`;
            continue;
          }
          break;
        case "date":
          if (!DATE_ONLY_REGEX.test(str)) {
            errors[field] = `${label} must be a valid date in YYYY-MM-DD format`;
            continue;
          }
          break;
        case "email":
          if (str.length > 254 || !EMAIL_REGEX.test(str)) {
            errors[field] = `${label} must be a valid email address`;
            continue;
          }
          break;
        case "objectId":
          if (!mongoose.isObjectIdOrHexString(str)) {
            errors[field] = `${label} is not a valid id`;
            continue;
          }
          break;
      }

      value[field] = str;
    }

    if (mode === "update" && Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
      errors.body = "No valid fields to update";
    }

    return { value, errors };
  };
}

// stringArray: an array of strings, each trimmed. Blank entries and
// case-insensitive duplicates are dropped. Options: maxItems, maxLength.
function cleanStringArray(raw, rule, label) {
  if (!Array.isArray(raw)) return { error: `${label} must be an array of strings` };

  const list = [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item !== "string") return { error: `${label} must be an array of strings` };
    const text = item.trim();
    if (!text) continue;
    if (rule.maxLength && text.length > rule.maxLength) {
      return { error: `Each ${label.toLowerCase()} entry cannot exceed ${rule.maxLength} characters` };
    }
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(text);
  }

  if (rule.maxItems && list.length > rule.maxItems) {
    return { error: `${label} cannot have more than ${rule.maxItems} entries` };
  }
  return { list };
}

// Reads a single-value string query parameter, ignoring "All" and empty
// values. Arrays (?a=1&a=2) are ignored instead of reaching a query.
export function queryParam(req, name) {
  const v = req.query[name];
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim();
  return trimmed === "" || trimmed === "All" ? undefined : trimmed;
}

// Escapes user text so it can be used safely inside a RegExp search
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
