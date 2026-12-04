import { isTaskCondition, type TaskConditionToken, type TaskStepCondition } from './task.js';
import { is_map_place_id } from './inline_link.js';
import { includesValue } from './guards.js';

/** Wiki task route and exported page step ID, never a source subquest ID. */
export interface MapTaskStep { task: string; step: number }
export interface MapTaskDependencies {
    schema: 1;
    sameTaskOrder: 'ascending';
    edges: Array<{ from: MapTaskStep; to: MapTaskStep }>;
}

/** Reject unknown fields, duplicate edges and cycles, including implicit same-task edges. */
export function isMapTaskDependencies(value: unknown): value is MapTaskDependencies {
    if (!object(value) || !keys(value, ['schema', 'sameTaskOrder', 'edges']) || value.schema !== 1
        || value.sameTaskOrder !== 'ascending' || !Array.isArray(value.edges)) return false;
    const step = (v: unknown): v is MapTaskStep => object(v) && keys(v, ['task', 'step'])
        && typeof v.task === 'string' && /^[a-z][a-z0-9_.-]*$/.test(v.task)
        && Number.isSafeInteger(v.step) && Number(v.step) > 0;
    const key = (v: MapTaskStep) => `${v.task}:${v.step}`;
    const nodes = new Map<string, MapTaskStep>(), next = new Map<string, Set<string>>(), explicit = new Set<string>();
    const add = (a: string, b: string) => { const edges = next.get(a) || new Set<string>(); edges.add(b); next.set(a, edges); };
    for (const edge of value.edges) {
        if (!object(edge) || !keys(edge, ['from', 'to']) || !step(edge.from) || !step(edge.to)) return false;
        const a = key(edge.from), b = key(edge.to), pair = `${a}>${b}`;
        if (a === b || explicit.has(pair)) return false;
        explicit.add(pair); nodes.set(a, edge.from); nodes.set(b, edge.to); add(a, b);
    }
    const tasks = new Map<string, MapTaskStep[]>();
    for (const node of nodes.values()) { const list = tasks.get(node.task) || []; list.push(node); tasks.set(node.task, list); }
    for (const list of tasks.values()) {
        list.sort((a, b) => a.step - b.step);
        for (let i = 1; i < list.length; i++) add(key(list[i - 1]!), key(list[i]!));
    }
    const degree = new Map([...nodes.keys()].map(id => [id, 0]));
    for (const targets of next.values()) for (const id of targets) degree.set(id, degree.get(id)! + 1);
    const ready = [...degree].filter(([, n]) => n === 0).map(([id]) => id); let visited = 0;
    for (let i = 0; i < ready.length; i++) {
        visited++;
        for (const id of next.get(ready[i]!) || []) { const n = degree.get(id)! - 1; degree.set(id, n); if (!n) ready.push(id); }
    }
    return visited === nodes.size;
}

export type Mapback = {
    coordinate?: [{ x: number, y: number }, { x: number, y: number }];
    images: {
        name: string | null;
        image: string;
        coordinate: [{ x: number, y: number }, { x: number, y: number }];
        z_index: number;
        opacity?: number;
        shown_condition?: string;
    }[];
};

export type Maplayer = {
    name: string | null;
    region: string;
    layers: {
        name: string;
        name_old: string | null;
        floor: number;
        images: {
            image: string;
            coordinate: [{ x: number, y: number }, { x: number, y: number }];
            z_index: number;
            opacity?: number;
            shown_condition?: string;
        }[];
    }[];
};

export type MapList = {
    [region: string]: {
        [name: string]: {
            coordinate: { x: number, y: number };
            layers: {
                name: string;
                name_old: string | null;
                floor: number;
            }[];
        };
    };
};

export type Maps = {
    [region: string]: string[];
}

export type MapConditions = {
    [name: string]: {
        [name: string]: {
            description: string | null;
            default?: boolean;
        };
    };
};

