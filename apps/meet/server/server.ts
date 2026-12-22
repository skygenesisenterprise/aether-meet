import http from "node:http";
import { config } from "dotenv";
import next from "next";
import packageInfo from "../package.json";

config({ path: ".env" });
const PORT = Number.parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production";

// Next 16 defaults the dev bundler to Turbopack even for a custom server.
// Webpack is pinned unless TURBOPACK=1 is explicitly requested.
if (dev && process.env.TURBOPACK !== "1") {
	process.env.TURBOPACK = "";
}

const app = next({ dev, turbopack: process.env.TURBOPACK === "1" });
const handle = app.getRequestHandler();

void app.prepare().then(() => {
	try {
		console.log("Running Aether Meet version:", packageInfo.version);
		const server = http.createServer((req, res) => {
			handle(req, res);
		});
		server.listen(PORT, HOST);
		console.log(`Server started on: http://${HOST}:${PORT}`);
	} catch (error) {
		console.error("Main Server Error", error);
	}
});
