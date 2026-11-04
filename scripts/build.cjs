'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const format = diagnostics => ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => '\n',
});
if (parsed.errors.length) throw new Error(format(parsed.errors));
// Compile both module formats from the same TS sources, including format-specific declarations.
const output = new Map();
for (const [folder, module, type] of [['esm', ts.ModuleKind.ES2022, 'module'], ['cjs', ts.ModuleKind.CommonJS, 'commonjs']]) {
    const outDir = path.join(root, 'dist', folder);
    const program = ts.createProgram(parsed.fileNames, {...parsed.options, module, outDir});
    const diagnostics = ts.getPreEmitDiagnostics(program);
    if (diagnostics.length) throw new Error(format(diagnostics));
    const result = program.emit(undefined, (file, text) => output.set(file, text));
    if (result.emitSkipped || result.diagnostics.length) throw new Error(format(result.diagnostics));
    output.set(path.join(outDir, 'package.json'), JSON.stringify({type}) + '\n');
}
// Only replace the package's generated dist after both compilations succeed.
const destination = path.resolve(root, 'dist');
assert.equal(path.dirname(destination), root);
if (fs.existsSync(destination)) {
    assert(!fs.lstatSync(destination).isSymbolicLink(), 'Refuse symlinked dist');
    fs.rmSync(destination, {recursive:true});
}
for (const [file, text] of output) {
    const relative = path.relative(destination, file);
    assert(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'Output outside dist');
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, text);
}
console.log('Built native ESM, CommonJS and declarations from src/.');
