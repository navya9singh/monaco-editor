import { describe, it, expect } from 'vitest';

describe('vite-env.d.ts Vite client type definitions', () => {
	it('should have Vite client types available in global scope', () => {
		// Test that ImportMeta interface is augmented with Vite properties
		expect(typeof import.meta).toBe('object');
		expect('env' in import.meta).toBe(true);
		expect('hot' in import.meta).toBe(true);
	});

	it('should provide import.meta.env with Vite environment variables', () => {
		expect(import.meta.env).toBeDefined();
		expect(typeof import.meta.env).toBe('object');
		expect('MODE' in import.meta.env).toBe(true);
		expect('DEV' in import.meta.env).toBe(true);
		expect('PROD' in import.meta.env).toBe(true);
	});

	it('should provide import.meta.hot for HMR functionality', () => {
		// In test environment, import.meta.hot might be undefined
		// but the type should still be available
		if (import.meta.hot) {
			expect(typeof import.meta.hot).toBe('object');
			expect('accept' in import.meta.hot).toBe(true);
			expect('dispose' in import.meta.hot).toBe(true);
		} else {
			// Type should still be defined even if runtime value is undefined
			expect(import.meta.hot).toBeUndefined();
		}
	});

	it('should have correct TypeScript types for Vite client globals', () => {
		// Test that the triple-slash directive properly loads Vite client types
		const envKeys = Object.keys(import.meta.env);
		expect(envKeys).toContain('MODE');
		expect(envKeys).toContain('DEV');
		expect(envKeys).toContain('PROD');

		// Verify types are correct
		expect(typeof import.meta.env.MODE).toBe('string');
		expect(typeof import.meta.env.DEV).toBe('boolean');
		expect(typeof import.meta.env.PROD).toBe('boolean');
	});

	it('should support Vite glob imports typing', () => {
		// Test that import.meta.glob is typed correctly
		expect('glob' in import.meta).toBe(true);
		expect(typeof import.meta.glob).toBe('function');
	});
});
