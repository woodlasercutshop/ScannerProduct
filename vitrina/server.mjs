import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);

// src/server.mjs
import http from "node:http";
import fs3 from "node:fs";
import path from "node:path";
import crypto2 from "node:crypto";
import zlib from "node:zlib";
import { promisify } from "node:util";

// nm/node_modules/postgres/src/index.js
import os from "os";
import fs2 from "fs";

// nm/node_modules/postgres/src/errors.js
var PostgresError = class extends Error {
  constructor(x) {
    super(typeof x === "string" ? x : x && x.message);
    this.name = this.constructor.name;
    x && typeof x === "object" && Object.assign(this, x);
  }
  toJSON() {
    return { ...this, message: this.message };
  }
};
var Errors = {
  connection,
  postgres,
  generic,
  notSupported
};
function connection(code, options, host, port) {
  const address = options.path || host, error2 = Object.assign(
    new Error("write " + code + " " + (options.path || host + ":" + port)),
    { code, errno: code, address },
    options.path ? {} : { port }
  );
  Error.captureStackTrace(error2, connection);
  return error2;
}
function postgres(x) {
  const error2 = new PostgresError(x);
  Error.captureStackTrace(error2, postgres);
  return error2;
}
function generic(code, message) {
  const error2 = Object.assign(new Error(code + ": " + message), { code });
  Error.captureStackTrace(error2, generic);
  return error2;
}
function notSupported(x) {
  const error2 = Object.assign(new Error(x + " (B) is not supported"), { code: "MESSAGE_NOT_SUPPORTED", name: x });
  Error.captureStackTrace(error2, notSupported);
  return error2;
}
function queryError(error2, q, debug) {
  if (!error2 || typeof error2 !== "object")
    error2 = new Error(error2);
  if (!q || "query" in error2)
    return error2;
  const built = q.built;
  Object.defineProperties(error2, {
    query: { value: built ? built.text : q.strings[0], enumerable: !!debug, configurable: true, writable: true },
    parameters: { value: built ? built.values : [], enumerable: !!debug, configurable: true, writable: true },
    args: { value: q.args, enumerable: !!debug, configurable: true, writable: true },
    types: { value: built ? built.oids : [], enumerable: !!debug, configurable: true, writable: true }
  });
  return error2;
}

