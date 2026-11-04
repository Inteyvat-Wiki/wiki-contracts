/** Structurally strings for backwards compatibility; guards check format, not existence. */
export type WikiId = string;

export type DirectoryId = string;

export function isWikiId(value: unknown): value is WikiId {
    return typeof value === 'string' && /^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(value);
}

export function isDirectoryId(value: unknown): value is DirectoryId {
    return typeof value === 'string' && /^(?:[a-z][a-z0-9]*(?:_[a-z0-9]+)*-)?[a-z0-9]+(?:_[a-z0-9]+)*(?:-\d+)?$/.test(value);
}

export function is_misc_id(value: unknown): value is DirectoryId {
    return isDirectoryId(value) && /[a-z]/.test(value) && !value.startsWith('mail_template-');
}

export const is_inline_link_id: typeof isWikiId = isWikiId;
