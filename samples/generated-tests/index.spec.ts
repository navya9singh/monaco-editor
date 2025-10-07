import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Monaco Editor Integration', () => {
	let mockMonaco: any;
	let mockDocument: any;
	let mockContainer: HTMLElement;
	let originalSelf: any;
	let originalDocument: any;

	beforeEach(() => {
		// Mock DOM environment
		mockContainer = {
			id: 'container',
			appendChild: vi.fn(),
			removeChild: vi.fn()
		} as any;

		mockDocument = {
			getElementById: vi.fn().mockReturnValue(mockContainer)
		};

		// Mock monaco editor
		mockMonaco = {
			editor: {
				create: vi.fn().mockReturnValue({
					dispose: vi.fn(),
					getValue: vi.fn(),
					setValue: vi.fn()
				})
			}
		};

		// Store original globals
		originalSelf = globalThis.self;
		originalDocument = globalThis.document;

		// Setup global mocks
		globalThis.self = {} as any;
		globalThis.document = mockDocument;

		// Mock the monaco-editor import
		vi.doMock('monaco-editor/esm/vs/editor/editor.main.js', () => mockMonaco);
	});

	afterEach(() => {
		// Restore original globals
		globalThis.self = originalSelf;
		globalThis.document = originalDocument;
		vi.resetAllMocks();
		vi.doUnmock('monaco-editor/esm/vs/editor/editor.main.js');
	});

	it('should configure MonacoEnvironment with correct worker URLs', async () => {
		// Import the module to execute its side effects
		await import('../browser-esm-esbuild/index.js');

		expect(globalThis.self.MonacoEnvironment).toBeDefined();
		expect(typeof globalThis.self.MonacoEnvironment.getWorkerUrl).toBe('function');
	});

	it('should return correct worker URL for typescript language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'typescript');

		expect(result).toBe('./vs/language/typescript/ts.worker.js');
	});

	it('should return correct worker URL for javascript language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'javascript');

		expect(result).toBe('./vs/language/typescript/ts.worker.js');
	});

	it('should return correct worker URL for json language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'json');

		expect(result).toBe('./vs/language/json/json.worker.js');
	});

	it('should return correct worker URL for css language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'css');

		expect(result).toBe('./vs/language/css/css.worker.js');
	});

	it('should return correct worker URL for scss language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'scss');

		expect(result).toBe('./vs/language/css/css.worker.js');
	});

	it('should return correct worker URL for less language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'less');

		expect(result).toBe('./vs/language/css/css.worker.js');
	});

	it('should return correct worker URL for html language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'html');

		expect(result).toBe('./vs/language/html/html.worker.js');
	});

	it('should return correct worker URL for handlebars language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'handlebars');

		expect(result).toBe('./vs/language/html/html.worker.js');
	});

	it('should return correct worker URL for razor language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'razor');

		expect(result).toBe('./vs/language/html/html.worker.js');
	});

	it('should return default worker URL for unknown language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', 'unknown-language');

		expect(result).toBe('./vs/editor/editor.worker.js');
	});

	it('should handle empty string language', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', '');

		expect(result).toBe('./vs/editor/editor.worker.js');
	});

	it('should handle null language parameter', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', null);

		expect(result).toBe('./vs/editor/editor.worker.js');
	});

	it('should handle undefined language parameter', async () => {
		await import('../browser-esm-esbuild/index.js');

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;
		const result = getWorkerUrl('moduleId', undefined);

		expect(result).toBe('./vs/editor/editor.worker.js');
	});

	it('should create monaco editor with correct configuration', async () => {
		await import('../browser-esm-esbuild/index.js');

		expect(mockDocument.getElementById).toHaveBeenCalledWith('container');
		expect(mockMonaco.editor.create).toHaveBeenCalledWith(mockContainer, {
			value: 'function x() {\n\tconsole.log("Hello world!");\n}',
			language: 'javascript'
		});
	});

	it('should handle case when container element is not found', async () => {
		mockDocument.getElementById.mockReturnValue(null);

		await import('../browser-esm-esbuild/index.js');

		expect(mockMonaco.editor.create).toHaveBeenCalledWith(null, {
			value: 'function x() {\n\tconsole.log("Hello world!");\n}',
			language: 'javascript'
		});
	});

	it('should verify monaco editor import path compatibility', async () => {
		// This test ensures the import path works with updated monaco-editor package
		await expect(import('../browser-esm-esbuild/index.js')).resolves.toBeDefined();
	});
});