/** Display categories explicitly mapped by wiki-data; these are not game enum values. */
export const MAP_CATALOGUE_KINDS = ['scene', 'world-area', 'map-area', 'layer-group', 'floor', 'layer',
    'label', 'point', 'level-tag', 'scene-tag', 'boundary', 'access-rule', 'state-change',
    'map-tag', 'map-icon', 'map-settings', 'resource', 'viewpoint', 'npc-instance', 'layer-region', 'ability-map', 'boundary-geometry', 'map-place', 'map-trigger', 'cross-scene-entry'] as const;
export type MapCatalogueKind = typeof MAP_CATALOGUE_KINDS[number];
export type MapCatalogueTarget = { category: 'map' | 'task' | 'npc' | 'geography' | 'dungeon'; id: string };

/** Converted display fields only. Source dictionaries and raw enums remain upstream. */
export interface MapCatalogueItem {
    id: string;
    label: string;
    kind: MapCatalogueKind;
    description: string;
    details: Array<{ label: string; value: string }>;
    relations: Array<{ label: string; target: MapCatalogueTarget }>;
    texts: Array<{ label: string; text: string }>;
    /** Verified local image URL, already converted by wiki-data. */
    icon?: string;
    position?: { x: number; y: number; z: number };
    issues: string[];
}
export interface MapCatalogue { schema: 1; items: MapCatalogueItem[] }
export interface MapCataloguePage { schema: 1; total: number; offset: number; items: MapCatalogueItem[] }

