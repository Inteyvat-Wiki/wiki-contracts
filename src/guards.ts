/** Internal structural helpers; not a public package subpath. */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function includesValue<T>(values: readonly T[], value: unknown): value is T {
    return (values as readonly unknown[]).includes(value);
}
