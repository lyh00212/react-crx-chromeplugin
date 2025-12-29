/**
 * 安全无感读取目标网站的LocalStorage（Chrome 扩展最佳实践）
 * @param {string} targetUrl 目标网站URL（需在host_permissions中声明）
 * @param {string|null} storageKey 可选：指定读取的LocalStorage key
 * @returns {object|null} LocalStorage数据（失败返回null）
 */
async function readTargetLocalStorage(
    targetUrl: string,
    storageKey: string | null = null
) {
    let windowId: number | undefined;

    try {
        // 1. 创建最小化窗口（使用最小尺寸和隐藏配置）
        const createdWindow = (await chrome.windows.create({
            url: targetUrl,
            type: "popup",
            width: 1,
            height: 1,
            left: -10, // 移动窗口到屏幕外
            top: -10,
            focused: false,
        })) as chrome.windows.Window;

        if (
            !createdWindow.id ||
            !createdWindow.tabs ||
            !createdWindow.tabs[0] ||
            !createdWindow.tabs[0].id
        ) {
            throw new Error("Failed to create window with valid tab");
        }

        windowId = createdWindow.id!;
        const tabId = createdWindow.tabs![0].id!;

        // 2. 等待窗口加载完成
        await new Promise<void>((resolve, reject) => {
            const listener = (
                updatedTabId: number,
                changeInfo: { [key: string]: any }
            ) => {
                if (
                    changeInfo.status === "complete" &&
                    updatedTabId === tabId
                ) {
                    clearTimeout(timeoutId);
                    chrome.tabs.onUpdated.removeListener(listener);
                    resolve();
                }
            };

            const timeoutId = setTimeout(() => {
                chrome.tabs.onUpdated.removeListener(listener);
                reject(new Error("Window loading timeout"));
            }, 15000); // 增加超时时间

            chrome.tabs.onUpdated.addListener(listener);
        });

        // 3. 注入脚本读取LocalStorage
        const results = await chrome.scripting.executeScript({
            target: { tabId },
            func: (key: string | null) => {
                if (key) return { [key]: localStorage.getItem(key) };
                // 返回所有localStorage键值对
                const allItems: { [key: string]: string | null } = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k) {
                        allItems[k] = localStorage.getItem(k);
                    }
                }
                return allItems;
            },
            args: [storageKey],
        });

        // 4. 立即关闭窗口
        if (windowId) {
            await chrome.windows.remove(windowId);
        }

        const localStorageData = results[0].result;
        console.log(`读取${targetUrl}的LocalStorage：`, localStorageData);

        return localStorageData;
    } catch (error) {
        console.error("读取失败:", error);

        // 确保在出错时也关闭窗口
        if (windowId) {
            try {
                await chrome.windows.remove(windowId);
            } catch (closeError) {
                console.error("关闭窗口时出错:", closeError);
            }
        }

        return null;
    }
}

// ✅ 正确触发方式：仅在用户点击图标时执行
chrome.action.onClicked.addListener(() => {
    readTargetLocalStorage("https://www.example.com", null);
});

// 通过消息机制接收来自其他组件的请求
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    console.log("收到消息:", request);

    if (request.action === "readLocalStorage") {
        // 异步处理并返回true以保持消息通道开放
        readTargetLocalStorage(request.url, request.key || null)
            .then((result) => {
                console.log("LocalStorage读取结果:", result);
                sendResponse({ success: true, data: result });
            })
            .catch((error) => {
                console.error("读取LocalStorage时出错:", error);
                sendResponse({
                    success: false,
                    error:
                        error instanceof Error
                            ? error.message
                            : "Unknown error",
                });
            });

        // 返回true表示异步发送响应
        return true;
    }
});

export { readTargetLocalStorage };
