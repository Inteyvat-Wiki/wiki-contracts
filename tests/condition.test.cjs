const test = require('node:test');
const assert = require('node:assert/strict');
const { conditionInputKey, evaluateCondition, isConditionExpression, joinConditions } = require('@inteyvat-wiki/wiki-contracts/condition');
const { isTaskConditionExpression } = require('@inteyvat-wiki/wiki-contracts/task');
const { isMapDisplayCondition } = require('@inteyvat-wiki/wiki-contracts/map');

const control = { id: 'same-key', title: '', subtitle: '' };
const step = { ...control, type: 'step', task: null, step: 11, state: 'finished' };
const selected = { type: 'selected', key: 'same-key', values: ['on'] };
const count = { ...control, id: 'count', type: 'number', value: 2, comparison: 'greater_equal' };
const flag = { ...control, id: 'flag', type: 'boolean', value: true };
const unresolved = { type: 'unknown', reason: 'No known source condition' };

test('one expression can combine display selectors with task steps, numbers and booleans', () => {
    const expression = joinConditions([[step], [selected], [count], [flag, 'not']], 'and');
    assert(isConditionExpression(expression));
    assert(!isTaskConditionExpression(expression));
    assert(!isMapDisplayCondition(expression));
    const context = { values: { 'same-key': 'finished', count: 3, flag: false }, selections: { 'same-key': 'on' } };
    assert.equal(evaluateCondition(expression, context), true);
    assert.equal(evaluateCondition(expression, { ...context, selections: {} }), undefined);
    assert.equal(evaluateCondition(expression, { ...context, selections: { 'same-key': 'off' } }), false);
    assert.equal(evaluateCondition(expression, { ...context, relativeStepState: () => 'ongoing' }), false);
    assert.equal(evaluateCondition(expression, { ...context, values: { ...context.values, count: true } }), undefined);
});

test('unknown and invalid inputs do not become successful conditions', () => {
    assert.equal(evaluateCondition([unresolved, 'not'], {}), undefined);
    assert.equal(evaluateCondition([unresolved, { type: 'constant', value: true }, 'or'], {}), true);
    assert.equal(evaluateCondition([{ ...flag, id: 'constructor' }], { values: {} }), undefined);
    for (const invalid of [['not'], [step, 'and'], [step, step], [{ ...count, value: NaN }], [{ ...flag, extra: true }]]) {
        assert(!isConditionExpression(invalid));
        assert.equal(isTaskConditionExpression(invalid), false);
    }
    assert(isTaskConditionExpression([step, flag, 'and', count, 'not', 'or']));
    assert.equal(evaluateCondition([], {}, true), true);
    assert.equal(evaluateCondition([], {}, false), false);
    assert.equal(evaluateCondition([], {}), undefined);
    const assumption = { ...step, state: undefined };
    assert.equal(evaluateCondition([assumption], { values: { [step.id]: 'finished' } }), undefined);
    assert.equal(evaluateCondition([assumption], { values: { [conditionInputKey(assumption)]: false } }), false);
});
