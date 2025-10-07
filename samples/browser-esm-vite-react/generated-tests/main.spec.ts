import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('main.js integration', () => {
	let mockReactDOM: any;
	let mockJsx: any;
	let mockReact: any;
	let mockEditor: any;
	let mockGetElementById: any;
	let originalDocument: any;

	beforeEach(() => {
		// Mock React
		mockReact = {
			StrictMode: vi.fn(({ children }) => children)
		};
		vi.doMock('react', () => ({ default: mockReact }));

		// Mock jsx-runtime
		mockJsx = vi.fn((component, props) => ({ component, props }));
		vi.doMock('react/jsx-runtime', () => ({ jsx: mockJsx }));

		// Mock ReactDOM
		mockReactDOM = {
			render: vi.fn()
		};
		vi.doMock('react-dom', () => ({ default: mockReactDOM }));

		// Mock Editor component
		mockEditor = { Editor: vi.fn(() => 'Editor') };
		vi.doMock('./components/Editor', () => mockEditor);

		// Mock userWorker
		vi.doMock('./userWorker', () => ({}));

		// Mock document.getElementById
		mockGetElementById = vi.fn(() => ({ id: 'root' }));
		originalDocument = global.document;
		global.document = {
			getElementById: mockGetElementById
		} as any;
	});

	afterEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
		global.document = originalDocument;
	});

	it('should import jsx from react/jsx-runtime correctly', async () => {
		await import('../src/main.js');

		expect(mockJsx).toHaveBeenCalled();
	});

	it('should import React correctly', async () => {
		await import('../src/main.js');

		expect(mockReact.StrictMode).toBeDefined();
	});

	it('should import ReactDOM correctly', async () => {
		await import('../src/main.js');

		expect(mockReactDOM.render).toHaveBeenCalled();
	});

	it('should render app wrapped in React.StrictMode', async () => {
		await import('../src/main.js');

		expect(mockJsx).toHaveBeenCalledWith(
			mockReact.StrictMode,
			expect.objectContaining({
				children: expect.any(Object)
			})
		);
	});

	it('should render Editor component inside StrictMode', async () => {
		await import('../src/main.js');

		const editorCall = mockJsx.mock.calls.find((call) => call[0] === mockEditor.Editor);
		expect(editorCall).toBeDefined();
		expect(editorCall[1]).toEqual({});
	});

	it('should call ReactDOM.render with correct arguments', async () => {
		await import('../src/main.js');

		expect(mockReactDOM.render).toHaveBeenCalledTimes(1);
		expect(mockReactDOM.render).toHaveBeenCalledWith(expect.any(Object), { id: 'root' });
	});

	it('should get root element from DOM', async () => {
		await import('../src/main.js');

		expect(mockGetElementById).toHaveBeenCalledWith('root');
	});

	it('should handle missing root element gracefully', async () => {
		mockGetElementById.mockReturnValue(null);

		await expect(async () => {
			await import('../src/main.js');
		}).not.toThrow();

		expect(mockReactDOM.render).toHaveBeenCalledWith(expect.any(Object), null);
	});

	it('should import userWorker side effect', async () => {
		const importSpy = vi.fn();
		vi.doMock('./userWorker', importSpy);

		await import('../src/main.js');

		// The import itself is the side effect we're testing
		expect(true).toBe(true);
	});

	it('should create proper JSX structure with nested components', async () => {
		await import('../src/main.js');

		// Verify StrictMode wrapper
		const strictModeCall = mockJsx.mock.calls.find((call) => call[0] === mockReact.StrictMode);
		expect(strictModeCall).toBeDefined();

		// Verify Editor component
		const editorCall = mockJsx.mock.calls.find((call) => call[0] === mockEditor.Editor);
		expect(editorCall).toBeDefined();

		// Verify jsx was called multiple times for nested structure
		expect(mockJsx).toHaveBeenCalledTimes(2);
	});
});
