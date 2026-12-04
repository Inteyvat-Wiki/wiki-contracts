# @inteyvat-wiki/wiki-contracts

Wiki 文档、页面列表、语义化对话/条件及轻量校验的共享契约，版本 0.1.0。由 Inteyvat-Wiki 维护，项目代码采用 MIT；迁移来源和原署名见 [NOTICES.md](NOTICES.md)。不包含游戏文本、图片、音频、生成数据或 genshin-db 原始记录。

## 消费方式

显式导出根入口和子路径；无运行时依赖、无安装脚本，发布包不要求安装时编译。普通 JavaScript 与 TypeScript 均可使用。本地源码仓库首次使用前执行 `npm install`、`npm run build`；修改源码后重新构建。

```js
// 原生 ESM（浏览器打包器 / Node）；与 CommonJS 均由同一份 TypeScript 编译。
import { isWikiId } from '@inteyvat-wiki/wiki-contracts/ids';
// CommonJS
const { isLocaleCode } = require('@inteyvat-wiki/wiki-contracts/language');
```

```ts
import type { Task, TaskCondition } from '@inteyvat-wiki/wiki-contracts/task';
import type { CharacterExportDocument, CharacterDisplayResponse } from '@inteyvat-wiki/wiki-contracts/character';
```

支持 TS5.9 和 TS6 的 Node16 与 Bundler 解析；声明不依赖 Node 类型。运行时无 fs、process、网络、DOM 或框架依赖。使用显式命名导入，勿依赖默认导出或未公开文件路径。

## 公共子路径

| 子路径 | 范围 |
| --- | --- |
| common | PageDataTrait、ItemCommon、语义枚举、WikiImage、DocumentSource/Section/Relation |
| task | Task、TaskTalk、TaskDialog、操作、条件、旁白、气泡生命周期和 TaskExport |
| chapter_group | 章节组文档、页面和章节类型 |
| character / weapon | 独立命名的 ExportDocument 与 DisplayResponse，共享 Page/Pages，以及完整导出文档 guards |
| artifact / book / geography / living_being / material / quest_item / readable | 原有 Wiki 文档与页面类型 |
| archive / misc | 已转换、可发布的档案/杂项文档、列表、图片、关系、来源及导出结果 |
| outfit | 独立装扮栏目：角色衣装、武器幻化、风之翼的 Item/Page、闭合类型及完整结构 guards |
| npc | NPC 文档、出生点、对话和列表 |
| map / menu | 现有地图栏目文档和菜单；不删除地图资料或路由 |
| ids | WikiId、DirectoryId、isWikiId、isDirectoryId、is_inline_link_id、is_misc_id |
| language | LanguageCode、LANGUAGE_CODES、isLanguageCode，以及已启用 UI 的 LocaleCode/LOCALES/DEFAULT_LOCALE/isLocaleCode |
| category | WikiCategory、DirectoryCategory、档案/杂项/教程常量、类别 guards、内联链接类别与固定路径表 |
| registry | 普通内容栏目与导出文档、页面列表、展示响应的一一对应关系 |
| inline_link | 既有内联链接 token 协议、解析/编码、别名和 guards |
| export_message | 导出文本引用 ExportMessage、ExportText、message、isExportMessage 和 mapExportMessages；不解析或渲染文本 |
| upload | 完整上传快照的文件清单、大小限制、状态/结果、路径及闭合结构校验；不含凭据或 I/O |

根入口汇总这些导出，另显式开放 package.json。WIKI_CATEGORIES 使用导出文件夹名（如 living_being），包含 map；INLINE_LINK_CATEGORIES 只登记常规资料链接（如 living-being）。地图坐标和地点定位使用独立的链接格式。

## 层次与兼容边界

`message('living-being.type', { count: 2 })` 生成 `{ $t: 'exported.living-being.type', params: { count: 2 } }`；省略参数时只有 `$t` 字段。传入未加前缀的目录键；路径以点分段，段名和参数名仅允许 ASCII 字母、数字、下划线及非首位的连字符，不允许原型相关键（包括 `constructor`、`prototype`、`__proto__` 和 Object.prototype 的自有名称）。参数值只允许字符串或有限数值。非法输入抛出 TypeError。

