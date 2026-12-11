// A small JSON Schema validator for the schemas this kit ships (docs/agents/assignment.schema.json). It covers the
// keywords those schemas use and throws on any other, so a schema can never lean on a keyword nothing checks:
// type, enum, const, properties, required, additionalProperties, items, minItems, minLength, pattern, minimum,
// exclusiveMinimum, oneOf, anyOf and local `$ref`s (`#/$defs/<name>`). Annotations ($schema, $id, $comment, title,
// description, $defs) are skipped. No dependency; written in erasable TypeScript only, so Node runs it directly.

type Schema = Record<string, unknown>;

const ANNOTATIONS = new Set(['$schema', '$id', '$comment', 'title', 'description', '$defs', 'examples', 'default']);
const KEYWORDS = new Set([
  'type',
  'enum',
  'const',
  'properties',
  'required',
  'additionalProperties',
  'items',
  'minItems',
  'minLength',
  'pattern',
  'minimum',
  'exclusiveMinimum',
  'oneOf',
  'anyOf',
  '$ref',
]);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function typeOf(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function hasType(value: unknown, type: string): boolean {
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeOf(value) === type;
}

const child = (path: string, key: string) => (path === '' ? key : `${path}.${key}`);
const at = (path: string) => (path === '' ? 'the document' : path);

/** Every way `data` breaks `schema`, one line each (`<path>: <what>`); empty when it conforms. */
export function validateSchema(schema: Schema, data: unknown): string[] {
  const errors: string[] = [];
  const resolve = (ref: string): Schema => {
    const m = /^#\/\$defs\/([^/]+)$/.exec(ref);
    const defs = schema.$defs;
    const target = m && isObj(defs) ? defs[m[1]] : undefined;
    if (!isObj(target)) throw new Error(`schema: cannot resolve $ref "${ref}" (only "#/$defs/<name>")`);
    return target;
  };

  const typeFits = (s: Schema, value: unknown): boolean => {
    const target = typeof s.$ref === 'string' ? resolve(s.$ref) : s;
    if (target.type === undefined) return true;
    const types = Array.isArray(target.type) ? (target.type as string[]) : [target.type as string];
    return types.some((t) => hasType(value, t));
  };

  const check = (s: Schema, value: unknown, path: string, out: string[]): void => {
    for (const key of Object.keys(s)) {
      if (!KEYWORDS.has(key) && !ANNOTATIONS.has(key)) throw new Error(`schema: keyword "${key}" is not supported here`);
    }
    if (typeof s.$ref === 'string') check(resolve(s.$ref), value, path, out);
    if (s.type !== undefined) {
      const types = Array.isArray(s.type) ? (s.type as string[]) : [s.type as string];
      if (!types.some((t) => hasType(value, t))) {
        out.push(`${at(path)}: must be ${types.map((t) => (t === 'array' || t === 'object' || t === 'integer' ? `an ${t}` : `a ${t}`)).join(' or ')} (got ${typeOf(value)})`);
        return;
      }
    }
    if (Array.isArray(s.enum) && !s.enum.includes(value)) {
      out.push(`${at(path)}: must be one of ${s.enum.join(', ')} (got ${JSON.stringify(value)})`);
    }
    if (s.const !== undefined && s.const !== value) out.push(`${at(path)}: must be ${JSON.stringify(s.const)}`);
    if (typeof value === 'string') {
      if (typeof s.minLength === 'number' && value.trim().length < s.minLength) out.push(`${at(path)}: must not be empty`);
      if (typeof s.pattern === 'string' && !new RegExp(s.pattern, 'u').test(value)) {
        out.push(`${at(path)}: must match ${s.pattern} (got ${JSON.stringify(value)})`);
      }
    }
    if (typeof value === 'number') {
      if (typeof s.minimum === 'number' && value < s.minimum) out.push(`${at(path)}: must be at least ${s.minimum}`);
      if (typeof s.exclusiveMinimum === 'number' && value <= s.exclusiveMinimum) {
        out.push(`${at(path)}: must be more than ${s.exclusiveMinimum}`);
      }
    }
    if (Array.isArray(value)) {
      if (typeof s.minItems === 'number' && value.length < s.minItems) out.push(`${at(path)}: must hold at least ${s.minItems}`);
      if (isObj(s.items)) value.forEach((item, i) => check(s.items as Schema, item, `${path}[${i}]`, out));
    }
    if (isObj(value)) {
      const props = isObj(s.properties) ? s.properties : {};
      if (Array.isArray(s.required)) {
        for (const key of s.required as string[]) if (!(key in value)) out.push(`${at(path)}: missing "${key}"`);
      }
      for (const [key, v] of Object.entries(value)) {
        if (isObj(props[key])) check(props[key] as Schema, v, child(path, key), out);
        else if (s.additionalProperties === false) out.push(`${at(path)}: unknown field "${key}"`);
        else if (isObj(s.additionalProperties)) check(s.additionalProperties, v, child(path, key), out);
      }
    }
    for (const key of ['oneOf', 'anyOf'] as const) {
      const branches = s[key];
      if (!Array.isArray(branches)) continue;
      const results = branches.map((b) => {
        const errs: string[] = [];
        check(b as Schema, value, path, errs);
        return errs;
      });
      const passing = results.filter((r) => r.length === 0).length;
      if (key === 'anyOf' ? passing === 0 : passing !== 1) {
        // Report a branch of the value's own type (a list of rows reports its bad row), else the one with fewest errors.
        const typed = results.filter((_, i) => typeFits(branches[i] as Schema, value));
        const pool = typed.length > 0 ? typed : results;
        const best = pool.reduce((a, b) => (b.length < a.length ? b : a));
        out.push(...(passing === 0 ? best : [`${at(path)}: matches more than one of ${key}`]));
      }
    }
  };

  check(schema, data, '', errors);
  return errors;
}
