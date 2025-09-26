/**
 * @minttu/vite - Vite plugin for Minttu library integration
 *
 * Multi-plugin architecture for CSS processing with proper SSR support.
 */

/**
 * Configuration options for the Minttu Vite plugin.
 */
interface MinttuOptions {
	/**
	 * Path to the Minttu style core package.
	 * Defaults to "./core" relative to plugin location.
	 */
	path?: string;

	/**
	 * Enable development mode with enhanced debugging.
	 */
	development?: boolean;
}

/**
 * Vite plugin interface following standard Vite plugin conventions.
 */
interface VitePlugin {
	name: string;
	enforce?: "pre" | "post";
	apply?: "serve" | "build";
	config?: (config: unknown, options: { command: string }) => void;
	configResolved?: (config: unknown) => void;
	configureServer?: (server: unknown) => void;
	transform?: (src: string, id: string, options?: unknown) => Promise<{ code: string; map?: string } | null> | { code: string; map?: string } | null;
}

/**
 * Mapping of import paths to CSS minified files in the lib directory.
 */
const MINTTU_FILE_MAPPING = {
	minttu: "minttu.min.css",
	"minttu/base": "base.min.css",
	"minttu/components": "components.min.css",
	"minttu/layout": "layout.min.css",
	"minttu/tokens": "tokens.min.css",
	"minttu/scale": "scale.min.css",
} as const;

/**
 * Regular expressions for filtering special Vite query parameters.
 */
const SPECIAL_QUERY_RE = /[?&](?:worker|sharedworker|raw|url)\b/;
const COMMON_JS_PROXY_RE = /\?commonjs-proxy/;
const INLINE_STYLE_ID_RE = /[?&]index\=\d+\.css$/;

/**
 * Determines if a file ID represents a potential CSS root file that should be processed.
 * Follows the same pattern as Tailwind CSS Vite plugin.
 */
function isPotentialCssRootFile(id: string): boolean {
	if (id.includes("/.vite/")) return false;

	const extension = getExtension(id);
	const isCssFile =
		(extension === "css" || id.includes("&lang.css") || INLINE_STYLE_ID_RE.test(id)) &&
		!SPECIAL_QUERY_RE.test(id) &&
		!COMMON_JS_PROXY_RE.test(id);

	return isCssFile;
}

/**
 * Extracts file extension from a Vite module ID.
 */
function getExtension(id: string): string {
	const [filename] = id.split("?", 2);
	return filename.split(".").pop() || "";
}

/**
 * Ensures Minttu styles are built if needed and reads CSS content from minified files.
 */
function loadMinttuCSS(importPath: string, corePath: string): string {
	const filename = MINTTU_FILE_MAPPING[importPath as keyof typeof MINTTU_FILE_MAPPING];
	if (!filename) {
		return `/* Minttu Styles for ${importPath} - no mapping found */\n`;
	}

	const filePath = `${corePath}/lib/${filename}`;

	// Check if minified file exists
	try {
		const content = Deno.readTextFileSync(filePath);
		return content;
	} catch (error) {
		if (error instanceof Deno.errors.NotFound) {
			console.log(`[minttu-vite] ${filename} not found, triggering build...`);

			// Try to build the styles
			try {
				const buildProcess = new Deno.Command("deno", {
					args: ["task", "build"],
					cwd: corePath,
					stdout: "piped",
					stderr: "piped",
				});

				const { success, stdout, stderr } = buildProcess.outputSync();

				if (success) {
					console.log(`[minttu-vite] Successfully built Minttu styles`);

					// Try reading the file again after build
					try {
						const content = Deno.readTextFileSync(filePath);
						return content;
					} catch (readError) {
						console.error(`[minttu-vite] Error reading ${filename} after build:`, readError);
						return `/* Minttu Styles for ${importPath} - post-build read error */\n`;
					}
				} else {
					const stderrText = new TextDecoder().decode(stderr);
					console.error(`[minttu-vite] Build failed for ${importPath}:`, stderrText);
					return `/* Minttu Styles for ${importPath} - build failed */\n`;
				}
			} catch (buildError) {
				console.error(`[minttu-vite] Error running build for ${importPath}:`, buildError);
				return `/* Minttu Styles for ${importPath} - build process error */\n`;
			}
		} else {
			console.error(`[minttu-vite] Error reading ${importPath} from ${filePath}:`, error);
			return `/* Minttu Styles for ${importPath} - file read error */\n`;
		}
	}
}

