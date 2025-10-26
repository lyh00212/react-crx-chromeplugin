import path from "node:path";
import { crx } from "@crxjs/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import zip from "vite-plugin-zip-pack";
import manifest from "./manifest.config.js";
import { name, version } from "./package.json";
// import { devJsProxyPlugin } from "./vite.plugins";

export default defineConfig(({ command }) => {
    // 基础配置（开发和构建共享）
    const baseConfig = {
        resolve: {
            alias: {
                "@": `${path.resolve(__dirname, "src")}`,
            },
        },
        plugins: [
            react(),
            // devJsProxyPlugin(),
            crx({ manifest }),
            zip({
                outDir: "release",
                outFileName: `crx-${name}-${version}.zip`,
            }),
        ],
        server: {
            cors: {
                origin: [/chrome-extension:\/\//],
            },
        },
    };

    // 构建模式下的配置（仅 build 时生效）
    if (command === "build") {
        return {
            ...baseConfig,
            build: {
                outDir: "dist",
                rollupOptions: {
                    input: {
                        popup: path.resolve(__dirname, "src/popup/index.html"),
                        imageEdit: path.resolve(
                            __dirname,
                            "src/imageEdit/index.html"
                        ),
                        // 添加 spaceDetector 作为独立入口
                        spaceDetector: path.resolve(
                            __dirname,
                            "src/spaceDetector/index.ts"
                        ),
                    },
                    output: {
                        // 确保 spaceDetector 输出路径固定（便于后续引用）
                        entryFileNames: (chunkInfo) => {
                            if (chunkInfo.name === "spaceDetector") {
                                return "src/spaceDetector/index.js"; // 固定输出路径
                            }
                            return "assets/[name]-[hash].js"; // 其他文件正常哈希
                        },
                    },
                },
            },
        };
    }

    // 开发模式下的配置（无 rollupOptions）
    return baseConfig;
});
