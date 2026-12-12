import assert from 'node:assert/strict';
import { test, beforeEach } from 'node:test';
import { source, requireModKeyForLinkHover } from './load-source.mjs';

const { WorkspaceLib, copyLinkLib, MarkdownView, patchPagePreview } = source;
let timers;
beforeEach(() => {
    timers = new Map();
    let id = 0;
    globalThis.window = globalThis.activeWindow = {
        setTimeout(callback, ms) { timers.set(++id, { callback, ms }); return id; },
        clearTimeout(id) { timers.delete(id); }
    };
    globalThis.testNotices = [];
});

function fixture(settings = {}) {
    const plugin = {
        app: { plugins: { plugins: {} }, workspace: {} },
        settings: {
            openAutoFocusTargetIfNotOpened: true,
            howToOpenAutoFocusTargetIfNotOpened: 'hover-editor',
            preferHoverEditorForAutoPaste: false,
            ...settings
        },
        lib: {}
    };
    plugin.lib.workspace = new WorkspaceLib(plugin);
    return { plugin, hover: plugin.lib.workspace.hoverEditor, copy: new copyLinkLib(plugin) };
}

function spawning(plugin) {
    let show;
    const opened = [];
    const leaf = { openLinkText: async (...args) => { opened.push(args); }, detach() { this.detached = true; } };
    plugin.app.plugins.plugins['obsidian-hover-editor'] = {
        activePopovers: [],
        spawnPopover(target, callback) { show = callback; return leaf; }
    };
    return { leaf, opened, show: () => show() };
}

test('page-preview: new/old names, false override, fallback and disabled instance', () => {
    for (const [instance, defaultMod, expected] of [
        [{ options: { 'pdf-plus': false }, overrides: { 'pdf-plus': true } }, true, false],
        [{ options: { 'pdf-plus': true } }, false, true],
        [{ overrides: { 'pdf-plus': true } }, false, true],
        [{}, true, true], [undefined, true, true], [undefined, undefined, false]
    ]) {
        const subject = { app: { internalPlugins: { plugins: { 'page-preview': { instance } } }, workspace: { hoverLinkSources: { 'pdf-plus': { defaultMod } } } } };
        assert.equal(requireModKeyForLinkHover.call(subject), expected);
    }
});

test('disabled page-preview is not patched', () => {
    assert.equal(patchPagePreview({ app: { internalPlugins: { plugins: { 'page-preview': {} } } } }), false);
});

