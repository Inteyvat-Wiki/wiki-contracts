'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const upload = require('@inteyvat-wiki/wiki-contracts/upload');
const { CONTENT_CATEGORIES } = require('@inteyvat-wiki/wiki-contracts/registry');
const { PUBLISHED_LANGUAGE_CODES } = require('@inteyvat-wiki/wiki-contracts/language');
const { DEFAULT_UPLOAD_LIMITS: defaults, isUploadPath, isUploadManifest, getUploadManifestError, isUploadStatus, isUploadResult } = upload;
const hash = 'a'.repeat(64);
const required = ['common/menu.json', 'common/map/task_dependencies.json',
    ...CONTENT_CATEGORIES.map(category => `common/${category}/ids.json`),
    ...PUBLISHED_LANGUAGE_CODES.flatMap(code => [...CONTENT_CATEGORIES.map(category => `${code}/${category}/pages.json`),
        `${code}/map/catalogue.json`, `${code}/map/scenes.json`])];
function manifest(extra = []) {
    const files = [...required, ...extra].sort().map(path => ({ path, size: 2, sha256: hash }));
    return { schema: 1, files, totalBytes: files.length * 2 };
}
function invalid(value, limits) {
    assert.equal(typeof getUploadManifestError(value, limits), 'string');
    assert.equal(isUploadManifest(value, limits), false);
}

test('upload constants and public root/subpath exports are identical', async () => {
    assert.equal(upload.DATA_UPLOAD_MAGIC, 'INTEYVAT-WIKI-DATA/1\n');
    assert.equal(upload.DATA_UPLOAD_CONTENT_TYPE, 'application/vnd.inteyvat-wiki.data-bundle');
    assert.equal(upload.DATA_UPLOAD_TRAILER_BYTES, 32);
    assert.deepEqual(defaults, { maxFiles: 250000, maxFileBytes: 256 * 1024 ** 2,
        maxTotalBytes: 20 * 1024 ** 3, maxManifestBytes: 64 * 1024 ** 2 });
    assert(Object.isFrozen(defaults));
    assert.throws(() => { defaults.maxFiles = 1; }, TypeError);
    const root = require('@inteyvat-wiki/wiki-contracts');
    const esm = await import('@inteyvat-wiki/wiki-contracts/upload');
    for (const key of Object.keys(upload)) assert.equal(root[key], upload[key]);
    assert(esm.isUploadManifest(manifest()));
    assert.equal(esm.getUploadManifestError(manifest()), undefined);
});

test('portable paths accept current JSON/PNG roots, mixed-case image names and the 512 boundary', () => {
    for (const value of [...required, 'common/task/source_ids.json', 'en/task/items/quest-v1.x.json',
        'images/map/scenes/Scene_01/layer-2.png', 'images/UI_AvatarIcon_Test.png',
        'common/' + 'x'.repeat(500) + '.json']) assert(isUploadPath(value), value);
    assert(!isUploadPath('common/' + 'x'.repeat(501) + '.json'));
});

test('paths reject traversal, unsafe ASCII, devices, inactive locales, wrong roots/extensions', () => {
    for (const value of [null, undefined, {}, [], 1, '', '/common/menu.json', '//common/menu.json',
        'D:/common/menu.json', 'common\\menu.json', 'common/../menu.json', 'common/./menu.json',
        'common//menu.json', 'common/menu.json/', 'common/a./menu.json', 'common/a /menu.json',
        'common/a b.json', 'common/%2e%2e/menu.json', 'common/a:stream.json', 'common/a\0.json',
        'common/a\n.json', 'common/a\t.json', 'common/a\x7f.json', 'common/中文.json',
        'common/a?.json', 'common/a*.json', 'common/a|b.json', 'common/a<b.json', 'common/a"b.json',
        'common/CON.json', 'common/nul/a.json', 'common/aux.backup.json', 'common/PRN.json',
        'common/COM1.json', 'common/lpt9/a.json', 'common/COM0.json', 'common/conin$.json',
        'en/a.JSON', 'images/a.PNG', 'images/a.json', 'en/a.png', 'common/a.json\n',
        'images/a.png\n', 'ja/a.json', 'zh_hant/a.json', 'EN/a.json', 'assets/a.png',
        '.git/config.json', 'data/common/menu.json', 'common/menu.json.exe']) assert.equal(isUploadPath(value), false, String(value));
});

