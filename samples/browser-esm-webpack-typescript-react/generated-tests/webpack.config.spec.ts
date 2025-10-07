import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('webpack.config.js', () => {
	let originalNodeEnv: string | undefined;
	let webpackConfig: any;

	beforeEach(() => {
		originalNodeEnv = process.env.NODE_ENV;
		// Clear module cache to ensure fresh imports
		vi.resetModules();
	});

	afterEach(() => {
		process.env.NODE_ENV = originalNodeEnv;
		vi.restoreAllMocks();
	});

	describe('ReactRefreshWebpackPlugin import', () => {
		it('should successfully import @pmmmwh/react-refresh-webpack-plugin', async () => {
			const config = await import('../webpack.config.js');
			expect(config.default).toBeDefined();
			expect(config.default.plugins).toBeDefined();
		});

		it('should include ReactRefreshWebpackPlugin in development mode', async () => {
			process.env.NODE_ENV = 'development';
			const config = await import('../webpack.config.js');

			const refreshPlugin = config.default.plugins.find(
				(plugin: any) => plugin && plugin.constructor.name === 'ReactRefreshWebpackPlugin'
			);
			expect(refreshPlugin).toBeDefined();
		});

		it('should exclude ReactRefreshWebpackPlugin in production mode', async () => {
			process.env.NODE_ENV = 'production';
			const config = await import('../webpack.config.js');

			const refreshPlugin = config.default.plugins.find(
				(plugin: any) => plugin && plugin.constructor.name === 'ReactRefreshWebpackPlugin'
			);
			expect(refreshPlugin).toBeUndefined();
		});
	});

	describe('babel-loader configuration', () => {
		beforeEach(async () => {
			process.env.NODE_ENV = 'development';
			webpackConfig = await import('../webpack.config.js');
		});

		it('should configure babel-loader with correct path resolution', () => {
			const jsRule = webpackConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			expect(jsRule).toBeDefined();
			expect(jsRule.use[0].loader).toMatch(/babel-loader/);
		});

		it('should include all required babel presets', () => {
			const jsRule = webpackConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			const presets = jsRule.use[0].options.presets;
			expect(presets).toContain('@babel/preset-env');
			expect(presets).toContain('@babel/preset-typescript');
			expect(presets).toContain('@babel/preset-react');
			expect(presets).toHaveLength(3);
		});

		it('should include react-refresh babel plugin in development', () => {
			const jsRule = webpackConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			const plugins = jsRule.use[0].options.plugins;
			expect(plugins).toHaveLength(1);
			expect(plugins[0]).toMatch(/react-refresh\/babel/);
		});

		it('should exclude react-refresh babel plugin in production', async () => {
			process.env.NODE_ENV = 'production';
			const prodConfig = await import('../webpack.config.js');

			const jsRule = prodConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			const plugins = jsRule.use[0].options.plugins;
			expect(plugins).toHaveLength(0);
		});

		it('should properly filter falsy values from plugins array', async () => {
			// Test both development and production scenarios
			process.env.NODE_ENV = 'development';
			const devConfig = await import('../webpack.config.js');

			const devJsRule = devConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			// In development, should have one plugin (react-refresh)
			expect(devJsRule.use[0].options.plugins.every((plugin: any) => plugin)).toBe(true);

			process.env.NODE_ENV = 'production';
			vi.resetModules();
			const prodConfig = await import('../webpack.config.js');

			const prodJsRule = prodConfig.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);

			// In production, should have empty array (no plugins)
			expect(prodJsRule.use[0].options.plugins).toHaveLength(0);
		});
	});

	describe('environment-based configuration', () => {
		it('should handle undefined NODE_ENV as development', async () => {
			delete process.env.NODE_ENV;
			const config = await import('../webpack.config.js');

			// Should include react-refresh plugin when NODE_ENV is undefined
			const refreshPlugin = config.default.plugins.find(
				(plugin: any) => plugin && plugin.constructor.name === 'ReactRefreshWebpackPlugin'
			);
			expect(refreshPlugin).toBeDefined();

			// Should include react-refresh babel plugin
			const jsRule = config.default.module.rules.find((rule: any) =>
				rule.test.toString().includes('js|jsx|tsx|ts')
			);
			expect(jsRule.use[0].options.plugins).toHaveLength(1);
		});

		it('should handle empty string NODE_ENV as development', async () => {
			process.env.NODE_ENV = '';
			const config = await import('../webpack.config.js');

			const refreshPlugin = config.default.plugins.find(
				(plugin: any) => plugin && plugin.constructor.name === 'ReactRefreshWebpackPlugin'
			);
			expect(refreshPlugin).toBeDefined();
		});

		it('should handle case-sensitive production environment', async () => {
			process.env.NODE_ENV = 'PRODUCTION';
			const config = await import('../webpack.config.js');

			// Should treat 'PRODUCTION' as development (case-sensitive)
			const refreshPlugin = config.default.plugins.find(
				(plugin: any) => plugin && plugin.constructor.name === 'ReactRefreshWebpackPlugin'
			);
			expect(refreshPlugin).toBeDefined();
		});
	});

	describe('webpack configuration structure', () => {
		beforeEach(async () => {
			process.env.NODE_ENV = 'development';
			webpackConfig = await import('../webpack.config.js');
		});

		it('should export a valid webpack configuration object', () => {
			expect(webpackConfig.default).toBeDefined();
			expect(typeof webpackConfig.default).toBe('object');
			expect(webpackConfig.default.mode).toBe('development');
			expect(webpackConfig.default.entry).toBeDefined();
			expect(webpackConfig.default.module).toBeDefined();
			expect(webpackConfig.default.plugins).toBeDefined();
		});

		it('should have properly filtered plugins array', () => {
			const plugins = webpackConfig.default.plugins;
			expect(Array.isArray(plugins)).toBe(true);
			expect(
				plugins.every((plugin: any) => plugin !== false && plugin !== null && plugin !== undefined)
			).toBe(true);
		});

		it('should configure file extensions for resolution', () => {
			const extensions = webpackConfig.default.resolve.extensions;
			expect(extensions).toContain('.js');
			expect(extensions).toContain('.jsx');
			expect(extensions).toContain('.tsx');
			expect(extensions).toContain('.ts');
		});
	});
});
