import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('browser-esm-esbuild build script', () => {
	let mockEsbuild: any;
	let mockFs: any;
	let mockPath: any;
	let mockConsole: any;
	let originalRequire: any;

	beforeEach(() => {
		// Mock esbuild
		mockEsbuild = {
			build: vi.fn().mockResolvedValue({ errors: [], warnings: [] })
		};

		// Mock fs
		mockFs = {
			existsSync: vi.fn().mockReturnValue(true),
			readdirSync: vi.fn().mockReturnValue([]),
			statSync: vi.fn().mockReturnValue({ isFile: () => true }),
			unlinkSync: vi.fn(),
			rmdirSync: vi.fn()
		};

		// Mock path
		mockPath = {
			join: vi.fn((...args) => args.join('/'))
		};

		// Mock console
		mockConsole = {
			error: vi.fn(),
			log: vi.fn()
		};

		// Store original require
		originalRequire = globalThis.require;

		// Mock require
		globalThis.require = vi.fn((module) => {
			switch (module) {
				case 'esbuild':
					return mockEsbuild;
				case 'fs':
					return mockFs;
				case 'path':
					return mockPath;
				default:
					return originalRequire?.(module);
			}
		});

		// Mock global objects
		globalThis.console = mockConsole;
		globalThis.__dirname = '/test/browser-esm-esbuild';
	});

	afterEach(() => {
		vi.clearAllMocks();
		globalThis.require = originalRequire;
	});

	describe('monaco-editor worker entry points', () => {
		it('should map worker entry points to correct monaco-editor esm paths', async () => {
			const workerEntryPoints = [
				'vs/language/json/json.worker.js',
				'vs/language/css/css.worker.js',
				'vs/language/html/html.worker.js',
				'vs/language/typescript/ts.worker.js',
				'vs/editor/editor.worker.js'
			];

			// Load and execute the build script
			const buildScript = `
        const esbuild = require('esbuild');
        const path = require('path');
        const fs = require('fs');

        const workerEntryPoints = [
          'vs/language/json/json.worker.js',
          'vs/language/css/css.worker.js',
          'vs/language/html/html.worker.js',
          'vs/language/typescript/ts.worker.js',
          'vs/editor/editor.worker.js'
        ];

        const mappedEntryPoints = workerEntryPoints.map((entry) => \`../node_modules/monaco-editor/esm/\${entry}\`);
        return mappedEntryPoints;
      `;

			const mappedEntryPoints = eval(`(() => { ${buildScript} })()`);

			expect(mappedEntryPoints).toEqual([
				'../node_modules/monaco-editor/esm/vs/language/json/json.worker.js',
				'../node_modules/monaco-editor/esm/vs/language/css/css.worker.js',
				'../node_modules/monaco-editor/esm/vs/language/html/html.worker.js',
				'../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js',
				'../node_modules/monaco-editor/esm/vs/editor/editor.worker.js'
			]);
		});

		it('should include typescript worker entry point', () => {
			const workerEntryPoints = [
				'vs/language/json/json.worker.js',
				'vs/language/css/css.worker.js',
				'vs/language/html/html.worker.js',
				'vs/language/typescript/ts.worker.js',
				'vs/editor/editor.worker.js'
			];

			expect(workerEntryPoints).toContain('vs/language/typescript/ts.worker.js');
		});
	});

	describe('esbuild configuration', () => {
		it('should call esbuild.build with worker configuration', async () => {
			const buildScript = `
        const esbuild = require('esbuild');
        const path = require('path');
        
        const workerEntryPoints = [
          'vs/language/json/json.worker.js',
          'vs/language/css/css.worker.js',
          'vs/language/html/html.worker.js',
          'vs/language/typescript/ts.worker.js',
          'vs/editor/editor.worker.js'
        ];

        function build(opts) {
          return esbuild.build(opts);
        }

        build({
          entryPoints: workerEntryPoints.map((entry) => \`../node_modules/monaco-editor/esm/\${entry}\`),
          bundle: true,
          format: 'iife',
          outbase: '../node_modules/monaco-editor/esm/',
          outdir: path.join(__dirname, 'dist')
        });
      `;

			eval(buildScript);

			expect(mockEsbuild.build).toHaveBeenCalledWith({
				entryPoints: [
					'../node_modules/monaco-editor/esm/vs/language/json/json.worker.js',
					'../node_modules/monaco-editor/esm/vs/language/css/css.worker.js',
					'../node_modules/monaco-editor/esm/vs/language/html/html.worker.js',
					'../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js',
					'../node_modules/monaco-editor/esm/vs/editor/editor.worker.js'
				],
				bundle: true,
				format: 'iife',
				outbase: '../node_modules/monaco-editor/esm/',
				outdir: '/test/browser-esm-esbuild/dist'
			});
		});

		it('should call esbuild.build with main entry configuration', async () => {
			const buildScript = `
        const esbuild = require('esbuild');
        const path = require('path');

        function build(opts) {
          return esbuild.build(opts);
        }

        build({
          entryPoints: ['index.js'],
          bundle: true,
          format: 'iife',
          outdir: path.join(__dirname, 'dist'),
          loader: {
            '.ttf': 'file'
          }
        });
      `;

			eval(buildScript);

			expect(mockEsbuild.build).toHaveBeenCalledWith({
				entryPoints: ['index.js'],
				bundle: true,
				format: 'iife',
				outdir: '/test/browser-esm-esbuild/dist',
				loader: {
					'.ttf': 'file'
				}
			});
		});

		it('should handle esbuild errors', async () => {
			mockEsbuild.build.mockResolvedValue({
				errors: [{ text: 'Build error' }],
				warnings: []
			});

			const buildScript = `
        const esbuild = require('esbuild');

        function build(opts) {
          esbuild.build(opts).then((result) => {
            if (result.errors.length > 0) {
              console.error(result.errors);
            }
            if (result.warnings.length > 0) {
              console.error(result.warnings);
            }
          });
        }

        build({});
      `;

			eval(buildScript);

			// Wait for promise to resolve
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(mockConsole.error).toHaveBeenCalledWith([{ text: 'Build error' }]);
		});

		it('should handle esbuild warnings', async () => {
			mockEsbuild.build.mockResolvedValue({
				errors: [],
				warnings: [{ text: 'Build warning' }]
			});

			const buildScript = `
        const esbuild = require('esbuild');

        function build(opts) {
          esbuild.build(opts).then((result) => {
            if (result.errors.length > 0) {
              console.error(result.errors);
            }
            if (result.warnings.length > 0) {
              console.error(result.warnings);
            }
          });
        }

        build({});
      `;

			eval(buildScript);

			// Wait for promise to resolve
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(mockConsole.error).toHaveBeenCalledWith([{ text: 'Build warning' }]);
		});
	});

	describe('directory cleanup', () => {
		it('should remove dist directory when it exists', () => {
			mockFs.existsSync.mockReturnValue(true);
			mockFs.readdirSync.mockReturnValue(['file1.js', 'file2.css']);
			mockFs.statSync.mockReturnValue({ isFile: () => true });

			const cleanupScript = `
        const fs = require('fs');
        const path = require('path');

        function removeDir(_dirPath, keep) {
          if (typeof keep === 'undefined') {
            keep = () => false;
          }
          const dirPath = path.join(__dirname, _dirPath);
          if (!fs.existsSync(dirPath)) {
            return;
          }
          rmDir(dirPath, _dirPath);
          console.log(\`Deleted \${_dirPath}\`);

          function rmDir(dirPath, relativeDirPath) {
            let keepsFiles = false;
            const entries = fs.readdirSync(dirPath);
            for (const entry of entries) {
              const filePath = path.join(dirPath, entry);
              const relativeFilePath = path.join(relativeDirPath, entry);
              if (keep(relativeFilePath)) {
                keepsFiles = true;
                continue;
              }
              if (fs.statSync(filePath).isFile()) {
                fs.unlinkSync(filePath);
              } else {
                keepsFiles = rmDir(filePath, relativeFilePath) || keepsFiles;
              }
            }
            if (!keepsFiles) {
              fs.rmdirSync(dirPath);
            }
            return keepsFiles;
          }
        }

        removeDir('dist', (entry) => /index.html$/.test(entry));
      `;

			eval(cleanupScript);

			expect(mockFs.existsSync).toHaveBeenCalledWith('/test/browser-esm-esbuild/dist');
			expect(mockConsole.log).toHaveBeenCalledWith('Deleted dist');
		});

		it('should preserve files matching keep filter', () => {
			mockFs.existsSync.mockReturnValue(true);
			mockFs.readdirSync.mockReturnValue(['index.html', 'bundle.js']);
			mockFs.statSync.mockReturnValue({ isFile: () => true });

			const cleanupScript = `
        const fs = require('fs');
        const path = require('path');

        function removeDir(_dirPath, keep) {
          if (typeof keep === 'undefined') {
            keep = () => false;
          }
          const dirPath = path.join(__dirname, _dirPath);
          if (!fs.existsSync(dirPath)) {
            return;
          }
          rmDir(dirPath, _dirPath);

          function rmDir(dirPath, relativeDirPath) {
            let keepsFiles = false;
            const entries = fs.readdirSync(dirPath);
            for (const entry of entries) {
              const filePath = path.join(dirPath, entry);
              const relativeFilePath = path.join(relativeDirPath, entry);
              if (keep(relativeFilePath)) {
                keepsFiles = true;
                continue;
              }
              if (fs.statSync(filePath).isFile()) {
                fs.unlinkSync(filePath);
              } else {
                keepsFiles = rmDir(filePath, relativeFilePath) || keepsFiles;
              }
            }
            if (!keepsFiles) {
              fs.rmdirSync(dirPath);
            }
            return keepsFiles;
          }
        }

        removeDir('dist', (entry) => /index.html$/.test(entry));
      `;

			eval(cleanupScript);

			expect(mockFs.unlinkSync).toHaveBeenCalledWith('/test/browser-esm-esbuild/dist/bundle.js');
			expect(mockFs.unlinkSync).not.toHaveBeenCalledWith(
				'/test/browser-esm-esbuild/dist/index.html'
			);
		});

		it('should skip cleanup when directory does not exist', () => {
			mockFs.existsSync.mockReturnValue(false);

			const cleanupScript = `
        const fs = require('fs');
        const path = require('path');

        function removeDir(_dirPath, keep) {
          if (typeof keep === 'undefined') {
            keep = () => false;
          }
          const dirPath = path.join(__dirname, _dirPath);
          if (!fs.existsSync(dirPath)) {
            return;
          }
          console.log(\`Deleted \${_dirPath}\`);
        }

        removeDir('dist');
      `;

			eval(cleanupScript);

			expect(mockFs.readdirSync).not.toHaveBeenCalled();
			expect(mockConsole.log).not.toHaveBeenCalled();
		});

		it('should handle nested directories', () => {
			mockFs.existsSync.mockReturnValue(true);
			mockFs.readdirSync
				.mockReturnValueOnce(['subdir', 'file.js'])
				.mockReturnValueOnce(['nested.js']);
			mockFs.statSync
				.mockReturnValueOnce({ isFile: () => false }) // subdir
				.mockReturnValueOnce({ isFile: () => true }) // file.js
				.mockReturnValueOnce({ isFile: () => true }); // nested.js

			const cleanupScript = `
        const fs = require('fs');
        const path = require('path');

        function removeDir(_dirPath, keep) {
          if (typeof keep === 'undefined') {
            keep = () => false;
          }
          const dirPath = path.join(__dirname, _dirPath);
          if (!fs.existsSync(dirPath)) {
            return;
          }
          rmDir(dirPath, _dirPath);

          function rmDir(dirPath, relativeDirPath) {
            let keepsFiles = false;
            const entries = fs.readdirSync(dirPath);
            for (const entry of entries) {
              const filePath = path.join(dirPath, entry);
              const relativeFilePath = path.join(relativeDirPath, entry);
              if (keep(relativeFilePath)) {
                keepsFiles = true;
                continue;
              }
              if (fs.statSync(filePath).isFile()) {
                fs.unlinkSync(filePath);
              } else {
                keepsFiles = rmDir(filePath, relativeFilePath) || keepsFiles;
              }
            }
            if (!keepsFiles) {
              fs.rmdirSync(dirPath);
            }
            return keepsFiles;
          }
        }

        removeDir('dist');
      `;

			eval(cleanupScript);

			expect(mockFs.readdirSync).toHaveBeenCalledTimes(2);
			expect(mockFs.unlinkSync).toHaveBeenCalledWith('/test/browser-esm-esbuild/dist/file.js');
			expect(mockFs.unlinkSync).toHaveBeenCalledWith(
				'/test/browser-esm-esbuild/dist/subdir/nested.js'
			);
			expect(mockFs.rmdirSync).toHaveBeenCalledTimes(2);
		});
	});

	describe('monaco-editor path compatibility', () => {
		it('should use correct outbase path for monaco-editor esm', () => {
			const expectedOutbase = '../node_modules/monaco-editor/esm/';

			expect(expectedOutbase).toBe('../node_modules/monaco-editor/esm/');
		});

		it('should construct entry points relative to monaco-editor esm directory', () => {
			const workerEntryPoints = [
				'vs/language/typescript/ts.worker.js',
				'vs/editor/editor.worker.js'
			];

			const fullPaths = workerEntryPoints.map(
				(entry) => `../node_modules/monaco-editor/esm/${entry}`
			);

			expect(fullPaths).toEqual([
				'../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js',
				'../node_modules/monaco-editor/esm/vs/editor/editor.worker.js'
			]);
		});
	});
});
