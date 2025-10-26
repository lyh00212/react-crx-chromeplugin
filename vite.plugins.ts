import { Plugin } from "vite";
import fs from "fs";
import path from "path";

export function devJsProxyPlugin(): Plugin {
    return {
        name: "dev-js-proxy-plugin",
        configureServer(server) {
            return () => {
                console.log(server, "---------");

                server.middlewares.use(async (req, res, next) => {
                    const url = req.url;

                    // 🎯 拦截对 index.js 的请求
                    console.log(url, "-------------------");

                    if (url?.includes("/src/spaceDetector/index.js")) {
                        try {
                            const tsPath = path.resolve(
                                __dirname,
                                "src/spaceDetector/index.ts"
                            );
                            const exists = fs.existsSync(tsPath);
                            if (!exists) {
                                res.writeHead(404);
                                res.end("File not found");
                                return;
                            }

                            // 使用 Vite 编译 .ts → .js
                            const code = await server.transformRequest(tsPath, {
                                ssr: false,
                            });
                            if (!code) {
                                res.writeHead(500);
                                res.end("Transform failed");
                                return;
                            }

                            res.writeHead(200, {
                                "Content-Type":
                                    "application/javascript; charset=utf-8",
                                "Cache-Control": "no-cache",
                            });
                            res.end(code);
                            return;
                        } catch (e) {
                            console.error("[Dev JS Proxy] Transform error:", e);
                            res.writeHead(500);
                            res.end("Internal Server Error");
                            return;
                        }
                    }

                    next();
                });
            };
        },
    };
}