`isExportMessage(value: unknown)` 只识别上述闭合对象，不查目录是否存在。`ExportText = string | ExportMessage` 中的字符串仍是普通原文，即使形似目录键或标记也不解析。

`mapExportMessages(value: unknown, resolve: (ref: ExportMessage) => string): unknown` 迭代遍历 JSON 的自有可枚举字段（含数组及根节点），只用回调替换合法的引用对象；带自有 `$t` 但协议不合法时抛出 TypeError。输入不变；只复制被替换节点的祖先，未变分支保持原对象，无引用时直接返回输入。原字符串及回调返回的字符串都不重读、不转义、不做插值；目录查找和面向输出格式的转义由调用方负责。

- data 的 Character/Weapon 旧别名指向 CharacterExportDocument/WeaponExportDocument；Wiki app 的同名旧别名指向 CharacterDisplayResponse/WeaponDisplayResponse。技能参数、展示副标题及精炼插值保持各自语义，不强行统一。
- 使用方直接引用包的公共子路径；已移除两端 25 个仅转发的文件。有本地扩展或语义别名的文件继续保留。data 的 SourceTaskCondition(s)、TaskStepReference、ChapterGroupIndex 属于生成器中间层，仍留在 data，不进入此包。
- Wiki 的 Settings、TalkDisplayMode、TaskBubbleSubtitle 仍属本层。通用目录展示使用 `ContentPage<DirectoryCategory>`，不再把杂项伪装成 ArchivePage。shared/misc 的 MiscRecord 仅为旧工具保留本层显式适配，不作为包的文档协议，也不再用于定义前端 MiscItem。
- MiscItem 不含上游 id/order/show/version/layout，也不含关系的 source_id。语言枚举为 Wiki 语言码，而非 genshin-db.Language。ConvertRaw、原始枚举映射与未处理上游键不迁入包。
- NPC 的原始条件证据保留在上游，不再作为 raw_conditions 透传到发布文档；字幕同样逐字段转换。游戏数据本身不打包。
- LanguageCode 为现有 15 种数据语言；LocaleCode 仅为当前启用的 zh_hans/en。新增语言或类别需要显式修改，不由上游对象键动态派生。

## 类型边界

普通 `items/:id` / `pages` 栏目以 `registry` 为唯一类型对应表：`ExportDocument<C>` 是落盘文档，`ContentPage<C>` 是列表项，`DisplayResponse<C>` 是展示接口结果。调用方选择栏目，而不是自行指定任意返回类型。例如角色导出文档不能直接当作经过服务端处理的角色响应；地图、地图目录和菜单仍使用自己的协议，不强行并入普通内容栏目。

```ts
import type { ExportDocument, DisplayResponse } from '@inteyvat-wiki/wiki-contracts/registry';
type CardDocument = ExportDocument<'tcg'>;
type CharacterResponse = DisplayResponse<'character'>;
```

`ArchiveItem<C>` / `ArchivePage<C>` 将尘歌壶、七圣召唤、千星奇域的子类型绑定到所属栏目。卡牌类型、教程分类、消息节点类型及加载行为使用封闭的 Wiki 枚举；`LoadingSituation` 按行为区分可携带的地区/地形、秘境或场景字段。上游新增键仍必须在 wiki-data 的显式映射中处理，不能通过字符串断言自动成为公共键。

这个包描述 Wiki 的发布协议，不包含原始游戏记录或生成器临时类型。静态类型不等于运行时验证：`JSON.parse` 应先视为 `unknown`；读取自己生成的数据可以设置明确的可信导出边界，但不能把类型断言称为整篇文档校验。公共包严格编译且包含反例测试；这并不代表所有历史消费方文件已经移除 `any` 或启用严格模式。

## 校验范围

`isCharacterExportDocument` / `isWeaponExportDocument` 检查全部必需字段及嵌套技能、标量/数组参数、故事、语音、数值表和精炼材料，并拒绝额外文档字段。对应 Page guards 检查公共页面字段及元素、武器种类、星级；这些 guards 同时用于 wiki-data 出口与 Wiki 读入/上传边界。字段结构正确不等于源数值、图片存在性或关联关系已经正确。其他未提供完整 guard 的栏目仍不能宣称已完成深层文档校验。

