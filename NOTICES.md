# Attribution and migration notices

## Project code (MIT)

Copyright (c) 2026 Inteyvat-Wiki. The complete MIT grant and disclaimer are retained in [LICENSE](LICENSE). Individual contribution history remains in the source repositories; this migration does not replace original authorship with the package maintainer's identity.

Migrated/adapted on 2026-11-01 from these local working trees (base revisions identify provenance, not a new release or a claim that the source working tree was pristine):

| Source | Base revision | Migrated paths |
| --- | --- | --- |
| https://github.com/Inteyvat-Wiki/wiki-data | 4cf451e160debe51a35692a0af30ac775593dab7 | src/types/*.ts: normalized export contracts, page metadata, dialogues, conditions, maps; excludes generator-only intermediate types |
| https://github.com/Inteyvat-Wiki/wiki | e603b3734820e30e468aef77c1f00ad5e25225ed | app/types/*.ts: display-response differences and shared protocols; shared/archive.ts, misc.ts, inline_link.ts, i18n.ts: public protocols/constants/guards, not presentation algorithms |

Character/weapon server input declarations in the separate wiki-server repository now reference the corresponding export-document contracts rather than duplicating them. The normalized document definitions originated in wiki-data; no server rendering algorithm was copied. Existing LICENSE and NOTICES.md in each source repository remain applicable. Migrated source type/protocol files had no additional per-file copyright headers to remove.

## Upstream pipeline attribution

The source projects' notices acknowledge theBowja/genshin-db and theBowja/GenshinData-scripts, and their Inteyvat-Wiki derivatives, as separate upstream data/extraction projects. Preserve their original authorship and applicable licensing notices when distributing those projects. This contracts package does not copy their raw enumerations, ConvertRaw mappings, query implementation or generated records, and does not relicense their code. AnimeStudio is an external extraction tool, not licensed here.

## Game content and other material

Genshin Impact / 原神 is by miHoYo / HoYoverse. Game text, images, audio, assets, names and trademarks remain subject to their respective rights holders' rights. MIT licensing of this package's code does not grant rights to redistribute game content. No game content, data exports, image resources, fonts or binaries are included in this package. This is an unofficial community project and does not imply affiliation or endorsement.

## Dependencies

There are no runtime dependencies. TypeScript and the consuming applications' tooling are used only for development/integration verification and retain their own licenses; they are not bundled here. Record the source, revision and applicable notices for any future copied code.