// nm/node_modules/postgres/src/types.js
var number = (x) => +x;
var bool = (x) => x === "t";
var json = (x) => JSON.parse(x);
var string = (x) => x instanceof Date ? serializeDate(x) : Array.isArray(x) ? serializeArray(x, string) : literal(x) ? JSON.stringify(x) : temporal(x) ? serializeTemporal(x) : "" + x;
var literal = (x) => x !== null && typeof x === "object" && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
var temporals = /* @__PURE__ */ new Map([
  ["Temporal.Instant", [1184, (x) => years(x.toString())]],
  ["Temporal.ZonedDateTime", [1184, (x) => years(x.toPlainDateTime().toString({ calendarName: "never" }) + x.offset)]],
  ["Temporal.PlainDateTime", [1114, (x) => years(x.toString({ calendarName: "never" }))]],
  ["Temporal.PlainDate", [1082, (x) => years(x.toString({ calendarName: "never" }))]],
  ["Temporal.PlainTime", [1083, (x) => x.toString()]],
  ["Temporal.Duration", [1186, (x) => x.sign < 0 ? x.negated().toString().replace(/[\d.]+/g, "-$&") : x.toString()]]
]);
var arrays = {
  16: 1e3,
  17: 1001,
  18: 1002,
  19: 1003,
  20: 1016,
  21: 1005,
  22: 1006,
  23: 1007,
  24: 1008,
  25: 1009,
  26: 1028,
  27: 1010,
  28: 1011,
  29: 1012,
  30: 1013,
  114: 199,
  142: 143,
  600: 1017,
  601: 1018,
  602: 1019,
  603: 1020,
  604: 1027,
  628: 629,
  650: 651,
  700: 1021,
  701: 1022,
  718: 719,
  774: 775,
  790: 791,
  829: 1040,
  869: 1041,
  1033: 1034,
  1042: 1014,
  1043: 1015,
  1082: 1182,
  1083: 1183,
  1114: 1115,
  1184: 1185,
  1186: 1187,
  1266: 1270,
  1560: 1561,
  1562: 1563,
  1700: 1231,
  1790: 2201,
  2202: 2207,
  2203: 2208,
  2204: 2209,
  2205: 2210,
  2206: 2211,
  2249: 2287,
  2275: 1263,
  2950: 2951,
  2970: 2949,
  3220: 3221,
  3614: 3643,
  3615: 3645,
  3734: 3735,
  3769: 3770,
  3802: 3807,
  3904: 3905,
  3906: 3907,
  3908: 3909,
  3910: 3911,
  3912: 3913,
  3926: 3927,
  4072: 4073,
  4089: 4090,
  4096: 4097,
  5038: 5039,
  5069: 271
};
var types = {
  string: { to: 25, from: null, serialize: string },
  number: { to: 0, from: [21, 23, 26, 700, 701], serialize: string, parse: number },
  json: { to: 114, from: [114, 3802], serialize: (x) => JSON.stringify(x), parse: json },
  boolean: { to: 16, from: [16], serialize: (x) => x === true ? "t" : "f", parse: bool },
  date: { to: 1184, from: [1082, 1114, 1184], serialize: serializeDate, parse: null },
  bytea: { to: 17, from: [17], serialize: (x) => "\\x" + Buffer.from(x).toString("hex"), parse: parseBytea }
};
function parseBytea(x) {
  if (x.startsWith("\\x"))
    return Buffer.from(x.slice(2), "hex");
  return Buffer.from(x.replace(
    /\\(?:\\|[0-3][0-7]{2})/g,
    (escape) => escape.length === 2 ? "\\" : String.fromCharCode(parseInt(escape.slice(1), 8))
  ), "latin1");
}
var dates = { 1082: parseDate, 1114: parseTimestamp, 1184: parseTimestamptz };
var elementsOf = { 1e3: 16, 1005: 21, 1007: 23, 1016: 20 };
var readers = {
  16: binaryArray((x, i) => x[i] === 1),
  21: binaryArray((x, i) => (x[i] << 24 | x[i + 1] << 16) >> 16),
  23: binaryArray((x, i) => x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]),
  20: binaryArray((x, i) => x.readBigInt64BE(i).toString())
};
function bytes(x, i, end) {
  return Buffer.from(x.subarray(i, end));
}
function binaryArray(read3) {
  return function(x, i) {
    const dims = int32(x, i);
    if (dims === 0)
      return [];
    const sizes = new Array(dims);
    for (let d2 = 0; d2 < dims; d2++)
      sizes[d2] = int32(x, i + 12 + d2 * 8);
    let at = i + 12 + dims * 8;
    return level(0);
    function level(d2) {
      const n = sizes[d2], xs = new Array(n);
      if (d2 < dims - 1) {
        for (let k = 0; k < n; k++)
          xs[k] = level(d2 + 1);
        return xs;
      }
      for (let k = 0; k < n; k++) {
        const length = int32(x, at);
        at += 4;
        if (length === -1) {
          xs[k] = null;
        } else {
          xs[k] = read3(x, at);
          at += length;
        }
      }
      return xs;
    }
  };
}
function int32(x, i) {
  return x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3];
}
function integer(x, i, end) {
  const negative = x[i] === 45;
  let n = 0;
  for (negative && i++; i < end; i++)
    n = n * 10 + x[i] - 48;
  return negative ? -n : n;
}
function boolean(x, i) {
  return x[i] === 116;
}
var latin1 = typeof Buffer.prototype.latin1Slice === "function" ? (x, start2, end) => x.latin1Slice(start2, end) : (x, start2, end) => x.toString("latin1", start2, end);
function digits(x, i, n) {
  let v = 0;
  for (const end = i + n; i < end; i++) {
    const d2 = x[i] - 48;
    if (d2 < 0 || d2 > 9)
      return -1;
    v = v * 10 + d2;
  }
  return v;
}
function clock(x, i, end, zoned) {
  const year = digits(x, i, 4);
  if (year < 1e3 || x[i + 4] !== 45 || x[i + 7] !== 45)
    return NaN;
  const month = digits(x, i + 5, 2), day2 = digits(x, i + 8, 2);
  if (end - i === 10)
    return zoned || month < 1 || day2 < 1 ? NaN : Date.UTC(year, month - 1, day2);
  if (x[i + 10] !== 32 || x[i + 13] !== 58 || x[i + 16] !== 58)
    return NaN;
  const hour = digits(x, i + 11, 2), minute = digits(x, i + 14, 2), second = digits(x, i + 17, 2);
  let at = i + 19, ms = 0;
  if (x[at] === 46) {
    let scale = 100;
    for (at++; at < end && x[at] >= 48 && x[at] <= 57; at++) {
      ms += (x[at] - 48) * scale;
      scale = scale / 10 | 0;
    }
  }
  let offset = 0;
  if (zoned) {
    const sign = x[at];
    if (sign !== 43 && sign !== 45 || end - at !== 3 && (end - at !== 6 || x[at + 3] !== 58))
      return NaN;
    const h = digits(x, at + 1, 2), m = end - at === 6 ? digits(x, at + 4, 2) : 0;
    if (h < 0 || m < 0)
      return NaN;
    offset = h * 60 + m;
    sign === 45 && (offset = -offset);
    at = end;
  }
  if (at !== end || month < 1 || day2 < 1 || hour < 0 || minute < 0 || second < 0)
    return NaN;
  return Date.UTC(year, month - 1, day2, hour, minute, second, ms) - offset * 6e4;
}
function timestamptz(x, i, end) {
  const t = clock(x, i, end, true);
  return Number.isNaN(t) ? parseTimestamptz(latin1(x, i, end)) : new Date(t);
}
function utcStamp(x, i, end) {
  const t = clock(x, i, end, false);
  return Number.isNaN(t) ? parseDate(latin1(x, i, end)) : new Date(t);
}
var shaped = (is, serialize) => (x) => is(x) ? serialize(x) : string(x);
var shapedTypes = {
  ...types,
  boolean: { ...types.boolean, serialize: shaped((x) => typeof x === "boolean", types.boolean.serialize) },
  date: { ...types.date, serialize: shaped((x) => x instanceof Date || typeof x === "number", types.date.serialize) },
  bytea: { ...types.bytea, serialize: shaped((x) => x instanceof Uint8Array, types.bytea.serialize) }
};
function Types(options = {}) {
  const parsers = {}, serializers = {}, elements = {}, decoders = {}, undefinedValue = options.transform && options.transform.undefined;
  Object.entries(arrays).forEach(([oid, array]) => elements[array] = [+oid, +oid === 603 ? ";" : ","]);
  register(options.infer === false ? shapedTypes : types);
  Object.assign(parsers, dates);
  options.infer === false && (parsers[1114] = parseDate);
  const custom = Object.values(options.types || {}), named = custom.filter((x) => [x.to].concat(x.from || []).some((y) => typeof y === "string")), oids = {}, own3 = /* @__PURE__ */ new Set();
  register(custom.filter((x) => !named.includes(x)));
  custom.forEach((x) => [x.to].concat(x.from || []).forEach((oid) => own3.add(oid)));
  const keys = options.transform && options.transform.json && options.transform.column.to;
  keys && [114, 3802].forEach((oid) => own3.has(oid) || (serializers[oid] = renamed(serializers[oid], keys)));
  const bases = {};
  return {
    parser,
    decoder,
    known,
    unknown: unknown2,
    binary,
    serializer,
    load,
    infer,
    resolve,
    named: named.length > 0,
    plain: !custom.some((x) => x.serialize),
    parsers,
    serializers
  };
  function binary(oid) {
    if (own3.has(oid))
      return null;
    if (oid === 17)
      return parsers[17] === types.bytea.parse ? bytes : null;
    const element = elementsOf[oid];
    return element !== void 0 && !own3.has(element) && (element !== 20 || !(20 in parsers)) ? readers[element] : null;
  }
  function unknown2(oids2) {
    for (let i = 0; i < oids2.length; i++) {
      const oid = oids2[i];
      if (oid >= 16384 && !(oid in parsers) && !(oid in serializers) && !(oid in elements) && !(oid in bases))
        return true;
    }
    return false;
  }
  function known(oid) {
    return oid in serializers || oid in elements;
  }
  function resolve(type) {
    return typeof type === "string" ? oids[type] || 0 : type;
  }
  function decoder(oid, parse3) {
    return parse3 === number && (oid === 21 || oid === 23 || oid === 26) ? integer : parse3 === bool && oid === 16 ? boolean : parse3 === parseTimestamptz && oid === 1184 ? timestamptz : parse3 === parseDate && (oid === 1114 || oid === 1082) ? utcStamp : oid in decoders && decoders[oid].parse === parse3 ? decoders[oid].decode : null;
  }
  function register(xs) {
    Object.values(xs).forEach((x) => {
      const from = [].concat(x.from || []);
      x.parse && from.forEach((oid) => parsers[oid] = x.parse);
      x.parse && x.decode && from.forEach((oid) => decoders[oid] = x);
      if (x.serialize) {
        serializers[x.to] = x.serialize;
        from.forEach((oid) => serializers[oid] = x.serialize);
      }
    });
  }
  function parser(oid) {
    if (oid in parsers)
      return parsers[oid];
    if (oid in bases)
      return parsers[oid] = parser(bases[oid]);
    if (oid in elements) {
      const [element, delimiter] = elements[oid], parse3 = parser(element);
      return parsers[oid] = (x) => parseArray(x, parse3 === identity ? null : parse3, delimiter);
    }
    return identity;
  }
  function serializer(oid) {
    if (oid in serializers)
      return serializers[oid];
    if (oid in bases)
      return serializers[oid] = serializer(bases[oid]);
    if (oid in elements) {
      const [element, delimiter] = elements[oid], serialize = serializer(element);
      return serializers[oid] = (xs) => Array.isArray(xs) ? serializeArray(xs, serialize, delimiter, undefinedValue) : serialize(xs);
    }
    return string;
  }
  function load(run2) {
    return Promise.all([fetched(run2), named.length && names(run2)]);
  }
  async function names(run2) {
    const wanted = [...new Set(named.flatMap((x) => [x.to].concat(x.from || [])).filter((x) => typeof x === "string"))], list = wanted.map((x) => "'" + x.split(".").pop().replace(/'/g, "''") + "'").join(","), rows = await run2(
      "select t.oid::int, t.typarray::int as array, t.typdelim as delimiter, t.typname as name, n.nspname as schema, pg_catalog.pg_type_is_visible(t.oid) as visible from pg_catalog.pg_type t join pg_catalog.pg_namespace n on n.oid = t.typnamespace where t.typname in (" + list + ")"
    ), missing = [];
    wanted.forEach((x) => {
      const [schema, name] = x.includes(".") ? x.split(".") : [null, x], row = rows.find((r) => r.name === name && (schema ? r.schema === schema : r.visible));
      row ? (oids[x] = row.oid, row.array && !(row.array in elements) && (elements[row.array] = [row.oid, row.delimiter])) : missing.push(x);
    });
    if (missing.length) {
      throw Errors.generic("TYPE_NOT_FOUND", missing.length > 1 ? "The types " + missing.join(", ") + " do not exist" : "The type " + missing[0] + " does not exist");
    }
    register(named.map((x) => ({ ...x, to: resolve(x.to), from: [].concat(x.from || []).map(resolve) })));
    named.forEach((x) => [x.to].concat(x.from || []).forEach((y) => own3.add(resolve(y))));
  }
  function fetched(run2) {
    return run2(
      "select oid::int, typelem::int as element, typdelim as delimiter, typbasetype::int as base, typtype as kind from pg_catalog.pg_type where typtype = 'd' or (typcategory = 'A' and oid >= 16384)"
    ).then((rows) => rows.forEach(({ oid, element, delimiter, base, kind: kind2 }) => {
      if (oid in parsers || oid in serializers)
        return;
      kind2 === "d" ? bases[oid] = base : element && !(oid in elements) && (elements[oid] = [element, delimiter]);
    }));
  }
}
var identity = (x) => x;
identity.identity = true;
var Parameter = class {
  constructor(value2, type) {
    this.value = value2;
    this.type = type;
  }
};
function infer(x) {
  return x instanceof Parameter ? x.type : x instanceof Date ? 1184 : x instanceof Uint8Array ? 17 : temporal(x) ? temporals.get(x[Symbol.toStringTag])[0] : x === true || x === false ? 16 : typeof x === "bigint" ? 20 : Array.isArray(x) ? arrays[infer(x[0])] || 0 : 0;
}
function parseArray(x, parse3, delimiter = ",") {
  let i = x[0] === "[" ? x.indexOf("=") + 1 : 0, slash = 0;
  return level();
  function level() {
    const xs = [];
    i++;
    while (i < x.length && x[i] !== "}") {
      if (x[i] === "{") {
        xs.push(level());
      } else if (x[i] === '"') {
        let start2 = ++i, s = "", quote = x.indexOf('"', start2);
        if (slash !== -1 && slash < start2)
          slash = x.indexOf("\\", start2);
        while (slash !== -1 && slash < quote) {
          s += x.slice(start2, slash);
          start2 = slash + 1;
          if (quote === start2)
            quote = x.indexOf('"', start2 + 1);
          slash = x.indexOf("\\", start2 + 1);
        }
        if (quote === -1)
          break;
        s = s ? s + x.slice(start2, quote) : x.slice(start2, quote);
        i = quote + 1;
        xs.push(parse3 ? parse3(s) : s);
      } else {
        const start2 = i;
        while (x[i] !== delimiter && x[i] !== "}" && i < x.length)
          i++;
        const s = x.slice(start2, i);
        xs.push(s === "NULL" ? null : parse3 ? parse3(s) : s);
      }
      x[i] === delimiter && i++;
    }
    i++;
    return xs;
  }
}
function escapeArrayElement(s) {
  if (s.indexOf("\\") === -1 && s.indexOf('"') === -1)
    return '"' + s + '"';
  return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}
function serializeArray(xs, serialize = string, delimiter = ",", undefinedValue) {
  const items = new Array(xs.length);
  for (let i = 0; i < items.length; i++) {
    let x = xs[i];
    const typed = x instanceof Parameter;
    typed && (x = x.value);
    x === void 0 && (x = undefinedValue);
    if (x === void 0)
      throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
    items[i] = Array.isArray(x) && !typed ? serializeArray(x, serialize, delimiter, undefinedValue) : x === null ? "NULL" : escapeArrayElement("" + serialize(x));
  }
  return "{" + items.join(delimiter) + "}";
}
function serializeDate(x) {
  if (x === Infinity || x === -Infinity)
    return x === Infinity ? "infinity" : "-infinity";
  if (temporal(x))
    return serializeTemporal(x);
  const date = x instanceof Date ? x : new Date(x), iso2 = date.toISOString(), year = date.getUTCFullYear();
  return year > 0 && year < 1e4 ? iso2 : String(year > 0 ? year : 1 - year).padStart(4, "0") + iso2.slice(-20) + (year > 0 ? "" : " BC");
}
function temporal(x) {
  return x !== null && typeof x === "object" && temporals.has(x[Symbol.toStringTag]);
}
function serializeTemporal(x) {
  return temporals.get(x[Symbol.toStringTag])[1](x);
}
function years(iso2) {
  const end = iso2.indexOf("-", 1), year = +iso2.slice(0, end);
  return year > 0 && year < 1e4 ? iso2 : String(year > 0 ? year : 1 - year).padStart(4, "0") + iso2.slice(end) + (year > 0 ? "" : " BC");
}
var timestamp = /^(\d{4,})-(\d\d)-(\d\d)(?: (\d\d):(\d\d):(\d\d)(?:\.(\d+))?)?(?:([+-])(\d\d)(?::(\d\d))?(?::(\d\d))?)?( BC)?$/;
function parts(x) {
  const m = x.match(timestamp);
  if (!m)
    return null;
  const year = m[12] ? 1 - m[1] : +m[1], ms = m[7] ? +(m[7] + "00").slice(0, 3) : 0, offset = m[8] ? (m[8] === "-" ? -1 : 1) * ((m[9] * 60 + +(m[10] || 0)) * 60 + +(m[11] || 0)) * 1e3 : 0;
  return { year, month: m[2] - 1, day: +m[3], hour: +(m[4] || 0), minute: +(m[5] || 0), second: +(m[6] || 0), ms, offset };
}
function infinite(x) {
  return x === "infinity" ? Infinity : x === "-infinity" ? -Infinity : null;
}
function utc(x) {
  const date = new Date(Date.UTC(2e3, x.month, x.day, x.hour, x.minute, x.second, x.ms));
  date.setUTCFullYear(x.year);
  return date;
}
function plain(x) {
  const n = x.length;
  return x.charCodeAt(0) !== 48 && x.charCodeAt(n - 1) !== 67 && !(x.charCodeAt(n - 3) === 58 && x.charCodeAt(n - 6) === 58) && x.charCodeAt(0) !== 45 && x.charCodeAt(0) !== 105;
}
function parseTimestamptz(x) {
  if (plain(x))
    return new Date(x);
  const p3 = infinite(x) || parts(x);
  if (!p3)
    return new Date(x);
  if (typeof p3 === "number")
    return p3;
  const date = utc(p3);
  date.setTime(date.getTime() - p3.offset);
  return date;
}
function parseDate(x) {
  const p3 = infinite(x) || parts(x);
  return !p3 ? new Date(x) : typeof p3 === "number" ? p3 : utc(p3);
}
function parseTimestamp(x) {
  const p3 = infinite(x) || parts(x);
  if (!p3 || typeof p3 === "number")
    return p3 || new Date(x);
  if (p3.year >= 100)
    return new Date(p3.year, p3.month, p3.day, p3.hour, p3.minute, p3.second, p3.ms);
  const date = new Date(2e3, 0, 1);
  date.setFullYear(p3.year, p3.month, p3.day);
  date.setHours(p3.hour, p3.minute, p3.second, p3.ms);
  return date;
}
var toCamel = (x) => {
  let idx = x.indexOf("_", 1);
  if (idx === -1)
    return x;
  let str3 = "", start2 = 0;
  while (idx !== -1 && idx < x.length - 1) {
    str3 += x.slice(start2, idx) + x[idx + 1].toUpperCase();
    start2 = idx + 2;
    idx = x.indexOf("_", start2);
  }
  return str3 + x.slice(start2);
};
var toPascal = (x) => {
  if (!x)
    return "";
  const first = x[0].toUpperCase();
  let idx = x.indexOf("_", 1);
  if (idx === -1)
    return first + x.slice(1);
  let str3 = first, start2 = 1;
  while (idx !== -1 && idx < x.length - 1) {
    str3 += x.slice(start2, idx) + x[idx + 1].toUpperCase();
    start2 = idx + 2;
    idx = x.indexOf("_", start2);
  }
  return str3 + x.slice(start2);
};
var toKebab = (x) => x.replace(/_/g, "-");
var fromCamel = (x) => x.replace(/([A-Z])/g, "_$1").toLowerCase();
var fromPascal = (x) => (x.slice(0, 1) + x.slice(1).replace(/([A-Z])/g, "_$1")).toLowerCase();
var fromKebab = (x) => x.replace(/-/g, "_");
function renamed(serialize, fn) {
  return (x) => serialize(rename(x, fn));
}
function rename(x, fn) {
  if (Array.isArray(x))
    return x.map((x2) => rename(x2, fn));
  if (x === null || typeof x !== "object" || Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null)
    return x;
  const out = {};
  for (const k in x)
    Object.hasOwn(x, k) && Object.defineProperty(out, fn(k), { value: rename(x[k], fn), enumerable: true, writable: true, configurable: true });
  return out;
}
function createJsonTransform(fn) {
  jsonTransform.keys = true;
  return jsonTransform;
  function jsonTransform(x, column2) {
    if (typeof x !== "object" || x === null || column2.type !== 114 && column2.type !== 3802)
      return x;
    if (Array.isArray(x))
      return x.map((v) => jsonTransform(v, column2));
    const out = {};
    for (const k in x) {
      if (Object.hasOwn(x, k)) {
        const key2 = fn(k), val = jsonTransform(x[k], column2);
        key2 === "__proto__" ? Object.defineProperty(out, key2, { value: val, enumerable: true, writable: true, configurable: true }) : out[key2] = val;
      }
    }
    return out;
  }
}
toCamel.column = { from: toCamel };
toCamel.value = { from: createJsonTransform(toCamel) };
fromCamel.column = { to: fromCamel };
var camel = { ...toCamel };
camel.column.to = fromCamel;
toPascal.column = { from: toPascal };
toPascal.value = { from: createJsonTransform(toPascal) };
fromPascal.column = { to: fromPascal };
var pascal = { ...toPascal };
pascal.column.to = fromPascal;
toKebab.column = { from: toKebab };
toKebab.value = { from: createJsonTransform(toKebab) };
fromKebab.column = { to: fromKebab };
var kebab = { ...toKebab };
kebab.column.to = fromKebab;

// nm/node_modules/postgres/src/build.js
var isQuery = /* @__PURE__ */ Symbol("query");
var NotTagged = class {
  then() {
    notTagged();
  }
  catch() {
    notTagged();
  }
  finally() {
    notTagged();
  }
};
var Identifier = class extends NotTagged {
  constructor(value2) {
    super();
    this.value = value2;
  }
};
var Join = class {
  constructor(separator, items) {
    this.separator = separator;
    this.items = items;
  }
};
var joinStrings = Object.assign(["", ""], { raw: ["", ""] });
var Builder = class extends NotTagged {
  constructor(first, rest) {
    super();
    this.first = first;
    this.rest = rest;
  }
};
function build(query2, options) {
  const values2 = [], oids = [], o = { transform: options.transform, infer: options.infer !== false, resolve: options.resolve, values: values2, oids, dynamic: !query2.tagged };
  const text3 = query2.tagged ? stringify(query2, o) : (query2.args.forEach((x) => value(x, o)), "" + query2.strings[0]);
  if (values2.length >= 65534)
    throw Errors.generic("MAX_PARAMETERS_EXCEEDED", "Max number of parameters (65534) exceeded");
  return { strings: query2.strings, dynamic: o.dynamic, text: text3, values: values2, oids };
}
function stringify(q, o) {
  let string2 = q.strings[0];
  for (let i = 1; i < q.strings.length; i++)
    string2 += part(string2, q.args[i - 1], o, q.strings[i]) + q.strings[i];
  return string2;
}
function part(before, x, o, after2 = "") {
  if (x instanceof Builder || x instanceof Identifier || isFragment(x) || Array.isArray(x) && isFragment(x[0]))
    o.dynamic = true;
  return isFragment(x) && x.strings === joinStrings ? joined(x.args[0], o, before, after2) : x instanceof Join ? joined(x, o, "", "") : x instanceof Builder ? helper(before, x, o) : isFragment(x) ? fragment(x, o) : x instanceof Identifier ? x.value : Array.isArray(x) && isFragment(x[0]) ? x.reduce((acc, x2) => acc + " " + fragment(x2, o), "") : value(x, o);
}
function joined(join, o, before, after2) {
  let text3 = "";
  join.items.forEach((item, i) => {
    i > 0 && (text3 = spaced(text3, fragment(join.separator, o)));
    text3 = spaced(text3, part("", item, o));
  });
  before && text3 && !/\s$/.test(before) && !/^\s/.test(text3) && (text3 = " " + text3);
  after2 && text3 && !/^\s/.test(after2) && !/\s$/.test(text3) && (text3 = text3 + " ");
  return text3;
}
function spaced(a, b) {
  return a && b && !/\s$/.test(a) && !/^\s/.test(b) ? a + " " + b : a + b;
}
function isFragment(x) {
  return !!x && x[isQuery] === true;
}
function fragment(q, o) {
  return q.tagged ? stringify(q, o) : q.strings[0];
}
function value(x, o) {
  let v = x instanceof Parameter ? x.value : x;
  if (v === void 0) {
    v = o.transform.undefined;
    if (v === void 0)
      throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
    x instanceof Parameter || (x = v);
  }
  o.values.push(v);
  o.oids.push(x instanceof Parameter ? o.resolve(x.type) : o.infer ? infer(x) : 0);
  return "$" + o.values.length;
}
var builders = {
  values,
  in: (...xs) => {
    const x = values(...xs);
    return x === "()" ? "(null)" : x;
  },
  select,
  update,
  insert,
  call
};
function call(first, rest, o) {
  if (first === null || typeof first !== "object" || Array.isArray(first) || isFragment(first))
    return select(first, rest, o);
  return columns(first, rest).map(
    (x) => escapeIdentifier(column(x, o)) + " => " + part("values", first[x], o)
  ).join(",");
}
var clauses = Object.assign(/* @__PURE__ */ Object.create(null), { in: "in", values: "values", select: "select", returning: "select", set: "update", distinct: "select" });
var stops = /* @__PURE__ */ new Set([
  "from",
  "where",
  "on",
  "to",
  "join",
  "group",
  "order",
  "by",
  "having",
  "limit",
  "offset",
  "union",
  "intersect",
  "except",
  "using",
  "with",
  "table",
  "grant",
  "revoke",
  "delete",
  "update",
  "conflict",
  "do",
  "nothing",
  "window",
  "over",
  "partition",
  "filter",
  "lateral",
  "cross",
  "inner",
  "left",
  "right",
  "full",
  "outer",
  "natural",
  "into"
]);
var operators = /* @__PURE__ */ new Set([
  "and",
  "or",
  "not",
  "is",
  "like",
  "ilike",
  "between",
  "case",
  "when",
  "then",
  "else",
  "exists",
  "in"
]);
var calls = /* @__PURE__ */ new Set(["left", "right", "filter", "over"]);
var compounds = Object.assign(/* @__PURE__ */ Object.create(null), { from: ["distinct"], to: ["similar"], group: ["within"], distinct: ["is", "not"] });
function helper(before, x, o) {
  const kind2 = context(before);
  return kind2 ? builders[kind2](x.first, x.rest, o) : identifiers(typeof x.first === "string" ? [x.first].concat(x.rest) : x.first, o);
}
function context(sql2) {
  const words = [];
  let i = sql2.length - 1, depth = 0, bare = true, ends = 0, expectInsert = false, cuts, cut, spans2;
  const dashes = [];
  for (let j = sql2.indexOf("--"); j > -1; j = sql2.indexOf("--", j + 2))
    dashes.push(j);
  let dash = dashes.length - 1, eol = dash > -1 ? sql2.indexOf("\n", dashes[dash]) : -1;
  while (i >= 0) {
    const c2 = sql2[i];
    if ((c2 === "'" || c2 === "$") && (spans2 || (spans2 = quoted(sql2))).has(i)) {
      bare = false;
      i = spans2.get(i) - 1;
    } else if (c2 === ")") {
      depth++;
      bare = false;
      i--;
    } else if (c2 === "(") {
      if (depth === 0) {
        const word2 = previous(sql2, i - 1);
        if (words.length === 0)
          return word2 === "in" || word2 === "values" ? word2 : word2 && !clauses[word2] && !stops.has(word2) && !operators.has(word2) ? "call" : "select";
        return "select";
      }
      depth--;
      i--;
    } else if (c2 === "'" || c2 === '"') {
      const end = i;
      bare = false;
      i--;
      while (i >= 0 && !(sql2[i] === c2 && sql2[i - 1] !== c2))
        sql2[i] === c2 ? i -= 2 : i--;
      i--;
      if (sql2[i] === ".")
        i--;
      else if (depth === 0 && c2 === '"' && sql2[end + 1] === "." && words.length)
        words[words.length - 1] = sql2.slice(i + 1, end + 1) + words[words.length - 1];
      else if (depth === 0 && c2 === '"')
        words.push(sql2.slice(i + 1, end + 1));
    } else if (isWord(c2)) {
      const end = i + 1;
      while (i >= 0 && (isWord(sql2[i]) || sql2[i] === "."))
        i--;
      const word2 = depth === 0 && sql2.slice(i + 1, end).toLowerCase();
      if (word2 && expectInsert)
        return word2 === "insert" ? "insert" : null;
      if (word2 && clauses[word2] && (word2 !== "in" || bare) && !compound(word2, sql2, i, end))
        return clauses[word2];
      if (word2 === "into") {
        if (words.length !== 1 && (words.length !== 3 || words[1] !== "as"))
          return null;
        expectInsert = true;
      }
      if (word2 === "insert" && !words.length)
        return "insert";
      if (word2 && bare && operators.has(word2))
        return null;
      if (word2 === "end")
        ends++;
      else if (word2 === "case" && !ends--)
        return null;
      if (word2 && !expectInsert && stops.has(word2) && !(calls.has(word2) && following(sql2, end) === "(") && !compound(word2, sql2, i, end))
        return null;
      word2 && words.push(word2);
      bare = false;
    } else if (c2 === "/" && sql2[i - 1] === "*") {
      i -= 2;
      for (let n = 1; i > 0 && n; )
        sql2[i] === "/" && sql2[i - 1] === "*" ? (n++, i -= 2) : sql2[i] === "*" && sql2[i - 1] === "/" ? (n--, i -= 2) : i--;
    } else if (c2 === "\n" && dash > -1) {
      if (dashes[dash] > i) {
        while (dashes[dash] > i)
          dash--;
        eol = dash > -1 ? sql2.indexOf("\n", dashes[dash]) : -1;
      }
      if (eol === i) {
        const start2 = sql2.lastIndexOf("\n", i - 1) + 1;
        if (cuts || /['"]|\*\//.test(sql2.slice(start2, i))) {
          cuts || (cuts = comments(sql2, i), cut = cuts.length - 1);
          while (cuts[cut] >= i)
            cut--;
          cuts[cut] >= start2 && (i = cuts[cut]);
        } else {
          i = sql2.indexOf("--", start2);
        }
      }
      i--;
    } else {
      /\s/.test(c2) || (bare = false);
      i--;
    }
  }
  return null;
}
function following(sql2, i) {
  while (i < sql2.length && /\s/.test(sql2[i]))
    i++;
  return sql2[i];
}
function quoted(sql2) {
  const xs = /* @__PURE__ */ new Map();
  if (/[eE]'|\$\D/.test(sql2))
    comments(sql2, sql2.length, xs);
  return xs;
}
var dollar = /\$(?:[A-Za-z_\x80-\uffff][\w\x80-\uffff]*)?\$/y;
function comments(sql2, end, spans2) {
  const xs = [];
  for (let i = 0, c2, n, s, m; i < end; i++) {
    c2 = sql2.charCodeAt(i);
    if (c2 === 45 && sql2.charCodeAt(i + 1) === 45) {
      xs.push(i);
      i = sql2.indexOf("\n", i);
      i < 0 && (i = end);
    } else if (c2 === 39 && (sql2[i - 1] === "e" || sql2[i - 1] === "E") && !isWord(sql2[i - 2] || " ")) {
      for (s = i++; i < end && (sql2[i] !== "'" || sql2[i + 1] === "'"); i++)
        (sql2[i] === "\\" || sql2[i] === "'") && i++;
      spans2 && spans2.set(i, s - 1);
    } else if (c2 === 36 && !isWord(sql2[i - 1] || " ") && (dollar.lastIndex = i, m = dollar.exec(sql2))) {
      s = i;
      i = sql2.indexOf(m[0], i + m[0].length);
      i < 0 ? i = end : (i += m[0].length - 1, spans2 && spans2.set(i, s));
    } else if (c2 === 39 || c2 === 34) {
      i = sql2.indexOf(sql2[i], i + 1);
      i < 0 && (i = end);
    } else if (c2 === 47 && sql2.charCodeAt(i + 1) === 42) {
      for (n = 1, i += 2; n && i < end; i++)
        sql2.startsWith("/*", i) ? (n++, i++) : sql2.startsWith("*/", i) && (n--, i++);
      i--;
    }
  }
  return xs;
}
function isWord(x) {
  return x >= "a" ? x <= "z" || x >= "" : x >= "A" ? x <= "Z" || x === "_" : x >= "0" ? x <= "9" : x === "$";
}
function compound(word2, sql2, i, end) {
  const x = compounds[word2];
  return x && x.includes(previous(sql2, i)) || word2 === "with" && /^\s+time\s+zone\b/i.test(sql2.slice(end));
}
function previous(sql2, i) {
  while (i >= 0 && /\s/.test(sql2[i]))
    i--;
  if (sql2[i] === '"')
    return '"';
  const end = i + 1;
  while (i >= 0 && (isWord(sql2[i]) || sql2[i] === "."))
    i--;
  return sql2.slice(i + 1, end).toLowerCase();
}
function valuesBuilder(first, columns2, o) {
  return first.map(
    (row) => "(" + columns2.map((x) => part("values", row[x], o)).join(",") + ")"
  ).join(",");
}
function isRow(x) {
  return x !== null && typeof x === "object" && !isFragment(x) && !(x instanceof Date || x instanceof Uint8Array || x instanceof Parameter || temporal(x));
}
function values(first, rest, o) {
  const rows = Array.isArray(first) && first.length > 0 && isRow(first[0]), picked = columns(rows ? first[0] : first, rest);
  return valuesBuilder(rows ? first : [first], picked, o);
}
function update(first, rest, o) {
  const picked = columns(first, rest);
  picked.length || empty("update");
  return picked.map(
    (x) => escapeIdentifier(column(x, o)) + "=" + part("values", first[x], o)
  );
}
function insert(first, rest, o) {
  if (Array.isArray(first) && !first.length && !rest.length)
    empty("insert");
  if (Array.isArray(first) && first.every((x) => typeof x === "string"))
    return "(" + escapeIdentifiers(first.concat(rest.flat()), o) + ")";
  const picked = columns(Array.isArray(first) ? first[0] || {} : first, rest);
  picked.length || empty("insert");
  return "(" + escapeIdentifiers(picked, o) + ")values" + valuesBuilder(Array.isArray(first) ? first : [first], picked, o);
}
function columns(first, rest) {
  return rest.length ? rest.flat() : Object.keys(first);
}
function empty(x) {
  throw Errors.generic("NO_COLUMNS", "The " + x + " helper got no columns");
}
function identifiers(first, o) {
  return Array.isArray(first) ? first.map((x) => member(x, o)).join(",") : member(first, o);
}
function member(x, o) {
  return isFragment(x) ? fragment(x, o) : x instanceof Identifier ? x.value : escapeIdentifier(column(x, o));
}
function select(first, rest, o) {
  typeof first === "string" && (first = [first].concat(rest));
  if (Array.isArray(first))
    return identifiers(first, o);
  return columns(first, rest).map((x) => {
    const v = first[x];
    return (isFragment(v) ? fragment(v, o) : v instanceof Identifier ? v.value : value(v, o)) + " as " + escapeIdentifier(column(x, o));
  }).join(",");
}
function column(x, o) {
  return o.transform.column.to ? o.transform.column.to(x) : x;
}
function escapeIdentifiers(xs, o) {
  return xs.map((x) => escapeIdentifier(column(x, o))).join(",");
}
function escapeIdentifier(x) {
  return '"' + x.replace(/"/g, '""').replace(/\./g, '"."') + '"';
}
function notTagged() {
  throw Errors.generic("NOT_TAGGED_CALL", "Query not called as a tagged template literal");
}

// nm/node_modules/postgres/src/query.js
import util from "util";

// nm/node_modules/postgres/src/diagnostics.js
import dc from "diagnostics_channel";
var channels = {
  query: tracing("postgres:query"),
  connect: tracing("postgres:connect"),
  transaction: tracing("postgres:transaction"),
  pool: plain2("postgres:pool"),
  notice: plain2("postgres:notice")
};
var done = /* @__PURE__ */ Symbol("done");
var now = () => performance.now();
var userName = (options) => typeof options.user === "function" ? null : options.user;
function active(t) {
  return !!t && (t.hasSubscribers !== void 0 ? t.hasSubscribers : t.start.hasSubscribers || t.end.hasSubscribers || t.asyncStart.hasSubscribers || t.asyncEnd.hasSubscribers || t.error.hasSubscribers);
}
function listened(channel) {
  return !!channel && channel.hasSubscribers;
}
function start(t, context4, fn) {
  return typeof t.start.runStores === "function" ? t.start.runStores(context4, run2) : (t.start.publish(context4), run2());
  function run2() {
    try {
      return fn();
    } finally {
      t.end.publish(context4);
    }
  }
}
function finish(t, context4, error2, result) {
  if (context4[done])
    return;
  context4[done] = true;
  if (error2) {
    context4.error = error2;
    t.error.publish(context4);
  } else {
    context4.result = result;
  }
  t.asyncStart.publish(context4);
  t.asyncEnd.publish(context4);
}
function tracing(name) {
  try {
    return typeof dc.tracingChannel === "function" ? dc.tracingChannel(name) : null;
  } catch (error2) {
    return null;
  }
}
function plain2(name) {
  try {
    return dc.channel(name);
  } catch (error2) {
    return null;
  }
}

// nm/node_modules/postgres/src/result.js
var Result = class extends Array {
  #count = null;
  #state = null;
  #command = null;
  #columns = null;
  #statement = null;
  get count() {
    return this.#count;
  }
  set count(x) {
    this.#count = x;
  }
  get state() {
    return this.#state;
  }
  set state(x) {
    this.#state = x;
  }
  get command() {
    return this.#command;
  }
  set command(x) {
    this.#command = x;
  }
  get columns() {
    return this.#columns;
  }
  set columns(x) {
    this.#columns = x;
  }
  get statement() {
    const x = this.#statement;
    return x && x.kind ? this.#statement = statement(x) : x;
  }
  set statement(x) {
    this.#statement = x;
  }
  static get [Symbol.species]() {
    return Array;
  }
};
function statement(item) {
  const x = item.statement;
  return {
    name: x ? x.name : "",
    string: x ? x.text : item.text || "",
    types: item.params || item.entry && item.entry.oids || x && x.oids || [],
    columns: item.columns || []
  };
}

// nm/node_modules/postgres/src/query.js
var noop = () => {
};
var CLOSE = {};
async function chained(error2) {
  await null;
  await null;
  error2 instanceof Error && Error.captureStackTrace(error2, chained);
  throw error2;
}
var Query = class _Query extends Promise {
  constructor(strings, args, handler, options = {}) {
    let resolve, reject;
    super((a, b) => {
      resolve = a;
      reject = b;
    });
    this.fulfil = resolve;
    this.fail = reject;
    this[isQuery] = true;
    this.tagged = Array.isArray(strings) && Array.isArray(strings.raw);
    this.strings = strings;
    this.args = args;
    this.handler = handler;
    this.options = options;
    this.untransformed = false;
    this.state = null;
    this.source = null;
    this.active = false;
    this.executed = false;
    this.settled = false;
    this.built = null;
    this.trace = null;
    this.aborts = null;
    this.timer = null;
    this.timedOut = false;
    this.alone = void 0;
    this.cost = void 0;
    this.wire = void 0;
    this.connection = void 0;
    this.onwrite = void 0;
    this.parts = void 0;
    this.isRaw = void 0;
    this.cursorFn = void 0;
    this.cursorRows = void 0;
    this.forEachFn = void 0;
    this.streaming = void 0;
    this.onlyDescribe = void 0;
    this.ownParsers = void 0;
    this.cancelled = void 0;
    this.aborted = void 0;
  }
  static get [Symbol.species]() {
    return Promise;
  }
  join(items) {
    const kept = [...items].filter((x) => x !== false && x !== null && x !== void 0), joined2 = new _Query(joinStrings, [new Join(this, kept)], this.handler);
    Object.defineProperty(joined2, "length", { value: kept.length });
    return joined2;
  }
  resolve(x) {
    this.timer && untime(this);
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced(this, null, x);
    this.fulfil(x);
  }
  reject(x) {
    this.timer && untime(this);
    this.timedOut && x && timedOut(x) && (x = late(this, x));
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced(this, x);
    this.fail(x);
  }
  get statement() {
    return this.source && statement(this.source);
  }
  build() {
    return this.built || (this.built = build(this, this.handler.options));
  }
  get text() {
    return this.build().text;
  }
  get parameters() {
    return this.build().values;
  }
  [util.inspect.custom](depth, options, inspect) {
    if (!this.handler.debug)
      return "Query {}";
    let x;
    try {
      x = this.build();
    } catch (error2) {
      return "Query { " + error2.message + " }";
    }
    return "Query " + inspect({ text: x.text, parameters: x.values }, options);
  }
  cancel() {
    return this.handler.cancel ? this.handler.cancel(this) : Promise.resolve();
  }
  signal(signal) {
    if (!signal || this.settled)
      return this;
    this.aborts && this.aborts();
    if (signal.aborted)
      return this.cancel().catch(noop), this;
    const abort = () => this.cancel().catch(noop);
    signal.addEventListener("abort", abort, { once: true });
    this.aborts = () => (this.aborts = null, signal.removeEventListener("abort", abort));
    return this;
  }
  transform(transform) {
    this.untransformed = transform === false;
    return this;
  }
  simple() {
    this.options.simple = true;
    this.options.prepare = false;
    return this;
  }
  async readable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  async writable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  cursor(rows = 1, fn) {
    this.options.simple = false;
    if (typeof rows === "function") {
      fn = rows;
      rows = 1;
    }
    this.cursorRows = rows;
    if (typeof fn === "function")
      return this.cursorFn = fn, this;
    let prev, error2 = null, closed = false;
    return {
      [Symbol.asyncIterator]: () => ({
        next: () => {
          if (error2) {
            const x = error2;
            error2 = null;
            return chained(x);
          }
          if (this.executed && !this.active)
            return { done: true };
          prev && prev();
          let waiting = true;
          const promise = new Promise((resolve, reject) => {
            this.cursorFn = (value2) => {
              waiting = false;
              resolve({ value: value2, done: false });
              return closed ? CLOSE : new Promise((r) => prev = r);
            };
            this.fulfil = () => resolve({ done: true });
            this.fail = (x) => waiting ? reject(x) : error2 = x;
          });
          this.execute();
          return promise.then(void 0, chained);
        },
        return() {
          closed = true;
          prev && prev(CLOSE);
          return { done: true };
        }
      })
    };
  }
  describe() {
    this.options.simple = false;
    this.onlyDescribe = this.options.prepare = true;
    return this;
  }
  stream() {
    throw new Error(".stream has been renamed to .forEach");
  }
  forEach(fn) {
    this.forEachFn = fn;
    this.handle();
    return this;
  }
  raw() {
    this.isRaw = true;
    return this;
  }
  values() {
    this.isRaw = "values";
    return this;
  }
  parsers(parsers) {
    this.ownParsers = parsers || null;
    return this;
  }
  handle() {
    if (this.executed)
      return;
    this.executed = true;
    queueMicrotask(() => this.run());
  }
  run() {
    active(channels.query) ? start(channels.query, this.trace = context2(this), () => this.handler(this)) : this.handler(this);
  }
  execute() {
    this.handle();
    return this;
  }
  then(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, (error2) => chained(error2).then(fulfilled, rejected));
  }
  watch(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, rejected);
  }
  catch(rejected) {
    this.handle();
    return super.catch(rejected);
  }
  finally(fn) {
    this.handle();
    return super.finally(fn);
  }
};
function untime(q) {
  q.handler.options.timers.clearTimeout(q.timer);
  q.timer = null;
}
function timedOut(x) {
  return x.code === "57014" || x.code === "CONNECTION_DESTROYED" && !!x.cause && x.cause.code === "CANCEL_UNANSWERED";
}
function late(q, error2) {
  const x = Errors.generic("QUERY_TIMEOUT", "The query did not finish within query_timeout (" + q.handler.options.query_timeout + " seconds)");
  x.cause = error2.code === "CONNECTION_DESTROYED" ? error2.cause : error2;
  return queryError(x, q, q.handler.debug);
}
function context2(q) {
  const options = q.handler.options || {};
  let text3 = null;
  if (q.strings.length) {
    try {
      text3 = q.text;
    } catch (error2) {
      text3 = null;
    }
  }
  return {
    query: text3,
    parameters: void 0,
    database: options.database,
    user: userName(options),
    host: null,
    port: null,
    connection: null,
    statement: null,
    command: null,
    count: null,
    queued: now(),
    sent: null,
    firstByte: null,
    complete: null
  };
}
function traced(q, error2, result) {
  const x = q.trace;
  q.trace = null;
  x.complete = now();
  if (result && typeof result === "object" && "command" in result) {
    x.command = result.command;
    x.count = result.count;
  }
  finish(channels.query, x, error2, result);
}

// nm/node_modules/postgres/src/startup.js
import crypto from "crypto";
import fs from "fs";

// nm/node_modules/postgres/src/protocol.js
var Out = class {
  constructor(size) {
    this.size = size;
    this.b = Buffer.allocUnsafe(size);
    this.length = 0;
    this.at = 0;
  }
  type(x) {
    this.fit(5);
    const i = this.at = this.length;
    this.b[i] = x;
    this.length = i + 5;
    return this;
  }
  untyped() {
    this.fit(4);
    this.at = this.length;
    this.length += 4;
    return this;
  }
  end() {
    const v = this.length - this.at - 1, i = this.at + 1, b = this.b;
    b[i] = v >>> 24;
    b[i + 1] = v >>> 16;
    b[i + 2] = v >>> 8;
    b[i + 3] = v;
    return this;
  }
  endUntyped() {
    const v = this.length - this.at, i = this.at, b = this.b;
    b[i] = v >>> 24;
    b[i + 1] = v >>> 16;
    b[i + 2] = v >>> 8;
    b[i + 3] = v;
    return this;
  }
  str(x) {
    this.fit(x.length * 3 + 1);
    const i = this.length + this.b.write(x, this.length);
    this.b[i] = 0;
    this.length = i + 1;
    return this;
  }
  bytes(x) {
    if (typeof x === "string") {
      this.fit(x.length * 3);
      this.length += this.b.write(x, this.length);
    } else {
      this.fit(x.length);
      this.b.set(x, this.length);
      this.length += x.length;
    }
    return this;
  }
  value(x) {
    if (x === null || x === void 0)
      return this.i32(-1);
    this.fit(4);
    const n = this.length;
    this.length = n + 4;
    this.bytes(x);
    const v = this.length - n - 4, b = this.b;
    b[n] = v >>> 24;
    b[n + 1] = v >>> 16;
    b[n + 2] = v >>> 8;
    b[n + 3] = v;
    return this;
  }
  u8(x) {
    this.fit(1);
    this.b[this.length++] = x;
    return this;
  }
  i16(x) {
    this.fit(2);
    const i = this.length, b = this.b;
    b[i] = x >>> 8;
    b[i + 1] = x;
    this.length = i + 2;
    return this;
  }
  u16(x) {
    this.fit(2);
    const i = this.length, b = this.b;
    b[i] = x >>> 8;
    b[i + 1] = x;
    this.length = i + 2;
    return this;
  }
  i32(x) {
    this.fit(4);
    const i = this.length, b = this.b;
    b[i] = x >>> 24;
    b[i + 1] = x >>> 16;
    b[i + 2] = x >>> 8;
    b[i + 3] = x;
    this.length = i + 4;
    return this;
  }
  truncate(n) {
    this.length = n;
    return this;
  }
  take() {
    const i = this.length, out = i < 4096 ? Buffer.from(this.b.subarray(0, i)) : this.b.subarray(0, i);
    i >= 4096 && (this.b = Buffer.allocUnsafe(this.size));
    this.length = this.at = 0;
    return out;
  }
  fit(n) {
    if (this.b.length - this.length >= n)
      return;
    const prev = this.b;
    this.b = Buffer.allocUnsafe(Math.max(this.size, prev.length * 2, this.length + n));
    prev.copy(this.b, 0, 0, this.length);
  }
};
function Writer(size = 16384) {
  return new Out(size);
}
var own = Writer(1024);
var S = 83;
var H = 72;
var X = 88;
var c = 99;
var Q = 81;
var p = 112;
var d = 100;
var f = 102;
var D = 68;
var C = 67;
var E = 69;
var P = 80;
var B = 66;
var sync = (w) => w.type(S).end();
var flush = (w) => w.type(H).end();
var terminate = (w) => w.type(X).end();
var copyDone = (w) => w.type(c).end();
var sslRequest = (w) => w.untyped().i32(80877103).endUntyped();
var query = (w, text3) => w.type(Q).str(text3).end();
var password = (w, x) => w.type(p).str(x).end();
var saslResponse = (w, x) => w.type(p).bytes(x).end();
var copyData = (w, x) => w.type(d).bytes(x).end();
var copyFail = (w, x) => w.type(f).str(x).end();
var describe = (w, kind2, name) => w.type(D).u8(kind2.charCodeAt(0)).str(name).end();
var close = (w, kind2, name) => w.type(C).u8(kind2.charCodeAt(0)).str(name).end();
var execute = (w, portal, rows = 0) => w.type(E).str(portal).i32(rows).end();
var cancel = (w, pid, secret) => w.untyped().i32(80877102).i32(pid).i32(secret).endUntyped();
var Sync = one(sync);
var Flush = one(flush);
var Terminate = one(terminate);
var CopyDone = one(copyDone);
var SSLRequest = one(sslRequest);
var Query2 = one(query);
var Password = one(password);
var SASLResponse = one(saslResponse);
var CopyData = one(copyData);
var CopyFail = one(copyFail);
var Describe = one(describe);
var Close = one(close);
var Execute = one(execute);
var Cancel = one(cancel);
var Startup = one(startup);
var SASL = one(sasl);
var Parse = one(parse);
var Bind = one(bind);
var Run = one(run);
function one(fn) {
  return (...xs) => {
    try {
      fn(own, ...xs);
    } catch (error2) {
      own.truncate(0);
      throw error2;
    }
    return own.take();
  };
}
function startup(w, parameters) {
  w.untyped().i32(196608);
  for (const k in parameters)
    parameters[k] && w.str(unbroken(k, k)).str(unbroken(k, "" + parameters[k]));
  return w.u8(0).endUntyped();
}
function unbroken(k, x) {
  if (x.indexOf("\0") !== -1)
    throw Object.assign(new Error("The connection parameter " + k + " contains a NUL character"), { code: "NUL_CHARACTER" });
  return x;
}
function sasl(w, mechanism, initial) {
  return w.type(p).str(mechanism).i32(Buffer.byteLength(initial)).bytes(initial).end();
}
function parse(w, name, text3, oids = []) {
  w.type(P).str(name).str(text3).u16(oids.length);
  for (let j = 0; j < oids.length; j++)
    w.i32(oids[j] | 0);
  return w.end();
}
function bind(w, portal, name, values2 = [], formats = [], resultFormats = []) {
  w.type(B).str(portal).str(name).i16(formats.length);
  for (let j = 0; j < formats.length; j++)
    w.i16(formats[j]);
  w.u16(values2.length);
  for (let j = 0; j < values2.length; j++)
    w.value(values2[j]);
  w.i16(resultFormats.length);
  for (let j = 0; j < resultFormats.length; j++)
    w.i16(resultFormats[j]);
  return w.end();
}
function run(w, portal, name, values2, rows, flushing, formats) {
  bind(w, portal, name, values2, void 0, formats || void 0);
  execute(w, portal, rows);
  return flushing ? flush(w) : sync(w);
}
var largest = 1073741824;
var long = /* @__PURE__ */ new Set([68, 84, 116, 100, 69, 78, 65, 86]);
function Frames(onframe, shared = false, onerror = null) {
  const chunks = [], owned = /* @__PURE__ */ new WeakSet();
  let data = null, owning = false, at = 0, part2 = null, filled = 0, paused = false, running = false, broken = false;
  return {
    push(x) {
      if (broken)
        return;
      chunks.push(shared && (paused || owning) ? own3(x) : x);
      run2();
    },
    paused() {
      return paused;
    },
    owns(x) {
      return !shared || owned.has(x);
    },
    own(x) {
      owning = x;
      x && settle();
    },
    pause() {
      paused = true;
      settle();
    },
    resume() {
      paused = false;
      run2();
    }
  };
  function own3(x) {
    const copy2 = Buffer.from(x);
    owned.add(copy2);
    return copy2;
  }
  function settle() {
    if (!shared)
      return;
    data && at < data.length && !owned.has(data) && (data = own3(data.subarray(at)), at = 0);
    for (let i = 0; i < chunks.length; i++)
      owned.has(chunks[i]) || (chunks[i] = own3(chunks[i]));
  }
  function run2() {
    if (running)
      return;
    running = true;
    try {
      while (true) {
        if (broken || paused || !(data && at < data.length || next()))
          break;
        part2 ? fill() : frame();
      }
    } finally {
      running = false;
    }
  }
  function invalid(type, length) {
    if (length >= 4 && (length <= 3e4 || length <= largest && long.has(type)))
      return false;
    broken = true;
    chunks.length = 0;
    data = part2 = null;
    at = filled = 0;
    const error2 = Object.assign(new Error("The server sent a " + String.fromCharCode(type) + " message with an invalid length (" + length + ")"), { code: "PROTOCOL_ERROR" });
    onerror && onerror(error2);
    return true;
  }
  function next() {
    data = chunks.shift() || null;
    at = 0;
    return data !== null;
  }
  function frame() {
    const left = data.length - at;
    if (left < 5)
      return start2(5);
    const length = data[at + 1] << 24 | data[at + 2] << 16 | data[at + 3] << 8 | data[at + 4];
    if (invalid(data[at], length))
      return;
    const end = at + 1 + length;
    if (end > data.length)
      return start2(end - at);
    const begin = at;
    at = end;
    onframe(data[begin], data, begin, end);
  }
  function start2(length) {
    part2 = Buffer.allocUnsafe(length);
    shared && owned.add(part2);
    filled = data.copy(part2, 0, at);
    at = data.length;
  }
  function fill() {
    const n = data.copy(part2, filled, at, at + part2.length - filled);
    filled += n;
    at += n;
    if (filled < part2.length)
      return;
    if (part2.length === 5) {
      const head = part2, length = head.readInt32BE(1);
      if (invalid(head[0], length))
        return;
      part2 = Buffer.allocUnsafe(1 + length);
      shared && owned.add(part2);
      filled = head.copy(part2);
      return filled === part2.length && done2();
    }
    done2();
  }
  function done2() {
    const x = part2;
    part2 = null;
    onframe(x[0], x, 0, x.length);
  }
}
var errorFields = {
  83: "severity_local",
  86: "severity",
  67: "code",
  77: "message",
  68: "detail",
  72: "hint",
  80: "position",
  112: "internal_position",
  113: "internal_query",
  87: "where",
  115: "schema_name",
  116: "table_name",
  99: "column_name",
  100: "data_type_name",
  110: "constraint_name",
  70: "file",
  76: "line",
  82: "routine"
};
function error(x, start2, end) {
  const fields = {};
  for (let i = start2 + 5; i < end - 1; ) {
    const zero = x.indexOf(0, i + 1), stop = zero === -1 || zero > end ? end : zero;
    fields[errorFields[x[i]] || String.fromCharCode(x[i])] = x.toString("utf8", i + 1, stop);
    i = stop + 1;
  }
  fields.severity || (fields.severity = fields.severity_local);
  return fields;
}
var text = typeof Buffer.prototype.utf8Slice === "function" ? (x, start2, end) => x.utf8Slice(start2, end) : (x, start2, end) => x.toString("utf8", start2, end);
var u32 = (x, i) => (x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]) >>> 0;
var u16 = (x, i) => x[i] << 8 | x[i + 1];
var field = (name, table, number2, type) => ({ name, table, number: number2, type });
function rowDescription(x, start2, end, make = field) {
  const columns2 = new Array(x[start2 + 5] << 8 | x[start2 + 6]);
  for (let i = start2 + 7, j = 0; j < columns2.length; j++) {
    let zero = i;
    while (zero < end && x[zero] !== 0)
      zero++;
    if (zero + 19 > end)
      throw malformed("T");
    columns2[j] = make(text(x, i, zero), u32(x, zero + 1), u16(x, zero + 5), u32(x, zero + 7));
    i = zero + 19;
  }
  return columns2;
}
function malformed(type) {
  return Object.assign(new Error("The server sent a malformed " + type + " message"), { code: "PROTOCOL_ERROR" });
}
function parameterDescription(x, start2) {
  const oids = new Array(x.readUInt16BE(start2 + 5));
  for (let j = 0; j < oids.length; j++)
    oids[j] = x.readUInt32BE(start2 + 7 + j * 4);
  return oids;
}
function digits2(x, start2, end) {
  let n = 0;
  for (let i = start2; i < end; i++)
    n = n * 10 + x[i] - 48;
  return n;
}
function word(x, start2, end) {
  if (end - start2 !== 6 || x[start2 + 2] !== 76 && x[start2 + 2] !== 83 && x[start2 + 2] !== 68)
    return text(x, start2, end);
  const a = x[start2], b = x[start2 + 1], c2 = x[start2 + 2], d2 = x[start2 + 3], e = x[start2 + 4], f2 = x[start2 + 5];
  return a === 83 && b === 69 && c2 === 76 && d2 === 69 && e === 67 && f2 === 84 ? "SELECT" : a === 73 && b === 78 && c2 === 83 && d2 === 69 && e === 82 && f2 === 84 ? "INSERT" : a === 85 && b === 80 && c2 === 68 && d2 === 65 && e === 84 && f2 === 69 ? "UPDATE" : a === 68 && b === 69 && c2 === 76 && d2 === 69 && e === 84 && f2 === 69 ? "DELETE" : text(x, start2, end);
}
function commandComplete(x, start2, end) {
  const first = start2 + 5;
  let e = end - 1, count = null;
  while (true) {
    let s = e - 1;
    while (s >= first && x[s] >= 48 && x[s] <= 57)
      s--;
    if (s === e - 1 || s < first || x[s] !== 32)
      break;
    count === null && (count = e - s > 16 ? +text(x, s + 1, e) : digits2(x, s + 1, e));
    e = s;
  }
  return { command: word(x, first, e), count };
}
function readyForQuery(x, start2) {
  return String.fromCharCode(x[start2 + 5]);
}
function notification(x, start2) {
  const zero = x.indexOf(0, start2 + 9);
  return {
    pid: x.readInt32BE(start2 + 5),
    channel: x.toString("utf8", start2 + 9, zero),
    payload: x.toString("utf8", zero + 1, x.indexOf(0, zero + 1))
  };
}
function parameterStatus(x, start2) {
  const zero = x.indexOf(0, start2 + 5);
  return [x.toString("utf8", start2 + 5, zero), x.toString("utf8", zero + 1, x.indexOf(0, zero + 1))];
}
function backendKeyData(x, start2) {
  return { pid: x.readInt32BE(start2 + 5), secret: x.readInt32BE(start2 + 9) };
}

// nm/node_modules/postgres/src/socket.js
import net from "net";
import tls from "tls";
var noop2 = () => {
};
var agent = globalThis.navigator && globalThis.navigator.userAgent || "";
var workers = agent.startsWith("Cloudflare-Workers");
var deno = /^Deno\/(\d+)\.(\d+)/.exec(agent || "");
var onreadSafe = !agent || agent.startsWith("Node.js") || agent.startsWith("Bun") || !!deno && deno[1] * 1e3 + +deno[2] >= 2008;
var node = !agent || agent.startsWith("Node.js");
var contexts = /* @__PURE__ */ new WeakMap();
async function Socket(options, host, port, track = noop2) {
  const raw = options.socket ? await options.socket(options, host, port) : await connect(options, host, port, track);
  return wrap(raw, host);
}
function secureOptions(ssl) {
  return ssl === "require" || ssl === "allow" || ssl === "prefer" ? workers ? {} : { rejectUnauthorized: false } : typeof ssl === "object" ? context3(ssl) : {};
}
function context3(ssl) {
  if (!node || ssl.secureContext || !ssl.ca)
    return ssl;
  const values2 = { ...ssl };
  let last = contexts.get(ssl);
  last && same(values2, last.values) || contexts.set(ssl, last = { values: values2, secureContext: tls.createSecureContext(values2) });
  return { ...values2, secureContext: last.secureContext };
}
function same(a, b) {
  return [...Object.keys(a), ...Object.keys(b)].every((k) => a[k] === b[k]);
}
var secured = (options) => !!options.ssl && options.ssl !== "disable";
var direct = (options) => secured(options) && options.sslnegotiation === "direct";
function connect(options, host, port, track) {
  return new Promise((resolve, reject) => {
    const tlsNow = direct(options), plain3 = !secured(options), reads = (plain3 || tlsNow) && onreadSafe && options.onread !== false && {
      buffer: Buffer.allocUnsafe(65536),
      callback: (n, b) => socket.ondata(b.subarray(0, n))
    }, target = options.path ? { path: options.path } : { port, host }, socket = tlsNow ? tls.connect({
      ...target,
      servername: net.isIP(host || "") || options.path ? void 0 : host,
      ...secureOptions(options.ssl),
      ALPNProtocols: ["postgresql"],
      ...reads ? { onread: reads } : {}
    }) : net.connect({ ...target, ...reads ? { onread: reads } : {} });
    track(socket);
    socket.shared = !!reads;
    socket.secure = tlsNow;
    socket.ondata = noop2;
    socket.once("error", reject);
    socket.once(tlsNow ? "secureConnect" : "connect", () => {
      socket.off("error", reject);
      socket.setNoDelay(true);
      resolve(socket);
    });
  });
}
function wrap(socket, host) {
  let closed = false, failure = null;
  socket.shared && (socket.ondata = data);
  const x = {
    ondata: noop2,
    ondrain: noop2,
    onclose: noop2,
    get raw() {
      return socket;
    },
    get closed() {
      return closed;
    },
    get shared() {
      return !!socket.shared;
    },
    get negotiated() {
      return !!socket.secure || !!socket.negotiated;
    },
    get serial() {
      return workers || !!socket.serial;
    },
    certificate() {
      const x2 = typeof socket.getPeerCertificate === "function" && socket.getPeerCertificate();
      return x2 && x2.raw || null;
    },
    write: (data2) => !closed && socket.write(data2),
    upgrade,
    pause: () => socket.pause(),
    resume: () => socket.resume(),
    ref: () => socket.ref && socket.ref(),
    unref: () => socket.unref && socket.unref(),
    end(data2) {
      closed || (data2 ? socket.end(data2) : socket.end());
    },
    destroy(error3) {
      error3 && !failure && (failure = error3);
      socket.destroy();
    },
    keepAlive(seconds) {
      seconds && socket.setKeepAlive && socket.setKeepAlive(true, 1e3 * seconds);
    }
  };
  listen();
  return x;
  function listen() {
    socket.on("data", data);
    socket.on("drain", drain);
    socket.on("error", error2);
    socket.on("close", close2);
  }
  function unlisten() {
    socket.off("data", data);
    socket.off("drain", drain);
    socket.off("error", error2);
    socket.off("close", close2);
  }
  function data(buffer) {
    x.ondata(buffer);
  }
  function drain() {
    x.ondrain();
  }
  function error2(err) {
    failure || (failure = err);
    socket.destroy();
    close2();
  }
  function close2() {
    if (closed)
      return;
    closed = true;
    x.onclose(failure);
  }
  function upgrade(options = {}) {
    return new Promise((resolve, reject) => {
      unlisten();
      const secure = tls.connect({
        socket,
        host: host || void 0,
        servername: net.isIP(host || "") ? void 0 : host,
        ...options
      });
      const fail = (err) => {
        secure.off("secureConnect", ready);
        reject(err);
      };
      function ready() {
        secure.off("error", fail);
        socket = secure;
        listen();
        resolve(x);
      }
      secure.once("secureConnect", ready);
      secure.once("error", fail);
    });
  }
}

// nm/node_modules/postgres/src/startup.js
var noop3 = () => {
};
var R = 82;
var S2 = 83;
var K = 75;
var E2 = 69;
var N = 78;
var D2 = 68;
var Z = 90;
async function open(options, signal = { aborted: false, sockets: /* @__PURE__ */ new Set() }, first = 0) {
  const hosts2 = options.path ? [null] : options.host, wanted = options.target_session_attrs, passes = wanted === "prefer-standby" ? ["standby", "any"] : [wanted || "any"];
  let last;
  for (const want of passes) {
    for (let n = 0; n < hosts2.length; n++) {
      const i = (first + n) % hosts2.length, host = hosts2[i], port = options.port[i] || options.port[0], [failed, error2, ready] = await traced2(options, host, port, signal).then((x) => [false, null, x], (x) => [true, x]);
      if (!failed && fits(want, ready.attributes))
        return ready.index = i, ready;
      failed || ready.socket.end(Terminate());
      last = failed ? error2 : Errors.connection("CONNECTION_DESTROYED", options, host, port);
      if (signal.aborted)
        throw last;
    }
  }
  throw last;
}
function traced2(options, host, port, signal) {
  if (!active(channels.connect))
    return attempt(options, host, port, signal);
  const context4 = {
    host: options.path ? null : host,
    port: options.path ? null : port,
    path: options.path || null,
    database: options.database,
    user: userName(options),
    ssl: secured(options),
    sslnegotiation: options.sslnegotiation || "postgres"
  };
  let promise;
  start(channels.connect, context4, () => promise = attempt(options, host, port, signal));
  return promise.then((ready) => {
    finish(channels.connect, context4, null, {
      pid: ready.backend.pid,
      status: ready.status,
      readOnly: ready.attributes.readOnly,
      standby: ready.attributes.standby
    });
    return ready;
  }, (error2) => {
    finish(channels.connect, context4, error2);
    throw error2;
  });
}
function fits(want, { readOnly, standby }) {
  return want === "any" || want === "read-write" && !readOnly || want === "read-only" && readOnly || want === "primary" && !standby || want === "standby" && standby;
}
function attempt(options, host, port, signal) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = options.timers, fail = (code) => Errors.connection(code, options, host, port);
  return new Promise((resolve, reject) => {
    const timer = options.connect_timeout && setTimeout2(() => done2(true, fail("CONNECT_TIMEOUT")), options.connect_timeout * 1e3);
    let socket = null, raw = null, settled = false;
    session().then((x) => done2(false, null, x), (e) => done2(true, e));
    function done2(failed, error2, ready) {
      if (settled)
        return;
      settled = true;
      timer && clearTimeout2(timer);
      socket && signal.sockets.delete(socket);
      signal.aborted && !failed && (failed = true, error2 = fail("CONNECTION_DESTROYED"));
      if (failed) {
        socket ? socket.destroy() : raw && raw.destroy();
        return reject(error2);
      }
      ready.socket.onclose = () => {
      };
      resolve(ready);
    }
    async function session() {
      socket = await Socket(options, host, port, (x) => raw = x);
      if (settled || signal.aborted)
        return socket.destroy(), done2(true, fail("CONNECTION_DESTROYED"));
      signal.sockets.add(socket);
      socket.onclose = (error2) => done2(true, signal.aborted ? fail("CONNECTION_DESTROYED") : error2 && error2.code ? error2 : fail("CONNECTION_CLOSED"));
      socket.keepAlive(options.keep_alive);
      await negotiate(socket, options);
      const user = typeof options.user === "function" ? await options.user() : options.user;
      return startup2(user, options.database || user);
    }
    function startup2(user, database) {
      return new Promise((resolve2, reject2) => {
        const stored = () => pgpass(options.passfile, options.path ? "localhost" : host, port, database, user) || "", auth = Auth({ user, pass: options.pass || stored, binding: options.channel_binding, require: options.require_auth, socket }), parameters = {}, backend = { pid: null, secret: null }, frames = Frames(frame, false, reject2), rows = [];
        let probing = false, status = null, authing = Promise.resolve();
        socket.ondata = (x) => frames.push(x);
        socket.write(Startup({ user, database, client_encoding: "UTF8", ...options.connection }));
        function frame(type, x, start2, end) {
          try {
            type === R ? authenticate(Buffer.from(x.subarray(start2, end))) : type === S2 ? (([k, v]) => parameters[k] = v)(parameterStatus(x, start2)) : type === K ? Object.assign(backend, backendKeyData(x, start2)) : type === E2 ? reject2(Errors.postgres(error(x, start2, end))) : type === N ? notice(error(x, start2, end)) : type === D2 ? rows.push(x.toString("utf8", start2 + 11, start2 + 11 + x.readInt32BE(start2 + 7))) : type === Z && settled2(readyForQuery(x, start2), Buffer.from(x.subarray(end)));
          } catch (error2) {
            reject2(error2);
          }
        }
        function notice(x) {
          try {
            options.onnotice ? options.onnotice(x) : options.onnotice === false || console.log(x);
          } catch (error2) {
            noop3(error2);
          }
        }
        function authenticate(x) {
          authing = authing.then(() => auth(x)).then((reply) => reply && socket.write(reply));
          authing.catch(reject2);
        }
        function settled2(x, rest) {
          authing.then(() => ready(x, rest), () => {
          });
        }
        function ready(x, rest) {
          if (!auth.authenticated)
            return reject2(Errors.generic("AUTHENTICATION_INCOMPLETE", "The server was ready before it accepted the authentication"));
          status = x;
          const known = "in_hot_standby" in parameters && "default_transaction_read_only" in parameters;
          if (options.target_session_attrs && !known && !probing) {
            probing = true;
            return socket.write(Query2("show transaction_read_only; select pg_catalog.pg_is_in_recovery()"));
          }
          const later = [];
          frames.pause();
          socket.ondata = (x2) => later.push(Buffer.from(x2));
          resolve2({
            socket,
            get rest() {
              return later.length ? Buffer.concat([rest, ...later]) : rest;
            },
            backend,
            parameters,
            status,
            attributes: {
              readOnly: known ? parameters.default_transaction_read_only === "on" || parameters.in_hot_standby === "on" : rows[0] === "on",
              standby: known ? parameters.in_hot_standby === "on" : rows[1] === "t"
            },
            host,
            port,
            cancel: () => cancel2(options, host, port, backend)
          });
        }
      });
    }
  });
}
async function negotiate(socket, options) {
  if (!secured(options) || socket.negotiated)
    return;
  const ssl = options.ssl, tls2 = secureOptions(ssl);
  if (options.sslnegotiation === "direct")
    return socket.upgrade({ ...tls2, ALPNProtocols: ["postgresql"] });
  const answer = new Promise((r) => socket.ondata = (x) => r(x[0]));
  socket.write(SSLRequest());
  if (await answer === S2)
    return socket.upgrade(tls2);
  if (ssl !== "prefer" && ssl !== "allow")
    throw Errors.generic("SSL_NOT_SUPPORTED", "The server does not support SSL connections");
}
function cancel2(options, host, port, { pid, secret }) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = options.timers;
  return new Promise((resolve, reject) => {
    let socket = null, raw = null, written = false, settled = false;
    const limit3 = options.cancel_timeout || options.connect_timeout, timer = limit3 && setTimeout2(() => done2(!written && Errors.connection("CONNECT_TIMEOUT", options, host, port)), limit3 * 1e3);
    Socket(options, host, port, (x) => raw = x).then(async (x) => {
      socket = x;
      if (settled)
        return socket.destroy();
      await negotiate(socket, options);
      socket.onclose = () => done2(null, true);
      written = true;
      socket.write(Cancel(pid, secret));
    }).catch(done2);
    function done2(error2, closed) {
      if (settled)
        return;
      settled = true;
      timer && clearTimeout2(timer);
      socket ? socket.destroy() : raw && raw.destroy();
      error2 ? reject(error2) : resolve(!!closed);
    }
  });
}
var salted = /* @__PURE__ */ new Map();
var methods = { 3: "password", 5: "md5", 7: "gss", 9: "sspi", 10: "scram-sha-256" };
var requested = {
  none: "server did not complete authentication",
  password: "server requested a cleartext password",
  md5: "server requested a hashed password",
  gss: "server requested GSSAPI authentication",
  sspi: "server requested SSPI authentication",
  "scram-sha-256": "server requested SASL authentication"
};
function refuse(require2, method) {
  const list = require2.split(",").map((x) => x.trim()), negated = list[0][0] === "!", listed = list.includes(negated ? "!" + method : method);
  if (negated === listed)
    throw Errors.generic("AUTH_METHOD_REFUSED", 'authentication method requirement "' + require2 + '" failed: ' + requested[method]);
}
function Auth({ user, pass, binding: binding2 = "prefer", require: require2 = null, socket }) {
  let nonce, used = null, signature2, verified = true, bound = false, header = "n,,";
  respond.authenticated = false;
  return respond;
  async function respond(x) {
    const type = x.readInt32BE(5), method = type === 0 ? used === null && "none" : methods[type];
    require2 && method && refuse(require2, method);
    method && method !== "none" && (used = method);
    if ((type === 3 || type === 5) && binding2 === "require")
      throw unbound("the server asked for " + (type === 3 ? "a cleartext" : "an MD5") + " password");
    if (type === 10 && nonce || type === 11 && (!nonce || signature2))
      throw Errors.generic("PROTOCOL_ERROR", "The server sent SASL authentication messages out of order");
    return type === 0 ? ok() : type === 3 ? Password(await password2()) : type === 5 ? Password("md5" + md5(Buffer.concat([Buffer.from(md5(await password2() + user)), x.subarray(9, 13)]))) : type === 10 ? start2(x) : type === 11 ? proceed(x, await password2()) : type === 12 ? finish2(x) : unsupported(type);
  }
  function start2(x) {
    const offered = x.toString("utf8", 9).split("\0"), certificate = binding2 !== "disable" && socket && socket.certificate && socket.certificate(), hash = certificate && endpoint(certificate), plus = !!hash && offered.includes("SCRAM-SHA-256-PLUS");
    if (binding2 === "require" && !plus)
      throw unbound(offered.includes("SCRAM-SHA-256-PLUS") ? "the server certificate could not be hashed for it" : "the server did not offer it");
    if (!plus && !offered.includes("SCRAM-SHA-256"))
      throw Errors.generic("SASL_MECHANISM_NOT_SUPPORTED", "The server offered no supported SASL mechanism");
    header = plus ? "p=tls-server-end-point,," : hash ? "y,," : "n,,";
    bound = plus ? hash : false;
    nonce = crypto.randomBytes(18).toString("base64");
    verified = false;
    return SASL(plus ? "SCRAM-SHA-256-PLUS" : "SCRAM-SHA-256", header + "n=*,r=" + nonce);
  }
  async function proceed(x, pass2) {
    const res = x.toString("utf8", 9).split(",").reduce((acc, x2) => (acc[x2[0]] = x2.slice(2), acc), {}), key2 = sha256(pass2 + "\0" + res.s + "\0" + res.i).toString("base64");
    if (!res.r.startsWith(nonce))
      throw Errors.generic("SASL_NONCE_MISMATCH", "The server nonce does not start with the client nonce");
    if (!/^[1-9][0-9]{0,9}$/.test(res.i) || res.i > 2147483647)
      throw Errors.generic("PROTOCOL_ERROR", "The server sent an invalid SCRAM iteration count");
    if (!salted.has(key2)) {
      salted.size >= 64 && salted.delete(salted.keys().next().value);
      salted.set(key2, new Promise(
        (resolve, reject) => crypto.pbkdf2(pass2, Buffer.from(res.s, "base64"), +res.i, 32, "sha256", (error2, x2) => error2 ? reject(error2) : resolve(x2))
      ));
    }
    const saltedPassword = await salted.get(key2), clientKey = hmac(saltedPassword, "Client Key"), channel = (bound ? Buffer.concat([Buffer.from(header), bound]) : Buffer.from(header)).toString("base64"), auth = "n=*,r=" + nonce + ",r=" + res.r + ",s=" + res.s + ",i=" + res.i + ",c=" + channel + ",r=" + res.r;
    signature2 = hmac(hmac(saltedPassword, "Server Key"), auth).toString("base64");
    return SASLResponse("c=" + channel + ",r=" + res.r + ",p=" + xor(clientKey, hmac(sha256(clientKey), auth)).toString("base64"));
  }
  function finish2(x) {
    if (!signature2 || x.toString("utf8", 9).split("\0", 1)[0].slice(2) !== signature2)
      throw Errors.generic("SASL_SIGNATURE_MISMATCH", "The server did not return the correct signature");
    verified = true;
    return null;
  }
  function ok() {
    if (!verified)
      throw Errors.generic("SASL_SIGNATURE_MISMATCH", "The server ended SCRAM authentication without proving it knows the password");
    if (binding2 === "require" && !bound)
      throw unbound("the server authenticated without it");
    respond.authenticated = true;
    return null;
  }
  function unsupported(type) {
    throw Errors.generic("AUTH_TYPE_NOT_IMPLEMENTED", "Authentication type " + type + " is not supported");
  }
  function password2() {
    return Promise.resolve(typeof pass === "function" ? pass() : pass);
  }
}
function unbound(reason) {
  return Errors.generic("CHANNEL_BINDING_REQUIRED", "channel_binding is require, but " + reason);
}
var signatures = {
  "2a864886f70d010104": "sha256",
  "2a864886f70d010105": "sha256",
  "2a864886f70d01010e": "sha224",
  "2a864886f70d01010b": "sha256",
  "2a864886f70d01010c": "sha384",
  "2a864886f70d01010d": "sha512",
  "2a8648ce3d0401": "sha256",
  "2a8648ce3d040301": "sha224",
  "2a8648ce3d040302": "sha256",
  "2a8648ce3d040303": "sha384",
  "2a8648ce3d040304": "sha512",
  "2a8648ce380403": "sha256",
  "608648016503040302": "sha256"
};
var digests = {
  "2b0e03021a": "sha256",
  "608648016503040201": "sha256",
  "608648016503040202": "sha384",
  "608648016503040203": "sha512",
  "608648016503040204": "sha224"
};
function endpoint(certificate) {
  try {
    const x = Buffer.from(certificate), algorithm = signature(x);
    return algorithm ? crypto.createHash(algorithm).update(x).digest() : null;
  } catch (_) {
    return null;
  }
}
function signature(x) {
  const certificate = der(x, 0), tbs = der(x, certificate.body), algorithm = der(x, tbs.end), oid = der(x, algorithm.body), name = x[oid.start] === 6 && x.toString("hex", oid.body, oid.end);
  if (name !== "2a864886f70d01010a")
    return signatures[name];
  if (oid.end >= algorithm.end)
    return "sha256";
  const params = der(x, oid.end), first = params.body < params.end && der(x, params.body);
  if (!first || x[first.start] !== 160)
    return "sha256";
  const hash = der(x, der(x, first.body).body);
  return digests[x.toString("hex", hash.body, hash.end)];
}
function der(x, start2) {
  let length = x[start2 + 1], body = start2 + 2;
  if (length & 128) {
    const n = length & 127;
    length = 0;
    for (let i = 0; i < n; i++)
      length = length * 256 + x[body + i];
    body += n;
  }
  if (body + length > x.length)
    throw new Error("Truncated certificate");
  return { start: start2, body, end: body + length };
}
function md5(x) {
  return crypto.createHash("md5").update(x).digest("hex");
}
function hmac(key2, x) {
  return crypto.createHmac("sha256", key2).update(x).digest();
}
function sha256(x) {
  return crypto.createHash("sha256").update(x).digest();
}
function xor(a, b) {
  const x = Buffer.allocUnsafe(a.length);
  for (let i = 0; i < a.length; i++)
    x[i] = a[i] ^ b[i];
  return x;
}
function pgpass(file, host, port, database, user) {
  if (!file)
    return null;
  let text3;
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile() || process.platform !== "win32" && stat.mode & 63)
      return null;
    text3 = fs.readFileSync(file, "utf8");
  } catch (_) {
    return null;
  }
  const wanted = [host, String(port), database, user];
  for (const line of text3.split(/\r?\n/)) {
    const fields = line && line[0] !== "#" ? split(line) : [];
    if (fields.length === 5 && wanted.every((x, i) => fields[i] === "*" || fields[i] === x))
      return fields[4];
  }
  return null;
}
function split(line) {
  const fields = [];
  let field2 = "";
  for (let i = 0; i < line.length; i++) {
    const c2 = line[i];
    if (c2 === "\\" && i + 1 < line.length)
      field2 += line[++i];
    else if (c2 === ":" && fields.length < 4)
      fields.push(field2), field2 = "";
    else
      field2 += c2;
  }
  fields.push(field2);
  return fields;
}

