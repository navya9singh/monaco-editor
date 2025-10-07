import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('main.js - Electron Main Process', () => {
	let mockElectron: any;
	let mockApp: any;
	let mockBrowserWindow: any;
	let mockWebContents: any;
	let originalProcess: any;

	beforeEach(() => {
		// Mock electron module
		mockWebContents = {
			openDevTools: vi.fn()
		};

		mockBrowserWindow = vi.fn().mockImplementation(() => ({
			loadURL: vi.fn(),
			webContents: mockWebContents,
			on: vi.fn()
		}));

		mockApp = {
			on: vi.fn(),
			quit: vi.fn()
		};

		mockElectron = {
			app: mockApp,
			BrowserWindow: mockBrowserWindow
		};

		// Mock require for electron
		vi.doMock('electron', () => mockElectron);

		// Store original process
		originalProcess = global.process;
		global.process = {
			...originalProcess,
			platform: 'linux'
		};

		// Mock __dirname
		global.__dirname = '/test/path';
	});

	afterEach(() => {
		vi.resetAllMocks();
		vi.doUnmock('electron');
		global.process = originalProcess;
	});

	it('should import electron modules correctly', async () => {
		// Import the module after mocking
		await import('../main.js');

		expect(mockElectron.app).toBeDefined();
		expect(mockElectron.BrowserWindow).toBeDefined();
	});

	it('should create BrowserWindow with correct configuration', async () => {
		await import('../main.js');

		// Trigger ready event to create window
		const readyCallback = mockApp.on.mock.calls.find((call) => call[0] === 'ready')[1];
		readyCallback();

		expect(mockBrowserWindow).toHaveBeenCalledWith({
			width: 800,
			height: 600,
			webPreferences: { worldSafeExecuteJavaScript: true }
		});
	});

	it('should load correct HTML file path', async () => {
		await import('../main.js');

		// Trigger ready event to create window
		const readyCallback = mockApp.on.mock.calls.find((call) => call[0] === 'ready')[1];
		readyCallback();

		const windowInstance = mockBrowserWindow.mock.results[0].value;
		expect(windowInstance.loadURL).toHaveBeenCalledWith(
			'file:///test/path/dist/electron-index.html'
		);
	});

	it('should open dev tools on window creation', async () => {
		await import('../main.js');

		// Trigger ready event to create window
		const readyCallback = mockApp.on.mock.calls.find((call) => call[0] === 'ready')[1];
		readyCallback();

		expect(mockWebContents.openDevTools).toHaveBeenCalled();
	});

	it('should register window closed event handler', async () => {
		await import('../main.js');

		// Trigger ready event to create window
		const readyCallback = mockApp.on.mock.calls.find((call) => call[0] === 'ready')[1];
		readyCallback();

		const windowInstance = mockBrowserWindow.mock.results[0].value;
		expect(windowInstance.on).toHaveBeenCalledWith('closed', expect.any(Function));
	});

	it('should quit app when all windows closed on non-darwin platforms', async () => {
		global.process.platform = 'win32';
		await import('../main.js');

		// Find and trigger window-all-closed callback
		const windowAllClosedCallback = mockApp.on.mock.calls.find(
			(call) => call[0] === 'window-all-closed'
		)[1];
		windowAllClosedCallback();

		expect(mockApp.quit).toHaveBeenCalled();
	});

	it('should not quit app when all windows closed on darwin platform', async () => {
		global.process.platform = 'darwin';
		await import('../main.js');

		// Find and trigger window-all-closed callback
		const windowAllClosedCallback = mockApp.on.mock.calls.find(
			(call) => call[0] === 'window-all-closed'
		)[1];
		windowAllClosedCallback();

		expect(mockApp.quit).not.toHaveBeenCalled();
	});

	it('should handle app activate event correctly', async () => {
		await import('../main.js');

		// Verify activate event is registered
		const activateCallback = mockApp.on.mock.calls.find((call) => call[0] === 'activate');
		expect(activateCallback).toBeDefined();
		expect(activateCallback[1]).toBeTypeOf('function');
	});

	it('should register all required app event listeners', async () => {
		await import('../main.js');

		const registeredEvents = mockApp.on.mock.calls.map((call) => call[0]);
		expect(registeredEvents).toContain('ready');
		expect(registeredEvents).toContain('window-all-closed');
		expect(registeredEvents).toContain('activate');
	});

	it('should handle window closed event and set mainWindow to null', async () => {
		await import('../main.js');

		// Trigger ready event to create window
		const readyCallback = mockApp.on.mock.calls.find((call) => call[0] === 'ready')[1];
		readyCallback();

		const windowInstance = mockBrowserWindow.mock.results[0].value;
		const closedCallback = windowInstance.on.mock.calls.find((call) => call[0] === 'closed')[1];

		// Execute the closed callback
		closedCallback();

		// Trigger activate event to test mainWindow is null
		const activateCallback = mockApp.on.mock.calls.find((call) => call[0] === 'activate')[1];
		activateCallback();

		// Should create a new window since mainWindow was set to null
		expect(mockBrowserWindow).toHaveBeenCalledTimes(2);
	});
});
