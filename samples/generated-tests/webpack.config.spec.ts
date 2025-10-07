import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as path from 'path';

// Mock path module to ensure consistent behavior
vi.mock('path', () => ({
	resolve: vi.fn()
}));

describe('webpack.config.js', () => {
	let webpackConfig: any;
	let mockPath: any;

	beforeEach(() => {
		mockPath = vi.mocked(path);
		mockPath.resolve.mockReturnValue('/mocked/dist/path');

		// Clear module cache and re-require the config
		delete require.cache[require.resolve('../browser-esm-webpack/webpack.config.js')];
		webpackConfig = require('../browser-esm-webpack/webpack.config.js');
	});

	describe('configuration structure', () => {
		it('should export a valid webpack configuration object', () => {
			expect(webpackConfig).toBeDefined();
			expect(typeof webpackConfig).toBe('object');
		});

		it('should have development mode', () => {
			expect(webpackConfig.mode).toBe('development');
		});

		it('should have proper output configuration', () => {
			expect(webpackConfig.output).toBeDefined();
			expect(webpackConfig.output.globalObject).toBe('self');
			expect(webpackConfig.output.filename).toBe('[name].bundle.js');
			expect(webpackConfig.output.path).toBe('/mocked/dist/path');
		});
	});

	describe('monaco-editor worker entries', () => {
		it('should include all required monaco-editor worker entries', () => {
			const expectedWorkers = {
				'editor.worker': 'monaco-editor/esm/vs/editor/editor.worker.js',
				'json.worker': 'monaco-editor/esm/vs/language/json/json.worker',
				'css.worker': 'monaco-editor/esm/vs/language/css/css.worker',
				'html.worker': 'monaco-editor/esm/vs/language/html/html.worker',
				'ts.worker': 'monaco-editor/esm/vs/language/typescript/ts.worker'
			};

			expect(webpackConfig.entry).toBeDefined();
			expect(webpackConfig.entry.app).toBe('./index.js');

			Object.entries(expectedWorkers).forEach(([workerName, workerPath]) => {
				expect(webpackConfig.entry[workerName]).toBe(workerPath);
			});
		});

		it('should have correct monaco-editor worker paths structure', () => {
			const workerEntries = Object.keys(webpackConfig.entry).filter((key) =>
				key.includes('worker')
			);

			expect(workerEntries).toHaveLength(5);

			workerEntries.forEach((workerName) => {
				const workerPath = webpackConfig.entry[workerName];
				expect(workerPath).toMatch(/^monaco-editor\/esm\/vs\//);
				expect(workerPath).toMatch(/worker/);
			});
		});

		it('should include typescript worker for monaco-editor', () => {
			expect(webpackConfig.entry['ts.worker']).toBe(
				'monaco-editor/esm/vs/language/typescript/ts.worker'
			);
		});
	});

	describe('module rules for updated packages', () => {
		it('should have module rules configuration', () => {
			expect(webpackConfig.module).toBeDefined();
			expect(webpackConfig.module.rules).toBeInstanceOf(Array);
			expect(webpackConfig.module.rules).toHaveLength(2);
		});

		it('should configure css-loader and style-loader for CSS files', () => {
			const cssRule = webpackConfig.module.rules.find(
				(rule: any) => rule.test && rule.test.toString().includes('css')
			);

			expect(cssRule).toBeDefined();
			expect(cssRule.test).toBeInstanceOf(RegExp);
			expect(cssRule.test.test('.css')).toBe(true);
			expect(cssRule.use).toEqual(['style-loader', 'css-loader']);
		});

		it('should have correct loader order for CSS processing', () => {
			const cssRule = webpackConfig.module.rules.find(
				(rule: any) => rule.test && rule.test.toString().includes('css')
			);

			// style-loader should come before css-loader (webpack processes in reverse order)
			expect(cssRule.use[0]).toBe('style-loader');
			expect(cssRule.use[1]).toBe('css-loader');
		});

		it('should configure file-loader for TTF fonts', () => {
			const ttfRule = webpackConfig.module.rules.find(
				(rule: any) => rule.test && rule.test.toString().includes('ttf')
			);

			expect(ttfRule).toBeDefined();
			expect(ttfRule.test).toBeInstanceOf(RegExp);
			expect(ttfRule.test.test('.ttf')).toBe(true);
			expect(ttfRule.use).toEqual(['file-loader']);
		});
	});

	describe('entry point validation', () => {
		it('should have main app entry point', () => {
			expect(webpackConfig.entry.app).toBe('./index.js');
		});

		it('should not have undefined or null worker entries', () => {
			const workerEntries = [
				'editor.worker',
				'json.worker',
				'css.worker',
				'html.worker',
				'ts.worker'
			];

			workerEntries.forEach((workerName) => {
				expect(webpackConfig.entry[workerName]).toBeDefined();
				expect(webpackConfig.entry[workerName]).not.toBeNull();
				expect(typeof webpackConfig.entry[workerName]).toBe('string');
			});
		});
	});

	describe('path resolution', () => {
		it('should call path.resolve with correct arguments', () => {
			expect(mockPath.resolve).toHaveBeenCalledWith(expect.any(String), 'dist');
		});

		it('should use __dirname for path resolution', () => {
			const calls = mockPath.resolve.mock.calls;
			expect(calls.length).toBeGreaterThan(0);
			expect(calls[0][1]).toBe('dist');
		});
	});

	describe('configuration integrity', () => {
		it('should have all required top-level properties', () => {
			const requiredProps = ['mode', 'entry', 'output', 'module'];

			requiredProps.forEach((prop) => {
				expect(webpackConfig).toHaveProperty(prop);
			});
		});

		it('should have proper types for configuration values', () => {
			expect(typeof webpackConfig.mode).toBe('string');
			expect(typeof webpackConfig.entry).toBe('object');
			expect(typeof webpackConfig.output).toBe('object');
			expect(typeof webpackConfig.module).toBe('object');
		});
	});
});