test('complete empty-category snapshots are accepted and each required index is mandatory', () => {
    // Two bytes represents an empty [] index: the file is mandatory, its IDs need not be nonempty.
    assert.equal(required.length, 57);
    const valid = manifest(['images/test.png']);
    assert.equal(getUploadManifestError(valid), undefined);
    assert(isUploadManifest(valid));
    const before = structuredClone(valid);
    getUploadManifestError(valid);
    assert.deepEqual(valid, before);
    for (const path of required) {
        const incomplete = manifest();
        incomplete.files = incomplete.files.filter(file => file.path !== path);
        incomplete.totalBytes -= 2;
        assert.match(getUploadManifestError(incomplete), /Incomplete upload snapshot/);
    }
    const wrongCase = manifest();
    wrongCase.files.find(file => file.path === 'common/menu.json').path = 'common/Menu.json';
    wrongCase.files.sort((a, b) => a.path < b.path ? -1 : 1);
    invalid(wrongCase);
});

test('native map exports need task dependencies but no retired common maps index', async () => {
    const incomplete = manifest();
    incomplete.files = incomplete.files.filter(file => file.path !== 'common/map/task_dependencies.json');
    incomplete.totalBytes -= 2;
    assert.equal(incomplete.files.length, 56);
    const esm = await import('@inteyvat-wiki/wiki-contracts/upload');
    for (const api of [upload, esm]) {
        assert.equal(api.getUploadManifestError(incomplete), 'Incomplete upload snapshot: missing common/map/task_dependencies.json');
        assert.equal(api.isUploadManifest(incomplete), false);
        assert.equal(api.getUploadManifestError(manifest()), undefined);
    }
});

test('closed manifest/file schemas reject extra, inherited, accessor and ambiguous fields', () => {
    for (const value of [null, undefined, true, 1, '', [], {}, { ...manifest(), extra: 1 },
        { ...manifest(), schema: '1' }, { ...manifest(), schema: 2 }, { ...manifest(), files: {} },
        { schema: 1, files: [], totalBytes: 0 }, { ...manifest(), files: Array(required.length) }]) invalid(value);
    for (const key of ['path', 'size', 'sha256']) {
        const value = manifest(); delete value.files[0][key]; invalid(value);
    }
    for (const file of [null, [], 1, { ...manifest().files[0], extra: 1 }, Object.create(manifest().files[0])]) {
        const value = manifest(); value.files[0] = file; invalid(value);
    }
    const extraSymbol = manifest(); extraSymbol[Symbol('extra')] = true; invalid(extraSymbol);
    const hidden = manifest(); Object.defineProperty(hidden, 'extra', { value: true }); invalid(hidden);
    const accessor = manifest();
    Object.defineProperty(accessor, 'schema', { enumerable: true, get() { throw new Error('must not execute'); } });
    invalid(accessor);
    const cycle = manifest(); cycle.files[0] = cycle; invalid(cycle);
});

test('sizes, totals and digests are positive safe integers and lowercase SHA-256', () => {
    for (const number of [0, -0, -1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, '2', 2n, null]) {
        const file = manifest(); file.files[0].size = number; invalid(file);
        const total = manifest(); total.totalBytes = number; invalid(total);
    }
    for (const digest of ['', 'A'.repeat(64), 'g'.repeat(64), 'a'.repeat(63), 'a'.repeat(65), hash + '\n', 0, null]) {
        const value = manifest(); value.files[0].sha256 = digest; invalid(value);
    }
    invalid({ ...manifest(), totalBytes: manifest().totalBytes + 1 });
    const one = manifest(); one.files[0].size = 1; one.totalBytes--; assert(isUploadManifest(one));
    const exact = manifest(); exact.files[0].size = defaults.maxFileBytes; exact.totalBytes += defaults.maxFileBytes - 2;
    assert(isUploadManifest(exact)); exact.files[0].size++; exact.totalBytes++; invalid(exact);
    const overflow = manifest();
    overflow.files[0].size = Number.MAX_SAFE_INTEGER;
    overflow.totalBytes = Number.MAX_SAFE_INTEGER;
    invalid(overflow, { ...defaults, maxFileBytes: Number.MAX_SAFE_INTEGER, maxTotalBytes: Number.MAX_SAFE_INTEGER });
});

