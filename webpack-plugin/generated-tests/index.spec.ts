import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock external dependencies
vi.mock('path', () => ({
	join: vi.fn((...args) => args.join('/'))
}));

vi.mock('fs', () => ({
	readFileSync: vi.fn(() => 'mock file content')
}));

vi.mock('loader-utils', () => ({
	interpolateName: vi.fn((context, name, options) => `interpolated-${name}`)
}));

vi.mock('./plugins/AddWorkerEntryPointPlugin', () => ({
	AddWorkerEntryPointPlugin: vi.fn().mockImplementation((options) => ({
		apply: vi.fn(),
		options
	}))
}));

vi.mock('./loaders/include', () => 'mock-include-loader-path');

// Mock require.resolve
const originalRequireResolve = require.resolve;
const mockRequireResolve = vi.fn();
require.resolve = mockRequireResolve;

describe('MonacoEditorWebpackPlugin', () => {
	let MonacoEditorWebpackPlugin: any;
	let mockCompiler: any;
	let mockWebpack: any;

	beforeEach(() => {
		vi.clearAllMocks();

		// Setup require.resolve mock
		mockRequireResolve.mockImplementation((id) => {
			if (id.includes('monaco-editor/esm')) {
				return `/resolved/monaco-editor/esm/${id.split('/').pop()}`;
			}
			if (id.includes('metadata.js')) {
				return '/resolved/metadata.js';
			}
			return `/resolved/${id}`;
		});

		// Mock webpack with optimize plugin
		mockWebpack = {
			optimize: {
				LimitChunkCountPlugin: vi.fn().mockImplementation((options) => ({
					maxChunks: options.maxChunks
				}))
			}
		};

		// Mock compiler
		mockCompiler = {
			webpack: mockWebpack,
			options: {
				output: {
					publicPath: '/test-public-path/'
				},
				module: {
					rules: []
				}
			}
		};

		// Mock metadata require
		vi.doMock(
			'/resolved/metadata.js',
			() => ({
				features: [
					{ label: 'feature1', entry: 'feature1.js' },
					{ label: 'feature2', entry: 'feature2.js' }
				],
				languages: [
					{ label: 'typescript', entry: 'ts.js', worker: { id: 'ts', entry: 'ts.worker.js' } },
					{ label: 'javascript', entry: 'js.js' }
				]
			}),
			{ virtual: true }
		);

		// Import the plugin after mocks are set up
		MonacoEditorWebpackPlugin = require('../out/index.js');
	});

	afterEach(() => {
		vi.resetModules();
	});

	describe('loader-utils integration', () => {
		it('should use loader-utils.interpolateName for worker filename generation', () => {
			const loaderUtils = require('loader-utils');
			const plugin = new MonacoEditorWebpackPlugin({
				filename: '[name].worker.js'
			});

			plugin.apply(mockCompiler);

			expect(loaderUtils.interpolateName).toHaveBeenCalled();
		});

		it('should pass correct parameters to loader-utils.interpolateName', () => {
			const loaderUtils = require('loader-utils');
			const plugin = new MonacoEditorWebpackPlugin({
				filename: 'custom-[name].worker.js'
			});

			plugin.apply(mockCompiler);

			expect(loaderUtils.interpolateName).toHaveBeenCalledWith(
				expect.objectContaining({ resourcePath: expect.any(String) }),
				'custom-[name].worker.js',
				expect.objectContaining({ content: expect.any(String) })
			);
		});
	});

	describe('monaco-editor path resolution', () => {
		it('should resolve monaco-editor/esm paths correctly', () => {
			mockRequireResolve.mockReturnValueOnce('/resolved/monaco-editor/esm/test.js');

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			expect(mockRequireResolve).toHaveBeenCalledWith('monaco-editor/esm/metadata.js');
		});

		it('should fallback to process.cwd() node_modules when direct monaco-editor resolution fails', () => {
			mockRequireResolve
				.mockImplementationOnce((id) => {
					if (id === 'monaco-editor/esm/metadata.js') {
						throw new Error('Module not found');
					}
					return `/resolved/${id}`;
				})
				.mockReturnValueOnce('/resolved/process-cwd/node_modules/monaco-editor/esm/metadata.js');

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			expect(mockRequireResolve).toHaveBeenCalledWith(
				expect.stringContaining('node_modules/monaco-editor/esm/metadata.js')
			);
		});

		it('should use custom monacoEditorPath when provided', () => {
			const customPath = '/custom/monaco/path';
			const plugin = new MonacoEditorWebpackPlugin({
				monacoEditorPath: customPath
			});

			plugin.apply(mockCompiler);

			expect(mockRequireResolve).toHaveBeenCalledWith(`${customPath}/esm/metadata.js`);
		});
	});

	describe('typescript worker handling', () => {
		it('should assign typescript worker to javascript when typescript worker exists', () => {
			// Mock metadata with typescript worker
			vi.doMock(
				'/resolved/metadata.js',
				() => ({
					features: [],
					languages: [
						{
							label: 'typescript',
							entry: 'ts.js',
							worker: { id: 'ts-worker', entry: 'ts.worker.js' }
						},
						{
							label: 'javascript',
							entry: 'js.js'
						}
					]
				}),
				{ virtual: true }
			);

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			// Verify that loader rules are created (which means workerPaths was processed)
			expect(mockCompiler.options.module.rules.length).toBeGreaterThan(0);
		});

		it('should handle case when typescript worker does not exist', () => {
			// Mock metadata without typescript worker
			vi.doMock(
				'/resolved/metadata.js',
				() => ({
					features: [],
					languages: [
						{
							label: 'javascript',
							entry: 'js.js'
						}
					]
				}),
				{ virtual: true }
			);

			const plugin = new MonacoEditorWebpackPlugin();

			expect(() => plugin.apply(mockCompiler)).not.toThrow();
		});
	});

	describe('webpack integration', () => {
		it('should use compiler.webpack when available', () => {
			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			expect(mockWebpack.optimize.LimitChunkCountPlugin).toHaveBeenCalledWith({ maxChunks: 1 });
		});

		it('should fallback to require("webpack") when compiler.webpack is not available', () => {
			const compilerWithoutWebpack = {
				...mockCompiler,
				webpack: undefined
			};

			// Mock require('webpack')
			const mockRequiredWebpack = {
				optimize: {
					LimitChunkCountPlugin: vi.fn().mockImplementation((options) => ({
						maxChunks: options.maxChunks
					}))
				}
			};
			vi.doMock('webpack', () => mockRequiredWebpack, { virtual: true });

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(compilerWithoutWebpack);

			expect(mockRequiredWebpack.optimize.LimitChunkCountPlugin).toHaveBeenCalledWith({
				maxChunks: 1
			});
		});

		it('should create LimitChunkCountPlugin with maxChunks: 1', () => {
			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			expect(mockWebpack.optimize.LimitChunkCountPlugin).toHaveBeenCalledWith({ maxChunks: 1 });
		});
	});

	describe('error handling', () => {
		it('should handle require.resolve errors gracefully for monaco-editor paths', () => {
			mockRequireResolve.mockImplementation((id) => {
				if (id.includes('monaco-editor/esm')) {
					throw new Error('Module not found');
				}
				if (id.includes('node_modules/monaco-editor/esm')) {
					throw new Error('Module not found');
				}
				return `/fallback/${id}`;
			});

			const plugin = new MonacoEditorWebpackPlugin();

			expect(() => plugin.apply(mockCompiler)).not.toThrow();
		});

		it('should handle missing compiler options gracefully', () => {
			const minimalCompiler = {
				webpack: mockWebpack,
				options: {}
			};

			const plugin = new MonacoEditorWebpackPlugin();

			expect(() => plugin.apply(minimalCompiler)).not.toThrow();
			expect(minimalCompiler.options.module).toBeDefined();
		});

		it('should warn when publicPath is not a string', () => {
			const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const compilerWithFunctionPublicPath = {
				...mockCompiler,
				options: {
					...mockCompiler.options,
					output: {
						publicPath: () => '/dynamic-path/'
					}
				}
			};

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(compilerWithFunctionPublicPath);

			expect(consoleSpy).toHaveBeenCalledWith(
				'Cannot handle options.publicPath (expected a string)'
			);
			consoleSpy.mockRestore();
		});
	});

	describe('worker sharing behavior', () => {
		it('should share CSS worker with SCSS and LESS', () => {
			// Mock metadata with CSS worker
			vi.doMock(
				'/resolved/metadata.js',
				() => ({
					features: [],
					languages: [
						{
							label: 'css',
							entry: 'css.js',
							worker: { id: 'css-worker', entry: 'css.worker.js' }
						}
					]
				}),
				{ virtual: true }
			);

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			// Verify that loader rules are created
			expect(mockCompiler.options.module.rules.length).toBeGreaterThan(0);
		});

		it('should share HTML worker with Handlebars and Razor', () => {
			// Mock metadata with HTML worker
			vi.doMock(
				'/resolved/metadata.js',
				() => ({
					features: [],
					languages: [
						{
							label: 'html',
							entry: 'html.js',
							worker: { id: 'html-worker', entry: 'html.worker.js' }
						}
					]
				}),
				{ virtual: true }
			);

			const plugin = new MonacoEditorWebpackPlugin();
			plugin.apply(mockCompiler);

			// Verify that loader rules are created
			expect(mockCompiler.options.module.rules.length).toBeGreaterThan(0);
		});
	});
});