function object(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function keys(value: Record<string, unknown>, required: string[], optional: string[] = []): boolean {
    return required.every(key => Object.prototype.hasOwnProperty.call(value, key))
        && Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}
function identifier(value: unknown): value is string {
    return typeof value === 'string' && /^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(value);
}
function mapIcon(value: unknown): boolean {
    return typeof value === 'string' && /^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.png$/.test(value);
}
function textPair(value: unknown, field: 'text' | 'value'): boolean {
    return object(value) && keys(value, ['label', field]) && typeof value.label === 'string' && typeof value[field] === 'string';
}
function relation(value: unknown): boolean {
    if (!object(value) || !keys(value, ['label', 'target']) || typeof value.label !== 'string' || !object(value.target)) return false;
    const target = value.target;
    return keys(target, ['category', 'id']) && typeof target.category === 'string'
        && ['map', 'task', 'npc', 'geography', 'dungeon'].includes(target.category) && identifier(target.id);
}

/** Strict document-shape guard; it does not parse text markup or prove target existence. */
export function isMapCatalogueItem(value: unknown): value is MapCatalogueItem {
    if (!object(value) || !keys(value, ['id', 'label', 'kind', 'description', 'details', 'relations', 'texts', 'issues'], ['position', 'icon'])) return false;
    if (!identifier(value.id) || typeof value.label !== 'string' || typeof value.kind !== 'string'
        || !(MAP_CATALOGUE_KINDS as readonly string[]).includes(value.kind) || typeof value.description !== 'string') return false;
    if (!Array.isArray(value.details) || !value.details.every(item => textPair(item, 'value'))
        || !Array.isArray(value.texts) || !value.texts.every(item => textPair(item, 'text'))
        || !Array.isArray(value.relations) || !value.relations.every(relation)
        || !Array.isArray(value.issues) || !value.issues.every(item => typeof item === 'string')) return false;
    if (value.icon !== undefined && !mapIcon(value.icon)) return false;
    if (Object.prototype.hasOwnProperty.call(value, 'position')) {
        const point = value.position;
        if (!object(point) || !keys(point, ['x', 'y', 'z'])
            || !['x', 'y', 'z'].every(axis => typeof point[axis] === 'number' && Number.isFinite(point[axis]))) return false;
    }
    return true;
}

export function isMapCatalogue(value: unknown): value is MapCatalogue {
    if (!object(value) || !keys(value, ['schema', 'items']) || value.schema !== 1 || !Array.isArray(value.items)
        || !value.items.every(isMapCatalogueItem)) return false;
    return new Set(value.items.map(item => item.id)).size === value.items.length;
}

export type MapCoordinate = { x: number; y: number };
export type MapPredicate = { op: 'constant'; value: boolean }
    | { op: 'selected'; key: string; values: string[] }
    | { op: 'all' | 'any'; args: MapPredicate[] }
    | { op: 'unknown'; reason: string };
export type MapTruth = boolean | 'unknown';
export function evaluateMapPredicate(predicate: MapPredicate | undefined, state: Record<string, string>): MapTruth {
    if (!predicate) return true;
    switch (predicate.op) {
        case 'constant': return predicate.value;
        case 'unknown': return 'unknown';
        case 'selected': return Object.prototype.hasOwnProperty.call(state, predicate.key) ? predicate.values.includes(state[predicate.key]!) : 'unknown';
        case 'all': { const results = predicate.args.map(arg => evaluateMapPredicate(arg, state)); return results.includes(false) ? false : results.includes('unknown') ? 'unknown' : true; }
        case 'any': { const results = predicate.args.map(arg => evaluateMapPredicate(arg, state)); return results.includes(true) ? true : results.includes('unknown') ? 'unknown' : false; }
    }
}
export interface MapStateChoice { id: string; label: string; description?: string; options: Array<{ id: string; label: string; description?: string }>; default?: string; evidence: 'manual-reference' | 'source' | 'preview';
    /** Derive fulfilled/unfulfilled from the same task controls used by image writes. */
    taskCondition?: TaskStepCondition }
export interface MapOverlay { id: string; image: string; label: string; bounds: [MapCoordinate, MapCoordinate]; zIndex: number;
    kind: 'base' | 'cover' | 'layer' | 'boundary'; layerId?: string; condition?: MapPredicate; opacity?: number; blend?: 'normal' | 'additive';
    /** Image top-left, top-right, bottom-right, bottom-left in display coordinates. */
    corners?: [MapCoordinate, MapCoordinate, MapCoordinate, MapCoordinate];
    /** Fraction of image width/height occupied by each fading edge. */
    edgeFade?: { horizontal: number; vertical: number }; evidence: 'native' | 'manual-reference'; conditionEvidence?: 'source' | 'manual-reference' | 'unresolved' }
export interface MapMarker { id: string; label: string; description: string; position: MapCoordinate;
    /** Verified local image URL; non-label markers without icons use the generic marker. */
    icon?: string;
    /** Show text from this zoom onward; label markers render text only, other kinds retain their icon. */
    labelMinZoom?: number;
    /** Minimum Wiki map zoom at which the entire marker is visible. */
    minZoom?: number;
    /** Detail image and destination route for a cross-scene entry. */
    image?: string; destination?: string;
    kind: 'point' | 'teleport' | 'statue' | 'viewpoint' | 'domain' | 'place' | 'npc' | 'label' | 'cross-scene-entry'; layerId?: string; condition?: MapPredicate; recordId?: string; labelVariants?: MapLabelVariant[] }
export interface MapMesh { vertices: MapCoordinate[]; triangles: Array<[number,number,number]>; /** Image coordinates with the PNG's top row at v=0. */ uv: Array<[number,number]>; texture: string; color: [number,number,number]; opacity: number; blend: 'normal' | 'additive'; zIndex: number }
export interface MapRegion { id: string; label: string; rings: MapCoordinate[][]; kind: 'region' | 'playable-boundary' | 'layer-extent'; condition?: MapPredicate; evidence: 'native' | 'manual-reference'; extent?: 'inside' | 'outside'; layerId?: string; description?: string; circles?: Array<{ center: MapCoordinate; radius: number }>; mesh?: MapMesh }
/** Independent parts of an area's footprint, not holes. Heights are optional metadata. */
export interface MapAreaPolygon { points: MapCoordinate[]; minimumHeight?: number; maximumHeight?: number }
/** Original plain text, rendered as text. A missing footprint remains an empty list. */
/** The names and step identity are sourced; only the transition on completion may be inferred. */
export interface MapLabelVariant { label: string; condition: MapPredicate; completionEvidence?: 'inferred' }
export interface MapArea { id: string; recordId: string; label: string; description: string; level: 1 | 2; parentId?: string; polygons: MapAreaPolygon[]; labelVariants?: MapLabelVariant[] }
export interface MapLayerChoice { id: string; label: string; groupId: string; groupLabel?: string; order: number; oldLabel?: string; condition?: MapPredicate; labelVariants?: MapLabelVariant[] }
/** Converted selectors and ordered state writes; no original game fields. */
export interface MapMaskRule { id: string; kind: 'selector' | 'event' | 'requirement'; label: string; when: TaskConditionToken[]; effect: string; recordId?: string;
    /** Verified image selection for a preview, not proof of parent activation or persistent game state. */
    previewOption?: string;
    /** Position within this step's action list, independent of the step/page ID. */
    write?: { visible: boolean; order: number } }
export interface MapMaskConditions { id: string; label: string; overlayIds: string[]; previewKey: string; rules: MapMaskRule[]; issues: string[];
    /** Null preserves an unknown initial state. The rendering direction is corroborated inference. */
    replay?: { initialVisible: boolean | null; visibleOption: string; evidence: 'inferred' } }
/** Curated spatial grouping for inspection; it does not combine or override visibility conditions. */
export interface MapMaskGroup { id: string; label: string; position: MapCoordinate; overlayIds: string[]; conditionIds: string[]; renameIds?: string[] }
export interface MapScene { schema: 1; id: string; label: string; bounds: [MapCoordinate, MapCoordinate]; overlays: MapOverlay[];
    /** Converted native badge URLs shared by all layered points in this scene. */
    layerMarkerIcons?: { normal: string; active: string };
    markers: MapMarker[]; regions: MapRegion[]; areas?: MapArea[]; layers: MapLayerChoice[]; states: MapStateChoice[]; maskConditions?: MapMaskConditions[]; maskGroups?: MapMaskGroup[]; issues: string[] }
export interface MapSceneIndex { schema: 1; scenes: Array<{ id: string; label: string; placeIds?: string[]; counts: { overlays: number; markers: number; regions: number; areas?: number; layers: number } }> }
function coordinate(value: unknown): value is MapCoordinate { return object(value) && keys(value, ['x', 'y']) && Number.isFinite(value.x) && Number.isFinite(value.y); }
function bounds(value: unknown): boolean { return Array.isArray(value) && value.length === 2 && value.every(coordinate); }
export function isMapPredicate(value: unknown, depth = 0): value is MapPredicate {
    if (depth > 24 || !object(value)) return false;
    if (value.op === 'constant') return keys(value, ['op', 'value']) && typeof value.value === 'boolean';
    if (value.op === 'unknown') return keys(value, ['op', 'reason']) && typeof value.reason === 'string';
    if (value.op === 'selected') return keys(value, ['op', 'key', 'values']) && identifier(value.key) && Array.isArray(value.values) && value.values.length > 0 && value.values.every(identifier);
    return includesValue(['all', 'any'], value.op) && keys(value, ['op', 'args']) && Array.isArray(value.args) && value.args.length > 0 && value.args.every(arg => isMapPredicate(arg, depth + 1));
}
function condition(value: Record<string, unknown>): boolean { return value.condition === undefined || isMapPredicate(value.condition); }
function evidence(value: unknown): boolean { return value === 'native' || value === 'manual-reference'; }
function overlay(value: unknown): boolean {
    if (!object(value) || !keys(value, ['id', 'image', 'label', 'bounds', 'zIndex', 'kind', 'evidence'], ['layerId', 'condition', 'opacity', 'corners', 'edgeFade','conditionEvidence','blend'])) return false;
    if (!identifier(value.id) || typeof value.image !== 'string' || !value.image.startsWith('/images/') || typeof value.label !== 'string' || !bounds(value.bounds)
        || !Number.isFinite(value.zIndex) || !includesValue(['base','cover','layer','boundary'], value.kind) || !evidence(value.evidence) || !condition(value)) return false;
    if (value.layerId !== undefined && !identifier(value.layerId)) return false;
    if (value.conditionEvidence !== undefined && !includesValue(['source','manual-reference','unresolved'], value.conditionEvidence)) return false;
    if (value.blend !== undefined && !includesValue(['normal','additive'], value.blend)) return false;
    if (value.opacity !== undefined && (typeof value.opacity !== 'number' || !Number.isFinite(value.opacity) || value.opacity < 0 || value.opacity > 1)) return false;
    if (value.corners !== undefined && (!Array.isArray(value.corners) || value.corners.length !== 4 || !value.corners.every(coordinate))) return false;
    if (value.edgeFade !== undefined) { const edge = value.edgeFade; if (!object(edge) || !keys(edge, ['horizontal','vertical']) || !['horizontal','vertical'].every(key => typeof edge[key] === 'number' && (edge[key] as number) >= 0 && (edge[key] as number) <= 0.5)) return false; }
    return true;
}
function labelVariants(value: unknown): boolean {
    return value === undefined || Array.isArray(value) && value.every(v => object(v) && keys(v, ['label','condition'], ['completionEvidence'])
        && typeof v.label === 'string' && isMapPredicate(v.condition) && (v.completionEvidence === undefined || v.completionEvidence === 'inferred'));
}
function marker(value: unknown): boolean {
    return object(value) && keys(value, ['id','label','description','position','kind'], ['layerId','condition','recordId','labelVariants','labelMinZoom','minZoom','icon','image','destination']) && identifier(value.id)
        && typeof value.label === 'string' && typeof value.description === 'string' && coordinate(value.position)
        && (value.icon === undefined || mapIcon(value.icon))
        && (value.minZoom === undefined || typeof value.minZoom === 'number' && Number.isFinite(value.minZoom))
        && (value.labelMinZoom === undefined || typeof value.labelMinZoom === 'number' && Number.isFinite(value.labelMinZoom))
        && includesValue(['point','teleport','statue','viewpoint','domain','place','npc','label','cross-scene-entry'], value.kind) && condition(value)
        && (value.kind === 'cross-scene-entry' ? mapIcon(value.icon) && mapIcon(value.image) && identifier(value.destination)
            : value.image === undefined && value.destination === undefined)
        && (value.layerId === undefined || identifier(value.layerId)) && (value.recordId === undefined || identifier(value.recordId))
        && labelVariants(value.labelVariants);
}
function region(value: unknown): boolean {
    return object(value) && keys(value, ['id','label','rings','kind','evidence'], ['condition','extent','layerId','description','circles','mesh']) && identifier(value.id) && typeof value.label === 'string'
        && includesValue(['region','playable-boundary','layer-extent'], value.kind) && evidence(value.evidence) && condition(value)
        && (value.layerId === undefined || identifier(value.layerId)) && (value.description === undefined || typeof value.description === 'string')
        && (value.circles === undefined || Array.isArray(value.circles) && value.circles.every(circle => object(circle) && keys(circle,['center','radius']) && coordinate(circle.center) && typeof circle.radius === 'number' && Number.isFinite(circle.radius) && circle.radius > 0))
        && (value.mesh === undefined || mesh(value.mesh))
        && (value.extent === undefined || value.extent === 'inside' || value.extent === 'outside')
        && Array.isArray(value.rings) && (value.rings.length > 0 || Array.isArray(value.circles) && value.circles.length > 0 || value.mesh !== undefined) && value.rings.every(ring => Array.isArray(ring) && ring.length >= 3 && ring.every(coordinate));
}
function area(value: unknown): value is MapArea {
    return object(value) && keys(value, ['id','recordId','label','description','level','polygons'], ['parentId','labelVariants']) && labelVariants(value.labelVariants)
        && identifier(value.id) && identifier(value.recordId) && typeof value.label === 'string' && typeof value.description === 'string'
        && (value.level === 1 ? value.parentId === undefined : value.level === 2 && identifier(value.parentId) && value.parentId !== value.id)
        && Array.isArray(value.polygons) && value.polygons.every(polygon => object(polygon)
            && keys(polygon, ['points'], ['minimumHeight','maximumHeight']) && Array.isArray(polygon.points)
            && polygon.points.length >= 3 && polygon.points.every(coordinate)
            && (polygon.minimumHeight === undefined || Number.isFinite(polygon.minimumHeight))
            && (polygon.maximumHeight === undefined || Number.isFinite(polygon.maximumHeight))
            && (polygon.minimumHeight === undefined || polygon.maximumHeight === undefined || (polygon.minimumHeight as number) <= (polygon.maximumHeight as number)));
}
function mesh(value: unknown): value is MapMesh {
    if (!object(value) || !keys(value,['vertices','triangles','uv','texture','color','opacity','blend','zIndex']) || !Number.isFinite(value.zIndex) || !Array.isArray(value.vertices) || value.vertices.length < 3 || !value.vertices.every(coordinate)) return false;
    const length=value.vertices.length;
    return Array.isArray(value.triangles) && value.triangles.length > 0 && value.triangles.every(triangle=>Array.isArray(triangle) && triangle.length===3 && triangle.every(index=>Number.isSafeInteger(index) && index>=0 && index<length))
        && Array.isArray(value.uv) && value.uv.length===length && value.uv.every(uv=>Array.isArray(uv) && uv.length===2 && uv.every(Number.isFinite))
        && typeof value.texture==='string' && value.texture.startsWith('/images/') && Array.isArray(value.color) && value.color.length===3 && value.color.every(channel=>Number.isFinite(channel) && channel>=0 && channel<=1)
        && typeof value.opacity==='number' && Number.isFinite(value.opacity) && value.opacity>=0 && value.opacity<=1 && includesValue(['normal','additive'], value.blend);
}
function layerChoice(value: unknown): boolean {
    return object(value) && keys(value, ['id','label','groupId','order'], ['oldLabel','condition','labelVariants','groupLabel']) && identifier(value.id) && typeof value.label === 'string' && identifier(value.groupId)
        && (value.groupLabel === undefined || typeof value.groupLabel === 'string')
        && Number.isFinite(value.order) && (value.oldLabel === undefined || typeof value.oldLabel === 'string') && condition(value)
        && labelVariants(value.labelVariants);
}
function stateChoice(value: unknown): boolean {
    return object(value) && keys(value, ['id','label','options','evidence'], ['description','default','taskCondition']) && identifier(value.id) && typeof value.label === 'string'
        && (value.evidence === 'source' || value.evidence === 'manual-reference' || value.evidence === 'preview') && (value.description === undefined || typeof value.description === 'string')
        && Array.isArray(value.options) && value.options.length > 0 && value.options.every(option => object(option) && keys(option, ['id','label'], ['description']) && identifier(option.id) && typeof option.label === 'string' && (option.description === undefined || typeof option.description === 'string'))
        && new Set(value.options.map(option => option.id)).size === value.options.length && (value.default === undefined || value.options.some(option => option.id === value.default))
        && (value.taskCondition === undefined || maskExpression([value.taskCondition]) && object(value.taskCondition)
            && value.taskCondition.type === 'step' && typeof value.taskCondition.task === 'string' && value.taskCondition.state === 'finished'
            && value.options.length === 2 && value.options.some(option => option.id === 'fulfilled') && value.options.some(option => option.id === 'unfulfilled')
            && value.default === undefined && value.evidence === 'source');
}
function maskExpression(value: unknown): value is TaskConditionToken[] {
    if (!Array.isArray(value)) return false;
    let depth = 0;
    for (const token of value) {
        if (typeof token === 'string') {
            if (token === 'not') { if (depth < 1) return false; }
            else if (token === 'and' || token === 'or') { if (depth < 2) return false; depth--; }
            else return false;
        } else {
            if (!isTaskCondition(token) || !keys(token as unknown as Record<string, unknown>, ['id','title','subtitle','type', ...(token.type === 'step' ? ['task','step'] : ['value'])], token.type === 'step' ? ['state'] : token.type === 'number' ? ['comparison'] : [])) return false;
            if (token.type === 'number' && !token.comparison) return false;
            depth++;
        }
    }
    return value.length === 0 || depth === 1;
}
function maskConditions(value: unknown): value is MapMaskConditions {
    return object(value) && keys(value, ['id','label','overlayIds','previewKey','rules','issues'], ['replay']) && identifier(value.id) && typeof value.label === 'string' && identifier(value.previewKey)
        && Array.isArray(value.overlayIds) && value.overlayIds.length > 0 && value.overlayIds.every(identifier) && new Set(value.overlayIds).size === value.overlayIds.length
        && Array.isArray(value.issues) && value.issues.every(issue => typeof issue === 'string')
        && (value.replay === undefined || object(value.replay) && keys(value.replay, ['initialVisible','visibleOption','evidence'])
            && (value.replay.initialVisible === null || typeof value.replay.initialVisible === 'boolean') && identifier(value.replay.visibleOption) && value.replay.visibleOption !== 'hidden' && value.replay.evidence === 'inferred')
        && Array.isArray(value.rules) && value.rules.every(rule => object(rule) && keys(rule, ['id','kind','label','when','effect'], ['recordId','previewOption','write'])
            && identifier(rule.id) && includesValue(['selector','event','requirement'], rule.kind) && typeof rule.label === 'string' && maskExpression(rule.when)
            && typeof rule.effect === 'string' && (rule.recordId === undefined || identifier(rule.recordId))
            && (rule.previewOption === undefined || rule.kind === 'selector' && (rule.when as unknown[]).length > 0 && identifier(rule.previewOption))
            && (rule.write === undefined || value.replay !== undefined && rule.kind === 'event' && object(rule.write)
                && keys(rule.write, ['visible','order']) && typeof rule.write.visible === 'boolean' && Number.isSafeInteger(rule.write.order) && (rule.write.order as number) >= 0
                && (rule.when as TaskConditionToken[]).length === 1 && typeof rule.when[0] !== 'string' && rule.when[0].type === 'step'
                && typeof rule.when[0].task === 'string' && includesValue(['finished','failed'], rule.when[0].state)))
        && new Set(value.rules.map(rule => rule.id)).size === value.rules.length;
}
/** Strict converted documents only; no game enum or raw dictionary is accepted. */
export function isMapScene(value: unknown): value is MapScene {
    if (!object(value) || !keys(value, ['schema','id','label','bounds','overlays','markers','regions','layers','states','issues'], ['areas','maskConditions','maskGroups','layerMarkerIcons']) || value.schema !== 1 || !identifier(value.id)
        || typeof value.label !== 'string' || !bounds(value.bounds) || !Array.isArray(value.issues) || !value.issues.every(v => typeof v === 'string')) return false;
    if (value.layerMarkerIcons !== undefined && (!object(value.layerMarkerIcons)
        || !keys(value.layerMarkerIcons, ['normal', 'active'])
        || !mapIcon(value.layerMarkerIcons.normal) || !mapIcon(value.layerMarkerIcons.active))) return false;
    for (const [name, guard] of [['overlays',overlay],['markers',marker],['regions',region],['layers',layerChoice],['states',stateChoice]] as const) {
        const list = value[name]; if (!Array.isArray(list) || !list.every(guard) || new Set(list.map(item => item.id)).size !== list.length) return false;
    }
    if (value.areas !== undefined) {
        if (!Array.isArray(value.areas) || !value.areas.every(area)) return false;
        const areas = new Map(value.areas.map(item => [item.id, item]));
        if (areas.size !== value.areas.length || value.areas.some(item => item.level === 2 && areas.get(item.parentId!)?.level !== 1)) return false;
    }
    const states = new Map((value.states as MapStateChoice[]).map(state => [state.id, new Set(state.options.map(option => option.id))]));
    const taskChoices = new Set((value.states as MapStateChoice[]).filter(state => state.taskCondition).map(state => state.id));
    if (value.maskConditions !== undefined) {
        if (!Array.isArray(value.maskConditions) || !value.maskConditions.every(maskConditions)) return false;
        const groups = value.maskConditions as MapMaskConditions[], overlays = new Set((value.overlays as MapOverlay[]).map(overlay => overlay.id));
        if (new Set(groups.map(group => group.id)).size !== groups.length || groups.some(group => !states.has(group.previewKey) || group.overlayIds.some(id => !overlays.has(id)))) return false;
        if (groups.some(group => !states.get(group.previewKey)!.has('hidden')
            || group.rules.some(rule => rule.previewOption !== undefined && !states.get(group.previewKey)!.has(rule.previewOption))
            || group.replay !== undefined && (!states.get(group.previewKey)!.has(group.replay.visibleOption) || group.rules.some(rule => rule.previewOption !== undefined)))) return false;
        const assigned = groups.flatMap(group => group.overlayIds);
        if (new Set(assigned).size !== assigned.length) return false;
    }
    if (value.maskGroups !== undefined) {
        if (!Array.isArray(value.maskGroups)) return false;
        const conditions = (value.maskConditions || []) as MapMaskConditions[];
        const expected = new Set(conditions.flatMap(condition => condition.overlayIds)), assigned = new Set<string>(), groupIds = new Set<string>();
        const names = new Set([...value.markers as MapMarker[]].filter(m => m.kind === 'label' && m.labelVariants?.length).map(m => m.id));
        for (const area of (value.areas || []) as MapArea[]) if (area.labelVariants?.length) names.add(area.id);
        const assignedNames = new Set<string>();
        for (const group of value.maskGroups) {
            if (!object(group) || !keys(group, ['id','label','position','overlayIds','conditionIds'], ['renameIds']) || !identifier(group.id)
                || typeof group.label !== 'string' || !group.label.trim() || !coordinate(group.position) || groupIds.has(group.id)
                || !Array.isArray(group.overlayIds) || !group.overlayIds.every(identifier)
                || !Array.isArray(group.conditionIds) || !group.conditionIds.every(identifier)) return false;
            const renameIds = group.renameIds === undefined ? [] : group.renameIds;
            if (!Array.isArray(renameIds) || !renameIds.every(identifier) || (!group.overlayIds.length && !renameIds.length)) return false;
            for (const id of renameIds) { if (!names.has(id) || assignedNames.has(id)) return false; assignedNames.add(id); }
            groupIds.add(group.id);
            const overlayIds = group.overlayIds, conditionIds = group.conditionIds;
            for (const id of overlayIds) { if (!expected.has(id) || assigned.has(id)) return false; assigned.add(id); }
            const related = conditions.filter(condition => condition.overlayIds.some(id => overlayIds.includes(id))).map(condition => condition.id);
            if (new Set(conditionIds).size !== conditionIds.length || related.length !== conditionIds.length
                || related.some(id => !conditionIds.includes(id))) return false;
        }
        if (assigned.size !== expected.size || assignedNames.size !== names.size) return false;
    }
    const layers = new Set((value.layers as MapLayerChoice[]).map(layer => layer.id));
    const valid = (p: MapPredicate | undefined): boolean => !p || p.op === 'unknown' || p.op === 'constant' || (p.op === 'selected' ? !!states.get(p.key) && p.values.every(value => states.get(p.key)!.has(value)) : p.args.every(valid));
    return [...value.overlays as MapOverlay[], ...value.markers as MapMarker[], ...value.regions as MapRegion[]].every(item => !item.layerId || layers.has(item.layerId))
        && [...value.overlays as MapOverlay[], ...value.markers as MapMarker[], ...value.regions as MapRegion[], ...value.layers as MapLayerChoice[]].every(item => valid(item.condition))
        && [...value.layers as MapLayerChoice[], ...value.markers as MapMarker[], ...(value.areas as MapArea[] | undefined || [])].every(layer => (layer.labelVariants || []).every(({condition, completionEvidence}) =>
            valid(condition) && (!completionEvidence || condition.op === 'selected' && taskChoices.has(condition.key)
                && condition.values.length === 1 && condition.values[0] === 'fulfilled')));
}
export function isMapSceneIndex(value: unknown): value is MapSceneIndex {
    const places = new Set<string>();
    return object(value) && keys(value, ['schema','scenes']) && value.schema === 1 && Array.isArray(value.scenes)
        && value.scenes.every(scene => object(scene) && keys(scene, ['id','label','counts'], ['placeIds']) && identifier(scene.id) && typeof scene.label === 'string' && object(scene.counts)
            && (scene.placeIds === undefined || (Array.isArray(scene.placeIds) && scene.placeIds.every(id => {
                if (!is_map_place_id(id) || places.has(id)) return false;
                places.add(id); return true;
            })))
            && keys(scene.counts, ['overlays','markers','regions','layers'], ['areas']) && Object.values(scene.counts).every(count => Number.isSafeInteger(count) && (count as number) >= 0))
        && new Set(value.scenes.map(scene => scene.id)).size === value.scenes.length;
}
