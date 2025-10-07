import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { Editor } from '../components/Editor.js';

// Mock monaco editor
vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
	editor: {
		create: vi.fn(() => ({
			dispose: vi.fn(),
			getValue: vi.fn(() => 'function x() {\n\tconsole.log("Hello world!");\n}'),
			setValue: vi.fn(),
			getModel: vi.fn(() => ({
				getLanguageId: vi.fn(() => 'typescript')
			}))
		}))
	}
}));

// Mock CSS modules
vi.mock('../components/Editor.module.css', () => ({
	default: {
		Editor: 'editor-class'
	}
}));

describe('Editor Component', () => {
	let mockCreate: any;
	let mockDispose: any;

	beforeEach(() => {
		mockCreate = vi.mocked(monaco.editor.create);
		mockDispose = vi.fn();
		mockCreate.mockReturnValue({
			dispose: mockDispose,
			getValue: vi.fn(() => 'function x() {\n\tconsole.log("Hello world!");\n}'),
			setValue: vi.fn(),
			getModel: vi.fn(() => ({
				getLanguageId: vi.fn(() => 'typescript')
			}))
		});
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it('imports monaco editor API correctly', () => {
		expect(monaco.editor).toBeDefined();
		expect(monaco.editor.create).toBeDefined();
	});

	it('renders without crashing', () => {
		const { container } = render(<Editor />);
		expect(container.firstChild).toBeTruthy();
	});

	it('creates monaco editor with typescript language configuration', () => {
		render(<Editor />);

		expect(mockCreate).toHaveBeenCalledWith(
			expect.any(Object),
			expect.objectContaining({
				language: 'typescript',
				value: 'function x() {\n\tconsole.log("Hello world!");\n}'
			})
		);
	});

	it('creates editor with correct initial value', () => {
		render(<Editor />);

		expect(mockCreate).toHaveBeenCalledWith(
			expect.any(Object),
			expect.objectContaining({
				value: ['function x() {', '\tconsole.log("Hello world!");', '}'].join('\n')
			})
		);
	});

	it('disposes editor on unmount', () => {
		const { unmount } = render(<Editor />);

		unmount();

		expect(mockDispose).toHaveBeenCalled();
	});

	it('handles editor disposal gracefully when editor is null', () => {
		mockCreate.mockReturnValue(null);

		const { unmount } = render(<Editor />);

		expect(() => unmount()).not.toThrow();
	});

	it('does not create multiple editors when already exists', () => {
		const { rerender } = render(<Editor />);

		rerender(<Editor />);

		expect(mockCreate).toHaveBeenCalledTimes(1);
	});

	it('handles monaco editor create returning null', () => {
		mockCreate.mockReturnValue(null);

		expect(() => render(<Editor />)).not.toThrow();
	});

	it('applies correct CSS class to container', () => {
		const { container } = render(<Editor />);

		expect(container.firstChild).toHaveClass('editor-class');
	});

	it('handles typescript language setting correctly', () => {
		render(<Editor />);

		const createCall = mockCreate.mock.calls[0];
		expect(createCall[1]).toEqual(
			expect.objectContaining({
				language: 'typescript'
			})
		);
	});
});
