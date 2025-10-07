import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { Editor } from '../src/components/Editor.js';

// Mock Monaco Editor
const mockEditor = {
	create: vi.fn(),
	dispose: vi.fn()
};

const mockMonacoEditorInstance = {
	dispose: vi.fn()
};

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
	editor: mockEditor
}));

// Mock CSS modules
vi.mock('../src/components/Editor.module.css', () => ({
	default: { Editor: 'mocked-editor-class' }
}));

describe('Editor Component', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockEditor.create.mockReturnValue(mockMonacoEditorInstance);
	});

	afterEach(() => {
		cleanup();
	});

	it('should render with correct className from CSS module', () => {
		const { container } = render(<Editor />);
		const editorDiv = container.firstChild;

		expect(editorDiv).toBeInstanceOf(HTMLDivElement);
		expect(editorDiv.className).toBe('mocked-editor-class');
	});

	it('should create Monaco editor with TypeScript language configuration', async () => {
		render(<Editor />);

		// Wait for useEffect to run
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(mockEditor.create).toHaveBeenCalledWith(
			expect.any(HTMLDivElement),
			expect.objectContaining({
				language: 'typescript',
				value: expect.stringContaining('function x() {')
			})
		);
	});

	it('should create Monaco editor with expected default code value', async () => {
		render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		const expectedValue = ['function x() {', '\tconsole.log("Hello world!");', '}'].join('\n');

		expect(mockEditor.create).toHaveBeenCalledWith(
			expect.any(HTMLDivElement),
			expect.objectContaining({
				value: expectedValue
			})
		);
	});

	it('should not create multiple Monaco editor instances', async () => {
		const { rerender } = render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		// Re-render the component
		rerender(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		// Should only call create once
		expect(mockEditor.create).toHaveBeenCalledTimes(1);
	});

	it('should dispose editor on unmount', async () => {
		const { unmount } = render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(mockEditor.create).toHaveBeenCalled();

		unmount();

		expect(mockMonacoEditorInstance.dispose).toHaveBeenCalled();
	});

	it('should handle null ref element gracefully', () => {
		// Mock useRef to return null current
		const originalUseRef = vi.fn();
		vi.doMock('react', async () => {
			const actual = await vi.importActual('react');
			return {
				...actual,
				useRef: () => ({ current: null })
			};
		});

		render(<Editor />);

		// Should not throw or create editor when ref is null
		expect(mockEditor.create).not.toHaveBeenCalled();
	});

	it('should handle editor disposal when editor is null', async () => {
		mockEditor.create.mockReturnValue(null);

		const { unmount } = render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		// Should not throw when trying to dispose null editor
		expect(() => unmount()).not.toThrow();
	});

	it('should use React JSX runtime correctly', () => {
		const { container } = render(<Editor />);

		// Verify the component renders a div element (JSX runtime working)
		expect(container.firstChild.tagName).toBe('DIV');
	});

	it('should handle Monaco editor creation errors', async () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		mockEditor.create.mockImplementation(() => {
			throw new Error('Monaco creation failed');
		});

		expect(() => render(<Editor />)).not.toThrow();

		consoleError.mockRestore();
	});

	it('should maintain editor state consistency with React useState', async () => {
		const { rerender } = render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(mockEditor.create).toHaveBeenCalledTimes(1);

		// Multiple re-renders should not create new editors
		rerender(<Editor />);
		rerender(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(mockEditor.create).toHaveBeenCalledTimes(1);
	});

	it('should properly handle useEffect dependencies', async () => {
		const { rerender } = render(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		const initialCallCount = mockEditor.create.mock.calls.length;

		// Re-render should not trigger new editor creation due to dependency array
		rerender(<Editor />);

		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(mockEditor.create).toHaveBeenCalledTimes(initialCallCount);
	});
});