// nm/node_modules/postgres/src/connection.js
import Stream from "stream";
var slow = 100;
var notable = 5;
var text2 = text;
var noop4 = () => {
};
var ending = /^\s*(commit|end|abort|rollback(?!\s+to\b)|prepare\s+transaction)\b/i;
var limit = 1e3;
var refused = "postgres.js: query could not be built";
var skip = /* @__PURE__ */ Symbol("skip");
var held = /* @__PURE__ */ Symbol("held");
var unknown = 100;
var states = /* @__PURE__ */ new WeakMap();
var after = 16;
var variety = 16;
var ids = 1;
var compiles = true;
function Connection(ready, options, events) {
  const { socket } = ready, timers = options.timers, defer = timers.nextTick || process.nextTick, { transform } = options, sent = [], unflushed = [], pending = [], running = /* @__PURE__ */ new Set(), open2 = /* @__PURE__ */ new Set(), prepared = /* @__PURE__ */ new Map(), plains = /* @__PURE__ */ new WeakMap(), out = Writer(), frames = Frames(frame, socket.shared, (error2) => (connection2.fatal = error2, socket.destroy()));
  let stash = null, heard = timers.now(), at = heard, rolling = false, fence = null, drained = null, status = ready.status, flushing = false, closed = null, closing = null, portals = 0, traced3 = 0, epoch2 = 0;
  const connection2 = {
    id: ids++,
    host: ready.host,
    port: ready.port,
    backend: ready.backend,
    parameters: ready.parameters,
    prepared,
    sent,
    pending,
    status,
    closed: null,
    closing: false,
    blocker: null,
    cancelling: 0,
    headSince: 0,
    weight: 0,
    heavies: 0,
    notables: 0,
    lease: null,
    loading: false,
    typing: null,
    releasing: false,
    retiring: false,
    retired: null,
    index: 0,
    idleSince: 0,
    idleTimer: null,
    lifeTimer: null,
    fatal: null,
    uncertain: false,
    onended: null,
    send,
    batch,
    simple,
    describe: describe2,
    local,
    cancel: cancel3,
    close: close2,
    destroy,
    go,
    ref: () => socket.ref(),
    unref: () => socket.unref()
  };
  socket.ondata = (x) => (heard = at = timers.now(), frames.push(x));
  socket.ondrain = ondrain;
  socket.onclose = onclose;
  ready.rest && ready.rest.length && frames.push(ready.rest);
  socket.resume();
  return connection2;
  function ondrain() {
    const x = drained;
    drained = null;
    x && x();
  }
  function schedule(now2) {
    if (now2 || out.length >= 65536)
      return flush2();
    flushing || (flushing = true, defer(flush2));
    return true;
  }
  function flush2() {
    flushing = false;
    unflushed.length && stamp();
    if (closed)
      return out.take(), true;
    return out.length ? socket.write(out.take()) : true;
  }
  function holds(x) {
    return x.describing || x.described && socket.serial && !x.nosync && !x.done || x.gate && x.learn && !x.error || !!x.error && !x.done || x.flushing && !x.synced || x.streaming && x.open || x.alone && !x.done;
  }
  function refresh() {
    connection2.blocker && !holds(connection2.blocker) && (connection2.blocker = null);
    release();
  }
  function queue(x) {
    if (closed)
      return settleError(x, copy(closed));
    if (connection2.blocker && connection2.blocker.streaming && connection2.blocker.open)
      return settleError(x, Errors.generic("COPY_IN_PROGRESS", "You cannot execute queries during copy"));
    x.query && (x.query.state = connection2.backend);
    if (fence)
      pending.splice(pending.indexOf(fence), 0, x);
    else if (x.ends && open2.size)
      pending.push(fence = x);
    else if (connection2.blocker || connection2.cancelling || pending.length)
      pending.push(x);
    else
      return write(x), schedule();
    release();
  }
  function release() {
    while (!connection2.blocker && !connection2.cancelling && pending.length && pending[0] !== fence)
      write(pending.shift());
    schedule();
  }
  function write(x) {
    if (x.kind === "local" && sent.length === 0)
      return queueMicrotask(() => settle(x));
    prepared.size > limit && (!x.batch || x.batch.parts[0] === x.query) && evict();
    const mark = out.length;
    let result;
    try {
      result = x.write(x);
    } catch (error2) {
      x.own = error2;
      result = skip;
    }
    if (result === held) {
      out.truncate(mark);
      x.loose = false;
      connection2.blocker = sent.find((y) => y.gate && holds(y)) || null;
      connection2.blocker && connection2.blocker.nosync && !connection2.blocker.flushed && (connection2.blocker.flushed = true, flush(out), schedule());
      return pending.unshift(x);
    }
    if (result === skip) {
      out.truncate(mark);
      x.fresh = null;
      x.parses = [];
      x.portal = "";
      x.describing = x.synced = x.flushing = x.open = false;
      if (x.batch) {
        x.entry = null;
        parse(out, "", refused);
        x.parses = [""];
        abort(x);
      } else if (!x.own || x.kind === "step" || !connection2.lease) {
        x.kind = "local";
        uncost(x);
        x.cost = void 0;
        return sent.length === 0 ? queueMicrotask(() => settle(x)) : sent.push(x);
      } else {
        x.kind = "simple";
        x.text = refused;
        x.results = [];
        x.entry = null;
        sync2(x, true);
      }
    }
    x.fresh && register(x.fresh);
    x.portal && x.kind === "query" && open2.add(x);
    x.query && (x.query.active = sent.length === 0);
    x.ends && epoch2++;
    x.epoch = epoch2;
    options.scheduler && sent.length === 0 && (connection2.headSince = timers.now());
    sent.push(x);
    holds(x) && (connection2.blocker = x);
    x.trace && wrote(x);
  }
  function sync2(x, refuse2) {
    if (x.synced)
      return;
    x.synced = true;
    refuse2 ? query(out, refused) : sync(out);
    schedule();
  }
  function register(entry) {
    const current2 = prepared.get(entry.name);
    current2 && prepared.delete(entry.name);
    prepared.set(entry.name, entry);
    entry.owner.entry = entry;
    entry.owner.fresh = null;
  }
  function evict() {
    for (const [name, x] of prepared) {
      if (prepared.size <= limit)
        return;
      if (x.state !== "parsing") {
        prepared.delete(name);
        close(out, "S", name);
      }
    }
  }
  function drop(entry) {
    prepared.get(entry.name) === entry && prepared.delete(entry.name);
  }
  function send(query2) {
    const { statement: statement2 } = query2.wire, x = Exchange("query", query2, connection2.lease, extended);
    x.statement = statement2;
    x.ends = statement2.ends === void 0 ? statement2.ends = ending.test(statement2.text) : statement2.ends;
    options.scheduler && cost(x);
    queue(x);
  }
  function batch(query2, parts2) {
    const b = {
      query: query2,
      parts: parts2,
      results: new Array(parts2.length),
      settled: new Array(parts2.length).fill(false),
      left: parts2.length,
      error: null,
      index: -1,
      aborted: null
    };
    parts2.forEach((part3, i) => {
      part3.resolve = (result) => batched(b, i, null, result);
      part3.reject = (error2) => batched(b, i, error2);
      if (b.aborted)
        return batched(b, i, skipped(b.aborted, i));
      const x = Exchange("query", part3, connection2.lease, extended);
      x.statement = part3.wire.statement;
      x.ends = x.statement.ends === void 0 ? x.statement.ends = ending.test(x.statement.text) : x.statement.ends;
      x.batch = b;
      x.nosync = i < parts2.length - 1;
      i === 0 && (x.trace = query2.trace);
      options.scheduler && cost(x);
      queue(x);
    });
  }
  function batched(b, i, error2, result) {
    if (b.settled[i])
      return;
    b.settled[i] = true;
    b.left--;
    error2 ? (b.error === null || i < b.index && !error2.skipped) && (b.error = error2, b.index = i) : b.results[i] = result;
    if (b.left)
      return;
    const { query: query2, parts: parts2, results } = b;
    if (b.error) {
      b.error.index = b.index;
      parts2.forEach((part3, j) => {
        Query.prototype.reject.call(part3, j === b.index ? b.error : skipped(b.error, b.index));
        part3.catch(noop4);
      });
      return query2.reject(b.error);
    }
    parts2.forEach((part3, j) => Query.prototype.resolve.call(part3, results[j]));
    query2.resolve(results);
  }
  function skipped(error2, index) {
    const x = copy(error2);
    x.index = index;
    x.skipped = true;
    return x;
  }
  function part2(x) {
    sent.shift();
    options.scheduler && timed(x);
    x.done = true;
    x.open = false;
    x.trace && traced3--;
    connection2.blocker === x && (connection2.blocker = null);
    settle(x);
    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }
    release();
  }
  function abort(x) {
    if (x.aborted)
      return;
    x.aborted = true;
    const b = x.batch, error2 = x.own || x.error;
    b.aborted = error2;
    let synced = !x.nosync && x.synced;
    const at2 = sent.indexOf(x);
    for (let i = at2 === -1 ? sent.length : at2 + 1; i < sent.length; ) {
      const y = sent[i];
      if (y.batch === b) {
        sent.splice(i, 1);
        synced = synced || !y.nosync && y.synced;
        drop2(y);
        connection2.blocker === y && (connection2.blocker = null);
      } else {
        i++;
      }
    }
    for (let i = 0; i < pending.length; ) {
      const y = pending[i];
      y.batch === b ? (pending.splice(i, 1), drop2(y)) : i++;
    }
    synced || sync(out);
    x.nosync = false;
    x.synced = true;
    schedule();
    function drop2(y) {
      y.entry && y.entry.owner === y && y.entry.state === "parsing" && (y.entry.state = "stale");
      y.done = true;
      y.trace && traced3--;
      uncost(y);
      settleError(y, skipped(error2, b.parts.indexOf(y.query)));
    }
  }
  function cost(x) {
    const { query: query2 } = x;
    query2.cost && !query2.cursorFn && !query2.streaming && (x.cost = query2.cost.est === void 0 ? unknown : query2.cost.est);
    if (x.cost === void 0)
      return;
    connection2.weight += x.cost;
    x.cost >= slow && connection2.heavies++;
    x.cost >= notable && connection2.notables++;
  }
  function uncost(x) {
    if (x.cost === void 0)
      return;
    connection2.weight -= x.cost;
    x.cost >= slow && connection2.heavies--;
    x.cost >= notable && connection2.notables--;
  }
  function timed(x) {
    const t = at;
    if (x.cost !== void 0) {
      uncost(x);
      const sample = t - connection2.headSince, c2 = x.query.cost;
      c2.est = c2.est === void 0 || sample > c2.est ? sample : c2.est + (sample - c2.est) * 0.1;
      events.ontimed && events.ontimed(sample, t);
    }
    connection2.headSince = t;
  }
  function extended(x) {
    const { query: query2 } = x, { built } = query2.wire, statement2 = x.statement, name = statement2.name, current2 = name ? prepared.get(name) : null;
    if (query2.cursorFn) {
      x.rows = query2.cursorRows;
      x.portal = transaction2() ? "c" + portals++ : "";
      x.flushing = !x.portal;
    }
    x.streaming = x.open = !!query2.streaming;
    if (current2 && current2.state === "parsing" && current2.oids === null && current2.owner && !current2.owner.error) {
      if (!current2.owner.loose)
        throw Errors.generic("STATEMENT_PENDING", "A statement was used before its description arrived");
      current2.owner.gate = true;
      return held;
    }
    if (current2 && current2 !== x.previous && usable2(current2, statement2)) {
      const b = query2.isRaw === true || query2.ownParsers ? null : binaries(current2);
      x.entry = current2;
      x.columns = b ? b.columns : current2.columns;
      x.formats = b ? b.formats : null;
      x.values = serialize(current2.oids, built, current2);
      return run2(x, name);
    }
    if (x.retried) {
      x.verify = true;
      parse(out, "", statement2.text, built.oids);
      describe(out, "S", "");
      flush(out);
      x.describing = true;
      return;
    }
    const typed = !inferred(built);
    name && (x.fresh = Entry(name, x, typed ? built.oids : null));
    current2 && close(out, "S", name);
    parse3(x, name, statement2.text, built.oids);
    describe(out, "S", name);
    if (!typed && !loose(x, built)) {
      flush(out);
      x.describing = true;
      return;
    }
    x.learn = true;
    x.values = typed ? serialize(built.oids, built, x.fresh || {}) : untyped(x, built);
    run2(x, name);
  }
  function binaries(entry) {
    if (entry.binaryOf === entry.columns)
      return entry.binary;
    const columns2 = entry.columns, formats = new Array(columns2.length);
    let binary = null;
    for (let i = 0; i < columns2.length; i++) {
      const decode2 = events.binary(columns2[i].type);
      formats[i] = decode2 ? 1 : 0;
      decode2 && ((binary || (binary = columns2.slice()))[i] = { ...columns2[i], decode: decode2 });
    }
    entry.binaryOf = columns2;
    return entry.binary = binary && { columns: binary, formats };
  }
  function loose(x, built) {
    if (!events.plain || x.query.cursorFn || x.streaming)
      return false;
    const { oids, values: values2 } = built, seen = x.statement.seen.params;
    for (let i = 0; i < oids.length; i++) {
      if (!oids[i] && values2[i] !== null && !(seen && seen[i] && typeof values2[i] === "number" && isFinite(values2[i])))
        return false;
    }
    return x.loose = true;
  }
  function untyped(x, built) {
    const { oids, values: values2 } = built, seen = x.statement.seen.params, out2 = new Array(values2.length);
    for (let i = 0; i < values2.length; i++) {
      out2[i] = values2[i] === null ? null : oids[i] ? events.serializer(oids[i])(values2[i]) : seen && seen[i] && (typeof values2[i] === "number" || dated(seen[i])) ? events.serializer(seen[i])(values2[i]) : "" + values2[i];
    }
    return out2;
  }
  function parse3(x, name, text3, oids) {
    parse(out, name, text3, oids);
    x.parses.push(name);
  }
  function run2(x, name) {
    const mark = out.length;
    try {
      x.nosync ? (bind(out, x.portal, name, x.values, void 0, x.formats || void 0), execute(out, x.portal, x.rows)) : run(out, x.portal, name, x.values, x.rows, x.flushing, x.formats);
    } catch (error2) {
      out.truncate(mark);
      throw error2;
    }
    x.flushing || (x.synced = true);
    const oids = x.entry ? x.entry.oids : x.params || (x.loose ? null : x.query.wire.built.oids);
    oids ? debug(x.statement.text, x.values, oids) : x.later = true;
  }
  function logged(item, oids) {
    item.later && oids && (item.later = false, debug(item.statement.text, item.values, oids));
  }
  function usable2(entry, statement2) {
    return entry.oids !== null && (entry.state === "parsing" || entry.state === "ready" && entry.version === statement2.version);
  }
  function learned(entry, statement2) {
    const shape = entry.oids.join() + ":" + entry.columns.map((x) => x.type).join();
    if (statement2.shape !== shape) {
      statement2.shape === void 0 || statement2.version++;
      statement2.shape = shape;
    }
    entry.version = statement2.version;
  }
  function inferred(built) {
    for (let i = 0; i < built.oids.length; i++) {
      if (!built.oids[i])
        return true;
    }
    return false;
  }
  function serialize(oids, built, cache) {
    const serializers = cache.serializers || (cache.serializers = oids.map((x, i) => events.serializer(built.oids[i] || x))), values2 = built.values, out2 = new Array(values2.length);
    for (let i = 0; i < values2.length; i++) {
      out2[i] = values2[i] === null ? null : serializers[i](values2[i]);
      out2[i] === null || out2[i] === void 0 || typeof out2[i] === "string" || out2[i] instanceof Uint8Array || Buffer.byteLength(out2[i]);
    }
    return out2;
  }
  function transaction2() {
    return !!connection2.lease && connection2.lease.kind === "transaction";
  }
  function described(x) {
    x.describing = false;
    x.described = true;
    if (x.halted)
      return x.own = x.halted, sync2(x, !!connection2.lease);
    const { built } = x.query.wire, name = x.statement.name, params = x.params || [], columns2 = x.columns || [];
    try {
      if (x.verify) {
        const previous2 = x.previous, invalidated = x.original && x.original.code === "0A000" && x.original.routine === "RevalidateCachedQuery";
        if (previous2 && !invalidated && same2(previous2, params, columns2)) {
          if (x.original) {
            x.own = x.original;
            return sync2(x);
          }
        } else if (previous2) {
          stale(previous2);
          x.statement.version++;
        }
        x.values = serialize(params, built, {});
        return run2(x, "");
      }
      const entry = x.entry;
      entry && (entry.oids = params, entry.columns = columns2, learned(entry, x.statement));
      x.values = serialize(params, built, entry || {});
      run2(x, name);
    } catch (error2) {
      x.own = error2;
      x.batch ? (parse(out, "", refused), x.parses.push(""), abort(x)) : sync2(x, !!connection2.lease);
    }
  }
  function same2(entry, params, columns2) {
    const a = entry.oids || [], b = entry.columns;
    return !!b && a.length === params.length && params.every((x, i) => x === a[i]) && b.length === columns2.length && columns2.every((x, i) => x.type === b[i].type);
  }
  function describe2(statement2, oids, query2) {
    return new Promise((resolve, reject) => {
      const x = Exchange("describe", null, connection2.lease, (x2) => {
        parse(out, "", statement2.text, oids);
        describe(out, "S", "");
        sync2(x2);
      });
      x.for = query2 || null;
      x.trace = query2 && query2.trace || null;
      x.resolve = resolve;
      x.reject = reject;
      queue(x);
    });
  }
  function simple(query2, sql2) {
    const x = Exchange("simple", query2, connection2.lease, (x2) => {
      debug(sql2, [], []);
      query(out, sql2);
      x2.synced = true;
    });
    x.text = sql2;
    x.results = [];
    x.ends = ending.test(sql2);
    x.streaming = x.open = !!query2.streaming;
    options.scheduler && cost(x);
    queue(x);
  }
  function local(query2, error2) {
    queue(Exchange("query", query2, connection2.lease, () => {
      throw error2;
    }));
  }
  function cancel3(query2) {
    if (query2.parts)
      return cancelBatch(query2);
    if (stash && sent[0] && sent[0].query === query2) {
      sent[0].own = Errors.generic("57014", "canceling statement due to user request");
      go();
      return Promise.resolve();
    }
    if (running.has(query2) || sent[0] && sent[0].query === query2 && sent[0].awaiting)
      return query2.aborted = Errors.generic("57014", "canceling statement due to user request"), Promise.resolve();
    const i = pending.findIndex((x2) => x2.query === query2 || x2.for === query2);
    if (i !== -1) {
      const [x2] = pending.splice(i, 1);
      x2 === fence && (fence = null);
      uncost(x2);
      settleError(x2, Errors.generic("57014", "canceling statement due to user request"));
      x2.origin && unfence(x2.origin);
      release();
      return Promise.resolve();
    }
    const x = sent.find((x2) => x2.query === query2 || x2.for === query2);
    if (!x)
      return Promise.resolve();
    query2.cursorFn && (query2.aborted = Errors.generic("57014", "canceling statement due to user request"));
    if (x.describing && (x === sent[0] || !query2.timedOut))
      return x.halted = Errors.generic("57014", "canceling statement due to user request"), x === sent[0] ? cancelling(x) : Promise.resolve();
    if (x === sent[0] && x.completed)
      return expect(x), Promise.resolve();
    if (x === sent[0] && (query2.active || x.for))
      return cancelling(x);
    quiet(x);
    return new Promise((resolve, reject) => x.cancel = { resolve, reject });
  }
  function turn(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    const go2 = () => {
      x.silence = null;
      if (closed || x.done || sent[0] !== x)
        return x.cancel.resolve();
      if (x.completed)
        return expect(x), x.cancel.resolve();
      if (x.awaiting)
        return x.query.aborted = Errors.generic("57014", "canceling statement due to user request"), x.cancel.resolve();
      cancelling(x).then(x.cancel.resolve, x.cancel.reject);
    };
    x.query && x.query.timedOut && options.query_timeout ? x.silence = timers.setTimeout(go2, options.query_timeout * 1e3) : defer(go2);
  }
  function quiet(x) {
    if (!options.cancel_timeout || x.silence)
      return;
    const ms = options.cancel_timeout * 1e3, check = () => {
      x.silence = null;
      const query2 = x.query || x.for;
      if (closed || x.done || !query2 || query2.settled)
        return;
      const idle2 = timers.now() - heard;
      idle2 >= ms ? destroy(Errors.generic("CANCEL_UNANSWERED", "The server sent nothing within cancel_timeout (" + options.cancel_timeout + " seconds) while a canceled query waited, so whether it ran is unknown")) : x.silence = timers.setTimeout(check, ms - idle2);
    };
    x.silence = timers.setTimeout(check, ms);
  }
  function cancelling(x) {
    expect(x);
    connection2.cancelling++;
    return ready.cancel().then(landed, (error2) => {
      landed(true);
      throw error2;
    });
  }
  function landed(done2) {
    connection2.cancelling--;
    if (closed)
      return;
    if (!done2) {
      destroy(Errors.generic(
        "CANCEL_UNANSWERED",
        "The server did not close a cancel request in time, so the connection was closed rather than reused"
      ));
    } else if (!connection2.cancelling) {
      release();
      events.onready(connection2);
    }
  }
  function expect(x) {
    options.cancel_timeout && !x.unanswered && (x.unanswered = timers.setTimeout(() => unanswered(x), options.cancel_timeout * 1e3));
  }
  function unanswered(x) {
    x.unanswered = null;
    const query2 = x.batch ? x.batch.query : x.query || x.for;
    if (closed || x.done && !x.batch || !query2 || query2.settled)
      return;
    destroy(Errors.generic(
      "CANCEL_UNANSWERED",
      "The server did not answer within cancel_timeout (" + options.cancel_timeout + " seconds) after a query was canceled, so whether it ran is unknown"
    ));
  }
  function answered(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    x.unanswered && (!x.batch || x.batch.query.settled) && (timers.clearTimeout(x.unanswered), x.unanswered = null);
  }
  function cancelBatch(query2) {
    const x = sent.find((x2) => x2.batch && x2.batch.query === query2);
    if (x) {
      if (x === sent[0])
        return cancelling(x);
      quiet(x);
      return new Promise((resolve, reject) => x.cancel = { resolve, reject });
    }
    const first2 = pending.find((x2) => x2.batch && x2.batch.query === query2);
    if (first2) {
      first2.own = Errors.generic("57014", "canceling statement due to user request");
      first2.write = () => {
        throw first2.own;
      };
    }
    return Promise.resolve();
  }
  function close2() {
    closing || (connection2.closing = true, closing = new Promise((r) => {
      connection2.onended = r;
      idle() && terminate2();
    }));
    return closing;
  }
  function idle() {
    return sent.length === 0 && pending.length === 0;
  }
  function terminate2() {
    if (closed)
      return connection2.onended && connection2.onended();
    flush2();
    socket.end(Terminate());
  }
  function destroy(error2) {
    closing || (connection2.closing = true, closing = Promise.resolve());
    socket.destroy(error2);
  }
  function onclose(error2) {
    if (closed)
      return;
    out.take();
    connection2.blocker = null;
    fence = null;
    connection2.notables = 0;
    connection2.weight = 0;
    connection2.heavies = 0;
    const head = sent[0], failed2 = head && head.error && head.error.severity === "FATAL" ? head.error : null, fatal = connection2.fatal || failed2;
    connection2.uncertain = !!(fatal && head && head.ends);
    connection2.closed = closed = Errors.connection(closing ? "CONNECTION_DESTROYED" : "CONNECTION_CLOSED", options, ready.host, ready.port);
    closed.cause = fatal || error2 || void 0;
    sent.concat(pending).forEach((x) => x.cancel && x.cancel.resolve());
    sent.splice(0).forEach((x) => {
      x.stream && x.stream.destroy(closed);
      x.own ? settle(x) : failed2 ? settleError(x, x === head ? failed2 : copy(failed2)) : settleError(x, copy(closed));
    });
    pending.splice(0).forEach((x) => x.own ? settle(x) : settleError(x, copy(closed)));
    running.forEach((query2) => query2.settled || query2.reject(decorate(query2, copy(closed))));
    running.clear();
    open2.clear();
    connection2.onended && connection2.onended();
    events.onclose(connection2, closed);
  }
  function decorate(query2, error2) {
    return queryError(error2, query2, options.debug);
  }
  function settleError(x, error2) {
    answered(x);
    x.kind === "describe" ? x.reject(error2) : x.query && !x.query.settled && x.query.reject(decorate(x.query, error2));
  }
  function debug(text3, values2, oids) {
    typeof options.debug === "function" && options.debug(connection2.id, text3, values2, oids);
  }
  function wrote(x) {
    const trace = x.trace;
    traced3++;
    if (x.query && x.query.trace === trace) {
      trace.query = x.text || (x.statement ? x.statement.text : "");
      trace.statement = x.statement ? x.statement.name : "";
      trace.parameters = options.debug && x.query.built ? x.query.built.values : void 0;
    }
    trace.connection = connection2.id;
    trace.host = connection2.host;
    trace.port = connection2.port;
    unflushed.push(trace);
  }
  function stamp() {
    const at2 = now();
    for (const trace of unflushed)
      trace.sent = at2;
    unflushed.length = 0;
  }
  function first() {
    const x = sent[0];
    x && x.trace && x.trace.firstByte === null && (x.trace.firstByte = now());
  }
  function frame(type, x, start2, end) {
    let peeked;
    if (!events.typed && stash === null && (type === 84 || type === 116) && (peeked = peek(type, x, start2, end)) && events.unknown(peeked)) {
      stash = { type, x: Buffer.from(x.subarray(start2, end)) };
      frames.pause();
      return events.need(connection2);
    }
    dispatch(type, x, start2, end);
  }
  function peek(type, x, start2, end) {
    try {
      return type === 84 ? rowDescription(x, start2, end, oidOf) : parameterDescription(x, start2);
    } catch (_) {
      return null;
    }
  }
  function go() {
    if (!stash)
      return;
    const { type, x } = stash;
    at = timers.now();
    dispatch(type, x, 0, x.length);
    stash = null;
    wake();
  }
  function wake() {
    at = timers.now();
    frames.resume();
  }
  function dispatch(type, x, start2, end) {
    traced3 && first();
    try {
      type === 68 ? DataRow(x, start2) : type === 100 ? CopyData2(x, start2, end) : type === 90 ? ReadyForQuery(x, start2) : type === 67 ? CommandComplete(x, start2, end) : type === 50 ? BindComplete() : type === 49 ? ParseComplete() : type === 51 ? null : type === 116 ? ParameterDescription(x, start2) : type === 84 ? RowDescription(x, start2, end) : type === 110 ? NoData() : type === 69 ? ErrorResponse(x, start2, end) : type === 115 ? PortalSuspended() : type === 73 ? EmptyQueryResponse() : type === 65 ? NotificationResponse(x, start2) : type === 78 ? NoticeResponse(x, start2, end) : type === 83 ? ParameterStatus(x, start2) : type === 71 ? CopyInResponse() : type === 72 ? CopyOutResponse() : type === 87 ? CopyBothResponse() : type === 99 ? CopyDone2() : type === 86 ? unsupported("FunctionCallResponse") : type === 118 ? unsupported("NegotiateProtocolVersion") : null;
    } catch (error2) {
      const x2 = sent[0];
      x2 ? fail(x2, error2) : destroy(error2);
    }
    connection2.blocker && !holds(connection2.blocker) && (connection2.blocker = null, release());
    out.length && schedule();
  }
  function fail(x, error2) {
    x.error = x.error || error2;
    x.describing = false;
    x.open = false;
    x.batch ? abort(x) : sync2(x);
  }
  function unsupported(x) {
    sent[0] && fail(sent[0], Errors.notSupported(x));
  }
  function ParseComplete() {
    const x = sent[0], name = x.parses.shift();
    name && x.entry && x.entry.name === name && x.entry.owner === x && x.entry.state === "parsing" && (x.entry.state = "ready");
  }
  function BindComplete() {
    const x = sent[0];
    x.bound = true;
    if (!x.columns && x.entry) {
      x.columns = x.entry.columns;
      x.result.columns = shown(x, x.columns);
    }
  }
  function ParameterDescription(x, start2) {
    const item = sent[0];
    item.params = parameterDescription(x, start2);
    item.statement && item.statement.seen && remember(item);
    item.loose && item.entry && item.entry.owner === item && item.entry.oids === null && (item.entry.oids = item.params);
    logged(item, item.params);
  }
  function remember({ statement: statement2, query: query2, params }) {
    const { oids } = query2.wire.built, seen = statement2.seen.params;
    statement2.seen.params = params.map((x, i) => oids[i] ? seen && seen[i] || 0 : x);
  }
  function RowDescription(x, start2, end) {
    received(sent[0], rowDescription(x, start2, end, column2));
  }
  function NoData() {
    received(sent[0], []);
  }
  function received(x, columns2) {
    if (x.kind === "simple" && x.result.command !== null) {
      x.results.push(x.result);
      x.result = new Result();
    }
    x.columns = columns2;
    x.result.columns = shown(x, columns2);
    if (x.learn) {
      x.learn = false;
      x.entry && x.entry.owner === x && (x.entry.columns = columns2, learned(x.entry, x.statement));
    }
    x.describing && described(x);
  }
  function column2(name, table, number2, type) {
    const parser = events.parser(type), x = {
      name: transform.column.from ? transform.column.from(name) : name,
      parser: parser.identity ? null : parser,
      decode: events.decoder(type, parser),
      table,
      number: number2,
      type
    };
    transform.column.from && (x._name = name);
    return x;
  }
  function shown(x, columns2) {
    if (!x.query || !x.query.untransformed || !columns2)
      return columns2;
    let plain3 = plains.get(columns2);
    plain3 || plains.set(columns2, plain3 = transform.column.from ? columns2.map((c2) => ({ ...c2, name: c2._name })) : columns2.slice());
    return plain3;
  }
  function DataRow(x, start2) {
    const item = sent[0], { query: query2 } = item, raw = query2.isRaw, from = raw !== true && !query2.untransformed ? transform.value.from : null, shape = item.shaped === item.columns ? item.reader : (item.shaped = item.columns, item.reader = query2.ownParsers && raw !== true ? Parsed(shown(item, item.columns), query2.ownParsers, events.decoder) : Rows(shown(item, item.columns))), columns2 = shape.columns, fast = raw !== true && read(shape, !!raw, text2, from), n = columns2.length, result = item.result;
    let row;
    if (fast) {
      row = fast(x, start2 + 7);
    } else {
      row = raw ? new Array(n) : {};
      let i = start2 + 7;
      for (let j = 0; j < n; j++) {
        const length = x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3], column3 = columns2[j];
        i += 4;
        let value2 = null;
        if (length !== -1) {
          value2 = raw === true ? Buffer.from(x.subarray(i, i + length)) : column3.decode ? column3.decode(x, i, i + length) : column3.parser ? column3.parser(text2(x, i, i + length)) : text2(x, i, i + length);
          i += length;
        }
        from && (value2 = from(value2, column3));
        raw ? row[j] = value2 : column3.name === "__proto__" ? own2(row, column3.name, value2) : row[column3.name] = value2;
      }
    }
    const out2 = transform.row.from && !query2.untransformed ? transform.row.from(row) : row;
    query2.forEachFn ? query2.forEachFn(out2, result) : result[result.length] = out2;
  }
  function CommandComplete(x, start2, end) {
    const item = sent[0], { command, count } = commandComplete(x, start2, end), result = item.result;
    result.command = command;
    result.count = count;
    result.state = connection2.backend;
    result.statement = item;
    item.query && (item.query.source = item);
    item.kind === "simple" || (result.columns = result.columns || shown(item, item.columns));
    item.final && (item.stream && Object.assign(item.stream, { count, command }), item.final(), item.final = null);
    item.kind !== "simple" && (item.completed = true);
    if (item.kind === "simple") {
      item.results.push(item.result);
      item.result = new Result();
      return;
    }
    if (item.rows) {
      item.finished = true;
      item.flushing && sync2(item);
      if (result.count || result.length)
        (item.last = new Promise((r) => r(item.query.cursorFn(result)))).catch(noop4);
    }
    item.nosync && !item.error && part2(item);
  }
  function unsafe(item) {
    const error2 = () => Errors.generic("UNSAFE_TRANSACTION", "Only use sql.begin, sql.reserved or max: 1");
    rolling = true;
    item.own = error2();
    sent.forEach((x) => x.kind !== "local" && (x.own = error2()));
    pending.unshift(Exchange("internal", null, null, (x) => (query(out, "rollback"), x.synced = true)));
  }
  function EmptyQueryResponse() {
    const item = sent[0];
    item.kind === "simple" && (item.results.push(item.result), item.result = new Result());
    item.nosync && !item.error && part2(item);
  }
  async function PortalSuspended() {
    const item = sent[0];
    if (!item.flushing)
      return item.suspended = true;
    answered(item);
    try {
      item.awaiting = true;
      const next = await item.query.cursorFn(item.result);
      item.awaiting = false;
      item.result = new Result();
      if (closed || item.synced || sent[0] !== item)
        return;
      if (item.query.aborted)
        throw item.query.aborted;
      next === CLOSE ? (close(out, "P", ""), sync2(item)) : (execute(out, "", item.rows), flush(out), schedule());
    } catch (error2) {
      item.awaiting = false;
      if (closed || item.synced || sent[0] !== item)
        return;
      fail(item, error2);
    }
    refresh();
  }
  function ErrorResponse(x, start2, end) {
    const item = sent[0], error2 = Errors.postgres(error(x, start2, end));
    if (!item)
      return connection2.fatal = error2;
    const stream = item.stream;
    item.stream = null;
    stream && timers.setImmediate(() => stream.destroy(error2));
    item.final && (item.final(error2), item.final = null);
    fail(item, error2);
  }
  function ReadyForQuery(x, start2) {
    connection2.status = status = readyForQuery(x, start2);
    frames.own(false);
    const item = sent.shift();
    options.scheduler && timed(item);
    item.done = true;
    item.open = false;
    item.trace && traced3--;
    item.kind === "internal" && (rolling = false);
    status !== "I" && !rolling && !item.lease && !connection2.lease && options.max !== 1 && unsafe(item);
    connection2.blocker === item && (connection2.blocker = null);
    settle(item);
    item.entry && item.entry.owner === item && (item.entry.owner = null);
    while (sent.length && sent[0].kind === "local")
      settle(sent.shift());
    release();
    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }
    closing && idle() && terminate2();
    events.onready(connection2);
  }
  function settle(x) {
    answered(x);
    settling(x);
    x.batch && answered(x);
  }
  function settling(x) {
    if (x.kind === "internal")
      return;
    if (x.kind === "describe") {
      return x.error ? x.reject(x.error) : x.resolve({ params: x.params || [], columns: x.columns });
    }
    const { query: query2 } = x, cursor = x.origin || (x.portal ? x : null);
    cursor && (x.own || x.error || !x.suspended) && unfence(cursor);
    if (x.own)
      return query2.reject(decorate(query2, x.own));
    if (x.error)
      return failed(x);
    if (x.suspended)
      return suspended(x);
    x.last ? x.last.then(() => query2.settled || finish2(x), (error2) => query2.settled || query2.reject(decorate(query2, error2))) : query2.settled || finish2(x);
  }
  function unfence(cursor) {
    if (!open2.delete(cursor) || open2.size || !fence)
      return;
    fence = null;
    release();
  }
  function failed(x) {
    const entry = x.kind === "query" ? x.entry : null;
    const parsing = x.fresh || entry && entry.owner === x && entry.state === "parsing";
    if (x.error.code === "42P05" && x.kind === "query" && x.statement.name && parsing) {
      entry && drop(entry);
      x.statement.name += "_";
      return retryable(x) ? again(x, null) : settleError(x, x.error);
    }
    if (!entry)
      return settleError(x, x.error);
    if (entry.owner === x && entry.state === "parsing")
      return drop(entry), settleError(x, x.error);
    if (x.bound)
      return settleError(x, x.error);
    if (x.error.code === "26000") {
      drop(entry);
      return retryable(x) ? again(x, null) : settleError(x, x.error);
    }
    if (retryable(x))
      return again(x, x.error);
    stale(entry);
    settleError(x, x.error);
  }
  function stale(entry) {
    prepared.get(entry.name) === entry && (entry.state = "stale");
  }
  function retryable(x) {
    return !x.retried && !x.batch && !x.cancel && !x.query.cancelled && !x.query.cursorFn && !x.streaming && x.lease === connection2.lease && status === "I" && !closing && (sent.length === 0 || !x.lease && options.max !== 1);
  }
  function again(x, original) {
    const retry = Exchange("query", x.query, x.lease, extended);
    retry.statement = x.statement;
    retry.ends = x.ends;
    retry.retried = true;
    retry.original = original;
    retry.previous = x.entry;
    retry.trace = x.trace;
    retry.cost = x.cost;
    if (sent.length)
      return queue(retry);
    pending.unshift(retry);
    release();
  }
  function suspended(x) {
    const cursor = x.origin || x, { query: query2 } = x;
    running.add(query2);
    new Promise((r) => r(query2.cursorFn(x.result))).then((next) => {
      running.delete(query2);
      if (query2.settled)
        return unfence(cursor);
      queue(step(cursor, next === CLOSE || !!query2.aborted, query2.aborted || null));
    }, (error2) => {
      running.delete(query2);
      if (query2.settled)
        return unfence(cursor);
      queue(step(cursor, true, error2));
    });
  }
  function step(cursor, end, failure) {
    const x = Exchange("step", cursor.query, cursor.lease, stepped);
    x.origin = cursor;
    x.statement = cursor.statement;
    x.entry = cursor.entry;
    x.columns = cursor.columns;
    x.portal = cursor.portal;
    x.rows = cursor.rows;
    x.end = end;
    x.failure = failure;
    return x;
  }
  function stepped(x) {
    const cursor = x.origin;
    if (connection2.lease !== cursor.lease || cursor.epoch !== epoch2) {
      if (x.failure)
        throw x.failure;
      if (!x.end)
        throw outlived();
      return skip;
    }
    x.own = x.failure;
    x.end ? close(out, "P", x.portal) : execute(out, x.portal, x.rows);
    sync2(x);
  }
  function outlived() {
    return Errors.generic("UNSAFE_TRANSACTION", "The cursor outlived its transaction");
  }
  function finish2(x) {
    const { query: query2 } = x;
    if (x.kind === "simple") {
      x.result.command !== null && x.results.push(x.result);
      const results = x.results;
      return query2.resolve(results.length > 1 ? results : results[0] || x.result);
    }
    query2.resolve(x.result);
  }
  function NotificationResponse(x, start2) {
    const { pid, channel, payload } = notification(x, start2);
    events.onnotify && guard(events.onnotify, channel, payload, pid);
  }
  function guard(fn, ...xs) {
    try {
      fn(...xs);
    } catch (error2) {
      noop4(error2);
    }
  }
  function NoticeResponse(x, start2, end) {
    const notice = error(x, start2, end);
    listened(channels.notice) && channels.notice.publish({
      notice,
      connection: connection2.id,
      host: connection2.host,
      port: connection2.port,
      database: options.database
    });
    options.onnotice ? guard(options.onnotice, notice) : options.onnotice === false || console.log(notice);
  }
  function ParameterStatus(x, start2) {
    const [k, v] = parameterStatus(x, start2);
    connection2.parameters[k] = v;
    events.onparameter && guard(events.onparameter, k, v);
  }
  function writeData(chunk, callback) {
    const mark = out.length;
    try {
      copyData(out, chunk);
    } catch (error2) {
      out.truncate(mark);
      return callback(error2);
    }
    flush2() ? callback() : drained = callback;
  }
  function writable(item) {
    return {
      autoDestroy: true,
      write(chunk, encoding, callback) {
        writeData(chunk, callback);
      },
      destroy(error2, callback) {
        callback(error2);
        item.stream = null;
        if (!item.copied && !closed && !item.error) {
          copyFail(out, (error2 || "The COPY stream was destroyed") + "");
          item.copied = true;
          item.open = false;
          schedule(true);
          refresh();
        }
      },
      final(callback) {
        copyDone(out);
        item.copied = true;
        item.open = false;
        item.final = callback;
        schedule(true);
        refresh();
      }
    };
  }
  function CopyInResponse() {
    const item = sent[0];
    item.stream = new Stream.Writable(writable(item));
    item.query.resolve(item.stream);
  }
  function readable(item) {
    return () => {
      item.wanted = true;
      if (!frames.paused())
        return;
      wake();
      frames.paused() || socket.resume();
    };
  }
  function abandoned(item) {
    return (error2, callback) => {
      callback(error2);
      if (!item.stream)
        return;
      item.stream = null;
      if (frames.paused()) {
        wake();
        frames.paused() || socket.resume();
      }
    };
  }
  function CopyOutResponse() {
    const item = sent[0];
    item.stream = new Stream.Readable({ read: readable(item), destroy: abandoned(item) });
    item.open = false;
    frames.own(true);
    item.query.resolve(item.stream);
  }
  function CopyBothResponse() {
    const item = sent[0];
    item.stream = new Stream.Duplex({ ...writable(item), read: readable(item) });
    frames.own(true);
    item.query.resolve(item.stream);
  }
  function CopyData2(x, start2, end) {
    const item = sent[0];
    if (!item.stream)
      return;
    item.wanted = false;
    if (!item.stream.push(frames.owns(x) ? x.subarray(start2 + 5, end) : Buffer.from(x.subarray(start2 + 5, end))) && !item.wanted) {
      frames.pause();
      socket.pause();
    }
  }
  function CopyDone2() {
    frames.own(false);
    const item = sent[0];
    item.stream && item.stream.push(null);
    item.stream = null;
  }
}
function oidOf(name, table, number2, type) {
  return type;
}
function copy(error2) {
  const x = Object.create(Object.getPrototypeOf(error2), Object.getOwnPropertyDescriptors(error2));
  Object.defineProperty(x, "stack", { value: error2.stack, writable: true, configurable: true });
  ["query", "parameters", "args", "types"].forEach((k) => delete x[k]);
  return x;
}
function key(name) {
  const x = JSON.stringify(String(name));
  return name === "__proto__" ? "[" + x + "]" : x;
}
function own2(row, name, value2) {
  Object.defineProperty(row, name, { value: value2, writable: true, enumerable: true, configurable: true });
}
function Exchange(kind2, query2, lease, write) {
  return {
    kind: kind2,
    query: query2,
    lease,
    write,
    trace: query2 && query2.trace || null,
    statement: null,
    text: "",
    entry: null,
    fresh: null,
    previous: null,
    parses: [],
    values: null,
    params: null,
    columns: null,
    shaped: null,
    reader: null,
    result: new Result(),
    results: null,
    origin: null,
    portal: "",
    rows: 0,
    end: false,
    failure: null,
    flushing: false,
    streaming: false,
    open: false,
    alone: !!(query2 && query2.alone),
    describing: false,
    learn: false,
    batch: null,
    nosync: false,
    aborted: false,
    flushed: false,
    loose: false,
    gate: false,
    later: false,
    formats: null,
    verify: false,
    synced: false,
    bound: false,
    suspended: false,
    finished: false,
    done: false,
    ends: false,
    epoch: 0,
    retried: false,
    original: null,
    error: null,
    own: null,
    cancel: null,
    halted: null,
    unanswered: null,
    silence: null,
    completed: false,
    for: null,
    stream: null,
    copied: false,
    wanted: false,
    final: null,
    resolve: null,
    reject: null,
    cost: void 0
  };
}
function dated(oid) {
  return oid === 1184 || oid === 1114 || oid === 1082;
}
function Entry(name, owner2, oids) {
  return { name, owner: owner2, oids, columns: null, serializers: null, binary: null, binaryOf: null, state: "parsing", version: -1 };
}
function Rows(columns2) {
  let state = states.get(columns2);
  if (state === void 0) {
    state = {
      columns: columns2,
      seen: 0,
      object: null,
      array: null,
      variants: null,
      compilable: compiles && columns2.length <= 512 && !columns2.some((x) => String(x.name) === "__proto__")
    };
    states.set(columns2, state);
  }
  return state;
}
function Parsed(columns2, parsers, decoder) {
  const state = Rows(columns2), list = columns2.map(
    typeof parsers === "function" ? (c2, i) => parsers(c2, i) || null : (c2) => c2.type in parsers ? parsers[c2.type] || null : c2.parser
  );
  if (list.every((x, i) => x === columns2[i].parser))
    return state;
  const variants = state.variants || (state.variants = []), found = variants.find((v) => v.list.every((x, i) => x === list[i]));
  if (found)
    return found.state;
  const variant = { list, state: Rows(columns2.map((c2, i) => list[i] === c2.parser ? c2 : { ...c2, parser: list[i], decode: list[i] && decoder(c2.type, list[i]) })) };
  variants.length === variety && variants.shift();
  variants.push(variant);
  return variant.state;
}
function read(state, array, text3, from) {
  const key2 = array ? "array" : "object";
  if (state[key2] !== null)
    return state[key2];
  if (!state.compilable || ++state.seen < after)
    return null;
  try {
    return state[key2] = compile(state.columns, array, text3, from);
  } catch (_) {
    compiles = state.compilable = false;
    return null;
  }
}
function compile(columns2, array, text3, from) {
  const locals = [], body = ["let l = 0"], at = "x, i, i + l";
  columns2.forEach((c2, j) => {
    c2.decode ? locals.push("d" + j + " = c[" + j + "].decode") : c2.parser && locals.push("p" + j + " = c[" + j + "].parser");
    const value2 = c2.decode ? "d" + j + "(" + at + ")" : c2.parser ? "p" + j + "(text(" + at + "))" : "text(" + at + ")";
    body.push(
      "l = (x[i] << 24) | (x[i + 1] << 16) | (x[i + 2] << 8) | x[i + 3]",
      "i += 4",
      "let v" + j + " = null",
      "l !== -1 && (v" + j + " = " + value2 + ", i += l)",
      from ? "v" + j + " = from(v" + j + ", c[" + j + "])" : ""
    );
  });
  body.push(
    array ? "return [" + columns2.map((c2, j) => "v" + j).join(",") + "]" : "return {" + columns2.map((c2, j) => key(c2.name) + ":v" + j).join(",") + "}"
  );
  return new Function(
    "c",
    "text",
    "from",
    // eslint-disable-line
    (locals.length ? "const " + locals.join(", ") + "\n" : "") + "return function row(x, i) {\n" + body.filter(Boolean).join("\n") + "\n}"
  )(columns2, text3, from);
}

