// 内容脚本中请求读取其他网站的LocalStorage数据
async function requestLocalStorageFromBackground(url: string, key?: string) {
    try {
        const response = await chrome.runtime.sendMessage({
            action: "readLocalStorage",
            url: url,
            key: key,
        });

        if (response.success) {
            console.log(`从 ${url} 读取的LocalStorage数据:`, response.data);
            return response.data;
        } else {
            console.error("读取LocalStorage失败");
            return null;
        }
    } catch (error) {
        console.error("发送消息到background失败:", error);
        return null;
    }
}

// 示例：在内容脚本中调用此函数
// 注意：由于权限限制，这只能用于与当前网站同源的URL
// requestLocalStorageFromBackground(window.location.origin);

export { requestLocalStorageFromBackground };
