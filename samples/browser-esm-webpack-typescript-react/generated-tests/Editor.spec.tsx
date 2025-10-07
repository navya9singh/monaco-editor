import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { Editor } from '../src/components/Editor';

// Mock monaco-editor
const mockDispose = vi.fn();
const mockCreate = vi.fn(() => ({
	dispose: mockDispose
}));

vi.mock('monaco-editor', () => ({
	editor: {
		create: mockCreate
	}
}));

// Mock global self
const originalSelf = globalThis.self;

describe('Editor Component', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// Set up self mock
		globalThis.self = {} as any;
	});

	afterEach(() => {
		cleanup();
		globalThis.self = originalSelf;
	});

	it('should render React component with correct structure', () => {
		const { container } = render(<Editor />);

		const editorDiv = container.querySelector('.Editor');
		expect(editorDiv).toBeTruthy();
		expect(editorDiv?.tagName).toBe('DIV');
	});

	it('should use React.FC type correctly', () => {
		// Test that the component can be rendered as a React functional component
		expect(() => render(<Editor />)).not.toThrow();
	});

	it('should handle useRef hook properly', () => {
		const { container } = render(<Editor />);

		// Verify the ref is applied to the div element
		const editorDiv = container.querySelector('.Editor');
		expect(editorDiv).toBeTruthy();
	});

	it('should execute useEffect hook and create monaco editor', () => {
		render(<Editor />);

		// Verify monaco editor was created
		expect(mockCreate).toHaveBeenCalledTimes(1);
		expect(mockCreate).toHaveBeenCalledWith(expect.any(HTMLDivElement), {
			value: 'function x() {\n\tconsole.log("Hello world!");\n}',
			language: 'typescript'
		});
	});

	it('should dispose monaco editor on cleanup', () => {
		const { unmount } = render(<Editor />);

		// Trigger cleanup
		unmount();

		expect(mockDispose).toHaveBeenCalledTimes(1);
	});

	it('should set up MonacoEnvironment correctly', () => {
		render(<Editor />);

		expect(globalThis.self.MonacoEnvironment).toBeDefined();
		expect(typeof globalThis.self.MonacoEnvironment.getWorkerUrl).toBe('function');
	});

	it('should return correct worker URLs for different file types', () => {
		render(<Editor />);

		const getWorkerUrl = globalThis.self.MonacoEnvironment.getWorkerUrl;

		expect(getWorkerUrl('', 'json')).toBe('./json.worker.bundle.js');
		expect(getWorkerUrl('', 'css')).toBe('./css.worker.bundle.js');
		expect(getWorkerUrl('', 'scss')).toBe('./css.worker.bundle.js');
		expect(getWorkerUrl('', 'less')).toBe('./css.worker.bundle.js');
		expect(getWorkerUrl('', 'html')).toBe('./html.worker.bundle.js');
		expect(getWorkerUrl('', 'handlebars')).toBe('./html.worker.bundle.js');
		expect(getWorkerUrl('', 'razor')).toBe('./html.worker.bundle.js');
		expect(getWorkerUrl('', 'typescript')).toBe('./ts.worker.bundle.js');
		expect(getWorkerUrl('', 'javascript')).toBe('./ts.worker.bundle.js');
		expect(getWorkerUrl('', 'unknown')).toBe('./editor.worker.bundle.js');
	});

	it('should handle null ref gracefully', () => {
		// Mock useRef to return null initially
		const originalUseRef = React.useRef;
		vi.spyOn(React, 'useRef').mockReturnValueOnce({ current: null });

		render(<Editor />);

		// Monaco editor should not be created when ref is null
		expect(mockCreate).not.toHaveBeenCalled();

		React.useRef = originalUseRef;
	});

	it('should maintain React hooks behavior with updated React version', () => {
		// Test that useRef and useEffect work correctly with updated React
		const component1 = render(<Editor />);
		const component2 = render(<Editor />);

		// Each component should create its own editor instance
		expect(mockCreate).toHaveBeenCalledTimes(2);

		component1.unmount();
		component2.unmount();

		// Each should dispose its editor
		expect(mockDispose).toHaveBeenCalledTimes(2);
	});
});
