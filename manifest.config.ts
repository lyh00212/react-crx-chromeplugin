import { defineManifest } from "@crxjs/vite-plugin";
import pkg from "./package.json";

export default defineManifest({
    manifest_version: 3,
    name: pkg.name,
    version: pkg.version,
    icons: {
        16: "public/icon.png",
        19: "public/icon.png",
        38: "public/icon.png",
        48: "public/icon.png",
        128: "public/icon.png",
    },
    action: {
        default_title: "Liumou Pluginn",
        default_icon: {
            48: "public/logo.png",
        },
        default_popup: "src/popup/index.html",
    },
    permissions: [
        "sidePanel",
        "activeTab",
        "tabs",
        "windows",
        "alarms",
        "commands",
        "storage",
        "contextMenus",
        "scripting",
    ],
    content_scripts: [
        {
            js: ["src/content/content.ts"],
            matches: ["https://*/*"],
        },
    ],
    host_permissions: ["http://*/*", "https://*/*"],
    background: {
        service_worker: "src/background/service-worker.ts",
        type: "module",
    },
    web_accessible_resources: [
        {
            resources: [
                "src/imageEdit/index.html",
                "src/cssDetector/cssDetector.js",
                "src/cssDetector/cssDetector.css",
                "src/spaceDetector/index.js",
            ],
            matches: ["<all_urls>"],
            use_dynamic_url: true,
        },
    ],
    commands: {
        "screenshot-selected-area": {
            suggested_key: {
                default: "Ctrl+Shift+Z",
                windows: "Ctrl+Shift+Z",
                mac: "Command+Shift+Z",
            },
            description: "截取所选区域",
        },
        "screenshot-full-screen": {
            suggested_key: {
                default: "Ctrl+Shift+X",
                windows: "Ctrl+Shift+X",
                mac: "Command+Shift+X",
            },
            description: "截取全屏",
        },
        "css-detector": {
            suggested_key: {
                default: "Ctrl+Shift+P",
                windows: "Ctrl+Shift+P",
                mac: "Command+Shift+P",
            },
            description: "css样式检测",
        },
        "space-detector": {
            suggested_key: {
                default: "Ctrl+Shift+K",
                windows: "Ctrl+Shift+K",
                mac: "Command+Shift+K",
            },
            description: "间距检测",
        },
    },
    side_panel: {
        default_path: "src/sidepanel/index.html",
    },
});
