const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const repoRoot = path.join(__dirname, '..');

function extractFunction(source, functionName) {
    const start = source.indexOf(`    function ${functionName}(`);
    assert.notEqual(start, -1, `${functionName} should exist in the userscript`);

    let depth = 0;
    for (let i = start; i < source.length; i += 1) {
        if (source[i] === '{') depth += 1;
        if (source[i] === '}' && --depth === 0) {
            return source.slice(start, i + 1).trim();
        }
    }

    assert.fail(`${functionName} body should be balanced`);
}

test('繁体译文脚本注入的描述翻译按钮使用简体中文', () => {
    const sourcePath = path.join(repoRoot, 'main_zh-TW.user.js');
    const source = fs.readFileSync(sourcePath, 'utf8');
    const button = {
        classList: { add() {} },
        addEventListener() {},
        textContent: '',
    };
    const description = {
        nextElementSibling: null,
        after(node) { this.nextElementSibling = node; },
    };
    const document = {
        querySelector() { return description; },
        createElement() { return button; },
    };
    const context = vm.createContext({ document, handleTransClick() {} });
    const transDesc = vm.runInContext(
        `(${extractFunction(source, 'transDesc')})`,
        context,
        { filename: sourcePath },
    );

    transDesc('.description');

    assert.equal(button.textContent, '翻译');
});

test('Greasy Fork 正则菜单使用统一的启用/禁用文案', () => {
    const sourcePath = path.join(repoRoot, 'main(greasyfork).user.js');
    const source = fs.readFileSync(sourcePath, 'utf8');
    const commands = [];
    const notifications = [];
    let reloads = 0;
    const context = vm.createContext({
        enable_RegExp: false,
        GM_setValue() {},
        GM_notification(message) { notifications.push(message); },
        GM_unregisterMenuCommand() {},
        GM_registerMenuCommand(label, callback) {
            commands.push({ label, callback });
            return commands.length;
        },
        location: { reload() { reloads += 1; } },
    });
    const registerMenuCommand = vm.runInContext(
        `(${extractFunction(source, 'registerMenuCommand')})`,
        context,
        { filename: sourcePath },
    );

    registerMenuCommand();
    assert.equal(commands[0].label, '启用正则功能');

    commands[0].callback();
    assert.equal(notifications[0], '正则功能已启用');
    assert.equal(commands[1].label, '禁用正则功能');
    assert.equal(reloads, 1);

    commands[1].callback();
    assert.equal(notifications[1], '正则功能已禁用');
    assert.equal(commands[2].label, '启用正则功能');
    assert.equal(reloads, 1);
});

for (const filename of ['main.user.js', 'main(nju.edu).user.js']) {
    test(`${filename} 的通用功能菜单不在中文动词与名词间插入空格`, () => {
        const sourcePath = path.join(repoRoot, filename);
        const source = fs.readFileSync(sourcePath, 'utf8');
        const commands = [];
        const notifications = [];
        const context = vm.createContext({
            State: { featureSet: { enable_RegExp: false } },
            GM_setValue() {},
            GM_unregisterMenuCommand() {},
            GM_notification(message) { notifications.push(message); },
            GM_registerMenuCommand(label, callback) {
                commands.push({ label, callback });
                return commands.length;
            },
        });
        const createMenuCommand = vm.runInContext(
            `(${extractFunction(source, 'createMenuCommand')})`,
            context,
            { filename: sourcePath },
        );

        createMenuCommand({ label: '正则功能', key: 'enable_RegExp' });
        assert.equal(commands[0].label, '启用正则功能');

        commands[0].callback();
        assert.equal(notifications[0], '正则功能已启用');
        assert.equal(commands[1].label, '禁用正则功能');
    });

    test(`${filename} 的未命中词条菜单使用一致的中文格式`, () => {
        const sourcePath = path.join(repoRoot, filename);
        const source = fs.readFileSync(sourcePath, 'utf8');
        const commands = [];
        const context = vm.createContext({
            CONFIG: { DEV: true },
            State: { featureSet: { enable_missedTerms: true }, dynamicMenus: {} },
            MissedTermsManager: { getStats() { return { totalTerms: 2, totalPaths: 1 }; } },
            GM_unregisterMenuCommand() {},
            GM_registerMenuCommand(label, callback) {
                commands.push({ label, callback });
                return commands.length;
            },
        });
        const refreshMenuStates = vm.runInContext(
            `(${extractFunction(source, 'refreshMenuStates')})`,
            context,
            { filename: sourcePath },
        );

        refreshMenuStates();

        assert.deepEqual(commands.map(({ label }) => label), [
            '禁用未命中词条记录',
            '📥 导出未命中词条（2 条）',
            '🗑️ 清空未命中词条',
            '📊 查看未命中词条统计',
        ]);
    });
}