`isOutfitItem` / `isOutfitPage` 检查装扮发布字段、角色引用、图片种类与页面元数据，并拒绝额外字段（含嵌套字段）。缺图使用 `icon: null` / 空图片数组；数组中的 URL 必须为非空字符串。它们不检查文件存在性或角色是否已发布，这些由 wiki-data 负责；服务端再统一处理原文占位符和标记。

`isBook` / `isMaterial` / `isLivingBeing` / `isQuestItem` 检查共用物品文档及全部描述段落；材料和生物使用闭合分类，书籍和任务道具的 `type` 为 `null`。对应 Page guards 检查分类、书籍系列等必需元数据。缺少源类型文字时应省略该描述行，而不是发布缺少 `description` 的半条记录。

`registry` 的 `DEEP_CONTENT_GUARDS` 是上述七类的运行时校验入口，供导出检查和服务端读入/上传共同使用；缺席的栏目不会被隐式当作已深层校验。

地图场景的可选 `maskConditions` 使用已转换的 `TaskConditionToken` 展示原生图像组选择、配置状态和任务状态修改记录，与图像预览选择分别保存。`isMapScene` 检查表达式栈、额外字段、重复身份、图像及预览选项引用；源条件未闭合时不提供猜测的显隐谓词。地图条件规则的资料链接是否存在、任务页面及步骤是否存在，由 wiki-data 完整导出检查验证。

isWikiId 允许现有版本 ID（如 quest-v1.x）；isDirectoryId 是目录 ID 语法；is_misc_id 额外要求小写字母且拒绝 mail_template- 前缀。它们验证格式，不证明 ID/类别归属存在。消费方必须继续查生成索引；服务端保留原 source_ids/id_aliases 适配。

isPageDataTrait、isWikiImage、isTaskCondition、isTaskConditionToken 是小型结构 guards；isLoadingSituation 检查加载情境及其行为专属字段。它们不验证 URL 安全性、不读取文件、不做整篇文档/条件表达式语法验证，也不验证关联项存在性。返回值为 boolean，不复制或转换输入，不动态透传任何上游字段。

## 完整数据上传协议

`@inteyvat-wiki/wiki-contracts/upload` 和根入口导出 `UploadFile`、`UploadManifest`、`UploadLimits`、`UploadStatus`、`UploadResult`，以及 `getUploadManifestError`、`isUploadManifest`、`isUploadPath`、`isUploadStatus`、`isUploadResult`。对象字段为闭合协议，额外字段、未知 schema、非安全整数和非小写 64 位 SHA-256 均被拒绝；releaseId 是清单原始 UTF-8 字节的 SHA-256，只有状态允许 null。状态/结果 guards 检查结构及安全整数边界；请求清单另外应用具体大小限制，不读取文件、不校验实际内容或执行鉴权。

`DATA_UPLOAD_MAGIC` 为 `INTEYVAT-WIKI-DATA/1\n`，`DATA_UPLOAD_CONTENT_TYPE` 为 `application/vnd.inteyvat-wiki.data-bundle`。流最后附加 `DATA_UPLOAD_TRAILER_BYTES = 32` 字节的原始 SHA-256（对同一份清单字节计算），位于所有文件内容之后、EOF 之前。发送方仅在再次确认来源文件清单未变化后发送尾部；Content-Length 包含这 32 字节。该摘要不是认证令牌；身份验证和环境变量属于客户端/服务端，不能放进共享契约。

`DEFAULT_UPLOAD_LIMITS` 冻结为 250000 个文件、单文件 256 MiB、总文件内容 20 GiB、清单 64 MiB。可显式传入四个正安全整数作为限制；`getUploadManifestError(value, limits?)` 返回诊断字符串或 undefined，`isUploadManifest` 使用同一完整校验，没有不完整快照模式。文件大小至少 1 字节，总大小必须与逐项安全求和一致。清单按路径的 JavaScript 码元升序排列，禁止精确/大小写折叠重复和文件/目录前缀冲突。错误文本仅供诊断，不承诺稳定错误码。

