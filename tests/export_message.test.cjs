const { test } = require('node:test');
const assert = require('node:assert/strict');
const { message, isExportMessage, mapExportMessages } = require('@inteyvat-wiki/wiki-contracts/export_message');
const root = require('@inteyvat-wiki/wiki-contracts');

test('root and subpath expose the same protocol in each package format', async () => {
    const esm = await import('@inteyvat-wiki/wiki-contracts/export_message');
    const esmRoot = await import('@inteyvat-wiki/wiki-contracts');
    assert.deepEqual(Object.keys(esm).sort(), ['isExportMessage', 'mapExportMessages', 'message']);
    for (const key of Object.keys(esm)) {
        assert.equal(root[key], { message, isExportMessage, mapExportMessages }[key]);
        assert.equal(esmRoot[key], esm[key]);
    }
    const value = { $t: 'exported.living-being.type' };
    assert.deepEqual(esm.message('living-being.type'), value);
    assert.ok(esm.isExportMessage(message('living-being.type')));
});

test('construction and JSON round trip preserve keys and scalar data literally', () => {
    assert.deepEqual(message('living-being.type'), { $t: 'exported.living-being.type' });
    const params = { id: 0, n: -2.5, player_name: '{M#Aether}', label: 'exported.not.a.reference' };
    const value = message('map.unnamed.layer_extent', params);
    assert.deepEqual(value, { $t: 'exported.map.unnamed.layer_extent', params });
    assert.ok(isExportMessage(JSON.parse(JSON.stringify(value))));
    assert.ok(isExportMessage(Object.assign(Object.create(null), {
        $t: 'exported.example.0', params: Object.assign(Object.create(null), { name: '' }),
    })));
    assert.deepEqual(message('simple', {}), { $t: 'exported.simple', params: {} });
});

test('plain JSON records from a different realm are still wire objects, unlike custom prototypes', () => {
    const ref = require('node:vm').runInNewContext('JSON.parse(\'{"$t":"exported.key","params":{"id":1}}\')');
    assert.ok(isExportMessage(ref));
    assert.equal(mapExportMessages([ref], r => String(r.params.id))[0], '1');
    const impostor = Object.create(null, { constructor: { value: Object } });
    assert.equal(isExportMessage(Object.assign(Object.create(impostor), { $t: 'exported.key' })), false);
});

test('reject malformed paths, prototype names in any segment, and non-reference inputs', () => {
    const dangerous = ['__proto__', 'prototype', 'constructor', 'toString', 'hasOwnProperty', '__defineGetter__'];
    for (const key of ['', '.leading', 'trailing.', 'two..dots', '../path', 'two words', 'x/y',
        'x\\y', 'x[0]', 'name\n', 'x\0y', 'x:name', 'x%2Ey', '-bad',
        ...dangerous.flatMap(k => [k, k + '.label', 'map.' + k + '.label', 'map.' + k])]) {
        assert.throws(() => message(key), TypeError, key);
        assert.equal(isExportMessage({ $t: 'exported.' + key }), false, key);
    }
    for (const key of [undefined, null, {}, 1, Symbol('key')]) assert.throws(() => message(key), TypeError);
    for (const value of [null, 3, [], {}, 'exported.task.label', '{"$t":"exported.label"}',
        { $t: 42 }, { $t: 'label' }, { $t: 'Exported.key' }, { $t: ' exported.key' }]) {
        assert.equal(isExportMessage(value), false);
    }
});

test('only closed records of enumerable own data properties qualify', () => {
    const tag = { $t: 'exported.valid' };
    let calls = 0;
    const getter = { enumerable: true, get() { calls++; throw new Error('unexpected access'); } };
    for (const value of [
        Object.create(tag), Object.assign(Object.create({ params: {} }), tag),
        Object.assign([], tag), Object.assign(new Date(), tag), { ...tag, extra: false },
        { ...tag, [Symbol()]: 1 }, Object.defineProperty({ ...tag }, 'extra', { value: 1 }),
        Object.defineProperty({}, '$t', { value: tag.$t }), Object.defineProperty({}, '$t', getter),
        Object.defineProperty({ ...tag }, 'params', getter), Object.defineProperty({ ...tag }, 'params', { value: {} }),
        { ...tag, params: undefined },
    ]) assert.equal(isExportMessage(value), false);
    const revoked = Proxy.revocable(tag, {});
    revoked.revoke();
    assert.equal(isExportMessage(revoked.proxy), false);
    for (const params of [
        null, [], 'name', new Map(), Object.create({ id: 1 }),
        ...[undefined, null, NaN, Infinity, -Infinity, true, 0n, [], {}, () => {}].map(v => ({ id: v })),
        ...['', 'x.y', 'bad name', 'foo[]', '__proto__', 'constructor', 'prototype', 'valueOf'].map(k => ({ [k]: 1 })),
        { [Symbol()]: 's' }, Object.defineProperty({}, 'name', getter), Object.defineProperty({}, 'name', { value: 1 }),
    ]) {
        assert.equal(isExportMessage({ ...tag, params }), false);
        assert.throws(() => message('valid', params), TypeError);
    }
    assert.equal(calls, 0);
});

