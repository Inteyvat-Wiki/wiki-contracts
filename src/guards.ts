/** Internal structural helpers; not a public package subpath. */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function includesValue<T>(values: readonly T[], value: unknown): value is T {
    return (values as readonly unknown[]).includes(value);
}

export type Guard<T> = (value: unknown) => value is T;
export const stringValue: Guard<string> = (value): value is string => typeof value === 'string';
export const finiteNumber: Guard<number> = (value): value is number => typeof value === 'number' && Number.isFinite(value);
export function oneOf<const T extends readonly (string | number | boolean)[]>(values: T): Guard<T[number]> {
    return (value): value is T[number] => includesValue(values, value);
}
export function nullable<T>(guard: Guard<T>): Guard<T | null> {
    return (value): value is T | null => value === null || guard(value);
}
export function arrayOf<T>(guard: Guard<T>): Guard<T[]> {
    return (value): value is T[] => {
        if (!Array.isArray(value)) return false;
        for (let index = 0; index < value.length; index++) {
            const property = Object.getOwnPropertyDescriptor(value, String(index));
            if (!property || !('value' in property) || !guard(property.value)) return false;
        }
        return Reflect.ownKeys(value).length === value.length + 1; // array indices and length, no hidden extras
    };
}
export function recordOf<T>(guard: Guard<T>, key: (value: string) => boolean = () => true): Guard<Record<string, T>> {
    return (value): value is Record<string, T> => isRecord(value) && Reflect.ownKeys(value).every(name => {
        if (typeof name !== 'string' || !key(name)) return false;
        const property = Object.getOwnPropertyDescriptor(value, name)!;
        return property.enumerable === true && 'value' in property && guard(property.value);
    });
}

/** Closed JSON shapes. The mapped type requires a guard for every contract field,
 * so extending a document cannot silently leave its publish validator behind. */
export function shape<T extends object>(fields: { [K in keyof T]-?: Guard<T[K]> }): Guard<T> {
    const predicates = fields as Record<string, Guard<unknown>>;
    return (value): value is T => {
        if (!isRecord(value) || Reflect.ownKeys(value).some(key => typeof key !== 'string' || !Object.hasOwn(fields, key))) return false;
        return Object.entries(predicates).every(([key, guard]) => {
            const property = Object.getOwnPropertyDescriptor(value, key);
            if (!property) return guard(undefined);
            return property.enumerable === true && 'value' in property && guard(property.value);
        });
    };
}