/**
 * Creates a Minttu Vite plugin for CSS processing.
 *
 * @param options - Configuration options for plugin behavior
 * @returns Vite plugin object
 */
function createMinttuPlugin(options: MinttuOptions = {}): VitePlugin {
	const { development = false } = options;

	// Determine the path to the core directory relative to this plugin file
	const pluginDir = new URL(".", import.meta.url).pathname;
	const corePath = `${pluginDir}core`;

	return {
		name: "@minttu/vite",
		enforce: "pre",

		configResolved(config: unknown): void {
			console.log("[minttu-vite] configResolved called");
			if (development) {
				console.log("[minttu-vite] Development mode enabled in configResolved");
			}
		},

		configureServer(server: unknown): void {
			console.log("[minttu-vite] configureServer called");
		},

		resolveId(id: string): string | null {
			console.log(`[minttu-vite] resolveId called with: ${id}`);

			if (id === "minttu") {
				console.log("[minttu-vite] Resolving minttu main import");
				return "virtual:minttu-main";
			}

			if (id.startsWith("minttu/")) {
				const subpath = id.replace("minttu/", "");
				console.log(`[minttu-vite] Resolving minttu subpath: ${subpath}`);
				return `virtual:minttu-${subpath}`;
			}

			return null;
		},

		load(id: string): string | null {
			console.log(`[minttu-vite] load called with: ${id}`);

			if (id === "virtual:minttu-main") {
				console.log("[minttu-vite] Loading minttu main CSS");
				return loadMinttuCSS("minttu", corePath);
			}

			if (id.startsWith("virtual:minttu-")) {
				const subpath = id.replace("virtual:minttu-", "");
				const importPath = `minttu/${subpath}`;
				console.log(`[minttu-vite] Loading ${importPath} CSS from bundle`);
				return loadMinttuCSS(importPath, corePath);
			}

			return null;
		},

		async transform(src: string, id: string, options?: unknown): Promise<{ code: string; map?: string } | null> {
			// Debug: log ALL transform calls to understand what files Vite is processing
			console.log(`[minttu-vite] Transform called with id: ${id}`);

			if (id.endsWith(".css")) {
				console.log(`[minttu-vite] CSS file detected: ${id}`);
				console.log(`[minttu-vite] isPotentialCssRootFile: ${isPotentialCssRootFile(id)}`);
				console.log(`[minttu-vite] File content preview: ${src.substring(0, 100)}...`);
				console.log(`[minttu-vite] Contains minttu import: ${src.includes("@import \"minttu")}`);
			}

			if (!isPotentialCssRootFile(id)) {
				return null;
			}

			if (!src.includes("@import \"minttu")) {
				return null;
			}

			console.log(`[minttu-vite] Processing CSS file: ${id}`);

			let transformedCSS = src;
			const importRegex = /@import\s+["']minttu(?:\/([^"']+))?["']\s*;?/g;

			transformedCSS = transformedCSS.replace(importRegex, (match, subpath) => {
				const importPath = subpath ? `minttu/${subpath}` : "minttu";
				const bundleCSS = loadMinttuCSS(importPath, corePath);

				if (development) {
					console.log(`[minttu-vite] Replacing ${match} with CSS from ${importPath} bundle`);
				}

				return bundleCSS;
			});

			return {
				code: transformedCSS,
				map: undefined,
			};
		},
	};
}

/**
 * Main plugin exports grouped at bottom following project conventions.
 */
export { createMinttuPlugin as minttu, type MinttuOptions };

/**
 * Default export for common usage patterns.
 */
export default createMinttuPlugin;