test('mapping copies only affected branches and does not interpret or escape strings', () => {
    const literal = '[[iw:task/a]] {F#Lumine} <color=#fff> "$t" \\n';
    const output = '{"$t":"exported.other"}';
    const ref = message('living-being.label', { name: literal });
    const unchanged = Object.freeze([literal, 'exported.other', output, null, 0, false]);
    const input = Object.freeze({ unchanged, children: Object.freeze([unchanged, Object.freeze({ ref })]) });
    const seen = [];
    function resolve(v) { seen.push(v); return output; }
    const mapped = mapExportMessages(input, resolve);
    assert.deepEqual(seen, [ref]);
    assert.equal(ref.params.name, literal);
    assert.equal(mapped.unchanged, unchanged);
    assert.equal(mapped.children[0], unchanged);
    assert.deepEqual(mapped.children[1], { ref: output });
    assert.equal(input.children[1].ref, ref);
    assert.equal(mapExportMessages(unchanged, resolve), unchanged);
    assert.equal(mapExportMessages(literal, resolve), literal);
    assert.equal(mapExportMessages(ref, resolve), output);
    assert.deepEqual(seen, [ref, ref]);
});

test('mapping inspects own JSON fields only and preserves dangerous-looking literal field names safely', () => {
    const input = JSON.parse('{"__proto__":{"$t":"exported.a"},"constructor":{"$t":"exported.b"}}');
    const mapped = mapExportMessages(input, ref => ref.$t);
    assert.deepEqual(Object.keys(mapped), ['__proto__', 'constructor']);
    assert.equal(Object.getPrototypeOf(mapped), Object.prototype);
    assert.equal(mapped.__proto__, 'exported.a');
    assert.equal(mapped.constructor, 'exported.b');
    const inherited = Object.create({ $t: 'invalid', inherited: message('ignored') });
    assert.equal(mapExportMessages(inherited, assert.fail), inherited);
    const plain = Object.assign(Object.create(null), { label: message('a') });
    assert.equal(Object.getPrototypeOf(mapExportMessages(plain, () => 'ok')), null);
});

test('mapping fails closed on malformed own tags and never invokes accessors', () => {
    for (const bad of [
        { $t: 'key' }, { $t: 'exported.constructor.key' }, { $t: 1 }, { $t: 'exported.key', extra: true },
        { $t: 'exported.key', params: { id: Infinity } }, Object.assign([], { $t: 'exported.key' }),
        Object.defineProperty({}, '$t', { get: assert.fail }),
    ]) {
        assert.throws(() => mapExportMessages(bad, assert.fail), /Malformed export message/);
        assert.throws(() => mapExportMessages({ 'a/b~': [bad] }, assert.fail), { message: 'Malformed export message at /a~1b~0/0' });
    }
    const getter = Object.defineProperty({}, 'text', { enumerable: true, get: assert.fail });
    assert.throws(() => mapExportMessages(getter, assert.fail), { message: 'Expected an own JSON data field at /text' });
    const err = new Error('resolver failed');
    assert.throws(() => mapExportMessages(message('x'), () => { throw err; }), e => e === err);
    assert.throws(() => mapExportMessages(message('x'), () => null), TypeError);
    const cycle = []; cycle.push(cycle);
    assert.throws(() => mapExportMessages(cycle, assert.fail), /acyclic/);
});

test('deep alternating containers do not overflow on changed, unchanged or malformed leaves', () => {
    const depth = 20000;
    function nest(leaf) {
        for (let n = 0; n < depth; n++) leaf = n % 2 ? [leaf] : { child: leaf };
        return leaf;
    }
    const raw = nest('exported.literal');
    assert.equal(mapExportMessages(raw, assert.fail), raw);
    let result = mapExportMessages(nest(message('key')), () => 'done');
    for (let n = depth; n > 0; n--) result = Array.isArray(result) ? result[0] : result.child;
    assert.equal(result, 'done');
    assert.throws(() => mapExportMessages(nest({ $t: null }), assert.fail), /Malformed export message/);
});
