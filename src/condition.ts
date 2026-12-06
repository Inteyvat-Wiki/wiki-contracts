import { arrayOf, finiteNumber, nullable, oneOf, shape, stringValue, type Guard } from './guards.js';

export type ConditionStepState = 'unstarted' | 'ongoing' | 'finished' | 'failed';
export type ConditionComparison = 'equal' | 'not_equal' | 'greater' | 'greater_equal' | 'less' | 'less_equal';
export type ConditionControl = { id: string; title: string; subtitle: string };
export type StepCondition = ConditionControl & { type: 'step'; task: string | null; step: number; state?: ConditionStepState };
export type NumberCondition = ConditionControl & { type: 'number'; value: number; comparison: ConditionComparison };
export type BooleanCondition = ConditionControl & { type: 'boolean'; value: boolean };
export type InputCondition = StepCondition | NumberCondition | BooleanCondition;

export type SelectionCondition = { type: 'selected'; key: string; values: string[] };
export type DisplayCondition = SelectionCondition | { type: 'constant'; value: boolean } | { type: 'unknown'; reason: string };
export type ConditionOperand = InputCondition | DisplayCondition;
export type ConditionOperator = 'and' | 'or' | 'not';
export type ConditionToken<T = ConditionOperand> = T | ConditionOperator;
/** Postfix: [a, b, 'and'], [a, 'not']. An empty expression carries no operands. */
export type ConditionExpression<T = ConditionOperand> = ConditionToken<T>[];

const isBoolean: Guard<boolean> = (value): value is boolean => typeof value === 'boolean';
const isSelectionKey: Guard<string> = (value): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(value);
export const isConditionStepState = oneOf(['unstarted', 'ongoing', 'finished', 'failed']);
const fields = { id: stringValue, title: stringValue, subtitle: stringValue };
const step = shape<StepCondition>({ ...fields, type: oneOf(['step']), task: nullable(stringValue), step: finiteNumber,
    state: (value): value is StepCondition['state'] => value === undefined || isConditionStepState(value) });
const number = shape<NumberCondition>({ ...fields, type: oneOf(['number']), value: finiteNumber,
    comparison: oneOf(['equal', 'not_equal', 'greater', 'greater_equal', 'less', 'less_equal']) });
const boolean = shape<BooleanCondition>({ ...fields, type: oneOf(['boolean']), value: isBoolean });
const selected = shape<SelectionCondition>({ type: oneOf(['selected']), key: isSelectionKey,
    values: (value): value is string[] => arrayOf(isSelectionKey)(value) && value.length > 0 });
const constant = shape<Extract<DisplayCondition, { type: 'constant' }>>({ type: oneOf(['constant']), value: isBoolean });
const unknown = shape<Extract<DisplayCondition, { type: 'unknown' }>>({ type: oneOf(['unknown']), reason: stringValue });

export function isInputCondition(value: unknown): value is InputCondition { return step(value) || number(value) || boolean(value); }
export function isDisplayCondition(value: unknown): value is DisplayCondition { return selected(value) || constant(value) || unknown(value); }
export function isConditionOperand(value: unknown): value is ConditionOperand { return isInputCondition(value) || isDisplayCondition(value); }
export const isConditionOperator = oneOf(['and', 'or', 'not']);

export function isConditionExpression(value: unknown): value is ConditionExpression;
export function isConditionExpression<T>(value: unknown, isOperand: Guard<T>): value is ConditionExpression<T>;
export function isConditionExpression(value: unknown, isOperand: Guard<unknown> = isConditionOperand): boolean {
    if (!arrayOf((token): token is unknown => isConditionOperator(token) || isOperand(token))(value)) return false;
    let depth = 0;
    for (const token of value) {
        if (token === 'not') { if (depth < 1) return false; }
        else if (token === 'and' || token === 'or') { if (depth < 2) return false; depth--; }
        else depth++;
    }
    return value.length === 0 || depth === 1;
}

export function joinConditions<T>(expressions: readonly ConditionExpression<T>[], operator: 'and' | 'or'): ConditionExpression<T> {
    const result: ConditionExpression<T> = [];
    for (const expression of expressions) {
        if (!expression.length) continue;
        const hasLeft = result.length > 0;
        result.push(...expression);
        if (hasLeft) result.push(operator);
    }
    return result;
}

export function selectedConditions(expression?: readonly ConditionToken[]): SelectionCondition[] {
    return (expression || []).filter((token): token is SelectionCondition => typeof token !== 'string' && token.type === 'selected');
}

export type ConditionResult = boolean | undefined;
export type ConditionValues = Readonly<Record<string, ConditionStepState | number | boolean | undefined>>;
export interface ConditionContext {
    values?: ConditionValues;
    selections?: Readonly<Record<string, string | undefined>>;
    /** Optional inference for a relative step; false means the timeline cannot match it. */
    relativeStepState?: (condition: StepCondition) => ConditionStepState | false | undefined;
}

export function conditionInputKey(condition: InputCondition) {
    return condition.type === 'step' && condition.state === undefined ? 'assume:' + condition.id : condition.id;
}

export function matchesNumberCondition(condition: NumberCondition, value: number): boolean {
    switch (condition.comparison) {
        case 'equal': return value === condition.value;
        case 'not_equal': return value !== condition.value;
        case 'greater': return value > condition.value;
        case 'greater_equal': return value >= condition.value;
        case 'less': return value < condition.value;
        case 'less_equal': return value <= condition.value;
    }
}

function ownValue<T>(values: Readonly<Record<string, T>> | undefined, key: string): T | undefined {
    return values && Object.hasOwn(values, key) ? values[key] : undefined;
}

function evaluateOperand(operand: ConditionOperand, context: ConditionContext): ConditionResult {
    if (operand.type === 'unknown') return undefined;
    if (operand.type === 'constant') return operand.value;
    if (operand.type === 'selected') {
        const selected = ownValue(context.selections, operand.key);
        return selected === undefined ? undefined : operand.values.includes(selected);
    }
    const value = ownValue(context.values, conditionInputKey(operand));
    if (operand.type === 'boolean') return typeof value === 'boolean' ? value === operand.value : undefined;
    if (operand.type === 'number') return typeof value === 'number' && Number.isFinite(value) ? matchesNumberCondition(operand, value) : undefined;
    if (operand.state === undefined) return typeof value === 'boolean' ? value : undefined;
    const state = operand.task === null && context.relativeStepState
        ? context.relativeStepState(operand) : isConditionStepState(value) ? value : undefined;
    return state === undefined ? undefined : state === operand.state;
}

/** Shared three-valued evaluation. Consumers decide whether unknown is visible or actionable. */
export function evaluateCondition(expression: readonly ConditionToken[], context: ConditionContext, empty: ConditionResult = undefined): ConditionResult {
    if (!expression.length) return empty;
    const stack: ConditionResult[] = [];
    for (const token of expression) {
        if (typeof token !== 'string') { stack.push(evaluateOperand(token, context)); continue; }
        if (token === 'not') {
            if (stack.length < 1) return undefined;
            const value = stack.pop();
            stack.push(value === undefined ? undefined : !value);
            continue;
        }
        if (stack.length < 2) return undefined;
        const right = stack.pop(), left = stack.pop();
        if (token === 'and') stack.push(left === false || right === false ? false : left === true && right === true ? true : undefined);
        else stack.push(left === true || right === true ? true : left === false && right === false ? false : undefined);
    }
    return stack.length === 1 ? stack[0] : undefined;
}
