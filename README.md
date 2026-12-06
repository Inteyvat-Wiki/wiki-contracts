# @inteyvat-wiki/wiki-contracts

只定义 wiki-data 导出及发布协议、Wiki API 返回结构，以及这些数据用到的标记、ID 和校验规则。不包含游戏数据、网站页面路由、语言显示或 UI 布局配置，也不会读取文件、启动服务或执行导出。

| 你在做什么 | 使用的入口 |
| --- | --- |
| 生成、落盘或传输数据 | `@inteyvat-wiki/wiki-contracts/export`：`ExportDocument<C>` 等。只有协议允许的位置可以出现结构化翻译引用。 |
| 读取网站 HTTP 响应 | `@inteyvat-wiki/wiki-contracts/api`：`DisplayResponse<C>`、`ContentPages<C>`、`SearchResponse` 等。这一层已处理展示文本，不能用落盘类型代替。 |
| 在运行时检查输入 | 按需从 `/ids`、`/language`、`/map`、`/upload` 等导入；静态类型不等于 JSON 校验。公开入口以 [package.json](package.json) 的 `exports` 为准。 |

## 单独使用

从仓库开发或制作 tarball：

```sh
npm ci
npm test
npm run test:types
npm pack
```

`npm pack` 在打包前构建 CJS、ESM 及声明文件，不发布。消费方可运行 `npm install /path/to/inteyvat-wiki-wiki-contracts-0.1.0.tgz`（以实际生成文件名为准）。公开模块同时支持 ESM 与 CommonJS，不依赖浏览器框架。

```ts
import type { ExportDocument } from '@inteyvat-wiki/wiki-contracts/export';
import type { DisplayResponse } from '@inteyvat-wiki/wiki-contracts/api';
import { isWikiId } from '@inteyvat-wiki/wiki-contracts/ids';

type CharacterFile = ExportDocument<'character'>;
type CharacterResult = DisplayResponse<'character'>;
const validId = isWikiId('hu_tao'); // 只检查格式，不证明条目存在
```

多个消费方一起联调时，按 [wiki-data 完整导出与发布指南](https://github.com/Inteyvat-Wiki/wiki-data#readme) 安装同一批归档；对外路径与查询见 [Wiki HTTP API](https://github.com/Inteyvat-Wiki/wiki/blob/HEAD/docs/api.md)。代码与来源见 [LICENSE](LICENSE)、[NOTICES](NOTICES.md)。
