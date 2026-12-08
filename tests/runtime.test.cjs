'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const api = require('@inteyvat-wiki/wiki-contracts');

test('ID formats preserve separate page, directory and misc semantics', () => {
    for (const id of ['quest-v1.x', 'A_1', 'chapter-1', '0']) assert(api.isWikiId(id));
    for (const id of ['tutorial-second_blooming', 'loading_tip-genius_invokation_tcg-0', '0']) assert(api.isDirectoryId(id));
    for (const id of ['the_wind_and_the_star_traveler', 'tutorial-1771', 'a_riotous_response-0']) assert(api.is_misc_id(id));
    assert(!api.isDirectoryId('quest-v1.x'));
    assert(!api.is_misc_id('0'));
    assert(!api.is_misc_id('mail_template-test'));
    for (const value of [undefined, null, {}, [], 1771, '', '../escape', 'a/b', 'a\\b', 'a%2fb', 'a..b', '.a', 'a.', 'x y']) {
        assert(!api.isWikiId(value), String(value));
        assert(!api.isDirectoryId(value), String(value));
        assert(!api.is_misc_id(value), String(value));
    }
    assert.equal(api.is_inline_link_id, api.isWikiId);
});

test('explicit language membership accepts all 15 published data languages', () => {
    assert.equal(api.LANGUAGE_CODES.length, 15);
    assert.equal(new Set(api.LANGUAGE_CODES).size, 15);
    for (const language of api.LANGUAGE_CODES) assert(api.isLanguageCode(language));
    assert(api.isLanguageCode('ja'));
    assert(api.isLocaleCode('ja'));
    assert.deepEqual(api.PUBLISHED_LANGUAGE_CODES, api.LANGUAGE_CODES);
    assert.equal(api.PUBLISHED_LANGUAGE_CODES.length, 15);
    for (const value of ['ChineseSimplified', 'CHS', 'zh-cn', 'constructor', null, {}, 1]) {
        assert(!api.isLanguageCode(value));
        assert(!api.isLocaleCode(value));
    }
});

test('category guards never accept inherited or unknown upstream keys', () => {
    assert.equal(api.MISC_TYPES.length, 11);
    for (const category of api.ARCHIVE_CATEGORIES) assert(api.is_archive_category(category));
    for (const type of api.MISC_TYPES) assert(api.is_misc_type(type));
    for (const category of api.WIKI_CATEGORIES) assert(api.isWikiCategory(category));
    assert(api.isWikiCategory('map'));
    assert(!api.is_inline_link_category('map')); // Map tokens have a separate protocol.
    assert.equal(api.INLINE_LINK_FOLDERS['chapter-group'], 'chapter_group');
    assert.equal(api.INLINE_LINK_FOLDERS['quest-item'], 'quest_item');
    assert.equal(api.INLINE_LINK_FOLDERS['living-being'], 'living_being');
    for (const value of ['__proto__', 'constructor', 'toString', 'mail_template', 'unknown_upstream', {}, null, 42]) {
        assert(!api.is_inline_link_category(value));
        assert(!api.isWikiCategory(value));
        assert(!api.is_archive_category(value));
        assert(!api.is_misc_type(value));
    }
    assert.equal(api.inline_link_category('quest_item'), 'quest-item');
    assert.equal(api.inline_link_category('living_being'), 'living-being');
    assert.equal(api.inline_link_category('chapter_group'), 'chapter-group');
});

test('public contracts do not export site route builders, UI locales or component grouping', () => {
    for (const name of ['INLINE_LINK_CATEGORIES', 'map_location_path', 'map_place_path', 'LOCALES',
        'DEFAULT_LOCALE', 'DIRECTORY_CATEGORIES', 'isDirectoryCategory']) assert(!Object.hasOwn(api, name), name);
});

test('inline protocol keeps escaping, literal fallback and versioned IDs', () => {
    assert.equal(api.inline_link_text('chapter_group', 'chapter-v1.x', 'icon'), '[[iw:chapter-group/chapter-v1.x?style=icon]]');
    assert.equal(api.inline_link_text('unknown', 'a'), null);
    assert.equal(api.inline_link_text('task', '../x'), null);
    assert.deepEqual(api.parse_inline_links('before [[iw:task/quest-v1.x]] after'), ['before ', { category: 'task', id: 'quest-v1.x', style: 'text' }, ' after']);
    for (const token of ['[[iw:task/a..b]]', '[[iw:unknown/a]]', '[[iw:task/a?style=html]]']) {
        assert.deepEqual(api.parse_inline_links(token), [token]);
    }
    assert.deepEqual(api.parse_inline_links('\\[[iw:task/a]]'), ['[[iw:task/a]]']);
    assert.deepEqual(api.parse_inline_links(''), []);
});

test('small structural guards distinguish pages, images and semantic conditions', () => {
    const page = { id: 'a', name: '', icon: null, star: null, show: false, items: ['a'], related_items: [], group: { id: 'a-group', mode: 'variants' } };
    assert(api.isPageDataTrait(page));
    for (const invalid of [null, [], {}, { ...page, star: 6 }, { ...page, items: ['../a'] }, { ...page, group: { id: 'a', mode: 'random' } }]) assert(!api.isPageDataTrait(invalid));
    assert(api.isWikiImage({ name: '18446744073709551615', url: null }));
    assert(api.isWikiImage({ name: 'image', url: '/image.png', kind: 'preview' }));
    assert(!api.isWikiImage({ name: 'image' }));
    assert(!api.isWikiImage({ name: 1, url: null }));
    const base = { id: 'condition', title: '', subtitle: '' };
    const conditions = [
        { ...base, type: 'step', task: null, step: 1, state: 'finished' },
        { ...base, type: 'number', value: 3, comparison: 'greater_equal' },
        { ...base, type: 'boolean', value: false },
    ];
    for (const condition of conditions) { assert(api.isTaskCondition(condition)); assert(api.isTaskConditionToken(condition)); }
    for (const token of ['and', 'or', 'not']) { assert(api.isTaskConditionToken(token)); assert(!api.isTaskCondition(token)); }
    for (const invalid of [{ ...base, type: 'number', value: NaN, comparison: 'equal' }, { ...base, type: 'step', task: null, step: Infinity }, { ...base, type: 'boolean', value: 0 }, { ...base, type: 'QUEST_COND_UNKNOWN', params: [] }, null]) assert(!api.isTaskConditionToken(invalid));
});
