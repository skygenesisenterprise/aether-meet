/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

// Turbopack and webpack need the same module resolution: the monorepo packages
// are imported from source, and the linked design system carries its own React
// copy that must be pinned to this app's instance.
const turbopackAliases = {
	"@aether-meet/server": "../../packages/server/src",
	react: "./node_modules/react",
	"react-dom": "./node_modules/react-dom",
};

const webpackAliases = {
	...turbopackAliases,
	"@aether-meet/server": path.resolve(__dirname, "../../packages/server/src"),
	react: path.resolve(__dirname, "node_modules/react"),
	"react-dom": path.resolve(__dirname, "node_modules/react-dom"),
};

const useTurbopack = Boolean(process.env.TURBOPACK);
const isDevelopment = process.env.NODE_ENV === "development";

/** @type {import("next").NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	devIndicators: false,
	transpilePackages: ["@aether-meet/server"],
	/**
	 * The client container serves the frontend and proxies every `/api/*` call to
	 * the API container (API_INTERNAL_URL). `beforeFiles` runs before route
	 * matching. The API container uses the same config for its own routes, so
	 * the proxy is skipped there to avoid a rewrite loop.
	 */
	async rewrites() {
		if (process.env.AETHER_MEET_ROLE === "api") return [];
		const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://api:4000";
		return {
			beforeFiles: [
				{
					source: "/api/:path*",
					destination: `${apiInternalUrl}/api/:path*`,
				},
			],
			afterFiles: [],
			fallback: [],
		};
	},
	turbopack: {
		resolveAlias: turbopackAliases,
	},
	...(useTurbopack
		? {}
		: {
				webpack: (config) => {
					Object.assign(config.resolve.alias, webpackAliases);
					return config;
				},
			}),
	async headers() {
		return [
			{
				source: "/_next/static/:path*",
				headers: [
					{
						// Production chunks are content-hashed and safe to cache
						// forever. Development chunks are rebuilt on every edit.
						key: "Cache-Control",
						value: isDevelopment
							? "no-store, must-revalidate"
							: "public, max-age=31536000, immutable",
					},
				],
			},
			{
				source: "/:path*",
				headers: [
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
					{
						key: "Referrer-Policy",
						value: "strict-origin-when-cross-origin",
					},
					...(!isDevelopment
						? [{ key: "X-Content-Type-Options", value: "nosniff" }]
						: []),
				],
			},
		];
	},
};

export default nextConfig;
