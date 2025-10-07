import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock monaco-editor and workers
vi.mock('monaco-editor', () => ({
	languages: {
		typescript: {
			typescriptDefaults: {
				setEagerModelSync: vi.fn()
			}
		}
	}
}));

vi.mock('monaco-editor/esm/vs/editor/editor.worker?worker', () => {
	return {
		default: vi.fn().mockImplementation(() => ({
			type: 'editor'
		}))
	};
});

vi.mock('monaco-editor/esm/vs/language/json/json.worker?worker', () => {
	return {
		default: vi.fn().mockImplementation(() => ({
			type: 'json'
		}))
	};
});

vi.mock('monaco-editor/esm/vs/language/css/css.worker?worker', () => {
	return {
		default: vi.fn().mockImplementation(() => ({
			type: 'css'
		}))
	};
});

vi.mock('monaco-editor/esm/vs/language/html/html.worker?worker', () => {
	return {
		default: vi.fn().mockImplementation(() => ({
			type: 'html'
		}))
	};
});

vi.mock('monaco-editor/esm/vs/language/typescript/ts.worker?worker', () => {
	return {
		default: vi.fn().mockImplementation(() => ({
			type: 'typescript'
		}))
	};
});

describe('userWorker', () => {
	let originalSelf: any;

	beforeEach(() => {
		// Store original self
		originalSelf = globalThis.self;

		// Mock self object for worker environment
		globalThis.self = {
			MonacoEnvironment: undefined
		};

		// Clear all mocks
		vi.clearAllMocks();
	});

	afterEach(() => {
		// Restore original self
		globalThis.self = originalSelf;
	});

	it('should import monaco-editor without errors', async () => {
		const { default: monaco } = await import('monaco-editor');
		expect(monaco).toBeDefined();
	});

	it('should import all worker modules without errors', async () => {
		const [editorWorker, jsonWorker, cssWorker, htmlWorker, tsWorker] = await Promise.all([
			import('monaco-editor/esm/vs/editor/editor.worker?worker'),
			import('monaco-editor/esm/vs/language/json/json.worker?worker'),
			import('monaco-editor/esm/vs/language/css/css.worker?worker'),
			import('monaco-editor/esm/vs/language/html/html.worker?worker'),
			import('monaco-editor/esm/vs/language/typescript/ts.worker?worker')
		]);

		expect(editorWorker.default).toBeDefined();
		expect(jsonWorker.default).toBeDefined();
		expect(cssWorker.default).toBeDefined();
		expect(htmlWorker.default).toBeDefined();
		expect(tsWorker.default).toBeDefined();
	});

	it('should set up MonacoEnvironment with getWorker function', async () => {
		// Import the module to trigger its side effects
		await import('../src/userWorker.js');

		expect(globalThis.self.MonacoEnvironment).toBeDefined();
		expect(globalThis.self.MonacoEnvironment.getWorker).toBeTypeOf('function');
	});

	it('should return jsonWorker for json label', async () => {
		await import('../src/userWorker.js');

		const worker = globalThis.self.MonacoEnvironment.getWorker('', 'json');
		expect(worker).toBeDefined();
		expect(worker.type).toBe('json');
	});

	it('should return cssWorker for css, scss, and less labels', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		const cssWorker = getWorker('', 'css');
		const scssWorker = getWorker('', 'scss');
		const lessWorker = getWorker('', 'less');

		expect(cssWorker.type).toBe('css');
		expect(scssWorker.type).toBe('css');
		expect(lessWorker.type).toBe('css');
	});

	it('should return htmlWorker for html, handlebars, and razor labels', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		const htmlWorker = getWorker('', 'html');
		const handlebarsWorker = getWorker('', 'handlebars');
		const razorWorker = getWorker('', 'razor');

		expect(htmlWorker.type).toBe('html');
		expect(handlebarsWorker.type).toBe('html');
		expect(razorWorker.type).toBe('html');
	});

	it('should return tsWorker for typescript and javascript labels', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		const typescriptWorker = getWorker('', 'typescript');
		const javascriptWorker = getWorker('', 'javascript');

		expect(typescriptWorker.type).toBe('typescript');
		expect(javascriptWorker.type).toBe('typescript');
	});

	it('should return editorWorker for unknown labels', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		const unknownWorker = getWorker('', 'unknown');
		const emptyWorker = getWorker('', '');
		const undefinedWorker = getWorker('', undefined);

		expect(unknownWorker.type).toBe('editor');
		expect(emptyWorker.type).toBe('editor');
		expect(undefinedWorker.type).toBe('editor');
	});

	it('should call setEagerModelSync on typescript defaults', async () => {
		const { languages } = await import('monaco-editor');

		await import('../src/userWorker.js');

		expect(languages.typescript.typescriptDefaults.setEagerModelSync).toHaveBeenCalledWith(true);
	});

	it('should handle getWorker with any module id parameter', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		// Test that first parameter (moduleId) doesn't affect behavior
		const worker1 = getWorker('module1', 'json');
		const worker2 = getWorker('module2', 'json');
		const worker3 = getWorker(null, 'json');

		expect(worker1.type).toBe('json');
		expect(worker2.type).toBe('json');
		expect(worker3.type).toBe('json');
	});

	it('should maintain case sensitivity for worker labels', async () => {
		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		// Case-sensitive tests
		const uppercaseJson = getWorker('', 'JSON');
		const uppercaseCss = getWorker('', 'CSS');
		const uppercaseHtml = getWorker('', 'HTML');
		const uppercaseTypescript = getWorker('', 'TYPESCRIPT');

		// Should all fall back to editor worker since labels are case-sensitive
		expect(uppercaseJson.type).toBe('editor');
		expect(uppercaseCss.type).toBe('editor');
		expect(uppercaseHtml.type).toBe('editor');
		expect(uppercaseTypescript.type).toBe('editor');
	});

	it('should instantiate workers correctly when called', async () => {
		const [
			{ default: EditorWorker },
			{ default: JsonWorker },
			{ default: CssWorker },
			{ default: HtmlWorker },
			{ default: TsWorker }
		] = await Promise.all([
			import('monaco-editor/esm/vs/editor/editor.worker?worker'),
			import('monaco-editor/esm/vs/language/json/json.worker?worker'),
			import('monaco-editor/esm/vs/language/css/css.worker?worker'),
			import('monaco-editor/esm/vs/language/html/html.worker?worker'),
			import('monaco-editor/esm/vs/language/typescript/ts.worker?worker')
		]);

		await import('../src/userWorker.js');

		const getWorker = globalThis.self.MonacoEnvironment.getWorker;

		// Trigger worker creation
		getWorker('', 'json');
		getWorker('', 'css');
		getWorker('', 'html');
		getWorker('', 'typescript');
		getWorker('', 'unknown');

		expect(JsonWorker).toHaveBeenCalledTimes(1);
		expect(CssWorker).toHaveBeenCalledTimes(1);
		expect(HtmlWorker).toHaveBeenCalledTimes(1);
		expect(TsWorker).toHaveBeenCalledTimes(1);
		expect(EditorWorker).toHaveBeenCalledTimes(1);
	});
});
