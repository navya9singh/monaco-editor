import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock loader-utils
const mockLoaderUtils = {
	stringifyRequest: vi.fn()
};

vi.mock('loader-utils', () => mockLoaderUtils);

// Import the module after mocking
const includeLoader = require('../out/loaders/include.js');

describe('include loader pitch function', () => {
	let mockContext: any;

	beforeEach(() => {
		vi.clearAllMocks();
		mockContext = {
			query: {},
			_module: null,
			utils: null,
			context: '/test/context',
			rootContext: '/test/root'
		};
	});

	describe('loader-utils integration', () => {
		it('should use loaderUtils.stringifyRequest when this.utils is not available', () => {
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test-request"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(mockLoaderUtils.stringifyRequest).toHaveBeenCalledWith(mockContext, 'test-request');
			expect(result).toContain('"test-request"');
		});

		it('should prefer this.utils.contextify over loaderUtils when available', () => {
			mockContext.utils = {
				contextify: vi.fn().mockReturnValue('contextified-request')
			};

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(mockContext.utils.contextify).toHaveBeenCalledWith('/test/context', 'test-request');
			expect(mockLoaderUtils.stringifyRequest).not.toHaveBeenCalled();
			expect(result).toContain('"contextified-request"');
		});

		it('should use rootContext when context is not available', () => {
			mockContext.context = undefined;
			mockContext.utils = {
				contextify: vi.fn().mockReturnValue('root-contextified')
			};

			includeLoader.pitch.call(mockContext, 'test-request');

			expect(mockContext.utils.contextify).toHaveBeenCalledWith('/test/root', 'test-request');
		});
	});

	describe('webpack module handling', () => {
		it('should modify _module.userRequest when _module exists', () => {
			mockContext._module = {
				userRequest: 'original-request'
			};
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test"');

			includeLoader.pitch.call(mockContext, 'test-request');

			expect(mockContext._module.userRequest).toBe('include-loader!original-request');
		});

		it('should not modify _module.userRequest when _module is null', () => {
			mockContext._module = null;
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test"');

			expect(() => {
				includeLoader.pitch.call(mockContext, 'test-request');
			}).not.toThrow();
		});

		it('should not modify _module.userRequest when userRequest property is missing', () => {
			mockContext._module = {};
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test"');

			expect(() => {
				includeLoader.pitch.call(mockContext, 'test-request');
			}).not.toThrow();
		});
	});

	describe('query parameter handling', () => {
		it('should handle undefined query gracefully', () => {
			mockContext.query = undefined;
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(result).toContain('import * as monaco');
			expect(result).toContain('export * from');
			expect(result).toContain('export default monaco');
		});

		it('should handle globals in query', () => {
			mockContext.query = {
				globals: {
					TEST_VAR: 'test-value',
					ANOTHER_VAR: 42
				}
			};
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(result).toContain('self["TEST_VAR"] = test-value;');
			expect(result).toContain('self["ANOTHER_VAR"] = 42;');
		});

		it('should handle pre imports in query', () => {
			mockContext.query = {
				pre: ['pre1', 'pre2']
			};
			mockLoaderUtils.stringifyRequest
				.mockReturnValueOnce('"pre1"')
				.mockReturnValueOnce('"pre2"')
				.mockReturnValue('"main"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(result).toContain('import "pre1";');
			expect(result).toContain('import "pre2";');
		});

		it('should handle post imports in query', () => {
			mockContext.query = {
				post: ['post1', 'post2']
			};
			mockLoaderUtils.stringifyRequest
				.mockReturnValueOnce('"main"')
				.mockReturnValueOnce('"main"')
				.mockReturnValueOnce('"post1"')
				.mockReturnValueOnce('"post2"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(result).toContain('import "post1";');
			expect(result).toContain('import "post2";');
		});
	});

	describe('output format', () => {
		it('should generate correct monaco import/export structure', () => {
			mockLoaderUtils.stringifyRequest.mockReturnValue('"test-module"');

			const result = includeLoader.pitch.call(mockContext, 'test-request');

			expect(result).toContain('import * as monaco from "test-module";');
			expect(result).toContain('export * from "test-module";');
			expect(result).toContain('export default monaco;');
		});

		it('should handle remaining request with !! prefix correctly', () => {
			mockLoaderUtils.stringifyRequest.mockReturnValue('"processed-request"');

			includeLoader.pitch.call(mockContext, 'original-request');

			expect(mockLoaderUtils.stringifyRequest).toHaveBeenCalledWith(
				mockContext,
				'!!original-request'
			);
		});
	});
});
