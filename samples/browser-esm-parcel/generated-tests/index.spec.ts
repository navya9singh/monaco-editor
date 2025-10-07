import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock the DOM
const mockElement = {
	id: 'container'
};

const mockDocument = {
	getElementById: vi.fn().mockReturnValue(mockElement)
};

const mockMonaco = {
	editor: {
		create: vi.fn().mockReturnValue({
			dispose: vi.fn()
		})
	}
};

// Mock global objects
Object.defineProperty(global, 'document', {
	value: mockDocument,
	writable: true
});

Object.defineProperty(global, 'self', {
	value: {},
	writable: true
});

// Mock worker imports
vi.mock('url:monaco-editor/esm/vs/language/json/json.worker.js', () => ({
	default: 'mocked-json-worker-url'
}));

vi.mock('url:monaco-editor/esm/vs/language/css/css.worker.js', () => ({
	default: 'mocked-css-worker-url'
}));

vi.mock('url:monaco-editor/esm/vs/language/html/html.worker.js', () => ({
	default: 'mocked-html-worker-url'
}));

vi.mock('url:monaco-editor/esm/vs/language/typescript/ts.worker.js', () => ({
	default: 'mocked-ts-worker-url'
}));

vi.mock('url:monaco-editor/esm/vs/editor/editor.worker.js', () => ({
	default: 'mocked-editor-worker-url'
}));

vi.mock('monaco-editor/esm/vs/editor/editor.main.js', () => mockMonaco);

describe('Monaco Editor Integration', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		delete (global as any).self.MonacoEnvironment;
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('should import worker URLs correctly', async () => {
		const JSONWorker = await import('url:monaco-editor/esm/vs/language/json/json.worker.js');
		const CSSWorker = await import('url:monaco-editor/esm/vs/language/css/css.worker.js');
		const HTMLWorker = await import('url:monaco-editor/esm/vs/language/html/html.worker.js');
		const TSWorker = await import('url:monaco-editor/esm/vs/language/typescript/ts.worker.js');
		const EditorWorker = await import('url:monaco-editor/esm/vs/editor/editor.worker.js');

		expect(JSONWorker.default).toBe('mocked-json-worker-url');
		expect(CSSWorker.default).toBe('mocked-css-worker-url');
		expect(HTMLWorker.default).toBe('mocked-html-worker-url');
		expect(TSWorker.default).toBe('mocked-ts-worker-url');
		expect(EditorWorker.default).toBe('mocked-editor-worker-url');
	});

	it('should import monaco editor module correctly', async () => {
		const monaco = await import('monaco-editor/esm/vs/editor/editor.main.js');

		expect(monaco).toBeDefined();
		expect(monaco.editor).toBeDefined();
		expect(monaco.editor.create).toBeDefined();
	});

	it('should set up MonacoEnvironment.getWorkerUrl correctly', async () => {
		// Import the module to trigger side effects
		await import('../src/index.js');

		expect((global as any).self.MonacoEnvironment).toBeDefined();
		expect((global as any).self.MonacoEnvironment.getWorkerUrl).toBeInstanceOf(Function);
	});

	it('should return correct worker URL for json label', async () => {
		await import('../src/index.js');

		const workerUrl = (global as any).self.MonacoEnvironment.getWorkerUrl('', 'json');
		expect(workerUrl).toBe('mocked-json-worker-url');
	});

	it('should return correct worker URL for CSS-related labels', async () => {
		await import('../src/index.js');

		const getWorkerUrl = (global as any).self.MonacoEnvironment.getWorkerUrl;

		expect(getWorkerUrl('', 'css')).toBe('mocked-css-worker-url');
		expect(getWorkerUrl('', 'scss')).toBe('mocked-css-worker-url');
		expect(getWorkerUrl('', 'less')).toBe('mocked-css-worker-url');
	});

	it('should return correct worker URL for HTML-related labels', async () => {
		await import('../src/index.js');

		const getWorkerUrl = (global as any).self.MonacoEnvironment.getWorkerUrl;

		expect(getWorkerUrl('', 'html')).toBe('mocked-html-worker-url');
		expect(getWorkerUrl('', 'handlebars')).toBe('mocked-html-worker-url');
		expect(getWorkerUrl('', 'razor')).toBe('mocked-html-worker-url');
	});

	it('should return correct worker URL for TypeScript-related labels', async () => {
		await import('../src/index.js');

		const getWorkerUrl = (global as any).self.MonacoEnvironment.getWorkerUrl;

		expect(getWorkerUrl('', 'typescript')).toBe('mocked-ts-worker-url');
		expect(getWorkerUrl('', 'javascript')).toBe('mocked-ts-worker-url');
	});

	it('should return default editor worker URL for unrecognized labels', async () => {
		await import('../src/index.js');

		const getWorkerUrl = (global as any).self.MonacoEnvironment.getWorkerUrl;

		expect(getWorkerUrl('', 'unknown')).toBe('mocked-editor-worker-url');
		expect(getWorkerUrl('', '')).toBe('mocked-editor-worker-url');
		expect(getWorkerUrl('', null)).toBe('mocked-editor-worker-url');
	});

	it('should create monaco editor with correct parameters', async () => {
		await import('../src/index.js');

		expect(mockDocument.getElementById).toHaveBeenCalledWith('container');
		expect(mockMonaco.editor.create).toHaveBeenCalledWith(mockElement, {
			value: 'function x() {\n\tconsole.log("Hello world!");\n}',
			language: 'javascript'
		});
	});

	it('should handle missing container element gracefully', async () => {
		mockDocument.getElementById.mockReturnValueOnce(null);

		await import('../src/index.js');

		expect(mockMonaco.editor.create).toHaveBeenCalledWith(null, expect.any(Object));
	});
});
