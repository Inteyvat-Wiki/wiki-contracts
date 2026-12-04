'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const manifest = require('../package.json');

function assertSameRuntime(cjs, esm, label) {
    assert.equal(typeof esm, typeof cjs, label);
    if (typeof cjs === 'function') return;
    if (cjs !== null && typeof cjs === 'object') {
        assert.notEqual(esm, null, label);
        assert.equal(Array.isArray(esm), Array.isArray(cjs), label);
        assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort(), label);
        for (const key of Object.keys(cjs)) assertSameRuntime(cjs[key], esm[key], `${label}.${key}`);
    } else assert.deepEqual(cjs, esm, label);
}

test('every explicit export has matching CJS/ESM runtime and an existing declaration', async () => {
    for (const [subpath, target] of Object.entries(manifest.exports)) {
        if (subpath === './package.json') continue;
        const specifier = manifest.name + (subpath === '.' ? '' : subpath.slice(1));
        const cjs = require(specifier);
        const esm = await import(specifier);
        assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort(), specifier);
        for (const key of Object.keys(cjs)) assertSameRuntime(cjs[key], esm[key], `${specifier}:${key}`);
        for (const branch of Object.values(target)) for (const file of Object.values(branch)) assert(fs.statSync(path.join(root, file)).isFile(), file);
    }
});

test('native ESM and CJS compiled from the same TS sources have identical behavior', async () => {
    for (const file of fs.readdirSync(path.join(root, 'dist/esm')).filter(file => file.endsWith('.js'))) {
        assert(!/\brequire\(|\bexports\./.test(fs.readFileSync(path.join(root, 'dist/esm', file), 'utf8')), file);
    }
    const cjs = require('@inteyvat-wiki/wiki-contracts');
    const esm = await import('@inteyvat-wiki/wiki-contracts');
    for (const value of [null, undefined, {}, [], 0, '', '../x', 'constructor', 'map', 'tcg', 'en', 'zh_hans', 'quest-v1.x', 'tutorial-a', 'mail_template-a']) {
        for (const guard of ['isWikiId', 'isDirectoryId', 'is_misc_id', 'is_inline_link_id', 'isLanguageCode', 'isLocaleCode', 'isWikiCategory', 'isDirectoryCategory', 'is_archive_category', 'is_misc_type', 'is_inline_link_category', 'isWikiImage', 'isPageDataTrait', 'isTaskCondition', 'isTaskConditionToken']) {
            assert.equal(cjs[guard](value), esm[guard](value), guard);
        }
    }
    assert.deepEqual(cjs.parse_inline_links('[[iw:task/quest-v1.x]]'), esm.parse_inline_links('[[iw:task/quest-v1.x]]'));
    assert.equal(cjs.inline_link_text('quest_item', 'a'), esm.inline_link_text('quest_item', 'a'));
    for (const category of Object.keys(cjs.DEEP_CONTENT_GUARDS)) {
        for (const kind of ['document', 'page']) {
            for (const value of [undefined, null, [], {}, 'text', {name: 'Missing fields'}]) {
                assert.equal(cjs.DEEP_CONTENT_GUARDS[category][kind](value), esm.DEEP_CONTENT_GUARDS[category][kind](value), `${category}.${kind}`);
            }
        }
    }
});

test('all runtime subpaths execute without Node, fs, process or browser globals', () => {
    const cache = new Map();
    function load(relative) {
        assert(/^\.\/[a-z_]+\.js$/.test(relative), `Runtime external dependency: ${relative}`);
        if (cache.has(relative)) return cache.get(relative);
        const exports = {};
        cache.set(relative, exports);
        // Only the module plumbing is provided. No process, Buffer, fs, window, timers or network.
        const context = vm.createContext({ exports, require: load });
        new vm.Script(fs.readFileSync(path.join(root, 'dist/cjs', relative), 'utf8'), { filename: relative }).runInContext(context);
        return exports;
    }
    const browser = load('./index.js');
    assert(browser.isExportMessage(browser.message('living-being.type')));
    assert.equal(browser.isExportMessage('exported.living-being.type'), false);
    assert(browser.isWikiId('quest-v1.x'));
    assert(browser.isLocaleCode('en'));
    assert(browser.is_archive_category('tcg'));
    assert(browser.isUploadPath('images/synthetic.png'));
    assert(browser.isUploadStatus({ schema: 1, releaseId: null, limits: browser.DEFAULT_UPLOAD_LIMITS }));
    assert.equal(typeof browser.getUploadManifestError({ schema: 1, files: [], totalBytes: 0 }), 'string');
    assert.equal(browser.inline_link_text('task', 'a'), '[[iw:task/a?style=text]]');
});

test('package has no dependencies, install hooks or bundled game data', () => {
    for (const key of ['dependencies', 'optionalDependencies', 'peerDependencies']) assert.equal(manifest[key], undefined);
    for (const key of ['preinstall', 'install', 'postinstall', 'prepare', 'postpack']) assert.equal(manifest.scripts[key], undefined);
    assert.equal(manifest.scripts.prepack, 'npm run build');
    assert.deepEqual(manifest.files, ['dist', 'LICENSE', 'README.md', 'NOTICES.md']);
    assert.equal(manifest.sideEffects, false);
    assert.equal(manifest.author, 'Inteyvat-Wiki');
    assert.equal(manifest.license, 'MIT');
    for (const internal of ['/guards', '/src/common', '/dist/cjs/common.js']) {
        assert.throws(() => require(manifest.name + internal), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
    }
});
