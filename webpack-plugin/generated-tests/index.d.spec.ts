import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock webpack types and functionality
const mockWebpackCompiler = {
	hooks: {
		thisCompilation: {
			tap: vi.fn()
		},
		compilation: {
			tap: vi.fn()
		}
	},
	options: {
		output: {
			publicPath: '/'
		}
	}
};

// Mock monaco-editor metadata
vi.mock('monaco-editor/esm/metadata', () => ({
	EditorLanguage: {
		typescript: 'typescript',
		javascript: 'javascript',
		css: 'css',
		html: 'html'
	},
	EditorFeature: {
		contextmenu: 'contextmenu',
		find: 'find',
		folding: 'folding'
	},
	NegatedEditorFeature: {
		'!contextmenu': '!contextmenu',
		'!find': '!find'
	}
}));

// Import the plugin after mocking
import MonacoEditorWebpackPlugin = require('../out/index');

describe('MonacoEditorWebpackPlugin', () => {
	let plugin: MonacoEditorWebpackPlugin;

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('constructor', () => {
		it('should create plugin instance with default options', () => {
			plugin = new MonacoEditorWebpackPlugin();
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with custom languages', () => {
			plugin = new MonacoEditorWebpackPlugin({
				languages: ['typescript', 'javascript']
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with custom features', () => {
			plugin = new MonacoEditorWebpackPlugin({
				features: ['contextmenu', '!find']
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with filename template', () => {
			plugin = new MonacoEditorWebpackPlugin({
				filename: '[name].worker.[contenthash].js'
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with monaco editor path', () => {
			plugin = new MonacoEditorWebpackPlugin({
				monacoEditorPath: '/path/to/monaco-editor'
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with public path override', () => {
			plugin = new MonacoEditorWebpackPlugin({
				publicPath: '/cdn/'
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with global API setting', () => {
			plugin = new MonacoEditorWebpackPlugin({
				globalAPI: true
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should create plugin instance with custom languages definitions', () => {
			const customLanguages = [
				{
					label: 'custom',
					entry: './custom.js',
					worker: {
						id: 'custom',
						entry: './custom.worker.js'
					}
				}
			];
			plugin = new MonacoEditorWebpackPlugin({
				customLanguages
			});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle empty options object', () => {
			plugin = new MonacoEditorWebpackPlugin({});
			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});
	});

	describe('apply method', () => {
		beforeEach(() => {
			plugin = new MonacoEditorWebpackPlugin();
		});

		it('should implement webpack plugin interface', () => {
			expect(typeof plugin.apply).toBe('function');
		});

		it('should call apply with compiler without throwing', () => {
			expect(() => {
				plugin.apply(mockWebpackCompiler as any);
			}).not.toThrow();
		});

		it('should work with different webpack compiler configurations', () => {
			const altCompiler = {
				...mockWebpackCompiler,
				options: {
					output: {
						publicPath: 'auto'
					}
				}
			};

			expect(() => {
				plugin.apply(altCompiler as any);
			}).not.toThrow();
		});

		it('should handle compiler without output options', () => {
			const minimalCompiler = {
				hooks: {
					thisCompilation: {
						tap: vi.fn()
					}
				},
				options: {}
			};

			expect(() => {
				plugin.apply(minimalCompiler as any);
			}).not.toThrow();
		});
	});

	describe('webpack integration compatibility', () => {
		it('should be compatible with webpack plugin instance interface', () => {
			plugin = new MonacoEditorWebpackPlugin();

			// Test that the plugin conforms to webpack.WebpackPluginInstance
			expect(plugin).toHaveProperty('apply');
			expect(typeof plugin.apply).toBe('function');
		});

		it('should handle webpack compiler interface requirements', () => {
			plugin = new MonacoEditorWebpackPlugin();

			const mockCompiler = {
				hooks: {
					thisCompilation: { tap: vi.fn() },
					compilation: { tap: vi.fn() }
				},
				options: {
					output: { publicPath: '/' }
				}
			};

			// Should not throw when apply is called with mock compiler
			expect(() => plugin.apply(mockCompiler as any)).not.toThrow();
		});
	});

	describe('monaco-editor integration', () => {
		it('should work with monaco-editor language types', () => {
			const validLanguages = ['typescript', 'javascript', 'css', 'html'];

			plugin = new MonacoEditorWebpackPlugin({
				languages: validLanguages as any[]
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should work with monaco-editor feature types', () => {
			const validFeatures = ['contextmenu', 'find', 'folding'];

			plugin = new MonacoEditorWebpackPlugin({
				features: validFeatures as any[]
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should work with negated monaco-editor features', () => {
			const negatedFeatures = ['!contextmenu', '!find'];

			plugin = new MonacoEditorWebpackPlugin({
				features: negatedFeatures as any[]
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle mixed features and negated features', () => {
			const mixedFeatures = ['contextmenu', '!find', 'folding'];

			plugin = new MonacoEditorWebpackPlugin({
				features: mixedFeatures as any[]
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});
	});

	describe('globalAPI option behavior', () => {
		it('should handle globalAPI: true for monaco-editor >= 0.22.0', () => {
			plugin = new MonacoEditorWebpackPlugin({
				globalAPI: true
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle globalAPI: false for monaco-editor >= 0.22.0', () => {
			plugin = new MonacoEditorWebpackPlugin({
				globalAPI: false
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle undefined globalAPI option', () => {
			plugin = new MonacoEditorWebpackPlugin({
				globalAPI: undefined
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});
	});

	describe('file path and public path options', () => {
		it('should handle absolute monaco editor path', () => {
			const absolutePath = '/absolute/path/to/monaco-editor';

			plugin = new MonacoEditorWebpackPlugin({
				monacoEditorPath: absolutePath
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle public path override for CDN usage', () => {
			plugin = new MonacoEditorWebpackPlugin({
				publicPath: 'https://cdn.example.com/assets/'
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle root public path', () => {
			plugin = new MonacoEditorWebpackPlugin({
				publicPath: '/'
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});

		it('should handle contenthash filename template', () => {
			plugin = new MonacoEditorWebpackPlugin({
				filename: '[name].worker.[contenthash].js'
			});

			expect(plugin).toBeInstanceOf(MonacoEditorWebpackPlugin);
		});
	});
});
