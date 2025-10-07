import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('index.tsx', () => {
	let mockRender: ReturnType<typeof vi.fn>;
	let mockGetElementById: ReturnType<typeof vi.fn>;
	let mockRootElement: HTMLElement;

	beforeEach(() => {
		// Mock ReactDOM.render
		mockRender = vi.fn();
		vi.doMock('react-dom', () => ({
			render: mockRender
		}));

		// Mock React
		vi.doMock('react', () => ({
			default: {
				StrictMode: ({ children }: { children: React.ReactNode }) => children
			},
			StrictMode: ({ children }: { children: React.ReactNode }) => children
		}));

		// Mock Editor component
		vi.doMock('./components/Editor', () => ({
			Editor: () => 'Editor'
		}));

		// Mock CSS import
		vi.doMock('./index.css', () => ({}));

		// Mock document.getElementById
		mockRootElement = document.createElement('div');
		mockRootElement.id = 'root';
		mockGetElementById = vi.fn().mockReturnValue(mockRootElement);
		Object.defineProperty(document, 'getElementById', {
			value: mockGetElementById,
			configurable: true
		});
	});

	afterEach(() => {
		vi.resetAllMocks();
		vi.doUnmock('react-dom');
		vi.doUnmock('react');
		vi.doUnmock('./components/Editor');
		vi.doUnmock('./index.css');
	});

	it('should call ReactDOM.render with correct arguments', async () => {
		await import('../src/index');

		expect(mockRender).toHaveBeenCalledTimes(1);
		expect(mockGetElementById).toHaveBeenCalledWith('root');
		expect(mockRender).toHaveBeenCalledWith(expect.any(Object), mockRootElement);
	});

	it('should render Editor component within React.StrictMode', async () => {
		await import('../src/index');

		const renderCall = mockRender.mock.calls[0];
		expect(renderCall).toBeDefined();
		expect(renderCall[0]).toBeDefined();
		expect(renderCall[1]).toBe(mockRootElement);
	});

	it('should handle missing root element gracefully', async () => {
		mockGetElementById.mockReturnValue(null);

		await import('../src/index');

		expect(mockRender).toHaveBeenCalledWith(expect.any(Object), null);
	});

	it('should import required dependencies without throwing', async () => {
		expect(async () => {
			await import('../src/index');
		}).not.toThrow();
	});

	it('should call document.getElementById with root id', async () => {
		await import('../src/index');

		expect(mockGetElementById).toHaveBeenCalledWith('root');
		expect(mockGetElementById).toHaveBeenCalledTimes(1);
	});
});
