import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('AddWorkerEntryPointPlugin', () => {
	let mockWebpack: any;
	let mockCompiler: any;
	let mockCompilation: any;
	let mockChildCompiler: any;
	let AddWorkerEntryPointPlugin: any;

	beforeEach(() => {
		// Reset modules to ensure clean state
		vi.resetModules();

		// Mock webpack with all required components
		mockWebpack = {
			version: '5.0.0',
			webworker: {
				WebWorkerTemplatePlugin: vi.fn().mockImplementation(function () {
					this.apply = vi.fn();
				})
			},
			LoaderTargetPlugin: vi.fn().mockImplementation(function (target) {
				this.target = target;
				this.apply = vi.fn();
			}),
			EntryPlugin: vi.fn().mockImplementation(function (context, entry, name) {
				this.context = context;
				this.entry = entry;
				this.name = name;
				this.apply = vi.fn();
			}),
			SingleEntryPlugin: vi.fn().mockImplementation(function (context, entry, name) {
				this.context = context;
				this.entry = entry;
				this.name = name;
				this.apply = vi.fn();
			})
		};

		mockChildCompiler = {
			runAsChild: vi.fn()
		};

		mockCompilation = {
			outputOptions: {
				publicPath: '/public/'
			},
			createChildCompiler: vi.fn().mockReturnValue(mockChildCompiler)
		};

		mockCompiler = {
			webpack: mockWebpack,
			context: '/project/root',
			plugin: vi.fn(),
			hooks: {
				make: {
					tapAsync: vi.fn()
				}
			}
		};

		// Mock require to return our mocked webpack
		vi.doMock('webpack', () => mockWebpack);

		// Import the plugin after mocking
		const module = require('../out/plugins/AddWorkerEntryPointPlugin.js');
		AddWorkerEntryPointPlugin = module.AddWorkerEntryPointPlugin;
	});

	describe('webpack module resolution', () => {
		it('should use compiler.webpack when available', () => {
			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalledWith(
				'AddWorkerEntryPointPlugin',
				expect.any(Function)
			);
		});

		it('should fallback to require("webpack") when compiler.webpack is null', () => {
			mockCompiler.webpack = null;

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalledWith(
				'AddWorkerEntryPointPlugin',
				expect.any(Function)
			);
		});

		it('should fallback to require("webpack") when compiler.webpack is undefined', () => {
			mockCompiler.webpack = undefined;

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalledWith(
				'AddWorkerEntryPointPlugin',
				expect.any(Function)
			);
		});
	});

	describe('webpack version detection', () => {
		it('should use hooks.make.tapAsync for webpack v5+', () => {
			mockWebpack.version = '5.75.0';

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalledWith(
				'AddWorkerEntryPointPlugin',
				expect.any(Function)
			);
			expect(mockCompiler.plugin).not.toHaveBeenCalled();
		});

		it('should use hooks.make.tapAsync for webpack v4', () => {
			mockWebpack.version = '4.46.0';

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalledWith(
				'AddWorkerEntryPointPlugin',
				expect.any(Function)
			);
			expect(mockCompiler.plugin).not.toHaveBeenCalled();
		});

		it('should use compiler.plugin for webpack v3', () => {
			mockWebpack.version = '3.12.0';

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.plugin).toHaveBeenCalledWith('make', expect.any(Function));
			expect(mockCompiler.hooks.make.tapAsync).not.toHaveBeenCalled();
		});
	});

	describe('webpack plugin instantiation', () => {
		it('should create WebWorkerTemplatePlugin and LoaderTargetPlugin', () => {
			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockWebpack.webworker.WebWorkerTemplatePlugin).toHaveBeenCalled();
			expect(mockWebpack.LoaderTargetPlugin).toHaveBeenCalledWith('webworker');
		});

		it('should prefer EntryPlugin over SingleEntryPlugin when available', () => {
			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockWebpack.EntryPlugin).toHaveBeenCalledWith(
				mockCompiler.context,
				'./worker.js',
				'main'
			);
			expect(mockWebpack.SingleEntryPlugin).not.toHaveBeenCalled();
		});

		it('should fallback to SingleEntryPlugin when EntryPlugin is not available', () => {
			mockWebpack.EntryPlugin = null;

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockWebpack.SingleEntryPlugin).toHaveBeenCalledWith(
				mockCompiler.context,
				'./worker.js',
				'main'
			);
		});
	});

	describe('child compiler configuration', () => {
		it('should create child compiler with correct output options including globalObject hack', () => {
			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				chunkFilename: 'worker.chunk.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockCompilation.createChildCompiler).toHaveBeenCalledWith(
				'test-worker',
				{
					filename: 'worker.bundle.js',
					chunkFilename: 'worker.chunk.js',
					publicPath: '/public/',
					globalObject: 'this'
				},
				expect.arrayContaining([
					expect.any(mockWebpack.webworker.WebWorkerTemplatePlugin),
					expect.any(mockWebpack.LoaderTargetPlugin)
				])
			);
		});

		it('should apply additional plugins to child compiler', () => {
			const mockPlugin = { apply: vi.fn() };

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: [mockPlugin]
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockPlugin.apply).toHaveBeenCalledWith(mockChildCompiler);
		});

		it('should handle runAsChild callback', () => {
			const mockCallback = vi.fn();
			const mockError = new Error('Compilation failed');

			mockChildCompiler.runAsChild.mockImplementation((cb) => cb(mockError));

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, mockCallback);

			expect(mockChildCompiler.runAsChild).toHaveBeenCalled();
			expect(mockCallback).toHaveBeenCalledWith(mockError);
		});
	});

	describe('edge cases', () => {
		it('should handle version string parsing edge cases', () => {
			mockWebpack.version = '5.0.0-beta.1';

			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			expect(mockCompiler.hooks.make.tapAsync).toHaveBeenCalled();
		});

		it('should handle undefined chunkFilename', () => {
			const plugin = new AddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './worker.js',
				filename: 'worker.bundle.js',
				plugins: []
			});

			plugin.apply(mockCompiler);

			const compilerHook = mockCompiler.hooks.make.tapAsync.mock.calls[0][1];
			compilerHook(mockCompilation, vi.fn());

			expect(mockCompilation.createChildCompiler).toHaveBeenCalledWith(
				'test-worker',
				expect.objectContaining({
					chunkFilename: undefined
				}),
				expect.any(Array)
			);
		});
	});
});
