import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock monaco-editor and its workers
vi.mock('monaco-editor', () => ({
	languages: {
		typescript: {
			typescriptDefaults: {
				setEagerModelSync: vi.fn()
			}
		}
	}
}));

// Mock worker imports
vi.mock('monaco-editor/esm/vs/editor/editor.worker?worker', () => ({
	default: vi.fn().mockImplementation(() => ({
		type: 'editor-worker'
	}))
}));

vi.mock('monaco-editor/esm/vs/language/json/json.worker?worker', () => ({
	default: vi.fn().mockImplementation(() => ({
		type: 'json-worker'
	}))
}));

vi.mock('monaco-editor/esm/vs/language/css/css.worker?worker', () => ({
	default: vi.fn().mockImplementation(() => ({
		type: 'css-worker'
	}))
}));

vi.mock('monaco-editor/esm/vs/language/html/html.worker?worker', () => ({
	default: vi.fn().mockImplementation(() => ({
		type: 'html-worker'
	}))
}));

vi.mock('monaco-editor/esm/vs/language/typescript/ts.worker?worker', () => ({
	default: vi.fn().mockImplementation(() => ({
		type: 'ts-worker'
	}))
}));

describe('userWorker', () => {
	let originalSelf: any;

	beforeEach(() => {
		originalSelf = globalThis.self;
		globalThis.self = {} as any;
		vi.clearAllMocks();
	});

	afterEach(() => {
		globalThis.self = originalSelf;
	});

	it('should import monaco-editor successfully', async () => {
		const monaco = await import('monaco-editor');
		expect(monaco).toBeDefined();
		expect(monaco.languages).toBeDefined();
		expect(monaco.languages.typescript).toBeDefined();
	});

	it('should set up MonacoEnvironment on self', async () => {
		await import('../src/userWorker.js');

		expect(globalThis.self.MonacoEnvironment).toBeDefined();
		expect(typeof globalThis.self.MonacoEnvironment.getWorker).toBe('function');
	});

	it('should return json worker for json label', async () => {
		await import('../src/userWorker.js');

		const worker = globalThis.self.MonacoEnvironment.getWorker('', 'json');
		expect(worker).toBeDefined();
		expect(worker.type).toBe('json-worker');
	});

	it('should return css worker for css-related labels', async () => {
		await import('../src/userWorker.js');

		const cssWorker = globalThis.self.MonacoEnvironment.getWorker('', 'css');
		const scssWorker = globalThis.self.MonacoEnvironment.getWorker('', 'scss');
		const lessWorker = globalThis.self.MonacoEnvironment.getWorker('', 'less');

		expect(cssWorker.type).toBe('css-worker');
		expect(scssWorker.type).toBe('css-worker');
		expect(lessWorker.type).toBe('css-worker');
	});

	it('should return html worker for html-related labels', async () => {
		await import('../src/userWorker.js');

		const htmlWorker = globalThis.self.MonacoEnvironment.getWorker('', 'html');
		const handlebarsWorker = globalThis.self.MonacoEnvironment.getWorker('', 'handlebars');
		const razorWorker = globalThis.self.MonacoEnvironment.getWorker('', 'razor');

		expect(htmlWorker.type).toBe('html-worker');
		expect(handlebarsWorker.type).toBe('html-worker');
		expect(razorWorker.type).toBe('html-worker');
	});

	it('should return typescript worker for typescript and javascript labels', async () => {
		await import('../src/userWorker.js');

		const tsWorker = globalThis.self.MonacoEnvironment.getWorker('', 'typescript');
		const jsWorker = globalThis.self.MonacoEnvironment.getWorker('', 'javascript');

		expect(tsWorker.type).toBe('ts-worker');
		expect(jsWorker.type).toBe('ts-worker');
	});

	it('should return editor worker for unknown labels', async () => {
		await import('../src/userWorker.js');

		const unknownWorker = globalThis.self.MonacoEnvironment.getWorker('', 'unknown');
		const defaultWorker = globalThis.self.MonacoEnvironment.getWorker('', '');

		expect(unknownWorker.type).toBe('editor-worker');
		expect(defaultWorker.type).toBe('editor-worker');
	});

	it('should call setEagerModelSync on typescript defaults', async () => {
		const monaco = await import('monaco-editor');
		await import('../src/userWorker.js');

		expect(monaco.languages.typescript.typescriptDefaults.setEagerModelSync).toHaveBeenCalledWith(
			true
		);
		expect(monaco.languages.typescript.typescriptDefaults.setEagerModelSync).toHaveBeenCalledTimes(
			1
		);
	});

	it('should handle worker instantiation with first parameter ignored', async () => {
		await import('../src/userWorker.js');

		const worker1 = globalThis.self.MonacoEnvironment.getWorker(null, 'json');
		const worker2 = globalThis.self.MonacoEnvironment.getWorker(undefined, 'json');
		const worker3 = globalThis.self.MonacoEnvironment.getWorker('ignored-param', 'json');

		expect(worker1.type).toBe('json-worker');
		expect(worker2.type).toBe('json-worker');
		expect(worker3.type).toBe('json-worker');
	});

	it('should handle case-sensitive label matching', async () => {
		await import('../src/userWorker.js');

		const upperCaseJson = globalThis.self.MonacoEnvironment.getWorker('', 'JSON');
		const upperCaseTs = globalThis.self.MonacoEnvironment.getWorker('', 'TYPESCRIPT');

		// Should fallback to editor worker for case mismatches
		expect(upperCaseJson.type).toBe('editor-worker');
		expect(upperCaseTs.type).toBe('editor-worker');
	});
});