// nm/node_modules/postgres/src/pool.js
var begins = /\bbegin\b/i;
var noop5 = () => {
};
var starts = /\bstart\b/gi;
var transaction = /^transaction\b/i;
function Pool(options, types2) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2, now: now2 } = options.timers, statements = Statements(options.scheduler), connections = /* @__PURE__ */ new Set(), list = [], waiting = Queue(), events = {
    parser: types2.parser,
    decoder: types2.decoder,
    binary: types2.binary,
    serializer: types2.serializer,
    plain: types2.plain,
    onready,
    onclose,
    onnotify: options.onnotify,
    onparameter,
    ontimed,
    typed: options.fetch_types === false,
    unknown: (oids) => !typesLoaded && types2.unknown(oids),
    need
  }, work = { fast: 0, slow: 0, at: 0 };
  const signal = { aborted: false, sockets: /* @__PURE__ */ new Set() }, replacing = [], eager = types2.named || !!options.eager_types, paused = /* @__PURE__ */ new Set();
  let opening = 0, ending2 = null, used = false, endTimer = null, retries = 0, failingSince = null, nextAttempt = 0, retryTimer = null, typesLoaded = options.fetch_types === false, typesError = null, typesFailed = 0, failure = null, typesLoading = false, retryTypes = null, typeRetries = 0, typesFailing = null;
  const pool = {
    query: query2,
    lease,
    withdraw,
    cancel: cancel3,
    end,
    close: close2,
    stats() {
      return {
        connections: connections.size,
        opening,
        idle: [...connections].filter((x) => inflight(x) === 0 && !x.lease).length,
        leased: [...connections].filter((x) => x.lease).length,
        waiting: waiting.length
      };
    }
  };
  return pool;
  function query2(q, lease2) {
    options.query_timeout && !q.timer && !q.settled && !q.cursorFn && !q.streaming && deadline(q);
    if (ending2 && !lease2)
      return q.reject(queryError(Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]), q, options.debug));
    if (q.parts)
      return batch(q, lease2);
    let built;
    try {
      built = q.build();
    } catch (error2) {
      return unbuilt(q, error2, lease2);
    }
    const free = !lease2 && options.max !== 1;
    if (q.options.simple && !built.values.length) {
      const known = (free || options.scheduler) && statements.known(built.text);
      q.alone = free && alone(known);
      options.scheduler && (q.cost = known);
      return place({ q, simple: built.text, exclusive: !!q.streaming || q.alone }, lease2);
    }
    if (q.onlyDescribe)
      return describeOnly(q, built, lease2);
    const statement2 = statements.get(built, options.prepare && q.options.prepare !== false);
    q.alone = free && alone(statement2.live ? statement2 : statements.known(built.text));
    q.wire = { statement: statement2, built };
    options.scheduler && (q.cost = statement2.cost);
    place({ q, statement: statement2, typed: !typesLoaded && unknown2(built.oids), exclusive: !!q.cursorFn || !!q.streaming || q.alone }, lease2);
  }
  function unknown2(oids) {
    for (let i = 0; i < oids.length; i++) {
      if (oids[i] && !types2.known(oids[i]))
        return true;
    }
    return false;
  }
  function deadline(q) {
    q.timer = setTimeout2(() => {
      q.timer = null;
      q.settled || (q.timedOut = true, cancel3(q).catch(noop5));
    }, options.query_timeout * 1e3);
  }
  function batch(q, lease2) {
    const parts2 = q.parts;
    if (!parts2.length)
      return q.resolve([]);
    for (let i = 0; i < parts2.length; i++) {
      try {
        parts2[i].build();
      } catch (error2) {
        error2 && typeof error2 === "object" && (error2.index = i);
        return unbuilt(q, error2, lease2);
      }
    }
    parts2.forEach((x) => {
      const built = x.built;
      x.wire = { statement: statements.get(built, options.prepare && x.options.prepare !== false), built };
    });
    const run3 = (c2) => (q.connection = c2, c2.batch(q, parts2), q.onwrite && q.onwrite());
    place({ q, run: run3, typed: !typesLoaded && parts2.some((x) => unknown2(x.built.oids)) }, lease2);
  }
  function describeOnly(q, built, lease2) {
    const statement2 = { name: "", text: built.text, oids: built.oids, columns: null }, run3 = (c2) => (q.connection = c2, c2.describe(statement2, built.oids, q).then(
      ({ params, columns: columns2 }) => q.resolve({ string: built.text, types: params, name: "", columns: columns2 }),
      (error2) => q.reject(queryError(error2, q, options.debug))
    ), q.onwrite && q.onwrite());
    lease2 ? run3(lease2.connection) : place({ run: run3, q, reject: (error2) => q.reject(queryError(error2, q, options.debug)) });
  }
  function unbuilt(q, error2, lease2) {
    error2 = queryError(error2, q, options.debug);
    if (!lease2 || lease2.released || lease2.connection.closed)
      return q.reject(error2);
    q.connection = lease2.connection;
    lease2.connection.local(q, error2);
    q.onwrite && q.onwrite();
  }
  function place(job, lease2) {
    used = true;
    const missing = !lease2 && retype();
    if (missing)
      return reject(job, missing);
    if (job.q && job.q.cancelled) {
      job.q.reject(queryError(Errors.generic("57014", "canceling statement due to user request"), job.q, options.debug));
      return job.q.onwrite && job.q.onwrite();
    }
    if (lease2) {
      return lease2.connection.closed ? job.q.reject(queryError(lease2.connection.closed, job.q, options.debug)) : lease2.released ? job.q.reject(queryError(ended(lease2), job.q, options.debug)) : run2(lease2.connection, job);
    }
    if (signal.aborted)
      return reject(job, Errors.connection("CONNECTION_DESTROYED", options, options.host[0], options.port[0]));
    if (failingFast())
      return reject(job, copy2(failure.error));
    const c2 = waiting.length === 0 && pick(job);
    if (c2)
      return run2(c2, job);
    waiting.push(wait(job));
    drain();
  }
  function wait(job) {
    if (!options.queue_timeout)
      return job;
    job.timer = setTimeout2(() => {
      job.timer = null;
      waiting.remove((x) => x === job) && reject(job, Errors.generic(
        "QUEUE_TIMEOUT",
        "Waited more than " + options.queue_timeout + " seconds for a connection"
      ));
    }, options.queue_timeout * 1e3);
    typeof job.timer.unref === "function" && job.timer.unref();
    return job;
  }
  function started(job) {
    job.timer && (clearTimeout2(job.timer), job.timer = null);
  }
  function run2(c2, job) {
    started(job);
    hold(c2);
    if (job.run)
      return job.run(c2);
    job.q.connection = c2;
    job.simple !== void 0 ? c2.simple(job.q, job.simple) : c2.send(job.q);
    job.q.onwrite && job.q.onwrite();
  }
  function drain() {
    while (waiting.length) {
      const job = waiting.peek(), c2 = pick(job);
      if (!c2 && !copying(job))
        break;
      waiting.shift();
      !c2 ? reject(job, Errors.generic("COPY_IN_PROGRESS", "You cannot execute queries during copy")) : job.lease ? grant(c2, job) : run2(c2, job);
    }
    waiting.length && listened(channels.pool) && event("wait", null, { waiting: waiting.length });
    grow();
  }
  function plain3(job) {
    return !!job.q && !job.lease && !job.exclusive && !job.run;
  }
  function copying(job) {
    if (!job.q || connections.size + opening < options.max || connections.size === 0)
      return false;
    for (let i = 0; i < list.length; i++) {
      const x = list[i].blocker;
      if (!(x && x.streaming && x.open))
        return false;
    }
    return true;
  }
  function pick(job) {
    const statement2 = job.statement, any = !statement2 || !statement2.name, pipelined = !job.lease && !job.exclusive;
    if (!typesLoaded && (eager ? job.lease || job.typed : job.typed))
      return eager || need(), null;
    let best = null, load = 0, free = false, soon = false, notables = false;
    for (let i = 0; i < list.length; i++) {
      const c2 = list[i];
      c2.loading && !c2.closed && (soon = true);
      c2.notables > 0 && (notables = true);
      const n = usable(c2) ? inflight(c2) : -1;
      if (n === 0 || n === 1 && typing(c2)) {
        if (any || c2.prepared.has(statement2.name))
          return c2;
        free || (best = c2, load = n, free = true);
      } else if (n > 0 && pipelined && n < options.max_pipeline && (!best || n < load)) {
        best = c2;
        load = n;
      }
    }
    if (free)
      return best;
    if (soon || connections.size + opening < options.max && (!failingSince || now2() >= nextAttempt))
      return null;
    best && options.scheduler && job.q && (notables || needed(job)) && (best = scheduled(job) || best);
    return best && opening && inflight(best) >= Math.ceil(waiting.length / (opening + 1)) ? null : best;
  }
  function needed(job) {
    return !job.q.cost || job.q.cost.est === void 0 || job.q.cost.est >= notable;
  }
  function scheduled(job) {
    const t = now2(), e = job.q.cost ? job.q.cost.est : void 0;
    if (e === void 0 || e < slow)
      return soonest(t, Infinity, false);
    let heavy = 0;
    for (let i = 0; i < list.length; i++)
      list[i].heavies > 0 && inflight(list[i]) && heavy++;
    decay(t);
    const reserve = Math.max(1, Math.min(Math.ceil(work.fast / 2e3 * 1.5) + 1, connections.size - Math.ceil(work.slow / 2e3)));
    return heavy < connections.size - reserve ? soonest(t, Infinity, false) : soonest(t, 2 * e, true) || soonest(t, Infinity, false);
  }
  function soonest(t, most, heavy) {
    let best = null, value2 = Infinity, ties = 0;
    for (let i = 0; i < list.length; i++) {
      const c2 = list[i], v = usable(c2) && inflight(c2) < options.max_pipeline && (!heavy || c2.heavies > 0) ? backlog(c2, t) : Infinity;
      if (v <= most && v < value2)
        best = c2, value2 = v, ties = 1;
      else if (v <= most && v === value2 && v !== Infinity && Math.random() * ++ties < 1)
        best = c2;
    }
    return best;
  }
  function ontimed(sample, t) {
    decay(t);
    sample < slow ? work.fast += sample : work.slow += sample;
  }
  function decay(t) {
    const d2 = Math.exp((work.at - t) / 2e3);
    work.fast *= d2;
    work.slow *= d2;
    work.at = t;
  }
  function grow() {
    if (ending2 && waiting.length === 0)
      return;
    if (failingSince !== null) {
      if (opening || !waiting.length || retryTimer || [...connections].some((x) => x.loading))
        return;
      const wait2 = nextAttempt - now2();
      return wait2 > 0 ? retryTimer = setTimeout2(() => (retryTimer = null, grow()), wait2) : connect2();
    }
    let loading = 0;
    for (const c2 of connections)
      c2.loading && loading++;
    const wanted = Math.max(
      Math.min(waiting.length - opening - loading, options.max - connections.size - opening),
      used && !ending2 ? Math.min(options.min, options.max) - connections.size - opening : 0
    );
    for (let i = 0; i < wanted; i++)
      connect2();
  }
  function connect2() {
    opening++;
    retryTimer && (clearTimeout2(retryTimer), retryTimer = null);
    (options.open || open)(options, signal, replacing.length ? replacing.shift() : 0).then(opened, failed);
  }
  function copy2(error2) {
    if (!error2 || typeof error2 !== "object")
      return error2;
    const x = Object.create(Object.getPrototypeOf(error2), Object.getOwnPropertyDescriptors(error2));
    Object.defineProperty(x, "stack", { value: error2.stack, writable: true, configurable: true });
    ["query", "parameters", "args", "types"].forEach((k) => delete x[k]);
    return x;
  }
  function failingFast() {
    return !!failure && retries > 1 && opening === 0 && now2() < nextAttempt && stuck();
  }
  function stuck() {
    for (const c2 of connections) {
      if (!c2.lease)
        return false;
    }
    return true;
  }
  function opened(ready) {
    opening--;
    if (signal.aborted || ending2 && waiting.length === 0) {
      ready.socket.destroy();
      return finishing();
    }
    Object.entries(ready.parameters).forEach(([k, v]) => onparameter(k, v));
    const c2 = Connection(ready, options, events);
    c2.index = ready.index || 0;
    connections.add(c2);
    list.push(c2);
    lifetime(c2);
    listened(channels.pool) && event("open", c2);
    typesLoaded || !eager || (typesLoading ? c2.loading = true : loadTypes(c2));
    c2.loading || c2.typing || eager && typesLoading || recovered();
    drain();
  }
  function recovered() {
    retries = 0;
    failingSince = null;
    failure = null;
  }
  function need(c2) {
    c2 && paused.add(c2);
    if (typesLoaded)
      return resume();
    if (typesLoading)
      return;
    typesLoading = true;
    const idle2 = [...connections].find((x) => !paused.has(x) && usable(x) && inflight(x) === 0);
    idle2 ? fetched(types2.load(runner(idle2))) : (options.open || open)(options, signal, 0).then((ready) => {
      const c3 = Connection(ready, options, {
        ...events,
        onready: noop5,
        onclose: () => signal.sockets.delete(ready.socket),
        onparameter: noop5,
        ontimed: noop5,
        need: noop5
      });
      signal.sockets.add(ready.socket);
      signal.aborted && c3.destroy();
      fetched(types2.load(runner(c3)).finally(() => c3.closed || c3.close()));
    }, (error2) => fetched(Promise.reject(error2)));
  }
  function fetched(loading) {
    let failure2 = null;
    loading.then(() => typesLoaded = true, (error2) => answered(error2) ? typesLoaded = true : failure2 = error2).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      if (typesLoaded) {
        typeRetries = 0;
        typesFailing = null;
        return resume();
      }
      if (signal.aborted)
        return;
      typesFailing === null && (typesFailing = now2());
      typeRetries++;
      if (options.connect_timeout && now2() - typesFailing >= options.connect_timeout * 1e3) {
        typeRetries = 0;
        typesFailing = null;
        return [...paused].forEach((x) => {
          paused.delete(x);
          x.destroy(failure2 || Errors.connection("CONNECTION_CLOSED", options, x.host, x.port));
        });
      }
      const wait2 = 1e3 * (typeof options.backoff === "function" ? options.backoff(typeRetries) : options.backoff);
      paused.size && (retryTypes = setTimeout2(() => (retryTypes = null, need()), wait2));
    });
  }
  function answered(error2) {
    return error2 instanceof PostgresError && !/^(08|57P)/.test(error2.code);
  }
  function resume() {
    const xs = [...paused];
    paused.clear();
    xs.forEach((x) => x.closed || x.go());
    drain();
  }
  function runner(c2) {
    return (text3) => new Promise((resolve, reject2) => {
      const q = new Query([text3], [], Object.assign(() => {
      }, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject2);
      bound(c2, q);
      c2.simple(q, text3);
    });
  }
  function bound(c2, q) {
    if (!options.query_timeout)
      return;
    const timer = setTimeout2(() => q.settled || c2.cancel(q).catch(noop5), options.query_timeout * 1e3);
    q.watch(() => clearTimeout2(timer), () => clearTimeout2(timer));
  }
  function retype() {
    if (!typesError)
      return null;
    if (now2() - typesFailed < 1e3)
      return copy2(typesError);
    typesError = null;
    connections.forEach((x) => x.loading = true);
    [...connections].some((x) => !x.closed && (loadTypes(x), true));
    return null;
  }
  function loadTypes(c2) {
    hold(c2);
    typesLoading = true;
    c2.loading = types2.named;
    c2.typing = null;
    types2.load((text3) => new Promise((resolve, reject2) => {
      const q = new Query([text3], [], Object.assign(() => {
      }, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject2);
      types2.named || (c2.typing = q);
      bound(c2, q);
      c2.simple(q, text3);
    })).then(
      () => typesLoaded = true,
      (error2) => answered(error2) ? typesLoaded = true : error2 && error2.code === "TYPE_NOT_FOUND" && (typesError = error2, typesFailed = now2())
    ).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      c2.typing = null;
      connections.forEach((x) => x.loading = !typesLoaded && !typesError);
      (typesLoaded || typesError) && recovered();
      typesError ? waiting.take().forEach((job) => reject(job, copy2(typesError))) : typesLoaded || [...connections].some((x) => !x.closed && !x.typing && (loadTypes(x), true));
      drain();
    });
  }
  function failed(error2) {
    opening--;
    if (signal.aborted)
      return finishing();
    attempted(error2);
    ending2 ? finishing() : grow();
  }
  function attempted(error2) {
    failingSince === null && (failingSince = now2());
    retries++;
    nextAttempt = now2() + 1e3 * (typeof options.backoff === "function" ? options.backoff(retries) : options.backoff);
    const transient = !!error2 && (error2.code === "CONNECTION_CLOSED" || error2.code === "53300"), expired = options.connect_timeout && now2() - failingSince >= options.connect_timeout * 1e3;
    failure = !transient || expired ? { error: error2 } : null;
    stuck() && opening === 0 && (failure || ending2) && waiting.take().forEach((job, i) => reject(job, i ? copy2(error2) : error2));
  }
  function reject(job, error2) {
    started(job);
    job.lease ? job.reject(error2) : job.q ? job.q.reject(queryError(error2, job.q, options.debug)) : job.reject(error2);
  }
  function lifetime(c2) {
    const life = typeof options.max_lifetime === "function" ? options.max_lifetime() : options.max_lifetime;
    life && (c2.lifeTimer = unref(setTimeout2(() => {
      c2.retiring = true;
      inflight(c2) === 0 && !c2.lease && c2.close();
    }, life * 1e3)));
    idle(c2);
  }
  function event(name, c2, extra) {
    channels.pool.publish({
      event: name,
      connection: c2 ? c2.id : null,
      host: c2 ? c2.host : null,
      port: c2 ? c2.port : null,
      database: options.database,
      stats: pool.stats(),
      ...extra
    });
  }
  function idle(c2) {
    listened(channels.pool) && event("idle", c2);
    if (inflight(c2) || c2.lease)
      return;
    options.unref_sockets && !c2.loading && waiting.length === 0 && c2.unref();
    if (!options.idle_timeout)
      return;
    c2.idleSince = now2();
    c2.idleTimer || (c2.idleTimer = unref(setTimeout2(() => idled(c2), options.idle_timeout * 1e3)));
  }
  function hold(c2) {
    options.unref_sockets && c2.ref();
  }
  function unref(timer) {
    options.unref_sockets && timer && typeof timer.unref === "function" && timer.unref();
    return timer;
  }
  function idled(c2) {
    c2.idleTimer = null;
    if (inflight(c2) || c2.lease || c2.closed)
      return;
    if (connections.size <= options.min)
      return;
    const left = options.idle_timeout * 1e3 - (now2() - c2.idleSince);
    left >= 1 ? c2.idleTimer = unref(setTimeout2(() => idled(c2), left)) : c2.close();
  }
  function onready(c2) {
    if (c2.releasing) {
      if (inflight(c2))
        return;
      c2.releasing = false;
      if (c2.status !== "I")
        return c2.close();
    }
    if (inflight(c2) === 0 && !c2.lease && (c2.retiring || ending2 && waiting.length === 0))
      return c2.close();
    idle(c2);
    while (waiting.length > connections.size + opening && usable(c2) && inflight(c2) < options.max_pipeline && plain3(waiting.peek()))
      run2(c2, waiting.shift());
    waiting.length && !c2.lease && inflight(c2) < options.max_pipeline && drain();
    ending2 && waiting.length === 0 && finishing();
  }
  function onclose(c2, error2) {
    connections.delete(c2) && list.splice(list.indexOf(c2), 1);
    (c2.loading || c2.typing) && !signal.aborted && attempted(copy2(error2));
    paused.delete(c2);
    ending2 || replacing.push((c2.index + 1) % (options.path ? 1 : options.host.length));
    replacing.length > options.max && replacing.shift();
    c2.retired && c2.retired.forEach((r) => r());
    c2.idleTimer && clearTimeout2(c2.idleTimer);
    c2.lifeTimer && clearTimeout2(c2.lifeTimer);
    c2.lease && c2.lease.onclose && c2.lease.onclose(
      error2.cause && error2.cause.severity === "FATAL" && !c2.uncertain ? error2.cause : error2.code === "CONNECTION_DESTROYED" ? Errors.connection("CONNECTION_CLOSED", options, c2.host, c2.port) : error2
    );
    options.onclose && options.onclose(c2.id, error2);
    listened(channels.pool) && event("close", c2, { error: error2 });
    connections.size === 0 && opening === 0 && statements.clear();
    drain();
    ending2 && finishing();
  }
  function onparameter(k, v) {
    options.parameters[k] !== v && (options.parameters[k] = v, options.onparameter && options.onparameter(k, v));
  }
  async function lease(kind2, handle) {
    used = true;
    await 1;
    if (handle && handle.cancelled)
      throw withdrawn(kind2);
    if (ending2)
      throw Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]);
    if (failingFast())
      throw copy2(failure.error);
    const missing = retype();
    if (missing)
      throw missing;
    return new Promise((resolve, reject2) => {
      const job = wait({ lease: true, kind: kind2, resolve, reject: reject2, queued: listened(channels.pool) ? now2() : 0 });
      handle && (handle.job = job);
      waiting.push(job);
      drain();
    });
  }
  function grant(c2, job) {
    started(job);
    hold(c2);
    c2.idleTimer && (clearTimeout2(c2.idleTimer), c2.idleTimer = null);
    let chain = Promise.resolve(), released = false, lost;
    const queries = /* @__PURE__ */ new Set(), closed = new Promise((_, reject2) => lost = reject2);
    closed.catch(() => {
    });
    const x = {
      kind: job.kind,
      error: null,
      connection: c2,
      closed,
      released: false,
      send(q) {
        if (c2.closed)
          return q.reject(queryError(c2.closed, q, options.debug));
        if (released)
          return q.reject(queryError(ended(x), q, options.debug));
        queries.add(q);
        chain = chain.then(() => new Promise((resolve) => {
          const done2 = () => (queries.delete(q), resolve());
          q.onwrite = resolve;
          q.watch(done2, done2);
          query2(q, x);
        }));
      },
      cancel() {
        return Promise.all([...queries].filter((y) => !y.settled).map(cancel3)).then(noop5);
      },
      release() {
        if (released)
          return;
        x.released = released = true;
        queries.clear();
        c2.lease === x && (c2.lease = null);
        listened(channels.pool) && event("release", c2, { kind: job.kind });
        if (c2.closed)
          return;
        if (inflight(c2))
          return c2.releasing = true;
        c2.status === "I" ? onready(c2) : c2.close();
      },
      onclose(error2) {
        x.error = error2;
        lost(error2);
      }
    };
    c2.lease = x;
    listened(channels.pool) && event("lease", c2, { kind: job.kind, waited: job.queued ? now2() - job.queued : 0 });
    job.resolve(x);
  }
  function ended(lease2) {
    return Errors.generic("UNSAFE_TRANSACTION", "The " + lease2.kind + " has ended");
  }
  function withdraw(handle) {
    handle.cancelled = true;
    const job = handle.job;
    job && waiting.remove((x) => x === job) && reject(job, withdrawn(job.kind));
    return Promise.resolve();
  }
  function withdrawn(kind2) {
    return Errors.generic("57014", "canceling the " + kind2 + " waiting for a connection due to user request");
  }
  function cancel3(q) {
    if (waiting.remove((x) => x.q === q && (started(x), true))) {
      q.reject(queryError(Errors.generic("57014", "canceling statement due to user request"), q, options.debug));
      return Promise.resolve();
    }
    if (q.connection)
      return q.connection.cancel(q);
    q.cancelled = true;
    return Promise.resolve();
  }
  function end({ timeout = null } = {}) {
    if (ending2)
      return ending2;
    ending2 = new Promise((resolve) => {
      pool.ended = resolve;
      timeout !== null && (endTimer = setTimeout2(destroy, timeout * 1e3));
      retryTimer && (clearTimeout2(retryTimer), retryTimer = null);
      Promise.resolve().then(finishing);
    });
    return ending2;
  }
  function finishing() {
    if (!pool.ended)
      return;
    if (waiting.length === 0)
      connections.forEach((c2) => inflight(c2) === 0 && !c2.lease && c2.close());
    if (connections.size === 0 && opening === 0 && waiting.length) {
      const error2 = Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]);
      waiting.take().forEach((job) => reject(job, error2));
    }
    if (connections.size === 0 && (opening === 0 || signal.aborted) && waiting.length === 0) {
      endTimer && clearTimeout2(endTimer);
      retryTimer && clearTimeout2(retryTimer);
      retryTypes && clearTimeout2(retryTypes);
      const resolve = pool.ended;
      pool.ended = null;
      resolve();
    }
  }
  function destroy() {
    endTimer = null;
    signal.aborted = true;
    signal.sockets.forEach((x) => x.destroy());
    const error2 = Errors.connection("CONNECTION_DESTROYED", options, options.host[0], options.port[0]);
    waiting.take().forEach((job) => reject(job, error2));
    connections.forEach((c2) => c2.destroy());
    connections.size === 0 && finishing();
  }
  function close2() {
    used = false;
    return Promise.all([...connections].map(
      (c2) => c2.lease ? new Promise((r) => (c2.retiring = true, (c2.retired || (c2.retired = [])).push(r))) : c2.close()
    ));
  }
}
var Waiting = class {
  constructor() {
    this.xs = [];
    this.head = 0;
  }
  get length() {
    return this.xs.length - this.head;
  }
  push(x) {
    return this.xs.push(x);
  }
  peek() {
    return this.xs[this.head];
  }
  shift() {
    const xs = this.xs, x = xs[this.head];
    xs[this.head++] = void 0;
    this.head === xs.length ? (this.xs = [], this.head = 0) : this.head > 1024 && this.head * 2 > xs.length && (this.xs = xs.slice(this.head), this.head = 0);
    return x;
  }
  take() {
    const all = this.xs.slice(this.head);
    this.xs = [];
    this.head = 0;
    return all;
  }
  remove(fn) {
    for (let i = this.head; i < this.xs.length; i++) {
      if (fn(this.xs[i]))
        return this.xs.splice(i, 1), true;
    }
    return false;
  }
};
function Queue() {
  return new Waiting();
}
var limit2 = 2e3;
function alone(x) {
  return x.alone === void 0 ? x.alone = opens(x.text) : x.alone;
}
function opens(text3) {
  if (begins.test(text3))
    return true;
  starts.lastIndex = 0;
  let match;
  while (match = starts.exec(text3)) {
    const from = match.index + 5;
    let i = from;
    while (true) {
      while (i < text3.length && /\s/.test(text3[i]))
        i++;
      if (text3[i] !== "/" || text3[i + 1] !== "*")
        break;
      const end = text3.indexOf("*/", i + 2);
      if (end === -1)
        return false;
      i = end + 2;
    }
    if (i > from && transaction.test(text3.slice(i, i + 12)))
      return true;
    starts.lastIndex = Math.max(starts.lastIndex, i);
  }
  return false;
}
function Statements(scheduler) {
  const prefix = Math.random().toString(36).slice(2, 10), map = /* @__PURE__ */ new Map(), templates = /* @__PURE__ */ new WeakMap();
  let counter = 1, clock2 = 0;
  const texts = /* @__PURE__ */ new Map();
  return { get, clear, known };
  function known(text3) {
    let x = texts.get(text3);
    if (x)
      return x;
    texts.set(text3, x = { text: text3, est: void 0, alone: void 0, params: void 0 });
    texts.size > limit2 && texts.delete(texts.keys().next().value);
    return x;
  }
  function get(built, prepare) {
    if (!prepare)
      return unnamed(built.text);
    const tagged = !built.dynamic && (templates.get(built.strings) || set(built.strings)), oids = built.oids;
    if (tagged && tagged.last && tagged.last.live && same2(tagged.oids, oids))
      return tagged.last.used = clock2++, tagged.last;
    const types2 = oids.join(), cached = tagged && tagged.map.get(types2);
    if (cached && cached.live)
      return cached.used = clock2++, tagged.oids = oids, tagged.last = cached;
    const key2 = types2 + "\0" + built.text;
    let statement2 = map.get(key2);
    statement2 ? statement2.used = clock2++ : statement2 = add(key2, built.text);
    tagged && (tagged.map.set(types2, statement2), tagged.oids = oids, tagged.last = statement2);
    return statement2;
  }
  function same2(a, b) {
    if (a.length !== b.length)
      return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i])
        return false;
    }
    return true;
  }
  function unnamed(text3) {
    return {
      key: null,
      live: false,
      name: "",
      text: text3,
      ends: void 0,
      shape: void 0,
      version: 0,
      used: 0,
      cost: scheduler ? known(text3) : null,
      seen: known(text3)
    };
  }
  function add(key2, text3) {
    const statement2 = {
      key: key2,
      live: true,
      name: prefix + counter++,
      text: text3,
      ends: void 0,
      shape: void 0,
      version: 0,
      used: clock2++,
      cost: { est: void 0 },
      alone: void 0,
      seen: known(text3)
    };
    map.set(key2, statement2);
    map.size > limit2 && evict();
    return statement2;
  }
  function evict() {
    let oldest = null;
    for (const x of map.values())
      (!oldest || x.used < oldest.used) && (oldest = x);
    oldest.live = false;
    map.delete(oldest.key);
  }
  function set(strings) {
    const x = { map: /* @__PURE__ */ new Map(), oids: null, last: null };
    templates.set(strings, x);
    return x;
  }
  function clear() {
    map.forEach((x) => x.live = false);
    map.clear();
  }
}
function inflight(c2) {
  return c2.sent.length + c2.pending.length;
}
function typing(c2) {
  return !!c2.typing && !c2.typing.settled;
}
function exclusive(c2) {
  const x = c2.blocker;
  return x !== null && !!(x.flushing || x.streaming || x.alone);
}
function usable(c2) {
  return !c2.closed && !c2.closing && !c2.cancelling && !c2.lease && !c2.releasing && !c2.retiring && !c2.loading && !exclusive(c2);
}
function backlog(c2, t) {
  const sent = c2.sent;
  if (sent.length === 0)
    return c2.pending.length === 0 ? (c2.weight = 0, c2.heavies = 0, 0) : c2.weight;
  const e = sent[0].cost || 0, elapsed = t - c2.headSince;
  return c2.weight - e + (elapsed < e ? e - elapsed : elapsed);
}

