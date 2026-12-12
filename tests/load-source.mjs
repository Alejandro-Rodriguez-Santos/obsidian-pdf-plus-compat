import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Load the real workspace/copy classes, replacing only host APIs and unrelated
// PDF/template imports. No copied implementations of the methods under test.
const result = await build({
    stdin: {
        contents: `export { WorkspaceLib } from './src/lib/workspace-lib';
export { copyLinkLib } from './src/lib/copy-link';
export { patchPagePreview } from './src/patchers/page-preview';
export { MarkdownView } from 'obsidian';`,
        resolveDir: process.cwd()
    },
    bundle: true, write: false, format: 'esm', platform: 'node',
    plugins: [{
        name: 'host-stubs',
        setup(b) {
            b.onResolve({ filter: /^(obsidian|template|utils|color-palette)$/ }, ({ path }) => ({ path, namespace: 'stub' }));
            b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: path === 'obsidian'
                ? `export class MarkdownView {}; export class Notice { constructor(message) { globalThis.testNotices.push(message); } }
export class TFile {}; export class View {}; export class WorkspaceItem {}; export class WorkspaceLeaf {};
export class WorkspaceSidedock {}; export class WorkspaceSplit {}; export class WorkspaceTabs {};
export const Platform = {}; export const requireApiVersion = () => true;
export const parseLinktext = text => ({path: text, subpath: ''});`
                : `export class PDFPlusTemplateProcessor {}; export class ColorPalette {};
export const encodeLinktext = () => {}; export const getOffsetInTextLayerNode = () => {};
export const getTextLayerInfo = () => {}; export const getTextLayerNode = () => {};
export const paramsToSubpath = () => {}; export const parsePDFSubpath = () => {}; export const subpathToParams = () => {};`
            }));
        }
    }]
});
export const source = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);

// Main imports the entire Obsidian UI. Extract this unchanged method with the
// TypeScript AST, rather than pretending Node can host that UI.
const text = await readFile('src/main.ts', 'utf8');
const ast = ts.createSourceFile('main.ts', text, ts.ScriptTarget.Latest, true);
const cls = ast.statements.find(ts.isClassDeclaration);
const method = cls.members.find(m => m.name?.getText(ast) === 'requireModKeyForLinkHover');
const js = ts.transpile(`class Subject { ${method.getText(ast)} }`, { target: ts.ScriptTarget.ES2022 });
export const requireModKeyForLinkHover = new Function(`${js}; return Subject.prototype.requireModKeyForLinkHover;`)();
