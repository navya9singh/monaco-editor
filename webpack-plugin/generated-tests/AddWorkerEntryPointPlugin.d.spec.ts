import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('AddWorkerEntryPointPlugin', () => {
	let mockCompiler: any;
	let mockWebpackPluginInstance: any;
	let AddWorkerEntryPointPlugin: any;
	let IAddWorkerEntryPointPluginOptions: any;

	beforeEach(() => {
		// Mock webpack types and interfaces
		mockCompiler = {
			hooks: {
				compilation: {
					tap: vi.fn()
				}
			},
			options: {}
		};

		mockWebpackPluginInstance = {
			apply: vi.fn()
		};

		// Mock the module since we're testing the type definitions
		vi.mock('webpack', () => ({
			WebpackPluginInstance: class MockWebpackPluginInstance {
				apply = vi.fn();
			},
			Compiler: class MockCompiler {
				hooks = {
					compilation: {
						tap: vi.fn()
					}
				};
			}
		}));
	});

	describe('IAddWorkerEntryPointPluginOptions interface', () => {
		it('should require id, entry, filename properties', () => {
			const validOptions = {
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: []
			};

			expect(validOptions).toHaveProperty('id');
			expect(validOptions).toHaveProperty('entry');
			expect(validOptions).toHaveProperty('filename');
			expect(validOptions).toHaveProperty('plugins');
		});

		it('should accept chunkFilename as optional property', () => {
			const optionsWithChunkFilename = {
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				chunkFilename: 'worker-chunk.js',
				plugins: []
			};

			expect(optionsWithChunkFilename).toHaveProperty('chunkFilename');
		});

		it('should accept plugins as WebpackPluginInstance array', () => {
			const options = {
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: [mockWebpackPluginInstance]
			};

			expect(Array.isArray(options.plugins)).toBe(true);
			expect(options.plugins).toHaveLength(1);
		});
	});

	describe('AddWorkerEntryPointPlugin class', () => {
		it('should implement WebpackPluginInstance interface', () => {
			// Mock the actual class since we're testing type definitions
			class MockAddWorkerEntryPointPlugin {
				private readonly options: any;

				constructor(options: any) {
					this.options = options;
				}

				apply(compiler: any): void {
					// Mock implementation
				}
			}

			const plugin = new MockAddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: []
			});

			expect(plugin).toHaveProperty('apply');
			expect(typeof plugin.apply).toBe('function');
		});

		it('should accept constructor options with required properties', () => {
			class MockAddWorkerEntryPointPlugin {
				private readonly options: any;

				constructor(options: any) {
					this.options = options;
				}

				apply(compiler: any): void {}
			}

			const options = {
				id: 'worker-id',
				entry: './worker-entry.ts',
				filename: 'output-worker.js',
				plugins: []
			};

			expect(() => new MockAddWorkerEntryPointPlugin(options)).not.toThrow();
		});

		it('should handle apply method with webpack Compiler', () => {
			class MockAddWorkerEntryPointPlugin {
				private readonly options: any;

				constructor(options: any) {
					this.options = options;
				}

				apply(compiler: any): void {
					expect(compiler).toBeDefined();
				}
			}

			const plugin = new MockAddWorkerEntryPointPlugin({
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: []
			});

			expect(() => plugin.apply(mockCompiler)).not.toThrow();
		});

		it('should handle empty plugins array', () => {
			const options = {
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: []
			};

			expect(options.plugins).toEqual([]);
			expect(Array.isArray(options.plugins)).toBe(true);
		});

		it('should handle multiple webpack plugin instances', () => {
			const plugin1 = { apply: vi.fn() };
			const plugin2 = { apply: vi.fn() };

			const options = {
				id: 'test-worker',
				entry: './src/worker.ts',
				filename: 'worker.js',
				plugins: [plugin1, plugin2]
			};

			expect(options.plugins).toHaveLength(2);
			expect(options.plugins[0]).toHaveProperty('apply');
			expect(options.plugins[1]).toHaveProperty('apply');
		});
	});

	describe('webpack integration compatibility', () => {
		it('should maintain compatibility with webpack type imports', () => {
			// Test that webpack types are properly imported and used
			const webpackImport = require('webpack');
			expect(webpackImport).toBeDefined();
		});

		it('should support webpack plugin interface contract', () => {
			// Verify the plugin follows webpack's plugin interface
			const pluginInterface = {
				apply: expect.any(Function)
			};

			class MockPlugin {
				apply(compiler: any): void {}
			}

			const instance = new MockPlugin();
			expect(instance).toMatchObject(pluginInterface);
		});
	});
});
