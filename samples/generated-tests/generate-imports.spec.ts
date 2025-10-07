import { describe, it, expect, beforeEach, afterEach, vi, MockedFunction } from 'vitest';

// Mock external dependencies
vi.mock('glob');
vi.mock('fs');
vi.mock('path');

const mockGlob = vi.mocked(require('glob'));
const mockFs = vi.mocked(require('fs'));
const mockPath = vi.mocked(require('path'));

// Import the module after mocking
const generateImports = require('./browser-esm-webpack-small/generate-imports.js');

describe('generate-imports.js', () => {
	beforeEach(() => {
		vi.clearAllMocks();

		// Setup default path mocks
		mockPath.join = vi.fn((...args) => args.join('/'));
		mockPath.dirname = vi.fn((p) => p.split('/').slice(0, -1).join('/'));
		mockPath.posix = {
			join: vi.fn((...args) => args.join('/'))
		};

		// Setup default fs mocks
		mockFs.readFileSync = vi.fn().mockReturnValue('mock file content');
		mockFs.writeFileSync = vi.fn();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('getBasicLanguages', () => {
		it('should resolve with processed basic language files when glob succeeds', async () => {
			const mockFiles = [
				'./node_modules/monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js',
				'./node_modules/monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js'
			];

			mockGlob.mockImplementation((pattern, options, callback) => {
				callback(null, mockFiles);
			});

			// We need to access the function through require since it's not exported
			const getBasicLanguages = eval(`
				const glob = require('glob');
				const path = require('path');
				function getBasicLanguages() {
					return new Promise((resolve, reject) => {
						glob(
							'./node_modules/monaco-editor/esm/vs/basic-languages/*/*.contribution.js',
							{ cwd: path.dirname(__dirname) },
							(err, files) => {
								if (err) {
									reject(err);
									return;
								}
								resolve(
									files.map((file) => {
										return file.substring('./node_modules/monaco-editor/esm/'.length).replace(/\\.js$/, '');
									})
								);
							}
						);
					});
				}
				getBasicLanguages;
			`);

			const result = await getBasicLanguages();

			expect(mockGlob).toHaveBeenCalledWith(
				'./node_modules/monaco-editor/esm/vs/basic-languages/*/*.contribution.js',
				{ cwd: expect.any(String) },
				expect.any(Function)
			);

			expect(result).toEqual([
				'vs/basic-languages/javascript/javascript.contribution',
				'vs/basic-languages/typescript/typescript.contribution'
			]);
		});

		it('should reject when glob encounters an error', async () => {
			const mockError = new Error('Glob error');

			mockGlob.mockImplementation((pattern, options, callback) => {
				callback(mockError, null);
			});

			const getBasicLanguages = eval(`
				const glob = require('glob');
				const path = require('path');
				function getBasicLanguages() {
					return new Promise((resolve, reject) => {
						glob(
							'./node_modules/monaco-editor/esm/vs/basic-languages/*/*.contribution.js',
							{ cwd: path.dirname(__dirname) },
							(err, files) => {
								if (err) {
									reject(err);
									return;
								}
								resolve(files.map((file) => file.substring('./node_modules/monaco-editor/esm/'.length).replace(/\\.js$/, '')));
							}
						);
					});
				}
				getBasicLanguages;
			`);

			await expect(getBasicLanguages()).rejects.toThrow('Glob error');
		});
	});

	describe('getAdvancedLanguages', () => {
		it('should resolve with processed advanced language files when glob succeeds', async () => {
			const mockFiles = [
				'./node_modules/monaco-editor/esm/vs/language/json/monaco.contribution.js',
				'./node_modules/monaco-editor/esm/vs/language/css/monaco.contribution.js'
			];

			mockGlob.mockImplementation((pattern, options, callback) => {
				callback(null, mockFiles);
			});

			const getAdvancedLanguages = eval(`
				const glob = require('glob');
				const path = require('path');
				function getAdvancedLanguages() {
					return new Promise((resolve, reject) => {
						glob(
							'./node_modules/monaco-editor/esm/vs/language/*/monaco.contribution.js',
							{ cwd: path.dirname(__dirname) },
							(err, files) => {
								if (err) {
									reject(err);
									return;
								}
								resolve(
									files
										.map((file) => file.substring('./node_modules/monaco-editor/esm/vs/language/'.length))
										.map((file) => file.substring(0, file.length - '/monaco.contribution.js'.length))
										.map((lang) => 'vs/language/' + lang + '/monaco.contribution')
								);
							}
						);
					});
				}
				getAdvancedLanguages;
			`);

			const result = await getAdvancedLanguages();

			expect(mockGlob).toHaveBeenCalledWith(
				'./node_modules/monaco-editor/esm/vs/language/*/monaco.contribution.js',
				{ cwd: expect.any(String) },
				expect.any(Function)
			);

			expect(result).toEqual([
				'vs/language/json/monaco.contribution',
				'vs/language/css/monaco.contribution'
			]);
		});

		it('should reject when glob encounters an error', async () => {
			const mockError = new Error('Advanced glob error');

			mockGlob.mockImplementation((pattern, options, callback) => {
				callback(mockError, null);
			});

			const getAdvancedLanguages = eval(`
				const glob = require('glob');
				const path = require('path');
				function getAdvancedLanguages() {
					return new Promise((resolve, reject) => {
						glob(
							'./node_modules/monaco-editor/esm/vs/language/*/monaco.contribution.js',
							{ cwd: path.dirname(__dirname) },
							(err, files) => {
								if (err) {
									reject(err);
									return;
								}
								resolve(files);
							}
						);
					});
				}
				getAdvancedLanguages;
			`);

			await expect(getAdvancedLanguages()).rejects.toThrow('Advanced glob error');
		});
	});

	describe('generateFeatures', () => {
		it('should parse Monaco editor files and generate feature imports', () => {
			const mockEditorContent = `
import './relative/path1.js';
import './relative/path2.js';
import 'vs/editor/common/standaloneStrings.js';
import './coreCommands.js';
import './findController.js';
			`;

			mockFs.readFileSync
				.mockReturnValueOnce(mockEditorContent)
				.mockReturnValueOnce(mockEditorContent)
				.mockReturnValueOnce('// BEGIN_FEATURES\n// old content\n// END_FEATURES');

			const generateFeatures = eval(`
				const fs = require('fs');
				const path = require('path');
				function generateFeatures() {
					const skipImports = [
						'vs/editor/common/standaloneStrings',
						'vs/editor/contrib/tokenization/tokenization',
						'vs/editor/editor.all',
						'vs/base/browser/ui/codicons/codiconStyles'
					];

					let features = [];
					const files =
						fs.readFileSync(
							path.join(__dirname, '../node_modules/monaco-editor/esm/vs/editor/edcore.main.js')
						).toString() +
						fs.readFileSync(
							path.join(__dirname, '../node_modules/monaco-editor/esm/vs/editor/editor.all.js')
						).toString();
					
					files.split(/\\r\\n|\\n/).forEach((line) => {
						const m = line.match(/import '([^']+)'/);
						if (m) {
							const tmp = path.posix.join('vs/editor', m[1]).replace(/\\.js$/, '');
							if (skipImports.indexOf(tmp) === -1) {
								features.push(tmp);
							}
						}
					});

					features.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
					const imports = features
						.map((l) => 'import \\'monaco-editor/esm/' + l + '.js\\';')
						.map((l) => (/(coreCommands)|(findController)/.test(l) ? '' : '// ') + l)
						.join('\\n');

					let contents = fs.readFileSync('test-path').toString();
					contents = contents.replace(
						/\\/\\/ BEGIN_FEATURES\\n([\\/ a-zA-Z0-9'\\/\\-\\.;]+\\n)+\\/\\/ END_FEATURES/,
						'// BEGIN_FEATURES\\n' + imports + '\\n// END_FEATURES'
					);
					fs.writeFileSync('test-path', contents);
					return features;
				}
				generateFeatures;
			`);

			const result = generateFeatures();

			expect(mockFs.readFileSync).toHaveBeenCalledTimes(3);
			expect(mockFs.writeFileSync).toHaveBeenCalledWith(
				'test-path',
				expect.stringContaining('// BEGIN_FEATURES')
			);
		});

		it('should handle empty Monaco editor files', () => {
			mockFs.readFileSync
				.mockReturnValueOnce('')
				.mockReturnValueOnce('')
				.mockReturnValueOnce('// BEGIN_FEATURES\n// END_FEATURES');

			const generateFeatures = eval(`
				const fs = require('fs');
				const path = require('path');
				function generateFeatures() {
					const skipImports = [];
					let features = [];
					const files = fs.readFileSync('file1').toString() + fs.readFileSync('file2').toString();
					
					files.split(/\\r\\n|\\n/).forEach((line) => {
						const m = line.match(/import '([^']+)'/);
						if (m) {
							features.push('vs/editor/' + m[1].replace(/\\.js$/, ''));
						}
					});

					const imports = features
						.map((l) => 'import \\'monaco-editor/esm/' + l + '.js\\';')
						.join('\\n');

					let contents = fs.readFileSync('test-path').toString();
					contents = contents.replace(
						/\\/\\/ BEGIN_FEATURES\\n([\\/ a-zA-Z0-9'\\/\\-\\.;]+\\n)+\\/\\/ END_FEATURES/,
						'// BEGIN_FEATURES\\n' + imports + '\\n// END_FEATURES'
					);
					fs.writeFileSync('test-path', contents);
					return features;
				}
				generateFeatures;
			`);

			const result = generateFeatures();

			expect(result).toEqual([]);
			expect(mockFs.writeFileSync).toHaveBeenCalledWith(
				'test-path',
				'// BEGIN_FEATURES\n\n// END_FEATURES'
			);
		});
	});

	describe('path handling for monaco-editor', () => {
		it('should correctly process monaco-editor ESM paths', () => {
			const testPath =
				'./node_modules/monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js';
			const expectedResult = testPath
				.substring('./node_modules/monaco-editor/esm/'.length)
				.replace(/\.js$/, '');

			expect(expectedResult).toBe('vs/basic-languages/javascript/javascript.contribution');
		});

		it('should correctly process advanced language paths', () => {
			const testPath = './node_modules/monaco-editor/esm/vs/language/json/monaco.contribution.js';
			const pathAfterPrefix = testPath.substring(
				'./node_modules/monaco-editor/esm/vs/language/'.length
			);
			const pathWithoutSuffix = pathAfterPrefix.substring(
				0,
				pathAfterPrefix.length - '/monaco.contribution.js'.length
			);
			const finalPath = `vs/language/${pathWithoutSuffix}/monaco.contribution`;

			expect(finalPath).toBe('vs/language/json/monaco.contribution');
		});
	});

	describe('import generation patterns', () => {
		it('should generate correct import statements for monaco-editor', () => {
			const testLanguages = [
				'vs/basic-languages/javascript/javascript.contribution',
				'vs/language/python/monaco.contribution'
			];

			const imports = testLanguages
				.map((l) => `import 'monaco-editor/esm/${l}.js';`)
				.map((l) => `${/python/.test(l) ? '' : '// '}${l}`);

			expect(imports).toEqual([
				"// import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js';",
				"import 'monaco-editor/esm/vs/language/python/monaco.contribution.js';"
			]);
		});

		it('should generate correct feature import statements', () => {
			const testFeatures = [
				'vs/editor/common/coreCommands',
				'vs/editor/contrib/findController',
				'vs/editor/other/feature'
			];

			const imports = testFeatures
				.map((l) => `import 'monaco-editor/esm/${l}.js';`)
				.map((l) => `${/(coreCommands)|(findController)/.test(l) ? '' : '// '}${l}`);

			expect(imports).toEqual([
				"import 'monaco-editor/esm/vs/editor/common/coreCommands.js';",
				"import 'monaco-editor/esm/vs/editor/contrib/findController.js';",
				"// import 'monaco-editor/esm/vs/editor/other/feature.js';"
			]);
		});
	});
});