test('code-unit sorting, exact/casefold duplicates and file-directory collisions are rejected', () => {
    const unsorted = manifest(); unsorted.files.reverse(); invalid(unsorted);
    invalid(manifest(['common/menu.json']));
    invalid(manifest(['common/Menu.json']));
    invalid(manifest(['en/collision.json', 'en/collision.json/child.json']));
    invalid(manifest(['en/Foo.json/child.json', 'en/foo.json']));
    invalid(manifest(['en/Foo.json', 'en/foo.json/child.json']));
    assert(isUploadManifest(manifest(['en/a.json', 'en/ab.json', 'images/A.png', 'images/z.png'])));
});

test('all configurable limits and compact byte boundary are enforced', () => {
    const value = manifest();
    const exact = { maxFiles: value.files.length, maxFileBytes: 2, maxTotalBytes: value.totalBytes,
        maxManifestBytes: Buffer.byteLength(JSON.stringify(value)) };
    assert(isUploadManifest(value, exact));
    for (const key of Object.keys(exact)) invalid(value, { ...exact, [key]: exact[key] - 1 });
    for (const key of Object.keys(defaults)) for (const bad of [0, -1, 1.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1, '1', null]) {
        invalid(value, { ...defaults, [key]: bad });
        assert(!isUploadStatus({ schema: 1, releaseId: null, limits: { ...defaults, [key]: bad } }));
    }
    invalid(value, { ...defaults, extra: 1 });
    invalid(value, null);
});

test('100k synthetic files validate without recursion or filesystem access', () => {
    const value = manifest(Array.from({ length: 100000 - required.length }, (_, i) => `images/synthetic/${String(i).padStart(6, '0')}.png`));
    assert(isUploadManifest(value));
    invalid(value, { ...defaults, maxFiles: value.files.length - 1 });
    invalid({ ...value, files: Array(defaults.maxFiles + 1) });
});

test('status/result are closed and distinguish absent release from successful release', () => {
    const status = { schema: 1, releaseId: null, limits: { ...defaults } };
    const result = { schema: 1, releaseId: hash, fileCount: required.length, totalBytes: required.length * 2 };
    assert(isUploadStatus(status)); assert(isUploadStatus({ ...status, releaseId: hash })); assert(isUploadResult(result));
    for (const bad of [undefined, '', 'none', 'A'.repeat(64), hash + '\n', 0]) {
        assert(!isUploadStatus({ ...status, releaseId: bad })); assert(!isUploadResult({ ...result, releaseId: bad }));
    }
    assert(!isUploadResult({ ...result, releaseId: null }));
    for (const value of [status, result]) {
        const guard = value === status ? isUploadStatus : isUploadResult;
        assert(!guard({ ...value, token: 'not-a-contract-field' }));
        assert(!guard({ ...value, schema: 2 }));
        for (const key of Object.keys(value)) { const missing = { ...value }; delete missing[key]; assert(!guard(missing)); }
        for (const bad of [null, undefined, [], true, 1, {}]) assert(!guard(bad));
    }
    for (const key of ['fileCount', 'totalBytes']) for (const bad of [0, -1, 1.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1, '1']) {
        assert(!isUploadResult({ ...result, [key]: bad }));
    }
    assert(!isUploadResult({ ...result, fileCount: result.totalBytes + 1 }));
});