// nm/node_modules/postgres/src/subscribe.js
var noop6 = () => {
};
var statusInterval = 1e4;
var epoch = BigInt(Date.UTC(2e3, 0, 1)) * 1000n;
var lsnToString = (x) => (x >> 32n).toString(16).toUpperCase() + "/" + (x & 0xFFFFFFFFn).toString(16).toUpperCase();
function Subscribe(postgres2, options) {
  const subscribers = /* @__PURE__ */ new Map(), persistent = !!options.slot, slot = options.slot || "postgresjs_" + Math.random().toString(36).slice(2), state = {}, timers = options.timers;
  let connection2, current2 = null, ended = false, retries = 0, timer = null, wake = null;
  const sql2 = subscribe.sql = postgres2({
    ...options,
    query_timeout: 0,
    transform: { column: {}, value: {}, row: {} },
    max: 1,
    idle_timeout: null,
    max_lifetime: null,
    connection: {
      ...options.connection,
      replication: "database"
    },
    onclose: () => {
      current2 && current2.stop();
      current2 = null;
      state.pid = state.secret = void 0;
      ended || restart();
    },
    no_subscribe: true,
    eager_types: true
  });
  const end = sql2.end, close2 = sql2.close;
  sql2.end = async () => {
    ended = true;
    timer && (timers.clearTimeout(timer), timer = null, wake());
    current2 && await current2.finish();
    return end();
  };
  sql2.close = async () => {
    current2 && await current2.finish();
    return close2();
  };
  return subscribe;
  async function subscribe(event, fn, onsubscribe = noop6, onerror) {
    event = parseEvent(event);
    connection2 || (connection2 = init());
    const subscriber = { fn, onsubscribe, onerror };
    const fns = subscribers.has(event) ? subscribers.get(event).add(subscriber) : subscribers.set(event, /* @__PURE__ */ new Set([subscriber])).get(event);
    const unsubscribe = () => {
      fns.delete(subscriber);
      fns.size === 0 && subscribers.delete(event);
    };
    return connection2.then(() => {
      onsubscribe();
      return { unsubscribe, state, sql: sql2 };
    }, (error2) => {
      unsubscribe();
      connection2 = null;
      throw error2;
    });
  }
  function restart() {
    if (timer)
      return;
    const delay = Math.min(100 * 2 ** retries++, 1e4);
    connection2 = new Promise((r) => {
      wake = r;
      timer = timers.setTimeout(() => {
        timer = null;
        r();
      }, retries === 1 ? 0 : delay);
    }).then(() => ended || init()).then(
      (x) => {
        retries = 0;
        ended || subscribers.forEach((event) => event.forEach(({ onsubscribe }) => onsubscribe()));
        return x;
      },
      (error2) => {
        report(error2);
        ended || restart();
      }
    );
    connection2.catch(noop6);
  }
  async function init() {
    if (!options.publications)
      throw new Error("Missing publication names");
    await sql2.unsafe(`CREATE_REPLICATION_SLOT ${slot}${persistent ? "" : " TEMPORARY"} LOGICAL pgoutput NOEXPORT_SNAPSHOT`).catch((error2) => {
      if (!persistent || error2.code !== "42710")
        throw error2;
    });
    const query2 = sql2.unsafe(`START_REPLICATION SLOT ${slot} LOGICAL 0/0 (proto_version '1', publication_names '${options.publications}')`);
    query2.watch(null, noop6);
    const stream = await query2.writable();
    current2 = Stream3(stream);
    state.pid = query2.state && query2.state.pid;
    state.secret = query2.state && query2.state.secret;
    return current2;
  }
  function Stream3(stream) {
    const relations = {};
    let acked = 0n, received = 0n, transaction2 = null, queue = null, failed = false, stopped = false, timer2 = timers.setTimeout(tick, statusInterval), soon = null;
    stream.on("data", data);
    stream.on("error", (error2) => failed || report(error2));
    stream.on("close", () => {
      const unexpected = !stopped;
      stop();
      unexpected && close2();
    });
    return { stop, finish: finish2 };
    function data(x) {
      if (x[0] === 119) {
        received = max(received, x.readBigUInt64BE(9));
        parse2(x.subarray(25), relations, sql2.options.parsers, message, options.transform);
      } else if (x[0] === 107) {
        received = max(received, x.readBigUInt64BE(1));
        idle() && (acked = max(acked, received));
        x[17] && status();
      }
    }
    function message(kind2, x, info) {
      if (kind2 === "begin")
        return transaction2 = { lsn: x.lsn, end: null, time: x.time, xid: x.xid };
      if (kind2 === "commit") {
        const done2 = transaction2;
        done2.end = x.end;
        transaction2 = null;
        return run2(() => commit(done2));
      }
      const at = transaction2 || {};
      info.lsn = at.lsn && lsnToString(at.lsn);
      info.time = at.time;
      info.xid = at.xid;
      run2(() => handle(x, info));
    }
    function run2(fn) {
      if (failed || stopped)
        return;
      if (queue) {
        queue = queue.then(() => failed || stopped ? null : fn());
        return;
      }
      const result = fn();
      if (result && typeof result.then === "function") {
        queue = result;
        stream.pause();
        drain();
      }
    }
    function drain() {
      const at = queue;
      at.then(() => {
        if (queue !== at)
          return queue && drain();
        queue = null;
        stopped || failed || stream.resume();
      }, noop6);
    }
    function commit(done2) {
      acked = max(acked, done2.end);
      persistent && !soon && (soon = timers.setImmediate(() => (soon = null, status())));
    }
    function handle(row, info) {
      const path2 = info.relation.schema + "." + info.relation.table, key2 = row && info.relation.keys.length ? "=" + info.relation.keys.map((x) => row[x.name]) : "", pending = [];
      call2(pending, "*", row, info);
      call2(pending, "*:" + path2, row, info);
      key2 && call2(pending, "*:" + path2 + key2, row, info);
      call2(pending, info.command, row, info);
      call2(pending, info.command + ":" + path2, row, info);
      key2 && call2(pending, info.command + ":" + path2 + key2, row, info);
      return pending.length ? Promise.all(pending) : null;
    }
    function call2(pending, event, row, info) {
      subscribers.has(event) && subscribers.get(event).forEach((subscriber) => {
        let result;
        try {
          result = subscriber.fn(row, info, event);
        } catch (error2) {
          return fail(error2, subscriber);
        }
        result && typeof result.then === "function" && pending.push(result.catch((error2) => fail(error2, subscriber)));
      });
    }
    function fail(error2, subscriber) {
      report(error2, subscriber);
      if (!persistent || failed)
        return;
      failed = true;
      queue = null;
      stop();
      stream.destroy(new Error("A subscriber failed, so the transaction is delivered again"));
      close2();
    }
    function idle() {
      return !transaction2 && !queue;
    }
    function tick() {
      timer2 = null;
      if (stopped)
        return;
      status();
      timer2 = timers.setTimeout(tick, statusInterval);
    }
    function status() {
      if (stopped || stream.destroyed || !stream.writable)
        return;
      const x = Buffer.alloc(34);
      x[0] = 114;
      x.writeBigUInt64BE(acked, 1);
      x.writeBigUInt64BE(acked, 9);
      x.writeBigUInt64BE(acked, 17);
      x.writeBigInt64BE(BigInt(Date.now()) * 1000n - epoch, 25);
      stream.write(x);
    }
    async function finish2() {
      queue && await queue.catch(noop6);
      if (!failed) {
        idle() && (acked = max(acked, received));
        status();
      }
      stop();
      stream.destroyed || await new Promise((r) => (stream.once("close", r), stream.end()));
    }
    function stop() {
      if (stopped)
        return;
      stopped = true;
      timer2 && timers.clearTimeout(timer2);
      soon && timers.clearImmediate(soon);
      timer2 = soon = null;
    }
  }
  function report(error2, subscriber) {
    const handlers = subscriber ? [subscriber.onerror] : [...subscribers.values()].flatMap((x) => [...x].map((x2) => x2.onerror));
    const listeners = handlers.filter(Boolean);
    listeners.length ? listeners.forEach((fn) => fn(error2)) : console.error("postgres.js: logical replication error", error2);
  }
}
function max(a, b) {
  return a > b ? a : b;
}
function Time(x) {
  return new Date(Date.UTC(2e3, 0, 1) + Number(x / 1000n));
}
function parse2(x, relations, parsers, message, transform) {
  const type = x[0];
  if (type === 82) {
    let i = 1;
    const r = relations[x.readUInt32BE(i)] = {
      schema: x.toString("utf8", i += 4, i = x.indexOf(0, i)) || "pg_catalog",
      table: x.toString("utf8", i + 1, i = x.indexOf(0, i + 1)),
      columns: Array(x.readUInt16BE(i += 2)),
      keys: []
    };
    i += 2;
    let columnIndex = 0, column2;
    while (i < x.length) {
      column2 = r.columns[columnIndex++] = {
        key: x[i++],
        name: transform.column.from ? transform.column.from(x.toString("utf8", i, i = x.indexOf(0, i))) : x.toString("utf8", i, i = x.indexOf(0, i)),
        type: x.readUInt32BE(i += 1),
        parser: parsers[x.readUInt32BE(i)],
        atttypmod: x.readUInt32BE(i += 4)
      };
      column2.key && r.keys.push(column2);
      i += 4;
    }
  } else if (type === 66) {
    message("begin", { lsn: x.readBigUInt64BE(1), time: Time(x.readBigInt64BE(9)), xid: x.readUInt32BE(17) });
  } else if (type === 67) {
    message("commit", { lsn: x.readBigUInt64BE(2), end: x.readBigUInt64BE(10) });
  } else if (type === 73) {
    const relation = relations[x.readUInt32BE(1)];
    message("change", tuples(x, relation.columns, 8, transform).row, { command: "insert", relation });
  } else if (type === 68) {
    let i = 1;
    const relation = relations[x.readUInt32BE(i)];
    i += 4;
    const key2 = x[i] === 75;
    message(
      "change",
      key2 || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform).row : null,
      { command: "delete", relation, key: key2 }
    );
  } else if (type === 85) {
    let i = 1;
    const relation = relations[x.readUInt32BE(i)];
    i += 4;
    const key2 = x[i] === 75;
    const xs = key2 || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform) : null;
    xs && (i = xs.i);
    const { row } = tuples(x, relation.columns, i + 3, transform);
    message("change", row, { command: "update", relation, key: key2, old: xs && xs.row });
  } else if (type === 84) {
    const count = x.readUInt32BE(1), flags = x[5];
    for (let i = 0; i < count; i++) {
      message("change", null, {
        command: "truncate",
        relation: relations[x.readUInt32BE(6 + i * 4)],
        cascade: (flags & 1) === 1,
        restartIdentity: (flags & 2) === 2
      });
    }
  }
}
function tuples(x, columns2, xi, transform) {
  let type, column2, value2;
  const row = {};
  for (let i = 0; i < columns2.length; i++) {
    type = x[xi++];
    column2 = columns2[i];
    value2 = type === 110 ? null : type === 117 ? void 0 : column2.parser(x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)));
    value2 = transform.value.from ? transform.value.from(value2, column2) : value2;
    column2.name === "__proto__" ? own2(row, column2.name, value2) : row[column2.name] = value2;
  }
  return { i: xi, row: transform.row.from ? transform.row.from(row) : row };
}
function parseEvent(x) {
  const [, command, path2, key2] = x.match(/^(\*|(?:insert|update|delete|truncate)(?=:|$))?:?([^=]+)?=?(.+)?/i);
  return (command ? command.toLowerCase() : "*") + (path2 ? ":" + (path2.indexOf(".") === -1 ? "public." + path2 : path2) : "") + (key2 ? "=" + key2 : "");
}