test('spawn waits for visibility, preserves link state and clears timeout', async () => {
    const { plugin, hover } = fixture();
    const api = spawning(plugin);
    let finished = false;
    const pending = hover.createNewHoverEditorLeaf({}, null, 'Note.md#heading', 'Source.md', { active: true, scroll: 7 }).then(leaf => { finished = true; return leaf; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(finished, false);
    api.show();
    assert.equal(await pending, api.leaf);
    assert.deepEqual(api.opened, [['Note.md#heading', 'Source.md', { active: false, scroll: 7 }]]);
    assert.equal(timers.size, 0);
});

test('spawn also waits for file loading when visibility comes first', async () => {
    const { plugin, hover } = fixture();
    const api = spawning(plugin);
    let loaded;
    api.leaf.openLinkText = () => new Promise(resolve => { loaded = resolve; });
    let finished = false;
    const pending = hover.createNewHoverEditorLeaf({}, null, 'Note.md', '').then(() => { finished = true; });
    api.show();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(finished, false);
    loaded();
    await pending;
    assert.equal(timers.size, 0);
});

test('missing/unsupported Hover Editor fails explicitly', async () => {
    const { plugin, hover } = fixture();
    await assert.rejects(hover.createNewHoverEditorLeaf({}, null, 'Note.md', ''), /not enabled/);
    plugin.app.plugins.plugins['obsidian-hover-editor'] = {};
    await assert.rejects(hover.createNewHoverEditorLeaf({}, null, 'Note.md', ''), /API is unavailable/);
});

test('visibility timeout detaches only the new leaf and clears timer', async () => {
    const { plugin, hover } = fixture();
    const api = spawning(plugin);
    const pending = hover.createNewHoverEditorLeaf({}, null, 'Note.md', '');
    const rejected = assert.rejects(pending, /within 5 seconds/);
    const timer = [...timers.values()][0];
    assert.equal(timer.ms, 5000);
    timer.callback();
    await rejected;
    assert.equal(api.leaf.detached, true);
    assert.equal(timers.size, 0);
    // A late onShow must close the failed popover, not resurrect an empty one.
    let hidden = false;
    hover.getHoverEditorForLeaf = () => ({ hide() { hidden = true; } });
    api.show();
    assert.equal(hidden, true);
});

test('file-open rejection is propagated and does not leak timeout', async () => {
    const { plugin, hover } = fixture();
    const api = spawning(plugin);
    api.leaf.openLinkText = async () => { throw new Error('load failed'); };
    await assert.rejects(hover.createNewHoverEditorLeaf({}, null, 'Note.md', ''), /load failed/);
    assert.equal(api.leaf.detached, true);
    assert.equal(timers.size, 0);
});

test('a visible failed popover is hidden instead of detaching its leaf twice', async () => {
    const { plugin, hover } = fixture();
    const api = spawning(plugin);
    let hidden = 0;
    hover.getHoverEditorForLeaf = () => ({ hide() { hidden++; } });
    api.leaf.openLinkText = async () => { throw new Error('load failed'); };
    await assert.rejects(hover.createNewHoverEditorLeaf({}, null, 'Note.md', ''), /load failed/);
    assert.equal(hidden, 1);
    assert.equal(api.leaf.detached, undefined);
    assert.equal(timers.size, 0);
});

test('new-hover auto-paste waits for actual spawn readiness before writing', async () => {
    const { plugin, hover, copy } = fixture({ preferHoverEditorForAutoPaste: true, focusEditorAfterAutoPaste: true });
    const api = spawning(plugin);
    api.leaf.view = new MarkdownView();
    const workspace = plugin.lib.workspace;
    workspace.getExistingLeafForMarkdownFile = () => ({ view: {} });
    workspace.ensureViewLoaded = async () => {};
    hover.iterateHoverEditorLeaves = () => {};
    hover.postProcessHoverEditorLeaf = () => {};
    let content = 'Existing note';
    let writes = 0;
    plugin.app.vault = { async process(file, change) { writes++; content = change(content); } };
    let focused = false;
    copy.updateAndRevealCursorInEditor = async (view, options) => {
        assert.equal(view, api.leaf.view);
        assert.deepEqual(options, { focus: true, goEnd: true });
        focused = true;
    };
    const pending = copy.pasteTextToFile('Selected PDF text', { path: 'Note.md' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(writes, 0);
    assert.equal(focused, false);
    api.show();
    await pending;
    assert.equal(writes, 1);
    assert.equal(content, 'Existing note\nSelected PDF text');
    const scheduled = [...timers.values()];
    assert.equal(scheduled.length, 1, 'only upstream deferred cursor/focus callback should remain');
    assert.equal(scheduled[0].ms, undefined);
    await scheduled[0].callback();
    assert.equal(focused, true);
});

function targetFixture(settings = {}) {
    const f = fixture(settings);
    const normal = { view: { file: { path: 'Note.md' } } };
    const floating = { view: Object.assign(new MarkdownView(), { file: { path: 'Note.md' } }) };
    const workspace = f.plugin.lib.workspace;
    workspace.getExistingLeafForMarkdownFile = () => normal;
    workspace.ensureViewLoaded = async () => {};
    workspace.getFilePathFromView = view => view.file.path;
    workspace.hoverEditor.postProcessHoverEditorLeaf = () => {};
    workspace.hoverEditor.iterateHoverEditorLeaves = cb => cb(floating);
    workspace.hoverEditor.createNewHoverEditorLeaf = () => { throw new Error('unexpected spawn'); };
    return { ...f, normal, floating, workspace, file: { path: 'Note.md' } };
}

test('upstream default reuses the ordinary tab', async () => {
    const f = targetFixture();
    assert.deepEqual(await f.copy.prepareMarkdownLeafForPaste(f.file), { leaf: f.normal, isExistingLeaf: true });
});

test('opt-in reuses matching hover instead of normal tab', async () => {
    const f = targetFixture({ preferHoverEditorForAutoPaste: true });
    assert.deepEqual(await f.copy.prepareMarkdownLeafForPaste(f.file), { leaf: f.floating, isExistingLeaf: true });
});

test('opt-in spawns when only unrelated hover exists', async () => {
    const f = targetFixture({ preferHoverEditorForAutoPaste: true });
    f.workspace.hoverEditor.iterateHoverEditorLeaves = cb => cb({ view: { file: { path: 'Other.md' } } });
    f.workspace.hoverEditor.createNewHoverEditorLeaf = async () => f.floating;
    assert.deepEqual(await f.copy.prepareMarkdownLeafForPaste(f.file), { leaf: f.floating, isExistingLeaf: false });
});

test('preference is ignored when target opening is off or pane type differs', async () => {
    for (const settings of [{ openAutoFocusTargetIfNotOpened: false }, { howToOpenAutoFocusTargetIfNotOpened: 'right' }]) {
        const f = targetFixture({ preferHoverEditorForAutoPaste: true, ...settings });
        assert.equal((await f.copy.prepareMarkdownLeafForPaste(f.file)).leaf, f.normal);
    }
});

test('auto-paste into existing floating source view respects cursor and saves', async () => {
    const f = targetFixture({ preferHoverEditorForAutoPaste: true, respectCursorPositionWhenAutoPaste: true, focusEditorAfterAutoPaste: true });
    const calls = [];
    Object.assign(f.floating.view, {
        getMode: () => 'source', editor: { replaceSelection: text => calls.push(text) }, save: () => calls.push('save')
    });
    f.copy.updateAndRevealCursorInEditor = async (view, options) => {
        assert.equal(view, f.floating.view);
        assert.deepEqual(options, { focus: true, goEnd: false });
    };
    await f.copy.pasteTextToFile('[[Paper.pdf#page=1]]', f.file);
    assert.deepEqual(calls, ['[[Paper.pdf#page=1]]', 'save']);
});

test('creation failure shows a notice and aborts paste before writing', async () => {
    const f = targetFixture({ preferHoverEditorForAutoPaste: true });
    f.workspace.hoverEditor.iterateHoverEditorLeaves = () => {};
    f.workspace.hoverEditor.createNewHoverEditorLeaf = async () => { throw new Error('PDF++: Hover Editor is not enabled'); };
    f.plugin.app.vault = { process() { assert.fail('must not paste on failure'); } };
    await assert.rejects(f.copy.pasteTextToFile('text', f.file), /not enabled/);
    assert.deepEqual(testNotices, ['PDF++: Hover Editor is not enabled']);
});