路径最长 512 字符，字符集为 ASCII 字母、数字、`_`、`-`、`.` 和分隔符 `/`；只接受 `common/**.json`、`en/**.json`、`zh_hans/**.json`、`images/**.png`。拒绝绝对路径、空路径段、`.`/`..` 路径段、反斜杠、冒号、百分号、控制字符、尾点/空格及 Windows 设备名称。完整快照必须包含 `common/menu.json`、地图接口所需的 `common/map/task_dependencies.json`、每个 `CONTENT_CATEGORIES` 的 `common/<category>/ids.json`、两个启用语言的 `<locale>/<category>/pages.json` 和 `<locale>/map/{catalogue,scenes}.json`，当前合计 57 个必需文件。已退役的 `common/maps.json` 不再必需；旧导出若保留它，服务端仍校验其结构。空栏目仍需文件，其内容可以为 `[]`；图片和条目文件可以为空集合。

对象校验计算紧凑 JSON 的清单字节数；接收方仍须在解析之前限制实际 UTF-8 字节数（包括空白），核验文件内容/哈希、尾部及 EOF，并验证真实路径、符号链接和文档引用。此模块不验证 JSON/PNG 文件内容，也不包含游戏数值、文件系统代码、Node 全局变量或运行时依赖。构建自动生成 upload 的 CJS/ESM 与两套声明，显式 exports 不开放其他内部路径。

## 验证与维护

源码统一放在 `src/`：每个模块只有一份 `.ts`，同时维护类型与相应运行时函数。常量派生的联合类型直接从常量推导，不重复抄写。`src/index.ts` 汇总公共导出；内部 `guards.ts` 不开放包子路径。

`npm run build` 使用 TypeScript 生成 `dist/esm` 和 `dist/cjs`，各自包含 JavaScript 与类型声明，并通过目录内的 package.json 指明模块格式。两轮编译通过后才替换旧 dist，避免残留过期产物。无需手写 `.js`、`.mjs`、`.d.ts` 或 ESM 转换脚本。

package.json 的显式 exports 仍保留：它是稳定公共接口的白名单，而非源文件列表。不要用 `./*` 暴露内部工具。两种模块格式使用各自的类型声明，兼容原生 ESM 和 CommonJS 使用方。

- npm test：先构建，再验证运行时正反例、全部 exports 的 CJS/ESM 加载、行为一致性、隔离环境无 Node 全局依赖。
- npm run test:types：使用本仓库开发依赖的 TypeScript 5.9；tests/types 包含 .ts/.cts/.mts 正反例，strict、skipLibCheck=false，types=[]。也可直接以消费方 TS6 的 tsc 路径运行同一 tsconfig。编译器不随 npm 包分发。
- npm run test:pack：构建并检查 npm pack 清单，不安装、不生成游戏数据。`npm pack` 的 prepack 会自动构建；发布包安装时不编译，也不需要 TypeScript。独立安装 tarball、全部子路径双入口和声明的集成烟测由消费方工作区维护。

发布白名单仅包括 dist、package.json、README、LICENSE、NOTICES；源码留在仓库，dist 不提交。测试、开发工具、游戏内容与消费方代码不打包。

## Map location inline links

`inline_map_place_link_text(id)` creates `[[iw:map-place/point-3-1]]`; `map_place_path(id)` returns `/map?place=point-3-1`. Use an exported `src/data/maps.js` **places** ID; the scene index identifies its owner and the scene marker supplies its current position. Do not combine a place ID with coordinate or scene parameters.

`inline_map_link_text(scene, x, z)` creates `[[iw:map/teyvat?x=123&z=-456]]`. The scene is an exported Wiki scene key; `x` and `z` are horizontal game coordinates. `parse_inline_links` returns an `InlineMapLinkToken`, distinct from content entry links. `map_location_path` constructs `/map?scene=teyvat&x=123&z=-456`; `parse_map_location` validates single decimal query values. Height and automatic floor selection are not part of this format. Map links do not use the entry metadata lookup API.