// nm/node_modules/postgres/src/large.js
import Stream2 from "stream";
function largeObject(sql2, oid, mode2 = 131072 | 262144) {
  return new Promise(async (resolve, reject) => {
    await sql2.begin(async (sql3) => {
      let finish2, fail;
      !oid && ([{ oid }] = await sql3`select lo_creat(-1) as oid`);
      const [{ fd }] = await sql3`select lo_open(${oid}, ${mode2}) as fd`;
      const lo = {
        writable,
        readable,
        close: () => sql3`select lo_close(${fd})`.then(finish2, (error2) => (fail(error2), Promise.reject(error2))),
        tell: () => sql3`select lo_tell64(${fd})`,
        read: (x) => sql3`select loread(${fd}, ${x}) as data`,
        write: (x) => sql3`select lowrite(${fd}, ${x})`,
        truncate: (x) => sql3`select lo_truncate64(${fd}, ${x})`,
        seek: (x, whence = 0) => sql3`select lo_lseek64(${fd}, ${x}, ${whence})`,
        size: () => sql3`
          select
            lo_lseek64(${fd}, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `
      };
      resolve(lo);
      return new Promise((resolve2, reject2) => (finish2 = resolve2, fail = reject2));
      async function readable({
        highWaterMark = 2048 * 8,
        start: start2 = 0,
        end = Infinity
      } = {}) {
        let max2 = end - start2;
        start2 && await lo.seek(start2);
        return new Stream2.Readable({
          highWaterMark,
          read(size) {
            const l = Math.min(size, max2);
            max2 -= l;
            lo.read(l).then(([{ data }]) => {
              data.length && this.push(data);
              if (data.length < l || max2 === 0)
                this.push(null);
            }, (error2) => this.destroy(error2));
          }
        });
      }
      async function writable({
        highWaterMark = 2048 * 8,
        start: start2 = 0
      } = {}) {
        start2 && await lo.seek(start2);
        return new Stream2.Writable({
          highWaterMark,
          write(chunk, encoding, callback) {
            lo.write(chunk).then(() => callback(), callback);
          }
        });
      }
    }).catch(reject);
  });
}

