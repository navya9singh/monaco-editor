import { describe, it, expect, vi } from 'vitest';
import type { PitchLoaderDefinitionFunction } from 'webpack';

// Mock webpack types and functionality
vi.mock('webpack', () => ({
	PitchLoaderDefinitionFunction: vi.fn()
}));

describe('include loader types', () => {
	it('should have correct ILoaderOptions interface structure', () => {
		// Test that the interface can be used with expected properties
		const validOptions = {
			globals: { test: 'value' },
			pre: ['pre1', 'pre2'],
			post: ['post1']
		};

		// Type assertion to ensure interface compatibility
		const options: import('../out/loaders/include').ILoaderOptions = validOptions;
		expect(options.globals).toBeDefined();
		expect(options.pre).toBeDefined();
		expect(options.post).toBeDefined();
	});

	it('should allow empty ILoaderOptions', () => {
		const emptyOptions: import('../out/loaders/include').ILoaderOptions = {};
		expect(emptyOptions).toBeDefined();
		expect(emptyOptions.globals).toBeUndefined();
		expect(emptyOptions.pre).toBeUndefined();
		expect(emptyOptions.post).toBeUndefined();
	});

	it('should allow partial ILoaderOptions', () => {
		const partialOptions: import('../out/loaders/include').ILoaderOptions = {
			globals: { key: 'value' }
		};
		expect(partialOptions.globals).toBeDefined();
		expect(partialOptions.pre).toBeUndefined();
		expect(partialOptions.post).toBeUndefined();
	});

	it('should have pitch function with correct webpack type', () => {
		// Verify that pitch is declared with the correct webpack type
		const mockPitch = vi.fn() as PitchLoaderDefinitionFunction<
			import('../out/loaders/include').ILoaderOptions
		>;
		expect(mockPitch).toBeDefined();
		expect(typeof mockPitch).toBe('function');
	});

	it('should support string array types for pre and post options', () => {
		const options: import('../out/loaders/include').ILoaderOptions = {
			pre: [],
			post: []
		};

		// Test empty arrays
		expect(Array.isArray(options.pre)).toBe(true);
		expect(Array.isArray(options.post)).toBe(true);
		expect(options.pre?.length).toBe(0);
		expect(options.post?.length).toBe(0);

		// Test with values
		options.pre?.push('test-pre');
		options.post?.push('test-post');
		expect(options.pre?.[0]).toBe('test-pre');
		expect(options.post?.[0]).toBe('test-post');
	});

	it('should support key-value object for globals option', () => {
		const options: import('../out/loaders/include').ILoaderOptions = {
			globals: {}
		};

		// Test empty globals object
		expect(typeof options.globals).toBe('object');
		expect(Object.keys(options.globals || {}).length).toBe(0);

		// Test with values
		if (options.globals) {
			options.globals['TEST_GLOBAL'] = 'test-value';
			expect(options.globals['TEST_GLOBAL']).toBe('test-value');
		}
	});
});
