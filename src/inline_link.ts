import type { InlineLinkCategory } from './category.js';

export { INLINE_LINK_CATEGORIES, is_inline_link_category } from './category.js';
export type { InlineLinkCategory } from './category.js';
export { is_inline_link_id } from './ids.js';

export type InlineEntryLinkToken = { category: InlineLinkCategory; id: string; style: 'text' | 'icon' };
/** Wiki scene key and game-world horizontal coordinates. Height is not part of this format. */
export type MapLinkLocation = { scene: string; x: number; z: number };
export type InlineMapLinkToken = MapLinkLocation & { category: 'map' };
export type InlineMapPlaceLinkToken = { category: 'map-place'; id: string };
export type InlineLinkToken = InlineEntryLinkToken | InlineMapLinkToken | InlineMapPlaceLinkToken;
export type InlineLinkInfo = { name: string; icon?: string };

import { is_inline_link_category } from './category.js';
import { is_inline_link_id } from './ids.js';

export function inline_link_category(value: string): InlineLinkCategory | null {
    const aliases: Record<string, string> = { quest_item: 'quest-item', living_being: 'living-being', chapter_group: 'chapter-group' };
    const category = Object.hasOwn(aliases, value) ? aliases[value] : value;
    return is_inline_link_category(category) ? category : null;
}

export function inline_link_text(category: string, id: string, style: 'text' | 'icon' = 'text'): string | null {
    const key = inline_link_category(category);
    return key && is_inline_link_id(id) ? `[[iw:${key}/${id}?style=${style}]]` : null;
}

export function is_map_link_location(value: unknown): value is MapLinkLocation {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const location = value as Record<string, unknown>;
    return is_inline_link_id(location.scene) && typeof location.x === 'number' && Number.isFinite(location.x)
        && typeof location.z === 'number' && Number.isFinite(location.z);
}

/** Route values must be single, nonempty decimal numbers; repeated query values are invalid. */
export function parse_map_location(query: Record<string, unknown>): MapLinkLocation | null {
    const decimal = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;
    if (!is_inline_link_id(query.scene) || typeof query.x !== 'string' || typeof query.z !== 'string'
        || !decimal.test(query.x) || !decimal.test(query.z)) return null;
    const location = { scene: query.scene, x: Number(query.x), z: Number(query.z) };
    return is_map_link_location(location) ? location : null;
}

export function inline_map_link_text(scene: string, x: number, z: number): string | null {
    return is_map_link_location({ scene, x, z }) ? `[[iw:map/${scene}?x=${x}&z=${z}]]` : null;
}

/** Stable ID from a Wiki map directory's places list, not a translated name or a scene key. */
export function is_map_place_id(id: unknown): id is string {
    return typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id);
}
export function inline_map_place_link_text(id: string): string | null {
    return is_map_place_id(id) ? `[[iw:map-place/${id}]]` : null;
}
export function map_place_path(id: string): string | null {
    return is_map_place_id(id) ? `/map?place=${id}` : null;
}

export function map_location_path(location: MapLinkLocation): string | null {
    return is_map_link_location(location)
        ? `/map?scene=${encodeURIComponent(location.scene)}&x=${encodeURIComponent(location.x)}&z=${encodeURIComponent(location.z)}` : null;
}

function parse_map_token(raw: string): InlineMapLinkToken | null {
    const fields = /^\[\[iw:map\/([a-zA-Z0-9_.-]+)\?([^\]\r\n]+)\]\]$/.exec(raw);
    if (!fields) return null;
    const query: Record<string, unknown> = { scene: fields[1] };
    for (const field of fields[2]!.split('&')) {
        const pair = /^(x|z)=([^=]+)$/.exec(field);
        if (!pair || Object.hasOwn(query, pair[1]!)) return null;
        query[pair[1]!] = pair[2];
    }
    const location = parse_map_location(query);
    return location ? { category: 'map', scene: location.scene, x: location.x, z: location.z } : null;
}

export function parse_inline_links(text: string): (string | InlineLinkToken)[] {
    const parts: (string | InlineLinkToken)[] = [];
    let offset = 0;
    for (const match of text.matchAll(/\\?\[\[iw:[^\]\r\n]*\]\]/g)) {
        if (match.index > offset) parts.push(text.slice(offset, match.index));
        const raw = match[0];
        const fields = /^\[\[iw:([a-z-]+)\/([a-zA-Z0-9_.-]+)(?:\?style=(text|icon))?\]\]$/.exec(raw);
        if (raw.startsWith('\\')) parts.push(raw.slice(1));
        else if (fields && fields[1] && fields[2] && is_inline_link_category(fields[1]) && is_inline_link_id(fields[2])) {
            parts.push({ category: fields[1], id: fields[2], style: fields[3] === 'icon' ? 'icon' : 'text' });
        } else if (fields?.[1] === 'map-place' && !fields[3] && is_map_place_id(fields[2])) {
            parts.push({ category: 'map-place', id: fields[2] });
        } else parts.push(parse_map_token(raw) || raw);
        offset = match.index + raw.length;
    }
    if (offset < text.length) parts.push(text.slice(offset));
    return parts;
}