// nm/node_modules/postgres/src/index.js
Object.assign(Postgres, {
  PostgresError,
  toPascal,
  pascal,
  toCamel,
  camel,
  toKebab,
  kebab,
  fromPascal,
  fromCamel,
  fromKebab,
  BigInt: {
    to: 20,
    from: [20],
    parse: (x) => BigInt(x),
    serialize: (x) => x.toString()
  }
});
var src_default = Postgres;
function Postgres(a, b) {
  const options = parseOptions(a, b), types2 = options.shared_types || Types(options), pool = Pool(options, types2), subscribe = options.no_subscribe || Subscribe(Postgres, { ...options, shared_types: types2 }), listener = Listen(options);
  if (types2.named && options.fetch_types === false)
    throw Errors.generic("TYPE_NOT_FOUND", "Custom types given by name need fetch_types to look them up");
  options.resolve = types2.resolve;
  options.parsers = view(types2.parsers, types2.parser);
  options.serializers = view(types2.serializers, types2.serializer);
  const sql2 = Sql(handler);
  Object.defineProperties(sql2, {
    parameters: { get: () => options.parameters, enumerable: true },
    stats: { get: () => pool.stats(), enumerable: true }
  });
  Object.assign(sql2, {
    largeObject: largeObject.bind(null, sql2),
    subscribe,
    CLOSE,
    END: CLOSE,
    PostgresError,
    options,
    reserve,
    listen: listener.listen,
    begin,
    close: close2,
    end
  });
  Symbol.asyncDispose && (sql2[Symbol.asyncDispose] = () => end());
  return sql2;
  function handler(q) {
    pool.query(q);
  }
  function Sql(handler2) {
    handler2.debug = options.debug;
    handler2.options = options;
    handler2.cancel = handler2.cancel || pool.cancel;
    const typed = (value2, type) => new Parameter(value2, type);
    Object.entries(options.types).forEach(([name, type]) => typed[name] = (x) => new Parameter(x, type.to));
    Object.assign(sql3, {
      types: typed,
      typed,
      unsafe,
      identifier: (...parts2) => {
        if (!parts2.length)
          throw Errors.generic("NO_PARTS", "sql.identifier needs at least one part");
        return new Identifier(parts2.map(identifier).join("."));
      },
      batch,
      notify,
      array,
      json: json2,
      file
    });
    return sql3;
    function sql3(strings, ...args) {
      return Array.isArray(strings) && Array.isArray(strings.raw) ? new Query(strings, args, handler2) : typeof strings === "string" && !args.length ? new Identifier(escapeIdentifier(options.transform.column.to ? options.transform.column.to(strings) : strings)) : new Builder(strings, args);
    }
    function unsafe(string2, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      return new Query([string2], args, handler2, {
        prepare: false,
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
    }
    function batch(queries) {
      if (!Array.isArray(queries))
        throw Errors.generic("BATCH_NOT_ARRAY", "sql.batch takes an array of queries");
      const seen = /* @__PURE__ */ new Set();
      queries.forEach((x, i) => {
        if (!(x instanceof Query))
          throw Errors.generic("BATCH_NOT_QUERY", "Item " + i + " of the batch is not a query");
        if (x.executed)
          throw Errors.generic("BATCH_EXECUTED", "Item " + i + " of the batch has already run");
        if (seen.has(x))
          throw Errors.generic("BATCH_EXECUTED", "Item " + i + " of the batch is listed twice");
        seen.add(x);
        if (x.cursorFn || x.cursorRows || x.streaming || x.forEachFn || x.onlyDescribe || !x.strings.length)
          throw Errors.generic("BATCH_UNSUPPORTED", "Item " + i + " of the batch is a cursor, stream, forEach, describe, file or batch");
      });
      const q = new Query([], [], handler2, {});
      q.parts = queries;
      queries.forEach((x) => (x.executed = true, x.cancel = () => q.cancel()));
      return q;
    }
    async function notify(channel, payload) {
      return await sql3`select pg_notify(${channel}, ${"" + payload})`;
    }
    function file(path2, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      const fileHandler = (query2) => fs2.readFile(path2, "utf8", (err, string2) => {
        if (err)
          return query2.reject(err);
        query2.strings = [string2.replace(/^\ufeff/, "")];
        handler2(query2);
      });
      Object.assign(fileHandler, handler2);
      return new Query([], args, fileHandler, {
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
    }
  }
  function json2(x) {
    return new Parameter(x, 3802);
  }
  function array() {
    throw Errors.generic("ARRAY_REMOVED", "sql.array() is removed in v4, pass the array as it is");
  }
  function reserve() {
    const handle = {};
    return cancellable(pool.lease("reserve", handle).then((lease) => {
      const reserved = Sql(Object.assign((q) => lease.send(q), { cancel: pool.cancel }));
      reserved.release = () => lease.release();
      reserved.cancel = () => lease.cancel();
      Symbol.dispose && (reserved[Symbol.dispose] = reserved.release);
      Symbol.asyncDispose && (reserved[Symbol.asyncDispose] = async () => reserved.release());
      return reserved;
    }, chained), handle);
  }
  function cancellable(promise, handle) {
    promise.cancel = () => pool.withdraw(handle);
    promise.signal = (signal) => {
      if (!signal)
        return promise;
      if (signal.aborted)
        return promise.cancel(), promise;
      const abort = () => promise.cancel(), remove = () => signal.removeEventListener("abort", abort);
      signal.addEventListener("abort", abort, { once: true });
      promise.then(remove, remove);
      return promise;
    };
    return promise;
  }
  function begin(mode2, fn) {
    !fn && (fn = mode2, mode2 = "");
    const handle = {};
    if (!active(channels.transaction))
      return cancellable(transaction2(mode2, fn, null, handle), handle);
    const context4 = {
      mode: mode2,
      database: options.database,
      user: userName(options),
      connection: null,
      host: null,
      port: null,
      outcome: null
    };
    let promise;
    start(channels.transaction, context4, () => promise = transaction2(mode2, fn, context4, handle));
    return cancellable(promise.then(
      (result) => (finish(channels.transaction, context4, null, result), result),
      (error2) => {
        finish(channels.transaction, context4, error2);
        throw error2;
      }
    ), handle);
  }
  async function transaction2(mode2, fn, context4, handle) {
    const lease = await pool.lease("transaction", handle).catch(chained);
    let savepoints = 0, prepare = null;
    context4 && Object.assign(context4, {
      connection: lease.connection.id,
      host: lease.connection.host,
      port: lease.connection.port
    });
    try {
      await control(lease, "begin " + mode2.replace(/[^a-z ]/ig, ""));
      return await new Promise((resolve, reject) => {
        scope(fn).then(resolve, reject);
        lease.closed.then(null, reject);
      });
    } finally {
      lease.release();
    }
    async function scope(fn2, name, inside, above = () => false, outer = () => false) {
      let uncaught, result, rolled = null, after2 = null, ending2 = false;
      if (above())
        throw rolledBack();
      const stopped = () => !!rolled || above(), over = () => ending2 || outer(), scoped = Sql(Object.assign((q) => {
        if (stopped())
          return q.reject(after2 || (after2 = rolledBack()));
        if (over())
          return q.reject(Errors.generic("UNSAFE_TRANSACTION", "The transaction has ended"));
        q.watch(null, (e) => uncaught || (uncaught = e));
        lease.send(q);
      }, { cancel: pool.cancel }));
      scoped.savepoint = savepoint;
      scoped.cancel = () => lease.cancel();
      scoped.begin = nested;
      scoped.rollback = () => rolled || (rolled = control(lease, name ? "rollback to " + identifier(name) : "rollback").then(() => {
      }));
      scoped.prepare = (x) => {
        if (inside)
          throw Errors.generic("NESTED_TRANSACTION_MODE", "A nested transaction can not be prepared, only the outermost one");
        prepare = x.replace(/[^a-z0-9$\-_. ]/gi, "");
      };
      name && await control(lease, "savepoint " + identifier(name));
      try {
        result = await new Promise((resolve, reject) => {
          const x = fn2(scoped);
          Promise.resolve(Array.isArray(x) ? Promise.all(x) : x).then(resolve, reject);
        });
        if (uncaught && !stopped())
          throw uncaught;
        if (lease.connection.closed)
          throw lease.error || lease.connection.closed;
      } catch (error2) {
        ending2 = true;
        context4 && !name && (context4.outcome = "rollback");
        stopped() ? rolled && await rolled.catch(() => {
        }) : lease.connection.closed || await control(lease, name ? "rollback to " + identifier(name) : "rollback");
        throw error2 instanceof PostgresError && error2.code === "25P02" && uncaught || error2;
      }
      if (stopped()) {
        rolled && await rolled;
        context4 && !name && (context4.outcome = "rollback");
        if (after2)
          throw after2;
        return result;
      }
      if (!name) {
        ending2 = true;
        const done2 = await control(lease, prepare ? "prepare transaction '" + prepare.replace(/'/g, "''") + "'" : "commit");
        context4 && (context4.outcome = prepare ? "prepare" : done2.command === "COMMIT" ? "commit" : "rollback");
        if (!prepare && done2.command !== "COMMIT")
          throw Errors.generic("TRANSACTION_ROLLED_BACK", "The server rolled back the transaction instead of committing it");
      }
      return result;
      function savepoint(name2, fn3) {
        if (Array.isArray(name2) && Array.isArray(name2.raw))
          return savepoint((sql3) => sql3.apply(sql3, arguments));
        arguments.length === 1 && (fn3 = name2, name2 = null);
        return scope(fn3, "s" + savepoints++ + (name2 ? "_" + name2 : ""), false, stopped, over);
      }
      async function nested(inner, fn3) {
        !fn3 && (fn3 = inner, inner = "");
        if (normal(inner) && normal(inner) !== normal(mode2))
          throw Errors.generic("NESTED_TRANSACTION_MODE", "A nested transaction runs in a savepoint, which can not change the transaction mode");
        return scope(fn3, "s" + savepoints++, true, stopped, over);
      }
    }
  }
  function rolledBack() {
    return Errors.generic("TRANSACTION_ROLLED_BACK", "The query was not sent, the transaction was rolled back with sql.rollback()");
  }
  function normal(x) {
    return (x || "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  }
  function identifier(x) {
    return '"' + x.replace(/"/g, '""') + '"';
  }
  function control(lease, text3) {
    const q = new Query([text3], [], Object.assign((q2) => lease.send(q2), { options, cancel: pool.cancel }), { simple: true });
    return q.execute();
  }
  async function end(options2) {
    await Promise.all([
      listener.end(),
      subscribe.sql ? subscribe.sql.end({ timeout: 0 }) : null
    ]);
    return pool.end(options2);
  }
  function close2() {
    return pool.close();
  }
}
function Listen(options) {
  const channels2 = /* @__PURE__ */ new Map();
  let sql2 = null, closing = null, alive = null, open2 = false;
  return {
    listen,
    end: () => {
      release();
      channels2.forEach((channel) => channel.timer && options.timers.clearTimeout(channel.timer));
      return closing || (sql2 ? closing = sql2.end({ timeout: 0 }) : Promise.resolve());
    }
  };
  function connection2() {
    return sql2 || (sql2 = Postgres({
      ...options,
      query_timeout: 0,
      max: 1,
      idle_timeout: null,
      max_lifetime: null,
      unref_sockets: true,
      fetch_types: false,
      types: {},
      no_subscribe: true,
      onclose(id2, error2) {
        open2 = false;
        if (closing)
          return;
        channels2.forEach((channel) => failed(channel, error2));
        channels2.forEach((channel, name) => relisten(channel, name));
      },
      onnotify(channel, payload) {
        channels2.has(channel) && [...channels2.get(channel).listeners].forEach((l) => l.fn(payload));
      }
    }));
  }
  function failed(channel, error2) {
    channel.listeners.forEach((l) => l.onerror && l.onerror(error2));
  }
  function relisten(channel, name, retries = 0) {
    const listeners = [...channel.listeners];
    channel.timer = null;
    channel.result = start2(name);
    channel.result.then((result) => {
      open2 = true;
      if (!channels2.has(name))
        return sql2`unlisten ${sql2.identifier(name)}`.catch(() => {
        });
      Object.assign(channel.state, result.state);
      listeners.forEach((l) => channel.listeners.has(l) && l.onlisten && l.onlisten());
    }, (error2) => {
      if (closing || channels2.get(name) !== channel)
        return;
      failed(channel, error2);
      retries++;
      const seconds = typeof options.backoff === "function" ? options.backoff(retries) : options.backoff;
      channel.timer = options.timers.setTimeout(() => !closing && channels2.get(name) === channel && relisten(channel, name, retries), seconds * 1e3);
    });
  }
  function hold() {
    alive || (alive = setInterval(() => {
    }, 1 << 30));
  }
  function release() {
    alive && (clearInterval(alive), alive = null);
  }
  function start2(name) {
    const x = connection2();
    return x`listen ${x.identifier(name)}`;
  }
  async function listen(name, fn, onlisten, onerror) {
    const listener = { fn, onlisten, onerror };
    if (!channels2.has(name))
      channels2.set(name, { listeners: /* @__PURE__ */ new Set(), result: start2(name), state: {} });
    const channel = channels2.get(name);
    channel.listeners.add(listener);
    hold();
    let result;
    try {
      result = await channel.result;
    } catch (error2) {
      channel.listeners.delete(listener);
      channel.listeners.size || channels2.delete(name);
      channels2.size || release();
      throw error2;
    }
    open2 = true;
    Object.assign(channel.state, result.state);
    listener.onlisten && listener.onlisten();
    return { state: channel.state, unlisten };
    async function unlisten() {
      if (!channel.listeners.delete(listener) || channel.listeners.size)
        return;
      if (channels2.get(name) === channel) {
        channels2.delete(name);
        channel.timer && options.timers.clearTimeout(channel.timer);
      }
      channels2.size || release();
      const x = sql2;
      if (closing || !x || !open2)
        return;
      await x`unlisten ${x.identifier(name)}`.catch(() => {
      });
    }
  }
}
function parseOptions(a, b) {
  if (a && a.shared)
    return a;
  const env = process.env, o = (!a || typeof a === "string" ? b : a) || {}, url = parseUrl(a), query2 = [...url.url.searchParams].reduce((a2, [b2, c2]) => (a2[b2] = c2, a2), {}), targets = hosts(o, query2, url, env), port = ports(o.port || query2.port || env.PGPORT || 5432, targets, o.port || query2.port), user = o.user || o.username || query2.user || url.url.username || env.PGUSERNAME || env.PGUSER || osUsername();
  o.no_prepare && (o.prepare = false);
  query2.sslmode && (query2.ssl = query2.sslmode, delete query2.sslmode);
  "timeout" in o && (console.log("The timeout option is deprecated, use idle_timeout instead"), o.idle_timeout = o.timeout);
  const files = certificates(query2);
  const ints = [
    "idle_timeout",
    "connect_timeout",
    "max_lifetime",
    "max_pipeline",
    "backoff",
    "keep_alive",
    "max",
    "min",
    "queue_timeout",
    "query_timeout",
    "cancel_timeout"
  ];
  const defaults = {
    max: globalThis.Cloudflare ? 3 : 10,
    min: 0,
    ssl: false,
    sslnegotiation: null,
    channel_binding: "prefer",
    require_auth: null,
    idle_timeout: null,
    connect_timeout: 30,
    queue_timeout: 0,
    query_timeout: 0,
    cancel_timeout: 5,
    max_lifetime,
    max_pipeline: 100,
    scheduler: true,
    backoff,
    keep_alive: 60,
    prepare: true,
    debug: false,
    fetch_types: true,
    infer: false,
    publications: "alltables",
    slot: null,
    target_session_attrs: null
  };
  const options = {
    host: targets.map((x) => x[0]),
    port,
    path: o.path || targets[0][0].indexOf("/") > -1 && targets[0][0] + "/.s.PGSQL." + (port[0] === void 0 ? targets[0][1] || "" : port[0]),
    database: o.database || o.db || query2.dbname || (url.url.pathname || "").slice(1) || env.PGDATABASE || (typeof user === "function" ? null : user),
    user,
    pass: o.pass || o.password || query2.password || url.url.password || env.PGPASSWORD || "",
    ...Object.entries(defaults).reduce(
      (acc, [k, d2]) => {
        const fromEnv = k === "ssl" && env.PGSSLMODE || env["PG" + k.toUpperCase()];
        const raw = k in query2 ? query2[k] : fromEnv;
        const value2 = k in o && o[k] !== void 0 ? o[k] : k in query2 || fromEnv ? raw === "disable" || raw === "false" ? false : raw : d2;
        acc[k] = typeof value2 === "string" && ints.includes(k) ? +value2 : value2;
        return acc;
      },
      {}
    ),
    connection: {
      application_name: env.PGAPPNAME || "postgres.js",
      ...o.connection,
      ...Object.entries(query2).reduce((acc, [k, v]) => (k in defaults || ["host", "port", "user", "password", "dbname"].includes(k) || o.connection && o.connection[k] !== void 0 || (acc[k] = v), acc), {})
    },
    types: o.types || {},
    target_session_attrs: tsa(o, url.url, env),
    channel_binding: binding(o, url.url, env),
    require_auth: requireAuth(o, url.url, env),
    onnotice: o.onnotice,
    onnotify: o.onnotify,
    onclose: o.onclose,
    onparameter: o.onparameter,
    socket: o.socket,
    onread: o.onread !== false,
    open: o.open,
    no_subscribe: o.no_subscribe,
    unref_sockets: !!o.unref_sockets,
    passfile: passfile(env),
    shared_types: o.shared_types,
    eager_types: !!o.eager_types,
    transform: parseTransform(o.transform || { undefined: void 0 }),
    parameters: {},
    shared: { retries: 0 },
    timers: o.timers || {
      setTimeout,
      clearTimeout,
      setImmediate,
      clearImmediate,
      now: () => performance.now()
    }
  };
  options.ssl = withCertificates(options.ssl, files);
  options.infer = options.infer === true || options.infer === "true";
  options.max === 1 && (options.scheduler = false);
  options.max_pipeline >= 1 || (options.max_pipeline = 1);
  return options;
}
function certificates(query2) {
  const { sslrootcert, sslcert, sslkey } = query2, files = {};
  delete query2.sslrootcert;
  delete query2.sslcert;
  delete query2.sslkey;
  sslrootcert === "system" && (query2.ssl = "verify-full");
  sslrootcert && sslrootcert !== "system" && (files.ca = fs2.readFileSync(sslrootcert));
  sslcert && (files.cert = fs2.readFileSync(sslcert));
  sslkey && (files.key = fs2.readFileSync(sslkey));
  Object.keys(files).length && !query2.ssl && (query2.ssl = process.env.PGSSLMODE || process.env.PGSSL || "require");
  return files;
}
function withCertificates(ssl, files) {
  if (!ssl || ssl === "disable" || !Object.keys(files).length)
    return ssl;
  return typeof ssl === "object" ? { ...files, ...ssl } : ssl === true || ssl === "true" || ssl === "verify-full" ? files : files.ca ? { ...files, checkServerIdentity: () => void 0 } : { ...files, rejectUnauthorized: false };
}
function tsa(o, url, env) {
  const x = o.target_session_attrs || url.searchParams.get("target_session_attrs") || env.PGTARGETSESSIONATTRS;
  if (x === "any")
    return null;
  if (!x || ["read-write", "read-only", "primary", "standby", "prefer-standby"].includes(x))
    return x;
  throw new Error("target_session_attrs " + x + " is not supported");
}
function binding(o, url, env) {
  const x = o.channel_binding || url.searchParams.get("channel_binding") || env.PGCHANNELBINDING || "prefer";
  if (["disable", "prefer", "require"].includes(x))
    return x;
  throw new Error("channel_binding " + x + " is not supported");
}
var authMethods = ["password", "md5", "gss", "sspi", "scram-sha-256", "none"];
function requireAuth(o, url, env) {
  const x = o.require_auth || url.searchParams.get("require_auth") || env.PGREQUIREAUTH || null;
  if (!x)
    return null;
  const methods2 = x.split(",").map((x2) => x2.trim()), negated = methods2[0][0] === "!";
  if (methods2.every((m) => m[0] === "!" === negated && authMethods.includes(negated ? m.slice(1) : m)))
    return x;
  throw new Error("require_auth " + x + " is not supported");
}
function backoff(retries) {
  return (0.5 + Math.random() / 2) * Math.min(3 ** retries / 100, 20);
}
function max_lifetime() {
  return 60 * (30 + Math.random() * 30);
}
function parseTransform(x) {
  const value2 = typeof x.value === "function" ? x.value : x.value && x.value.from;
  return {
    undefined: x.undefined,
    json: x.json === true || (x.json === false ? false : void 0),
    column: {
      from: typeof x.column === "function" ? x.column : x.column && x.column.from,
      to: x.column && x.column.to
    },
    value: {
      from: x.json === false && value2 && value2.keys ? void 0 : value2,
      to: x.value && x.value.to
    },
    row: {
      from: typeof x.row === "function" ? x.row : x.row && x.row.from,
      to: x.row && x.row.to
    }
  };
}
function parseUrl(url) {
  if (!url || typeof url !== "string")
    return { url: { searchParams: /* @__PURE__ */ new Map() }, targets: [] };
  const rest = url.slice(url.indexOf("://") + 3), end = rest.search(/[/?]/), authority = end === -1 ? rest : rest.slice(0, end), at = authority.lastIndexOf("@"), userinfo = at === -1 ? "" : authority.slice(0, at), colon = userinfo.indexOf(":"), tail = new URL("postgres://x" + (end === -1 ? "" : rest.slice(end)));
  return {
    url: {
      username: decode(colon === -1 ? userinfo : userinfo.slice(0, colon)),
      password: colon === -1 ? "" : decode(userinfo.slice(colon + 1)),
      pathname: decode(tail.pathname),
      searchParams: tail.searchParams
    },
    targets: authority.slice(at + 1) ? split2(authority.slice(at + 1), decode) : []
  };
}
function decode(x) {
  try {
    return decodeURIComponent(x);
  } catch (_) {
    return x;
  }
}
function ports(port, targets, given) {
  if (Array.isArray(port))
    return port;
  const list = String(port).split(",").map((x) => +x);
  if (list.length > 1 && list.length !== targets.length)
    throw new Error("could not match " + list.length + " port numbers to " + targets.length + " hosts");
  return targets.map((x, i) => {
    const p3 = list.length > 1 ? list[i] : list[0];
    return given ? p3 : x[1] || p3;
  });
}
function hosts(o, query2, url, env) {
  const given = o.hostname || o.host || query2.host;
  if (given)
    return Array.isArray(given) ? given.map((x) => [x, null]) : split2(given);
  if (url.targets.some(([x]) => x))
    return url.targets;
  return split2(env.PGHOST || "localhost").map(([x, p3], i) => [x, p3 || url.targets[i] && url.targets[i][1] || null]);
}
function split2(x, decoded = (x2) => x2) {
  return x.split(",").filter(Boolean).map((x2) => {
    const m = x2.match(/^\[([^\]]*)\](?::(\d*))?$/) || x2.match(/^([^:]*)(?::(\d*))?$/) || [x2, x2];
    return [decoded(m[1]), m[2] ? +m[2] : null];
  });
}
function passfile(env) {
  try {
    return env.PGPASSFILE || (process.platform === "win32" ? (env.APPDATA || "") + "\\postgresql\\pgpass.conf" : os.homedir() + "/.pgpass");
  } catch (_) {
    return null;
  }
}
function osUsername() {
  try {
    return os.userInfo().username;
  } catch (_) {
    return process.env.USERNAME || process.env.USER || process.env.LOGNAME;
  }
}
function view(known, get) {
  return new Proxy(known, {
    get: (x, oid) => typeof oid === "symbol" ? x[oid] : get(+oid)
  });
}

// site/js/holidays.js
var sun = (y, m, n) => {
  const d2 = new Date(Date.UTC(y, m - 1, 1)), f2 = 1 + (7 - d2.getUTCDay()) % 7;
  if (n > 0) return f2 + (n - 1) * 7;
  const last = new Date(Date.UTC(y, m, 0));
  return last.getUTCDate() - last.getUTCDay();
};
var p2 = (n) => String(n).padStart(2, "0");
var iso = (y, m, d2) => `${y}-${p2(m)}-${p2(d2)}`;
var addDays = (s, n) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
var ORAZA = { 2027: "03-09", 2028: "02-26", 2029: "02-14", 2030: "02-04" };
var KURBAN = { 2027: "05-16", 2028: "05-05", 2029: "04-24", 2030: "04-13" };
var fri = (y) => {
  const d2 = new Date(Date.UTC(y, 11, 0));
  return d2.getUTCDate() - (d2.getUTCDay() + 2) % 7;
};
var HOL = {
  newyear: { st: 1, day: (y) => iso(y, 1, 1), b: 16, a: 5, fx: "snow fire", pal: ["#0d2159", "#4a74c9", "#6d93dc", "#2c4b96", "#f3f7ff", "#8b1230", "#ffc933", "#e9f0ff"], n: ["Новый год", "Жаңа жыл"], h: ["С Новым годом!", "Жаңа жылыңыз құтты болсын!"], sc: "tree gifts snowman yurt", hang: "ball" },
  christmas: { day: (y) => iso(y, 1, 7), b: 1, a: 1, fx: "snow", pal: ["#1b1f5e", "#6a62c4", "#8d86dd", "#3d3a8f", "#eef1ff", "#2c2f7d", "#ffd24a", "#eeefff"], n: ["Рождество", "Рождество"], h: ["С Рождеством!", "Рождество мейрамы құтты болсын!"], sc: "tree house star gifts", hang: "ball" },
  oldny: { day: (y) => iso(y, 1, 14), b: 1, a: 0, fx: "snow", pal: ["#123f63", "#58a7cf", "#8cc6e2", "#2d6f98", "#f2fbff", "#0e4a63", "#ff7a3d", "#e4f4fb"], n: ["Старый Новый год", "Ескі Жаңа жыл"], h: ["Со Старым Новым годом!", "Ескі Жаңа жыл құтты болсын!"], sc: "snowman tree gifts house", hang: "ball" },
  valentine: { day: (y) => iso(y, 2, 14), b: 4, a: 0, fx: "hearts", pal: ["#b3124f", "#ff8fa8", "#ffb3c1", "#e0517d", "#ffd9e1", "#7c0c3a", "#ffe14d", "#ffe9ee"], n: ["День всех влюблённых", "Ғашықтар күні"], h: ["С Днём влюблённых!", "Ғашықтар күні құтты болсын!"], sc: "hearts house tulips gifts", hang: "heart" },
  thanks: { day: (y) => iso(y, 3, 1), b: 0, a: 0, fx: "petals", pal: ["#0a7f86", "#7fd6c8", "#a5e3d8", "#3aa99b", "#8fce7a", "#075a60", "#ffb52e", "#e3f7f2"], n: ["День благодарности", "Алғыс айту күні"], h: ["С Днём благодарности!", "Алғыс айту күні құтты болсын!"], sc: "yurt tulips bloom house" },
  women: { st: 1, day: (y) => iso(y, 3, 8), b: 4, a: 0, fx: "petals", pal: ["#8a1f7c", "#f59ac4", "#f7b9d5", "#c9559c", "#9ed48a", "#6a1560", "#ffd23f", "#fdebf5"], n: ["Международный женский день", "Халықаралық әйелдер күні"], h: ["С 8 Марта!", "8 Наурыз құтты болсын!"], sc: "bouquet tulips bloom gifts" },
  oraza: { day: (y) => ORAZA[y] && `${y}-${ORAZA[y]}`, near: 1, b: 1, a: 2, fx: "sparks", pal: ["#053f45", "#1f9c8c", "#3fb3a1", "#0f6a67", "#0b4f50", "#06393e", "#ffce4a", "#e2f5f0"], n: ["Ораза айт", "Ораза айт"], h: ["С праздником Ораза айт!", "Ораза айт қабыл болсын!"], sc: "mosque lantern yurt house", moon: 1, hang: "lantern" },
  amal: { day: (y) => iso(y, 3, 14), b: 0, a: 0, fx: "petals", pal: ["#0b6ea8", "#8fd3ee", "#b7e3f2", "#4fa6c9", "#8fce7a", "#0a4f7c", "#ff9f2e", "#e6f5fc"], n: ["Амал, день Көрісу", "Амал мерекесі, Көрісу күні"], h: ["С праздником Көрісу!", "Көрісу күні құтты болсын!"], sc: "yurt dombra tulips bloom" },
  constitution: { st: 1, day: (y) => iso(y, 3, 15), b: 0, a: 0, fx: "confetti", pal: ["#006f9a", "#58c6dd", "#8fdbe8", "#1f94b3", "#7cc47c", "#00506f", "#ffd028", "#e2f6fb"], n: ["День Конституции", "Конституция күні"], h: ["С Днём Конституции!", "Конституция күні құтты болсын!"], sc: "book baiterek flags tulips", hang: "flag" },
  nauryz: { st: 1, day: (y) => iso(y, 3, 22), b: 6, a: 3, fx: "petals", pal: ["#00759f", "#a4e3dc", "#cdeee4", "#58b36a", "#8ed05f", "#b8271f", "#ffcb2f", "#ecf9ea"], n: ["Наурыз мейрамы", "Наурыз мейрамы"], h: ["С праздником Наурыз!", "Наурыз мейрамы құтты болсын!"], sc: "yurt tulips bloom dombra swing", sunny: 1 },
  space: { day: (y) => iso(y, 4, 12), b: 0, a: 0, fx: "sparks", pal: ["#0e1140", "#4b3fa8", "#6f5fd0", "#2c2878", "#c78a52", "#17154f", "#ff6b4a", "#eceaff"], n: ["День космонавтики", "Ғарышкерлер күні"], h: ["С Днём космонавтики!", "Ғарышкерлер күні құтты болсын!"], sc: "rocket planet yurt star" },
  unity: { st: 1, day: (y) => iso(y, 5, 1), b: 2, a: 1, fx: "confetti", pal: ["#0a76bd", "#a2e0f5", "#c9eef9", "#55b08a", "#7ccc62", "#0a4f86", "#ff5a5a", "#e7f7fd"], n: ["Праздник единства народа Казахстана", "Қазақстан халқының бірлігі мерекесі"], h: ["С праздником единства!", "Бірлік мерекесі құтты болсын!"], sc: "balloons yurt bloom tulips flags", sunny: 1, hang: "flag" },
  defender: { st: 1, day: (y) => iso(y, 5, 7), b: 2, a: 0, fx: "confetti", pal: ["#17563f", "#8fc79a", "#b4dcb4", "#3f8a5d", "#6fae58", "#123f31", "#ffcf3a", "#e9f6ea"], n: ["День защитника Отечества", "Отан қорғаушылар күні"], h: ["С Днём защитника Отечества!", "Отан қорғаушылар күні құтты болсын!"], sc: "shield flags stele tulips", hang: "flag" },
  victory: { st: 1, day: (y) => iso(y, 5, 9), b: 1, a: 0, fx: "fire", pal: ["#5a0f1c", "#e8743b", "#f0a05a", "#9c2a2a", "#5e7d3a", "#430a15", "#ffd04a", "#fdeee6"], n: ["День Победы", "Жеңіс күні"], h: ["С Днём Победы!", "Жеңіс күні құтты болсын!"], sc: "flame stele tulips flags", hang: "flag" },
  mothers: { day: (y) => iso(y, 5, sun(y, 5, 2)), b: 0, a: 0, fx: "petals", pal: ["#a3246b", "#ffb0a0", "#ffc9bb", "#dc6b86", "#9ed48a", "#7a1650", "#ffdb4d", "#ffeeea"], n: ["День матерей", "Аналар күні"], h: ["С Днём матерей!", "Аналар күні құтты болсын!"], sc: "bouquet house hearts tulips", hang: "heart" },
  kurban: { st: 1, day: (y) => KURBAN[y] && `${y}-${KURBAN[y]}`, near: 1, b: 1, a: 2, fx: "sparks", pal: ["#0b4a2f", "#5fb87a", "#86cd97", "#2c8255", "#5d9f43", "#093a26", "#ffd34f", "#e6f6ea"], n: ["Құрбан айт", "Құрбан айт"], h: ["С праздником Құрбан айт!", "Құрбан айт қабыл болсын!"], sc: "mosque yurt lantern bloom", moon: 1, hang: "lantern" },
  children: { day: (y) => iso(y, 6, 1), b: 0, a: 1, fx: "confetti", pal: ["#0073b5", "#9be5f7", "#c5f1fb", "#4fbf8b", "#83d35c", "#6a2bb3", "#ff5c8a", "#e8f8ff"], n: ["День защиты детей", "Балаларды қорғау күні"], h: ["С Днём защиты детей!", "Балалар күні құтты болсын!"], sc: "balloons kite swing bloom gifts", sunny: 1 },
  symbols: { day: (y) => iso(y, 6, 4), b: 0, a: 0, fx: "confetti", pal: ["#007a96", "#7fdcea", "#b0eaf2", "#36a9be", "#84c95f", "#006a86", "#ffd000", "#e3f8fb"], n: ["День государственных символов", "Мемлекеттік рәміздер күні"], h: ["С Днём государственных символов!", "Мемлекеттік рәміздер күні құтты болсын!"], sc: "flags baiterek yurt bloom", sunny: 1, hang: "flag" },
  fathers: { day: (y) => iso(y, 6, sun(y, 6, 3)), b: 1, a: 0, fx: "confetti", pal: ["#0c4f8a", "#8cc8ec", "#b5ddf3", "#3f8fb8", "#74b85a", "#0a3a68", "#ff9a2e", "#e6f2fb"], n: ["День отцов", "Әкелер күні"], h: ["С Днём отцов!", "Әкелер күні құтты болсын!"], sc: "house cup bloom gifts" },
  capital: { st: 1, day: (y) => iso(y, 7, 6), b: 3, a: 0, fx: "fire", pal: ["#1a1f6b", "#ff9a76", "#ffb999", "#6d4aa8", "#2f7f8f", "#1d1a5a", "#ffd23f", "#eeecff"], n: ["День столицы", "Астана күні"], h: ["С Днём столицы!", "Астана күні құтты болсын!"], sc: "baiterek city flags balloons", hang: "flag" },
  dombra: { day: (y) => iso(y, 7, sun(y, 7, 1)), b: 0, a: 0, fx: "notes", pal: ["#8a3d10", "#ffc46b", "#ffd894", "#cf7c33", "#a9b24a", "#5f280a", "#00a6a6", "#fff3df"], n: ["Национальный день домбры", "Ұлттық домбыра күні"], h: ["С Днём домбры!", "Домбыра күні құтты болсын!"], sc: "dombra yurt bloom swing", sunny: 1 },
  abai: { day: (y) => iso(y, 8, 10), b: 0, a: 0, fx: "petals", pal: ["#5b3a1e", "#f2c078", "#f6d6a0", "#b98646", "#c7b04e", "#402611", "#1f9c8c", "#fbf1de"], n: ["День Абая", "Абай күні"], h: ["С Днём Абая!", "Абай күні құтты болсын!"], sc: "book dombra yurt bloom" },
  sport: { day: (y) => iso(y, 8, sun(y, 8, 3)), b: 0, a: 0, fx: "confetti", pal: ["#00695a", "#8fe0b0", "#b8edca", "#37a673", "#6ccb4f", "#004d44", "#ff7b2e", "#e4f8ec"], n: ["День спорта", "Спорт күні"], h: ["С Днём спорта!", "Спорт күні құтты болсын!"], sc: "cup ball flags balloons", sunny: 1 },
  knowledge: { day: (y) => iso(y, 9, 1), b: 2, a: 1, fx: "leaves", pal: ["#12508f", "#ffcf80", "#ffdfa6", "#5a93b5", "#c9a13a", "#0d3b6e", "#ff5c39", "#fff4e0"], n: ["День знаний", "Білім күні"], h: ["С Днём знаний!", "Білім күні құтты болсын!"], sc: "book bell autumn balloons" },
  languages: { day: (y) => iso(y, 9, 5), b: 0, a: 0, fx: "leaves", pal: ["#175c8c", "#f7c98b", "#fadcae", "#4f97ad", "#b9a848", "#0f4268", "#ff6b4a", "#fcf2e2"], n: ["День языков народа Казахстана", "Қазақстан халқының тілдері күні"], h: ["С Днём языков!", "Тілдер күні құтты болсын!"], sc: "talk book yurt autumn" },
  family: { day: (y) => iso(y, 9, sun(y, 9, 2)), b: 1, a: 0, fx: "leaves", pal: ["#a23b2a", "#ffc27a", "#ffd69e", "#d37a3c", "#b6a23a", "#73261b", "#1aa6a0", "#fff0df"], n: ["День семьи", "Отбасы күні"], h: ["С Днём семьи!", "Отбасы күні құтты болсын!"], sc: "house hearts autumn swing", hang: "heart" },
  labour: { day: (y) => iso(y, 9, sun(y, 9, -1)), b: 0, a: 0, fx: "leaves", pal: ["#32506b", "#f6b56a", "#f9cf98", "#6f8b8c", "#b99a3b", "#22384d", "#ff7a2e", "#fbf0e0"], n: ["День труда", "Еңбек күні"], h: ["С Днём труда!", "Еңбек күні құтты болсын!"], sc: "city cup autumn house" },
  elders: { day: (y) => iso(y, 10, 1), b: 0, a: 0, fx: "leaves", pal: ["#7a2f4a", "#f9b98c", "#fbd0ae", "#b96a5e", "#b89c40", "#561f33", "#ffce3d", "#fdefe6"], n: ["День пожилых людей", "Қарттар күні"], h: ["С Днём пожилых людей!", "Қарттар күні құтты болсын!"], sc: "house bouquet autumn yurt" },
  teachers: { day: (y) => iso(y, 10, 5), b: 1, a: 0, fx: "leaves", pal: ["#1c5b4a", "#f3c56f", "#f7d898", "#6a9a5a", "#c08a35", "#134236", "#ff5f4a", "#f9f3de"], n: ["День учителя", "Мұғалімдер күні"], h: ["С Днём учителя!", "Мұғалімдер күні құтты болсын!"], sc: "book bouquet bell autumn" },
  republic: { st: 1, day: (y) => iso(y, 10, 25), b: 4, a: 0, fx: "confetti fire", pal: ["#00718f", "#ffcf6b", "#ffe0a0", "#2a9bb0", "#c99a35", "#00526b", "#ffcc00", "#e5f7fa"], n: ["День Республики", "Республика күні"], h: ["С Днём Республики!", "Республика күні құтты болсын!"], sc: "baiterek yurt flags autumn", hang: "flag" },
  tenge: { day: (y) => iso(y, 11, 15), b: 0, a: 0, fx: "coins", pal: ["#0f5f5a", "#a6d9a0", "#c5e7c0", "#4c9f7c", "#a89a45", "#0b4441", "#ffc527", "#eaf6e6"], n: ["День национальной валюты, тенге", "Ұлттық валюта, теңге күні"], h: ["С Днём тенге!", "Теңге күні құтты болсын!"], sc: "coin city autumn house" },
  blackfriday: { day: (y) => iso(y, 11, fri(y)), b: 3, a: 1, fx: "confetti", pal: ["#17131f", "#7a2be2", "#9a5cf0", "#3a2160", "#221a2e", "#0f0c15", "#ff3d7f", "#f3ecff"], n: ["Чёрная пятница", "Қара жұма"], h: ["Чёрная пятница началась!", "Қара жұма басталды!"], sc: "bag gifts city balloons", hang: "tag" },
  independence: { st: 1, day: (y) => iso(y, 12, 16), b: 4, a: 0, fx: "snow fire", pal: ["#003f73", "#4fb6d8", "#86cfe5", "#1c7ba6", "#f1faff", "#002f57", "#ffd028", "#e3f3fb"], n: ["День Независимости", "Тәуелсіздік күні"], h: ["С Днём Независимости!", "Тәуелсіздік күні құтты болсын!"], sc: "stele baiterek flags yurt", hang: "flag" }
};
var SEASON = {
  winter: { fx: "snow", pal: ["#1f5fa6", "#a5d3ee", "#c6e2f3", "#6ba3cf", "#f6fbff", "#143f70", "#ff8b2e", "#e6f2fb"], n: ["Зима", "Қыс"], sc: "house snowman yurt city" },
  spring: { fx: "petals", pal: ["#00779c", "#b2e8e2", "#d2f2ea", "#5cb879", "#90d463", "#0a6b70", "#ff5f8f", "#eaf8ee"], n: ["Весна", "Көктем"], sc: "bloom tulips yurt house", sunny: 1 },
  summer: { fx: "", pal: ["#006fb5", "#8fe0f5", "#bdeefa", "#3fae7a", "#74cc4f", "#00538a", "#ff7a2b", "#e5f6fd"], n: ["Лето", "Жаз"], sc: "yurt bloom kite swing", sunny: 1 },
  autumn: { fx: "leaves", pal: ["#8a3a1f", "#ffc46e", "#ffd996", "#c77a35", "#b99a34", "#5e2412", "#0fa3a3", "#fff2dd"], n: ["Осень", "Күз"], sc: "autumn yurt house city" }
};
var season = (d2) => ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][+d2.slice(5, 7) - 1];
var today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty", year: "numeric", month: "2-digit", day: "2-digit" }).format(/* @__PURE__ */ new Date());
var MD = /^\d\d-\d\d$/;
function spans(d2, hol = {}) {
  const y = +d2.slice(0, 4), out = [], off = new Set(hol.off || []), fix = hol.day || {};
  for (const yy of [y - 1, y, y + 1]) {
    for (const [k, h] of Object.entries(HOL)) {
      if (off.has(k)) continue;
      const f2 = fix[k], on = f2 && (f2.length === 10 ? f2.startsWith(yy) ? f2 : h.day(yy) : MD.test(f2) ? `${yy}-${f2}` : "") || h.day(yy);
      if (on) out.push({ k, on, from: addDays(on, -h.b), to: addDays(on, h.a), st: h.st || 0 });
    }
    for (const o of hol.own || []) {
      if (!o.on || !o.from) continue;
      const fy = +o.from.slice(0, 4);
      if (o.year) {
        const s = yy - fy, sh = (x) => `${+x.slice(0, 4) + s}${x.slice(4)}`;
        out.push({ k: "own:" + o.id, on: sh(o.from), from: sh(o.from), to: sh(o.to || o.from), st: 2 });
      } else if (fy === yy) out.push({ k: "own:" + o.id, on: o.from, from: o.from, to: o.to || o.from, st: 2 });
    }
  }
  return out;
}
function current(hol = {}, d2 = today()) {
  const m = hol.m || "auto";
  if (m === "off") return season(d2);
  if (m !== "auto" && (HOL[m] || SEASON[m] || (hol.own || []).some((o) => "own:" + o.id === m))) return m;
  const l = spans(d2, hol).filter((x) => x.from <= d2 && x.to >= d2), w = (x) => (x.st === 2 ? 100 : 0) + (x.on === d2 ? 10 : 0) + (x.st === 1 ? 5 : 0) - Math.abs(Date.parse(x.on) - Date.parse(d2)) / 864e5 / 20;
  return l.length ? l.sort((a, b) => w(b) - w(a))[0].k : season(d2);
}
function theme(k, hol = {}) {
  if (k.startsWith("own:")) {
    const o = (hol.own || []).find((x) => "own:" + x.id === k);
    if (!o) return theme(season(today()));
    const b = HOL[o.look] || SEASON[o.look] || SEASON[season(today())], pal = [...b.pal];
    if (o.c1) {
      pal[0] = o.c1;
      pal[5] = o.c1;
    }
    if (o.c2) pal[1] = o.c2;
    if (o.c3) pal[6] = o.c3;
    return { ...b, pal, fx: o.fx ?? b.fx, n: o.n, h: o.h, p: o.p, own: 1 };
  }
  return HOL[k] || SEASON[k] || SEASON.winter;
}

// site/js/shape.js
var HEX = /^#[0-9a-fA-F]{6}$/;
var DAY = /^\d{4}-\d\d-\d\d$/;
var MD2 = /^\d\d-\d\d$/;
var WEB = /^https:\/\/[^\s"'<>\\`]{3,400}$/;
var IMG = /^(files\/[0-9a-f]{32}\.(webp|png|jpg)|apps\/[a-z0-9-]{1,30}\.webp)$/;
var SECTIONS = ["ban", "apps", "pos", "days", "ads", "how", "con"];
var FX = ["", "snow", "petals", "hearts", "leaves", "confetti", "sparks", "notes", "coins", "fire"];
var str = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, "").trim().slice(0, n) : "";
var obj = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
var arr = (x, n) => Array.isArray(x) ? x.slice(0, n).map(obj) : [];
var lst = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
var T = (x, n) => [str(lst(x, 2)[0], n), str(lst(x, 2)[1], n)];
var one2 = (x, l, d2 = "") => l.includes(x) ? x : d2;
var bit = (x) => x ? 1 : 0;
var hex = (x, d2 = "") => HEX.test(x) ? x.toLowerCase() : d2;
var day = (x) => typeof x === "string" && DAY.test(x) && !isNaN(Date.parse(x)) ? x : "";
var img = (x) => typeof x === "string" && IMG.test(x) ? x : "";
var web = (x) => typeof x === "string" && WEB.test(x.trim()) ? x.trim() : "";
var id = (x, i, seen) => {
  let v = typeof x === "string" && /^[a-z0-9]{1,20}$/.test(x) ? x : "n" + i;
  while (seen.has(v)) v += "x";
  seen.add(v);
  return v;
};
var span = (o) => ({ from: day(o.from), to: day(o.to) });
var act = (x) => {
  x = str(x, 420);
  return /^(app:[a-z0-9]{1,20}|sec:[a-z]{2,6}|chat|install)$/.test(x) ? x : web(x);
};
function clean(x) {
  x = obj(x);
  const b = obj(x.brand), h = obj(x.hero), hol = obj(x.hol), bot = obj(x.bot), con = obj(x.con), cats = /* @__PURE__ */ new Set(), L = [...Object.keys(HOL), ...Object.keys(SEASON)];
  const list = (k, n, f2) => {
    const s = /* @__PURE__ */ new Set();
    return arr(x[k], n).map((o2, i) => ({ id: id(o2.id, i, s), on: bit(o2.on), ...f2(o2) }));
  };
  const o = {
    brand: { n: T(b.n, 40), logo: img(b.logo), by: T(b.by, 80) },
    hero: { h: T(h.h, 90), p: T(h.p, 260), greet: h.greet === 0 ? 0 : 1, hang: h.hang === 0 ? 0 : 1 },
    hol: { m: "", fx: hol.fx === 0 ? 0 : 1, off: lst(hol.off, 60).filter((k) => HOL[k]), day: {}, txt: {}, own: [] },
    sec: [],
    tit: {},
    cats: arr(x.cats, 12).map((c2, i) => ({ id: id(c2.id, i, cats), n: T(c2.n, 30) })),
    apps: list("apps", 60, (a) => ({ n: T(a.n, 40), s: T(a.s, 120), d: T(a.d, 1200), f: T(a.f, 600), kw: str(a.kw, 400), ic: img(a.ic), c1: hex(a.c1, "#1b6ec2"), c2: hex(a.c2, "#123f7a"), cat: str(a.cat, 20), url: web(a.url), apk: web(a.apk), sz: str(a.sz, 20), tag: T(a.tag, 24), big: bit(a.big), shots: lst(a.shots, 6).map(img).filter(Boolean) })),
    ban: list("ban", 12, (a) => ({ h: T(a.h, 90), p: T(a.p, 220), im: img(a.im), c1: hex(a.c1, "#e6334a"), c2: hex(a.c2, "#8b1230"), bt: T(a.bt, 30), act: act(a.act), ...span(a) })),
    pos: list("pos", 30, (a) => ({ h: T(a.h, 90), p: T(a.p, 600), im: img(a.im), c1: hex(a.c1, "#1480b3"), day: day(a.day), till: day(a.till), time: /^\d\d:\d\d$/.test(a.time) ? a.time : "", place: T(a.place, 90), bt: T(a.bt, 30), act: act(a.act) })),
    ads: list("ads", 20, (a) => ({ h: T(a.h, 90), p: T(a.p, 300), im: img(a.im), c1: hex(a.c1, "#ffc933"), bt: T(a.bt, 30), act: act(a.act), ...span(a) })),
    bot: { on: bot.on === 0 ? 0 : 1, n: T(bot.n, 30), hi: T(bot.hi, 300), ask: bot.ask === 0 ? 0 : 1, qa: arr(bot.qa, 60).map((q, i) => ({ id: str(q.id, 20).replace(/[^a-z0-9]/g, "") || "q" + i, q: str(q.q, 300), a: T(q.a, 800) })) },
    con: { tel: str(con.tel, 24).replace(/[^\d+() -]/g, ""), wa: str(con.wa, 24).replace(/[^\d+() -]/g, ""), tg: str(con.tg, 40).replace(/^@|^https:\/\/t\.me\//, "").replace(/[^\w]/g, ""), ig: str(con.ig, 40).replace(/^@|^https:\/\/(www\.)?instagram\.com\//, "").replace(/[^\w.]/g, ""), mail: /^[^\s@<>"']{1,60}@[^\s@<>"']{3,60}$/.test(str(con.mail, 120)) ? str(con.mail, 120) : "", addr: T(con.addr, 160), hours: T(con.hours, 80) }
  };
  const os2 = /* @__PURE__ */ new Set();
  o.hol.own = arr(hol.own, 20).map((w, i) => ({ id: id(w.id, i, os2), on: bit(w.on), n: T(w.n, 60), h: T(w.h, 90), p: T(w.p, 240), ...span(w), year: bit(w.year), look: one2(w.look, L, "spring"), c1: hex(w.c1), c2: hex(w.c2), c3: hex(w.c3), fx: one2(w.fx, FX, "") }));
  o.hol.m = one2(hol.m, ["auto", "off", ...L, ...o.hol.own.map((w) => "own:" + w.id)], "auto");
  for (const k of Object.keys(HOL)) {
    const d2 = obj(hol.day)[k], t = obj(obj(hol.txt)[k]), a = T(t.h, 90), p3 = T(t.p, 240);
    if (day(d2) || MD2.test(d2)) o.hol.day[k] = d2;
    if (a.join("") || p3.join("")) o.hol.txt[k] = { h: a, p: p3 };
  }
  const seen = /* @__PURE__ */ new Set();
  for (const s of lst(x.sec, 20)) if (Array.isArray(s) && SECTIONS.includes(s[0]) && !seen.has(s[0])) {
    seen.add(s[0]);
    o.sec.push([s[0], bit(s[1])]);
  }
  for (const s of SECTIONS) {
    if (!seen.has(s)) o.sec.push([s, 1]);
    const t = T(obj(x.tit)[s], 60);
    if (t.join("")) o.tit[s] = t;
  }
  for (const a of o.apps) if (!cats.has(a.cat)) a.cat = "";
  return o;
}
var pics = (x) => [...new Set(JSON.stringify(x).match(/files\/[0-9a-f]{32}\.(?:webp|png|jpg)/g) || [])];
function pub(x, d2) {
  const y = structuredClone(x);
  for (const k of ["apps", "ban", "pos", "ads"]) y[k] = y[k].filter((o) => o.on && (!o.to || o.to >= addDay(d2, -1)) && (k !== "pos" || !(o.till || o.day) || (o.till || o.day) >= addDay(d2, -1)));
  y.hol.own = y.hol.own.filter((o) => o.on);
  return y;
}
var addDay = (s, n) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// site/js/seed.js
var SEED = {
  "brand": {
    "n": [
      "Витрина приложений",
      "Қосымшалар витринасы"
    ],
    "logo": "",
    "by": [
      "Сделано в Казахстане",
      "Қазақстанда жасалған"
    ]
  },
  "hero": {
    "h": [
      "Все наши приложения в одном месте",
      "Барлық қосымшамыз бір жерде"
    ],
    "p": [
      "Магазины, уборка, барбершоп и объявления. Выберите приложение и откройте его сразу.",
      "Дүкендер, тазалау, шаштараз және хабарландырулар. Қосымшаны таңдап, бірден ашыңыз."
    ],
    "greet": 1,
    "hang": 1
  },
  "hol": {
    "m": "auto",
    "fx": 1,
    "off": [],
    "day": {},
    "txt": {},
    "own": []
  },
  "sec": [
    [
      "ban",
      1
    ],
    [
      "apps",
      1
    ],
    [
      "pos",
      1
    ],
    [
      "days",
      1
    ],
    [
      "ads",
      1
    ],
    [
      "how",
      1
    ],
    [
      "con",
      1
    ]
  ],
  "tit": {},
  "cats": [
    {
      "id": "shop",
      "n": [
        "Магазины",
        "Дүкендер"
      ]
    },
    {
      "id": "serv",
      "n": [
        "Услуги",
        "Қызметтер"
      ]
    },
    {
      "id": "tool",
      "n": [
        "Для продавцов",
        "Сатушыларға"
      ]
    }
  ],
  "apps": [
    {
      "id": "wlc",
      "on": 1,
      "big": 1,
      "n": [
        "WoodLasercut Qazaqstan",
        ""
      ],
      "s": [
        "Подарки и изделия с лазерной гравировкой и резкой",
        "Лазерлік ою және кесу арқылы жасалған сыйлықтар"
      ],
      "d": [
        "Магазин подарков и сувениров. Изделия делает лазер: гравировка и резка. Выберите готовый подарок или напишите свою идею.",
        "Сыйлықтар мен кәдесыйлар дүкені. Бұйымдарды лазер жасайды: ою және кесу. Дайын сыйлықты таңдаңыз немесе өз идеяңызды жазыңыз."
      ],
      "f": [
        "Каталог подарков\nЗаказ по вашей идее\nОплата через Kaspi\nЧат с продавцом",
        "Сыйлықтар каталогы\nӨз идеяңыз бойынша тапсырыс\nKaspi арқылы төлем\nСатушымен чат"
      ],
      "kw": "подарок подарки сувенир гравировка лазер резка дерево вудлазеркат вуд wood сыйлық кәдесый",
      "ic": "apps/wlc.webp",
      "c1": "#3a2a14",
      "c2": "#171310",
      "cat": "shop",
      "url": "https://woodlasercutshop.github.io/WoodLasercutQazaqstan/",
      "apk": "https://woodlasercutshop.github.io/WoodLasercutQazaqstan/WoodLasercutQazaqstan.apk",
      "sz": "126 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "rise",
      "on": 1,
      "big": 0,
      "n": [
        "Rise",
        ""
      ],
      "s": [
        "Готовая мебель и мебель на заказ",
        "Дайын жиһаз және тапсырыспен жасалатын жиһаз"
      ],
      "d": [
        "Мебельный магазин. Выберите готовую мебель или закажите мебель по своим размерам. Цены стоят в тенге.",
        "Жиһаз дүкені. Дайын жиһазды таңдаңыз немесе өз өлшеміңізбен тапсырыс беріңіз. Бағалар теңгемен көрсетілген."
      ],
      "f": [
        "Каталог мебели\nМебель по вашим размерам\nОплата через Kaspi\nЧат с продавцом",
        "Жиһаз каталогы\nСіздің өлшеміңізбен жиһаз\nKaspi арқылы төлем\nСатушымен чат"
      ],
      "kw": "мебель диван шкаф стол кровать комод кухня райз жиһаз төсек үстел",
      "ic": "apps/rise.webp",
      "c1": "#1b6b45",
      "c2": "#0d3d28",
      "cat": "shop",
      "url": "https://woodlasercutshop.github.io/Rise/",
      "apk": "https://woodlasercutshop.github.io/Rise/Rise.apk",
      "sz": "146 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "jasmin",
      "on": 1,
      "big": 0,
      "n": [
        "Жасмин",
        ""
      ],
      "s": [
        "Товары для дома и продукты",
        "Үй тауарлары мен азық-түлік"
      ],
      "d": [
        "Магазин для всей семьи. Здесь товары для дома и продукты. Соберите корзину и отправьте заказ.",
        "Бүкіл отбасыға арналған дүкен. Мұнда үй тауарлары мен азық-түлік бар. Себетті толтырып, тапсырыс жіберіңіз."
      ],
      "f": [
        "Товары для дома\nПродукты\nАкции\nЗаказ с телефона",
        "Үй тауарлары\nАзық-түлік\nАкциялар\nТелефоннан тапсырыс"
      ],
      "kw": "продукты еда молоко хозтовары дом товары жасмин jasmin азық тамақ",
      "ic": "apps/jasmin.webp",
      "c1": "#e3262b",
      "c2": "#9c1219",
      "cat": "shop",
      "url": "https://woodlasercutshop.github.io/OtbasyDukeni/",
      "apk": "https://woodlasercutshop.github.io/OtbasyDukeni/Jasmin.apk",
      "sz": "105 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "market",
      "on": 1,
      "big": 0,
      "n": [
        "Свой магазин",
        ""
      ],
      "s": [
        "Товары разных продавцов в одном магазине",
        "Әртүрлі сатушылардың тауарлары бір дүкенде"
      ],
      "d": [
        "Торговая площадка. Сравните предложения продавцов и выберите свою цену. Разделы: телефоны, техника, компьютеры, мебель, красота, детские товары.",
        "Сауда алаңы. Сатушылардың ұсыныстарын салыстырып, өз бағаңызды таңдаңыз. Бөлімдер: телефондар, техника, компьютерлер, жиһаз, сұлулық, балалар тауарлары."
      ],
      "f": [
        "Поиск и разделы\nЦены разных продавцов\nОтзывы\nЗаказ с телефона",
        "Іздеу және бөлімдер\nӘр сатушының бағасы\nПікірлер\nТелефоннан тапсырыс"
      ],
      "kw": "маркет магазин телефон техника ноутбук телевизор компьютер свой дүкен сатушы",
      "ic": "apps/market.webp",
      "c1": "#4b3fd0",
      "c2": "#1b2f8f",
      "cat": "shop",
      "url": "https://woodlasercutshop.github.io/SvoiMagazine/",
      "apk": "https://woodlasercutshop.github.io/SvoiMagazine/SvoiMagazine.apk",
      "sz": "105 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "nurgul",
      "on": 1,
      "big": 1,
      "n": [
        "Nurgul Cleaning Almaty",
        ""
      ],
      "s": [
        "Уборка квартир, домов и офисов в Алматы",
        "Алматыда пәтер, үй және кеңсе тазалау"
      ],
      "d": [
        "Клининговая компания. Посчитайте цену, выберите время и закажите уборку. После уборки вы видите фото и ставите оценку.",
        "Тазалау компаниясы. Бағаны есептеп, уақытты таңдап, тазалауға тапсырыс беріңіз. Тазалаудан кейін фотоны көріп, баға қоясыз."
      ],
      "f": [
        "Цена сразу\nФото до и после\nСредства для уборки\nУведомления о заказе",
        "Баға бірден\nДейін және кейін фото\nТазалау құралдары\nТапсырыс туралы хабарлама"
      ],
      "kw": "уборка клининг чистка мытье окна убрать нургуль тазалау жинау клинер",
      "ic": "apps/nurgul.webp",
      "c1": "#0f9a98",
      "c2": "#0a5f6b",
      "cat": "serv",
      "url": "https://woodlasercutshop.github.io/NurgulCleaningAlmaty/",
      "apk": "https://woodlasercutshop.github.io/NurgulCleaningAlmaty/NurgulCleaningAlmaty.apk",
      "sz": "1,1 МБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "diamond",
      "on": 1,
      "big": 0,
      "n": [
        "DIAMOND",
        ""
      ],
      "s": [
        "Мужская парикмахерская: запись онлайн",
        "Ерлер шаштаразы: онлайн жазылу"
      ],
      "d": [
        "Выберите услугу и удобное время. Мастер получает вашу запись сразу. В приложении есть магазин, галерея работ и бонусы.",
        "Қызмет пен ыңғайлы уақытты таңдаңыз. Шебер жазбаңызды бірден алады. Қосымшада дүкен, жұмыстар галереясы және бонустар бар."
      ],
      "f": [
        "Запись без звонка\nЦены на услуги\nГалерея работ\nБонусы",
        "Қоңыраусыз жазылу\nҚызмет бағалары\nЖұмыстар галереясы\nБонустар"
      ],
      "kw": "стрижка подстричься постричься стричься барбершоп парикмахерская борода волосы мастер запись даймонд шаштараз шаш сақал",
      "ic": "apps/diamond.webp",
      "c1": "#3b3320",
      "c2": "#0a0a0a",
      "cat": "serv",
      "url": "https://woodlasercutshop.github.io/Diamond/",
      "apk": "https://woodlasercutshop.github.io/Diamond/Diamond.apk",
      "sz": "122 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "zharnama",
      "on": 1,
      "big": 0,
      "n": [
        "Шиелі Жарнама",
        "Шиелі Жарнама"
      ],
      "s": [
        "Объявления Шиели: продать, купить, найти",
        "Шиелі хабарландырулары: сату, сатып алу, табу"
      ],
      "d": [
        "Портал объявлений. Найдите товар или услугу рядом. Разместите своё объявление и получайте сообщения от покупателей.",
        "Хабарландыру порталы. Жақын жерден тауар немесе қызмет табыңыз. Өз хабарландыруыңызды беріп, сатып алушылардан хат алыңыз."
      ],
      "f": [
        "Объявления с фото\nЧат с продавцом\nТарифы размещения\nКазахский и русский языки",
        "Фотосы бар хабарландырулар\nСатушымен чат\nОрналастыру тарифтері\nҚазақ және орыс тілдері"
      ],
      "kw": "объявление объявления реклама продать купить шиели шиелі жарнама хабарландыру сату",
      "ic": "apps/zharnama.webp",
      "c1": "#d4218f",
      "c2": "#6a1fb0",
      "cat": "serv",
      "url": "https://woodlasercutshop.github.io/ShielyZharnama/",
      "apk": "https://woodlasercutshop.github.io/ShielyZharnama/ShielyZharnama.apk",
      "sz": "163 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    },
    {
      "id": "scanner",
      "on": 1,
      "big": 0,
      "n": [
        "Scanner Product",
        ""
      ],
      "s": [
        "Сканер штрихкодов для продавцов",
        "Сатушыларға арналған штрихкод сканері"
      ],
      "d": [
        "Инструмент продавца. Наведите камеру на штрихкод. Сканер находит товар и готовит карточку для магазина.",
        "Сатушы құралы. Камераны штрихкодқа бағыттаңыз. Сканер тауарды тауып, дүкенге карточка дайындайды."
      ],
      "f": [
        "Чтение штрихкода камерой\nПоиск названия и фото\nКарточка сразу в магазин\nТовары без штрихкода",
        "Штрихкодты камерамен оқу\nАтауы мен фотосын іздеу\nКарточка бірден дүкенге\nШтрихкодсыз тауарлар"
      ],
      "kw": "сканер штрихкод штрих код товар карточка",
      "ic": "apps/scanner.webp",
      "c1": "#d01432",
      "c2": "#6d0a1c",
      "cat": "tool",
      "url": "https://woodlasercutshop.github.io/ScannerProduct/",
      "apk": "https://woodlasercutshop.github.io/ScannerProduct/ScannerProduct.apk",
      "sz": "101 КБ",
      "tag": [
        "",
        ""
      ],
      "shots": []
    }
  ],
  "ban": [
    {
      "id": "b1",
      "on": 1,
      "h": [
        "Подарок с гравировкой для близкого человека",
        "Жақын адамға ойып жазылған сыйлық"
      ],
      "p": [
        "Выберите готовое изделие или опишите свою идею мастеру.",
        "Дайын бұйымды таңдаңыз немесе идеяңызды шеберге жазыңыз."
      ],
      "im": "",
      "c1": "#c9821a",
      "c2": "#4a2a0a",
      "bt": [
        "Выбрать подарок",
        "Сыйлық таңдау"
      ],
      "act": "app:wlc"
    },
    {
      "id": "b2",
      "on": 1,
      "h": [
        "Закажите уборку без звонка",
        "Қоңыраусыз тазалауға тапсырыс беріңіз"
      ],
      "p": [
        "Приложение считает цену сразу. После уборки вы видите фото.",
        "Қосымша бағаны бірден есептейді. Тазалаудан кейін фотоны көресіз."
      ],
      "im": "",
      "c1": "#12b0a8",
      "c2": "#08505c",
      "bt": [
        "Заказать уборку",
        "Тапсырыс беру"
      ],
      "act": "app:nurgul"
    },
    {
      "id": "b3",
      "on": 1,
      "h": [
        "Мебель по вашим размерам",
        "Сіздің өлшеміңізбен жиһаз"
      ],
      "p": [
        "Готовая мебель и мебель на заказ. Цены в тенге.",
        "Дайын жиһаз және тапсырыспен жасалатын жиһаз. Бағалар теңгемен."
      ],
      "im": "",
      "c1": "#27a060",
      "c2": "#0d3d28",
      "bt": [
        "Открыть Rise",
        "Rise ашу"
      ],
      "act": "app:rise"
    },
    {
      "id": "b4",
      "on": 1,
      "h": [
        "Запишитесь на стрижку онлайн",
        "Шаш қиюға онлайн жазылыңыз"
      ],
      "p": [
        "Выберите услугу и свободное время в DIAMOND.",
        "DIAMOND қосымшасында қызмет пен бос уақытты таңдаңыз."
      ],
      "im": "",
      "c1": "#8a6a1c",
      "c2": "#14110a",
      "bt": [
        "Записаться",
        "Жазылу"
      ],
      "act": "app:diamond"
    }
  ],
  "pos": [
    {
      "id": "p1",
      "on": 1,
      "h": [
        "Приложения теперь ставятся на Android",
        "Қосымшалар енді Android-қа орнатылады"
      ],
      "p": [
        "У каждого приложения есть файл APK. Откройте карточку и нажмите «Скачать APK».",
        "Әр қосымшаның APK файлы бар. Карточканы ашып, «APK жүктеу» түймесін басыңыз."
      ],
      "im": "",
      "c1": "#1f9a58",
      "day": "2027-01-01",
      "till": "2027-01-31",
      "time": "",
      "place": [
        "Раздел «Приложения»",
        "«Қосымшалар» бөлімі"
      ],
      "bt": [
        "Смотреть",
        "Көру"
      ],
      "act": "sec:apps"
    },
    {
      "id": "p2",
      "on": 1,
      "h": [
        "Новогодняя витрина",
        "Жаңа жылдық витрина"
      ],
      "p": [
        "Сайт меняет оформление в каждый праздник. Сейчас здесь ёлка, снег и салют.",
        "Сайт әр мерекеде безендірілуін өзгертеді. Қазір мұнда шырша, қар және отшашу бар."
      ],
      "im": "",
      "c1": "#8b1230",
      "day": "2027-01-01",
      "till": "2027-01-06",
      "time": "",
      "place": [
        "",
        ""
      ],
      "bt": [
        "Спросить бота",
        "Боттан сұрау"
      ],
      "act": "chat"
    }
  ],
  "ads": [
    {
      "id": "a1",
      "on": 1,
      "h": [
        "Продаёте вещи в Шиели?",
        "Шиеліде зат сатасыз ба?"
      ],
      "p": [
        "Разместите объявление с фото. Покупатель напишет вам в чат.",
        "Фотосы бар хабарландыру беріңіз. Сатып алушы сізге чатқа жазады."
      ],
      "im": "",
      "c1": "#ffb3dc",
      "bt": [
        "Разместить",
        "Орналастыру"
      ],
      "act": "app:zharnama"
    },
    {
      "id": "a2",
      "on": 1,
      "h": [
        "Продукты и товары для дома в «Жасмин»",
        "«Жасминде» азық-түлік пен үй тауарлары"
      ],
      "p": [
        "Соберите корзину с телефона и отправьте заказ.",
        "Телефоннан себет жинап, тапсырыс жіберіңіз."
      ],
      "im": "",
      "c1": "#ffd35c",
      "bt": [
        "Открыть «Жасмин»",
        "«Жасминді» ашу"
      ],
      "act": "app:jasmin"
    },
    {
      "id": "a3",
      "on": 1,
      "h": [
        "Карточка товара за один скан",
        "Бір сканмен тауар карточкасы"
      ],
      "p": [
        "Scanner Product помогает продавцу добавить товар по штрихкоду.",
        "Scanner Product сатушыға тауарды штрихкод арқылы қосуға көмектеседі."
      ],
      "im": "",
      "c1": "#9fdcff",
      "bt": [
        "Открыть сканер",
        "Сканерді ашу"
      ],
      "act": "app:scanner"
    }
  ],
  "bot": {
    "on": 1,
    "n": [
      "Помощник",
      "Көмекші"
    ],
    "hi": [
      "",
      ""
    ],
    "ask": 1,
    "qa": []
  },
  "con": {
    "tel": "",
    "wa": "",
    "tg": "",
    "ig": "",
    "mail": "",
    "addr": [
      "",
      ""
    ],
    "hours": [
      "",
      ""
    ]
  }
};

// src/private.mjs
var HIDDEN = [
  {
    "id": "otbasy",
    "on": 0,
    "big": 0,
    "n": [
      "Отбасы чат",
      ""
    ],
    "s": [
      "Семейный чат",
      "Отбасылық чат"
    ],
    "d": [
      "Закрытый чат для семьи.",
      "Отбасына арналған жабық чат."
    ],
    "f": [
      "Личные и общие чаты\nУведомления",
      "Жеке және ортақ чаттар\nХабарламалар"
    ],
    "kw": "чат семья отбасы",
    "ic": "apps/otbasy.webp",
    "c1": "#0b7f93",
    "c2": "#0a4b5c",
    "cat": "",
    "url": "https://admin-home-pc.tail1934ef.ts.net:10000/OtbasyChat/",
    "apk": "https://admin-home-pc.tail1934ef.ts.net:10000/OtbasyChat/otbasy-chat.apk",
    "sz": "",
    "tag": [
      "",
      ""
    ],
    "shots": []
  }
];

// src/server.mjs
var E3 = process.env;
var WWW = E3.SHOP_WWW;
var SOCK = E3.SHOP_SOCK;
var FILES = E3.SHOP_FILES;
var br = promisify(zlib.brotliCompress);
var gz = promisify(zlib.gzip);
var scrypt = promisify(crypto2.scrypt);
var PACK = /* @__PURE__ */ new Map();
var sql = src_default({ host: E3.SHOP_PGHOST || "/var/run/postgresql", port: +E3.SHOP_PGPORT || 5432, database: E3.SHOP_DB, username: E3.SHOP_DB, onnotice: () => {
}, max: 6, idle_timeout: 120, connection: { statement_timeout: 15e3 } });
var MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json; charset=utf-8", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", txt: "text/plain; charset=utf-8" };
var BASE = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN" };
var KEEP = 30;
var COOKIE = "vitrina_in";
var sha = (x) => crypto2.createHash("sha256").update(x).digest("hex");
var str2 = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim().slice(0, n) : "";
var Bad = class extends Error {
  constructor(s, m) {
    super(m);
    this.status = s;
  }
};
var LIVE = false;
var SITE = null;
var START = clean({ ...SEED, apps: [...SEED.apps, ...HIDDEN] });
async function site() {
  const d2 = today();
  if (!SITE) {
    const [r] = await sql`select v, body from vit.site order by v desc limit 1`;
    SITE = { v: r?.v || 0, full: r ? clean(r.body) : START, day: "" };
  }
  if (SITE.day !== d2) {
    SITE.pub = pub(SITE.full, d2);
    SITE.day = d2;
  }
  return SITE;
}
var HITS = /* @__PURE__ */ new Map();
setInterval(() => {
  const n = Date.now();
  for (const [k, v] of HITS) if (v.end < n) HITS.delete(k);
}, 6e4).unref();
var hits = (k, max2, ms) => {
  const n = Date.now();
  let v = HITS.get(k);
  if (!v || v.end < n) HITS.set(k, v = { n: 0, end: n + ms });
  return ++v.n <= max2;
};
var full = (k, max2) => {
  const v = HITS.get(k);
  return v && v.end > Date.now() && v.n >= max2;
};
var cookie = (q) => new RegExp("(?:^|;\\s*)" + COOKIE + "=([\\w-]{43})(?:;|$)").exec(q.headers.cookie || "")?.[1];
async function owner(q) {
  const t = cookie(q);
  if (!t) throw new Bad(401, "auth");
  const [r] = await sql`select 1 from vit.sess s join vit.owner o on o.ver = s.ver where s.hash = ${sha(t)} and s.until > now()`;
  if (!r) throw new Bad(401, "auth");
}
async function right(p3, h) {
  const [, salt, want] = h.split("$");
  const got = await scrypt(p3.normalize("NFC"), Buffer.from(salt, "base64url"), 32, { N: 32768, r: 8, p: 3, maxmem: 80 << 20 }), w = Buffer.from(want, "base64url");
  return w.length === got.length && crypto2.timingSafeEqual(w, got);
}
var setCookie = (v, age) => ({ "Set-Cookie": `${COOKIE}=${v}; Path=/Vitrina/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
var kind = (b) => b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" ? "webp" : b.length > 8 && b.readUInt32BE(0) === 2303741511 ? "png" : b.length > 3 && b[0] === 255 && b[1] === 216 && b[2] === 255 ? "jpg" : "";
async function sweep() {
  const used = /* @__PURE__ */ new Set();
  for (const r of await sql`select body from vit.site`) for (const f2 of pics(r.body)) used.add(f2.slice(6));
  for (const f2 of await fs3.promises.readdir(FILES)) {
    if (!/^[0-9a-f]{32}\.\w+$/.test(f2) || used.has(f2)) continue;
    const p3 = path.join(FILES, f2), s = await fs3.promises.stat(p3);
    if (Date.now() - s.mtimeMs > 1728e5) await fs3.promises.rm(p3, { force: true });
  }
}
var KEY = (x) => {
  if (!/^[0-9a-f]{48}$/.test(x || "")) throw new Bad(400, "bad");
  return sha(x);
};
var news = async () => (await sql`select count(*)::int n from vit.chat c where exists (select 1 from vit.msg m where m.chat = c.id and m.w = 'me' and m.id > c.seen)`)[0].n;
var API = {
  content: async () => {
    const s = await site();
    return { v: s.v, site: s.pub };
  },
  // Посетитель: вопрос боту и ответ бота, или сообщение владельцу.
  say: async (b, c2) => {
    const s = await site(), k = KEY(b.key), t = str2(b.t, 1e3), a = str2(b.b, 2e3);
    if (!t || !s.full.bot.on) throw new Bad(400, "bad");
    if (b.need && !s.full.bot.ask) throw new Bad(400, "bad");
    if (!hits("say" + c2.ip, 20, 6e4) || !hits("day" + c2.ip, 300, 864e5) || !hits("all", 6e3, 864e5)) throw new Bad(429, "many");
    await sql.begin(async (q) => {
      const [r] = await q`insert into vit.chat(key, lang) values (${k}, ${b.lang === "kk" ? "kk" : "ru"}) on conflict (key) do update set lang = excluded.lang, at = now() returning id, (select count(*)::int from vit.msg m where m.chat = vit.chat.id) n`;
      if (r.n > 600) throw new Bad(429, "many");
      if (b.need) await q`update vit.chat set need = true, name = coalesce(nullif(${str2(b.name, 60)}, ''), name), contact = coalesce(nullif(${str2(b.contact, 80)}, ''), contact) where id = ${r.id}`;
      await q`insert into vit.msg(chat, w, t) values (${r.id}, 'me', ${t})`;
      if (a && !b.need) await q`insert into vit.msg(chat, w, t) values (${r.id}, 'bot', ${a})`;
    });
    return { ok: true };
  },
  // Посетитель получает только ответы владельца в своей переписке.
  chat: async (b, c2) => {
    if (!hits("poll" + c2.ip, 90, 6e4)) throw new Bad(429, "many");
    const n = Number.isSafeInteger(b.after) && b.after > 0 ? b.after : 0;
    return { list: (await sql`select m.id::float8 id, m.t from vit.msg m join vit.chat c on c.id = m.chat where c.key = ${KEY(b.key)} and m.w = 'own' and m.id > ${n} order by m.id limit 50`).map((x) => ({ id: x.id, t: x.t })) };
  },
  login: async (b, c2) => {
    const [o] = await sql`select hash, ver from vit.owner`;
    if (!o) throw new Bad(409, "nopass");
    if (full("in" + c2.ip, 5) || full("in", 60)) throw new Bad(429, "wait");
    const p3 = typeof b.p === "string" ? b.p.trim().slice(0, 200) : "";
    hits("in" + c2.ip, 5, 9e5);
    hits("in", 60, 9e5);
    if (!p3 || !await right(p3, o.hash)) throw new Bad(403, "pass");
    HITS.delete("in" + c2.ip);
    const t = crypto2.randomBytes(32).toString("base64url");
    await sql`delete from vit.sess where until < now() or ver <> ${o.ver}`;
    await sql`insert into vit.sess values (${sha(t)}, ${o.ver}, now() + interval '30 days')`;
    c2.head = setCookie(t, 2592e3);
    return { ok: true };
  },
  "owner/logout": async (b, c2) => {
    await sql`delete from vit.sess where hash = ${sha(cookie(c2.q))}`;
    c2.head = setCookie("", 0);
    return { ok: true };
  },
  "owner/site": async () => {
    const s = await site();
    return { v: s.v, site: s.full, unread: await news() };
  },
  "owner/publish": async (b) => {
    const n = clean(b.site);
    for (const f2 of pics(n)) try {
      await fs3.promises.access(path.join(FILES, f2.slice(6)));
    } catch {
      throw new Bad(400, "bad");
    }
    const v = await sql.begin(async (q) => {
      await q`select pg_advisory_xact_lock(77)`;
      const [l] = await q`select coalesce(max(v), 0) v from vit.site`;
      if (!b.force && l.v !== b.v) throw new Bad(409, "old");
      const [r] = await q`insert into vit.site(body) values (${q.json(n)}) returning v`;
      await q`delete from vit.site where v in (select v from vit.site order by v desc offset ${KEEP})`;
      return r.v;
    });
    SITE = null;
    sweep().catch((e) => console.error("Картинки:", e.message));
    return { v, site: n };
  },
  "owner/versions": async () => ({ list: await sql`select v, at from vit.site order by v desc` }),
  "owner/version": async (b) => {
    const [r] = await sql`select body from vit.site where v = ${Number.isInteger(b.v) ? b.v : 0}`;
    if (!r) throw new Bad(404, "bad");
    return { site: clean(r.body) };
  },
  "owner/chats": async () => ({ unread: await news(), list: (await sql`select c.id, c.name, c.need, c.at, l.t "last", coalesce((select max(m.id) from vit.msg m where m.chat = c.id and m.w = 'me'), 0) > c.seen unread from vit.chat c join lateral (select t from vit.msg m where m.chat = c.id and m.w <> 'bot' order by id desc limit 1) l on true order by c.need desc, c.at desc limit 200`).map((x) => ({ ...x, last: x.last.slice(0, 160) })) }),
  "owner/chat": async (b) => {
    const i = Number.isInteger(b.id) ? b.id : 0, [c2] = await sql`select id, name, contact from vit.chat where id = ${i}`;
    if (!c2) throw new Bad(404, "bad");
    const list = await sql`select w, t, at from (select * from vit.msg where chat = ${i} order by id desc limit 200) q order by id`;
    await sql`update vit.chat set seen = coalesce((select max(id) from vit.msg where chat = ${i}), 0) where id = ${i}`;
    return { ...c2, list };
  },
  "owner/reply": async (b) => {
    const i = Number.isInteger(b.id) ? b.id : 0, t = str2(b.t, 1e3);
    if (!t) throw new Bad(400, "bad");
    const r = await sql`update vit.chat set need = false where id = ${i} returning id`;
    if (!r.length) throw new Bad(404, "bad");
    await sql`insert into vit.msg(chat, w, t) values (${i}, 'own', ${t})`;
    return { ok: true };
  },
  "owner/drop": async (b) => {
    await sql`delete from vit.chat where id = ${Number.isInteger(b.id) ? b.id : 0}`;
    return { ok: true };
  }
};
var read2 = (q, max2) => new Promise((ok, no) => {
  const a = [];
  let n = 0;
  q.on("data", (d2) => {
    n += d2.length;
    if (n > max2) {
      no(new Bad(413, "big"));
      q.resume();
      q.removeAllListeners("data");
    } else a.push(d2);
  });
  q.on("end", () => ok(Buffer.concat(a)));
  q.on("error", no);
});
async function api(q, s, p3) {
  const send = (c2, o, h = {}) => {
    s.writeHead(c2, { ...BASE, "Content-Type": MIME.json, "Cache-Control": "no-store", ...h });
    s.end(JSON.stringify(o));
  };
  try {
    const name = p3.slice(5), c2 = { q, ip: String(q.headers["x-forwarded-for"] || "").split(",").pop().trim() || "local" };
    if (name === "content") {
      if (q.method !== "GET" && q.method !== "HEAD") throw new Bad(405, "bad");
      return send(200, await API.content());
    }
    if (q.headers["x-vitrina"] !== "1" || /^(cross-site|same-site)$/.test(q.headers["sec-fetch-site"] || "")) throw new Bad(403, "bad");
    if (name.startsWith("owner/")) await owner(q);
    if (name === "owner/pic") {
      if (q.method !== "POST") throw new Bad(405, "bad");
      const b2 = await read2(q, 6 << 20), k = kind(b2);
      if (!k) throw new Bad(400, "bad");
      const f3 = sha(b2).slice(0, 32) + "." + k, to = path.join(FILES, f3);
      try {
        await fs3.promises.utimes(to, /* @__PURE__ */ new Date(), /* @__PURE__ */ new Date());
      } catch {
        await fs3.promises.writeFile(to + ".tmp", b2);
        await fs3.promises.rename(to + ".tmp", to);
      }
      return send(200, { f: "files/" + f3 });
    }
    const f2 = Object.hasOwn(API, name) && API[name];
    if (!f2) throw new Bad(404, "bad");
    let b = {};
    if (q.method === "POST") {
      const r = await read2(q, name === "owner/publish" ? 2 << 20 : 16384);
      try {
        b = JSON.parse(r.toString("utf8") || "{}");
      } catch {
        throw new Bad(400, "bad");
      }
      if (!b || typeof b !== "object") throw new Bad(400, "bad");
    } else if (!/^owner\/(site|chats|versions)$/.test(name)) throw new Bad(405, "bad");
    send(200, await f2(b, c2), c2.head);
  } catch (e) {
    if (!(e instanceof Bad)) console.error("Ошибка:", e.message);
    if (!s.headersSent) send(e.status || 500, { error: e instanceof Bad ? e.message : "server" }, e.status === 413 ? { Connection: "close" } : {});
  }
}
var csp = (t) => "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'" + [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ` 'sha256-${crypto2.createHash("sha256").update(m[1]).digest("base64")}'`).join("") + "; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
async function serve(q, s) {
  let p3;
  try {
    p3 = decodeURIComponent(new URL(q.url, "http://home").pathname);
  } catch {
    p3 = "/?";
  }
  const out = (c2, b, h2 = {}) => {
    s.writeHead(c2, { ...BASE, ...h2, ...c2 === 304 ? {} : { "Content-Length": Buffer.byteLength(b) } });
    s.end(q.method === "HEAD" ? void 0 : b);
  };
  if (p3 === "/health") {
    await sql`select 1`;
    return out(200, '{"ok":true}', { "Content-Type": MIME.json, "Cache-Control": "no-store" });
  }
  if (!LIVE && q.headers["tailscale-funnel-request"]) return out(503, "Сайт ещё не открыт.", { "Content-Type": MIME.txt, "Cache-Control": "no-store" });
  if (p3.startsWith("/api/")) return api(q, s, p3);
  if (q.method !== "GET" && q.method !== "HEAD") return out(405, "");
  if (p3 === "/") p3 = "/index.html";
  const type = MIME[p3.split(".").pop()], none = () => out(404, "Страница не найдена", { "Content-Type": MIME.txt });
  if (!type || !/^(\/[\w-]+)*\/[\w-][\w.-]*$/.test(p3)) return none();
  const own3 = /^\/files\/([0-9a-f]{32}\.(?:webp|png|jpg))$/.exec(p3);
  if (p3.startsWith("/files/") && !own3) return none();
  const f2 = own3 ? path.join(FILES, own3[1]) : WWW + p3;
  let st;
  try {
    st = await fs3.promises.stat(f2);
  } catch {
    return none();
  }
  if (!st.isFile()) return none();
  if (p3 === "/manifest.webmanifest" || p3 === "/index.html") {
    const w = (await site()).full, n = w.brand.n[0] || w.brand.n[1] || "Витрина", d2 = w.hero.p[0] || w.hero.p[1] || "", sky = theme(current(w.hol), w.hol).pal[0];
    let t = await fs3.promises.readFile(f2, "utf8");
    if (p3 === "/index.html") {
      const h3 = (x) => x.replace(/[&<>"]/g, (c2) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c2]);
      t = t.replace(/<title>[^<]*/, () => "<title>" + h3(n)).replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + h3(n)).replace(/(<meta (?:name="|property="og:)description" content=")[^"]*/g, (_, a) => a + h3(d2)).replace(/(<meta name="theme-color" content=")[^"]*/, (_, a) => a + sky);
    } else {
      const m = JSON.parse(t);
      m.name = n;
      m.short_name = n.length > 14 ? n.split(" ")[0].slice(0, 14) : n;
      m.description = d2;
      m.theme_color = m.background_color = sky;
      t = JSON.stringify(m);
    }
    const tag2 = `"${sha(t).slice(0, 20)}"`, h2 = { "Content-Type": type, ETag: tag2, "Cache-Control": "no-cache", ...p3 === "/index.html" ? { "Content-Security-Policy": csp(t) } : {} };
    return (q.headers["if-none-match"] || "").includes(tag2) ? out(304, "", h2) : out(200, t, h2);
  }
  const tag = `"${st.ino.toString(36)}-${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, bin = /\.(png|jpg|webp|woff2)$/.test(p3), h = { "Content-Type": type, ETag: tag, Vary: "Accept-Encoding", "Cache-Control": own3 ? "public, max-age=31536000, immutable" : bin ? "public, max-age=86400" : "no-cache" };
  if ((q.headers["if-none-match"] || "").split(/\s*,\s*/).some((x) => x.replace(/^W\//, "") === tag)) return out(304, "", h);
  if (st.size > 900 && !bin) {
    const ae = String(q.headers["accept-encoding"] || ""), e = /\bbr\b/.test(ae) ? "br" : /\bgzip\b/.test(ae) ? "gzip" : "";
    if (e) {
      const k = e + f2 + tag;
      let b = PACK.get(k);
      if (!b) {
        const d2 = await fs3.promises.readFile(f2);
        b = await (e === "br" ? br(d2, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : gz(d2));
        if (PACK.size > 100) PACK.clear();
        PACK.set(k, b);
      }
      return out(200, b, { ...h, "Content-Encoding": e });
    }
  }
  s.writeHead(200, { ...BASE, ...h, "Content-Length": st.size });
  if (q.method === "HEAD") return s.end();
  fs3.createReadStream(f2).on("error", () => s.destroy()).pipe(s);
}
fs3.mkdirSync(FILES, { recursive: true, mode: 448 });
fs3.rmSync(SOCK, { force: true });
var mode = async () => {
  LIVE = (await sql`select value from home.kv where key = 'mode'`)[0]?.value === "live";
};
await mode();
await site();
var tidy = () => sql`delete from vit.chat where at < now() - interval '1 year'`.catch((e) => console.error("Уборка:", e.message));
tidy();
setInterval(tidy, 864e5).unref();
setInterval(() => mode().catch(() => {
}), 15e3).unref();
var srv = http.createServer((q, s) => serve(q, s).catch((e) => {
  console.error("Запрос:", e.message);
  if (!s.headersSent) s.writeHead(500);
  s.end();
}));
srv.requestTimeout = 9e4;
srv.headersTimeout = 15e3;
srv.keepAliveTimeout = 65e3;
srv.listen(SOCK, () => {
  fs3.chmodSync(SOCK, 384);
  console.log(`Сервер витрины готов. Режим: ${LIVE ? "рабочий" : "проверка"}.`);
});
for (const x of ["SIGTERM", "SIGINT"]) process.on(x, () => {
  srv.close();
  srv.closeIdleConnections();
  setTimeout(() => process.exit(0), 4e3).unref();
  sql.end({ timeout: 3 }).finally(() => process.exit(0));
});
