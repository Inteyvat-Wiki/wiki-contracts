/** Closed, browser-safe metadata for full Wiki data snapshots. No I/O or credentials. */
import { CONTENT_CATEGORIES } from './registry.js';
import { isLocaleCode, PUBLISHED_LANGUAGE_CODES } from './language.js';

export const DATA_UPLOAD_MAGIC = 'INTEYVAT-WIKI-DATA/1\n';
export const DATA_UPLOAD_CONTENT_TYPE = 'application/vnd.inteyvat-wiki.data-bundle';
/** Raw SHA-256 of the exact manifest bytes, sent after all files and before EOF. */
export const DATA_UPLOAD_TRAILER_BYTES = 32;

export interface UploadFile { path: string; size: number; sha256: string }
export interface UploadManifest { schema: 1; files: UploadFile[]; totalBytes: number }
export interface UploadLimits {
    maxFiles: number;
    maxFileBytes: number;
    maxTotalBytes: number;
    maxManifestBytes: number;
}
export const DEFAULT_UPLOAD_LIMITS: Readonly<UploadLimits> = Object.freeze({
    // Fifteen localized trees plus shared images already project to ~430k files.
    maxFiles: 600000,
    maxFileBytes: 256 * 1024 ** 2,
    maxTotalBytes: 20 * 1024 ** 3,
    maxManifestBytes: 128 * 1024 ** 2,
});
export interface UploadStatus { schema: 1; releaseId: string | null; limits: UploadLimits }
export interface UploadResult { schema: 1; releaseId: string; fileCount: number; totalBytes: number }

// Require own data properties, including when called before JSON serialization.
// This also rejects symbol/non-enumerable extras and does not invoke accessors.
function closed(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    if (Reflect.ownKeys(value).length !== keys.length) return false;
    return keys.every(key => {
        const property = Object.getOwnPropertyDescriptor(value, key);
        return property !== undefined && property.enumerable && 'value' in property;
    });
}
function positiveInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function sha256(value: unknown): value is string {
    return typeof value === 'string' && value.length === 64 && !/[^a-f0-9]/.test(value);
}
function uploadLimits(value: unknown): value is UploadLimits {
    return closed(value, ['maxFiles', 'maxFileBytes', 'maxTotalBytes', 'maxManifestBytes'])
        && positiveInteger(value.maxFiles) && positiveInteger(value.maxFileBytes)
        && positiveInteger(value.maxTotalBytes) && positiveInteger(value.maxManifestBytes);
}

/** Portable relative ASCII filenames, restricted to the currently published JSON/PNG roots. */
export function isUploadPath(value: unknown): value is string {
    if (typeof value !== 'string' || value.length === 0 || value.length > 512
        || /[^A-Za-z0-9._/\-]/.test(value)) return false;
    const parts = value.split('/');
    if (parts.length < 2 || parts.some(part => !part || part === '.' || part === '..'
        || part.endsWith('.') || /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(part))) return false;
    const root = parts[0];
    return root === 'images' ? value.endsWith('.png')
        : (root === 'common' || isLocaleCode(root)) && value.endsWith('.json');
}

const REQUIRED_PATHS = Object.freeze([
    'common/menu.json', 'common/map/task_dependencies.json',
    ...CONTENT_CATEGORIES.map(category => `common/${category}/ids.json`),
    ...PUBLISHED_LANGUAGE_CODES.flatMap(code => [
        ...CONTENT_CATEGORIES.map(category => `${code}/${category}/pages.json`),
        `${code}/map/catalogue.json`, `${code}/map/scenes.json`,
    ]),
]);

/**
 * Validates a COMPLETE snapshot manifest, never a partial update. Errors are diagnostic,
 * not stable machine-readable codes. limits must contain four positive safe integers.
 * Checks compact metadata bytes; the transport must separately bound the actual incoming
 * UTF-8 manifest (including whitespace) before JSON.parse. File bytes/hashes/content,
 * symlinks and cross-document references remain the receiver's responsibility.
 */
export function getUploadManifestError(value: unknown, limits: UploadLimits = DEFAULT_UPLOAD_LIMITS): string | undefined {
    if (!uploadLimits(limits)) return 'Invalid upload limits';
    if (!closed(value, ['schema', 'files', 'totalBytes']) || value.schema !== 1) return 'Invalid upload manifest shape or schema';
    if (!Array.isArray(value.files) || value.files.length === 0 || value.files.length > limits.maxFiles) return 'Invalid upload file count';
    if (!positiveInteger(value.totalBytes) || value.totalBytes > limits.maxTotalBytes) return 'Invalid upload totalBytes';
    const files = new Set<string>();
    const directories = new Set<string>();
    const required = new Set<string>(REQUIRED_PATHS);
    let previous = '';
    let total = 0;
    // Every accepted path/hash is ASCII and needs no JSON escaping. Key order does not
    // affect this compact byte count. Never stringify caller-owned objects/toJSON hooks.
    let manifestBytes = '{"schema":1,"files":[],"totalBytes":'.length + String(value.totalBytes).length + 1;
    for (let i = 0; i < value.files.length; i++) {
        const file: unknown = value.files[i];
        if (!closed(file, ['path', 'size', 'sha256'])) return `Invalid upload file shape at index ${i}`;
        if (!isUploadPath(file.path)) return `Invalid upload path at index ${i}`;
        if (!positiveInteger(file.size) || file.size > limits.maxFileBytes) return `Invalid upload file size at index ${i}`;
        if (!sha256(file.sha256)) return `Invalid upload SHA-256 at index ${i}`;
        if (file.path <= previous) return `Upload files must be strictly code-unit sorted at index ${i}`;
        previous = file.path;
        const folded = file.path.toLowerCase();
        if (files.has(folded)) return `Case-insensitive duplicate upload path at index ${i}`;
        if (directories.has(folded)) return `Upload file-directory collision at index ${i}`;
        for (let slash = folded.indexOf('/'); slash !== -1; slash = folded.indexOf('/', slash + 1)) {
            const directory = folded.slice(0, slash);
            if (files.has(directory)) return `Upload file-directory collision at index ${i}`;
            directories.add(directory);
        }
        files.add(folded);
        required.delete(file.path);
        // Subtraction avoids unsafe intermediate sums for caller-supplied large limits.
        if (file.size > limits.maxTotalBytes - total) return 'Upload total exceeds maxTotalBytes';
        total += file.size;
        manifestBytes += '{"path":"","size":,"sha256":""}'.length
            + file.path.length + String(file.size).length + 64 + (i === 0 ? 0 : 1);
        if (manifestBytes > limits.maxManifestBytes) return 'Upload manifest exceeds maxManifestBytes';
    }
    if (total !== value.totalBytes) return 'Upload totalBytes does not equal the sum of file sizes';
    if (required.size) return `Incomplete upload snapshot: missing ${required.values().next().value}`;
    return undefined;
}

export function isUploadManifest(value: unknown, limits: UploadLimits = DEFAULT_UPLOAD_LIMITS): value is UploadManifest {
    return getUploadManifestError(value, limits) === undefined;
}
export function isUploadStatus(value: unknown): value is UploadStatus {
    return closed(value, ['schema', 'releaseId', 'limits']) && value.schema === 1
        && (value.releaseId === null || sha256(value.releaseId)) && uploadLimits(value.limits);
}
export function isUploadResult(value: unknown): value is UploadResult {
    return closed(value, ['schema', 'releaseId', 'fileCount', 'totalBytes']) && value.schema === 1
        && sha256(value.releaseId) && positiveInteger(value.fileCount) && positiveInteger(value.totalBytes)
        && value.fileCount <= value.totalBytes;
}
