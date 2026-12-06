import { finiteNumber, isRecord, recordOf } from './guards.js';

/** A reference into the exported-text catalogue, not localized or gameplay text. */
export type ExportMessage = {
    $t: `exported.${string}`;
    params?: Record<string, string | number>;
};

export type ExportText = string | ExportMessage;

const prefix = 'exported.';
function safeSegment(key: string): boolean {
    return /^[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(key)
        && key !== '__proto__' && key !== 'constructor' && key !== 'prototype'
        && !Object.hasOwn(Object.prototype, key);
}

function plainRecord(value: unknown): value is Record<string, unknown> {
    if (!isRecord(value)) return false;
    const proto = Object.getPrototypeOf(value);
    if (proto === null || proto === Object.prototype) return true;
    // JSON.parse in another realm (e.g. a browser iframe) has a different
    // Object.prototype. Accept that intrinsic, not class or arbitrary prototypes.
    if (Object.getPrototypeOf(proto) !== null) return false;
    const ctor = Object.getOwnPropertyDescriptor(proto, 'constructor')?.value;
    return typeof ctor === 'function' && ctor.prototype === proto
        && Function.prototype.toString.call(ctor) === Function.prototype.toString.call(Object);
}

const validParams = recordOf((v): v is string | number => typeof v === 'string' || finiteNumber(v), safeSegment);

export function isExportMessage(value: unknown): value is ExportMessage {
    try {
        if (!plainRecord(value) || Reflect.ownKeys(value).some(k => k !== '$t' && k !== 'params')) return false;
        // Descriptors distinguish missing fields from undefined and never invoke accessors.
        const tag = Object.getOwnPropertyDescriptor(value, '$t');
        if (!tag?.enumerable || !Object.hasOwn(tag, 'value') || typeof tag.value !== 'string'
            || !tag.value.startsWith(prefix) || !tag.value.slice(prefix.length).split('.').every(safeSegment)) return false;
        const params = Object.getOwnPropertyDescriptor(value, 'params');
        return !params || (params.enumerable === true && Object.hasOwn(params, 'value')
            && plainRecord(params.value) && validParams(params.value));
    } catch {
        // An unknown input can be a revoked proxy or refuse property inspection.
        return false;
    }
}

/** Accepts an unprefixed catalogue path and throws TypeError on invalid input. */
export function message(key: string, params?: Record<string, string | number>): ExportMessage {
    if (typeof key !== 'string') throw new TypeError('Expected a string export message key');
    const result: ExportMessage = { $t: `${prefix}${key}` };
    if (params !== undefined) result.params = params;
    if (!isExportMessage(result)) throw new TypeError('Invalid export message key or params');
    return result;
}

type Frame = { input: object; keys: string[]; index: number; changes?: Map<string, unknown> };

function field(input: object, key: string, location?: () => string): unknown {
    const property = Object.getOwnPropertyDescriptor(input, key);
    if (!property || !Object.hasOwn(property, 'value')) {
        throw new TypeError('Expected an own JSON data field' + (location ? ' at ' + location() : ''));
    }
    return property.value;
}

// Only rebuild containers on the path to a replacement. Define own data properties:
// even "__proto__" from JSON.parse is a literal field, not a prototype assignment.
function finish(frame: Frame): object {
    if (!frame.changes) return frame.input;
    const copy = Array.isArray(frame.input) ? new Array(frame.input.length) : Object.create(Object.getPrototypeOf(frame.input));
    for (const key of frame.keys) {
        Object.defineProperty(copy, key, {
            enumerable: true, configurable: true, writable: true,
            value: frame.changes.has(key) ? frame.changes.get(key) : field(frame.input, key),
        });
    }
    return copy;
}

/** Map tagged objects in a JSON tree. Strings (including callback results) are opaque.
 * Does not mutate the input; unaffected branches, or the whole root, retain identity.
 * Malformed own $t tags, cycles, and enumerable accessors are errors. */
export function mapExportMessages(value: unknown, resolve: (ref: ExportMessage) => string): unknown {
    const stack: Frame[] = [];
    const active = new WeakSet<object>();

    // Compute a JSON Pointer only on failure, not for every field of a valid document.
    function location(): string {
        return stack.length ? '/' + stack.map(({ keys, index }) =>
            keys[index - 1].replace(/~/g, '~0').replace(/\//g, '~1')).join('/') : '<root>';
    }

    function visit(input: unknown): unknown {
        if (input === null || typeof input !== 'object') return input;
        if (Object.hasOwn(input, '$t')) {
            if (!isExportMessage(input)) throw new TypeError(`Malformed export message at ${location()}`);
            const text = resolve(input);
            if (typeof text !== 'string') throw new TypeError(`Expected export message resolver to return a string at ${location()}`);
            return text;
        }
        if (active.has(input)) throw new TypeError(`Expected an acyclic JSON tree at ${location()}`);
        active.add(input);
        stack.push({ input, keys: Object.keys(input), index: 0 });
        return input;
    }

    function changed(frame: Frame, replacement: unknown) {
        (frame.changes ??= new Map()).set(frame.keys[frame.index - 1], replacement);
    }

    const root = visit(value);
    while (stack.length) {
        const frame = stack[stack.length - 1];
        if (frame.index < frame.keys.length) {
            const before = field(frame.input, frame.keys[frame.index++], location);
            const after = visit(before);
            if (!Object.is(before, after)) changed(frame, after);
        } else {
            const after = finish(frame);
            active.delete(frame.input);
            stack.pop();
            if (!stack.length) return after;
            if (after !== frame.input) changed(stack[stack.length - 1], after);
        }
    }
    return root;
}
