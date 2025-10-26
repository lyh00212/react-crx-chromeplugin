import Rect from "./rect";
import {
    clearPlaceholderElement,
    createPlaceholderElement,
} from "./placeholder";
import { placeMark, removeMarks } from "./marker";
import { isElementInIframe } from "./lib/utils";
import { Spacing as SpacingType } from "./type";

(function () {
    let active: boolean = false; // 是否处于测量模式（Ctrl 键按下）
    let hoveringElement: HTMLElement | null = null; // 当前鼠标悬停的元素
    let selectedElement: HTMLElement | null; // 被 Ctrl + 点击选中的元素
    let targetElement: HTMLElement | null; // 当前作为“目标”的悬停元素（用于对比）
    let delayedDismiss: boolean = false; // 是否延迟关闭（Shift 按下时）
    let delayedRef: ReturnType<typeof setTimeout> | null = null; // 延迟清理的定时器引用
    const iframeListeners: WeakMap<object, any> = new WeakMap(); // 存储iframe何其对应的事件监听器

    const Spacing: SpacingType = {
        start() {
            if (!document.body) {
                console.warn(
                    `Unable to initialise, document.body does not exist.`
                );
                return;
            }
            // 添加事件监听器给主窗口
            addEventListeners(window);

            const iframes = document.querySelectorAll("iframe");
            iframes.forEach((iframe) => {
                iframe.onload = () => {
                    // 获取 iframe 的 window 对象
                    const iframeWindow = iframe.contentWindow as any;
                    if (iframeWindow) {
                        addEventListeners(iframeWindow);
                    }
                };
                // 直接添加事件监听器（在 iframe 加载之前）
                const iframeWindow = iframe.contentWindow as any;
                if (iframeWindow) {
                    addEventListeners(iframeWindow);
                }
            });
        },

        stop() {
            // 添加事件监听器给主窗口
            removeEventListeners(window);

            const iframes = document.querySelectorAll("iframe");
            iframes.forEach((iframe) => {
                iframe.onload = () => {
                    const iframeWindow = iframe.contentWindow as any;
                    if (iframeWindow) {
                        removeEventListeners(iframeWindow);
                    }
                };
                const iframeWindow = iframe.contentWindow;
                if (iframeWindow) {
                    removeEventListeners(iframeWindow);
                }
            });
        },
    };

    // 统一添加事件处理函数
    const addEventListeners = (targetWindow: any) => {
        const handlers = {
            keydown: keyDownHandler,
            keyup: keyUpHandler,
            mousemove: cursorMoveHandler,
            mouseout: cursorLeaveHandler,
        };
        Object.entries(handlers).forEach(([event, handler]) => {
            targetWindow.addEventListener(event, handler);
        });
        iframeListeners.set(targetWindow, handlers);
    };

    // 统一添加事件处理函数
    const removeEventListeners = (targetWindow: any) => {
        const handlers = iframeListeners.get(targetWindow);
        if (handlers) {
            Object.entries(handlers).forEach(([event, handler]) => {
                targetWindow.removeEventListener(event, handler);
            });
            iframeListeners.delete(targetWindow);
        }
    };

    function keyDownHandler(e: KeyboardEvent) {
        if (delayedDismiss) {
            cleanUp();
            if (delayedRef) {
                clearTimeout(delayedRef);
                delayedRef = null;
            }
        }
        if (!hoveringElement) return;
        if (e.key === "Control" && !active) {
            e.preventDefault();
            active = true;
            setSelectedElement();
            preventPageScroll(true);
        }
        if (e.shiftKey) {
            delayedDismiss = true;
        }
    }

    function keyUpHandler(e: KeyboardEvent) {
        if (e.key === "Control" && active) {
            delayedRef = setTimeout(
                () => {
                    cleanUp();
                },
                delayedDismiss ? 5000 : 0
            );
        }
    }

    function cursorLeaveHandler(e: MouseEvent) {
        // relatedTarget：鼠标离开当前元素后，进入的下一个元素
        const to = e.relatedTarget as HTMLElement;
        // !to（relatedTarget 为 null）：鼠标离开当前元素后，没有进入任何其他元素（通常是移到了浏览器窗口外部）。
        // to.nodeName === "HTML"：鼠标离开当前元素后，进入的是 <html> 根标签（即页面最顶层容器），意味着鼠标离开了所有 “关注的元素”，回到了页面空白区域。
        if (!to || to.nodeName === "HTML") {
            hoveringElement = null;
            cleanUp();
        }
    }

    function cleanUp(): void {
        active = false;
        clearPlaceholderElement("selected");
        clearPlaceholderElement("target");
        delayedDismiss = false;
        selectedElement = null;
        targetElement = null;
        removeMarks();
        preventPageScroll(false);

        // 重新启用Token检测
        // window.postMessage({ type: "css-detector-enable" }, "*");
    }

    function cursorMoveHandler(e: MouseEvent) {
        // e.composedPath(): 获取事件传播路径上的所有元素
        if (typeof e.composedPath === "function") {
            hoveringElement = e.composedPath()[0] as HTMLElement;
        } else {
            // 回退到 target
            // e.target: 返回触发事件的最内层元素
            hoveringElement = e.target as HTMLElement;
        }
        if (!active) return;

        setTargetElement().then(() => {
            if (selectedElement !== null && targetElement !== null) {
                const selectedElementRect: DOMRect =
                    selectedElement.getBoundingClientRect();
                const targetElementRect: DOMRect =
                    targetElement.getBoundingClientRect();

                const selected: Rect = new Rect(selectedElementRect);
                const target: Rect = new Rect(targetElementRect);

                removeMarks();

                let top: number,
                    bottom: number,
                    left: number,
                    right: number,
                    outside: boolean;

                if (
                    selected.containing(target) ||
                    selected.inside(target) ||
                    selected.colliding(target)
                ) {
                    // 元素有交集
                    console.log(`containing || inside || colliding`);

                    top = Math.round(
                        Math.abs(
                            selectedElementRect.top - targetElementRect.top
                        )
                    );
                    bottom = Math.round(
                        Math.abs(
                            selectedElementRect.bottom -
                                targetElementRect.bottom
                        )
                    );
                    left = Math.round(
                        Math.abs(
                            selectedElementRect.left - targetElementRect.left
                        )
                    );
                    right = Math.round(
                        Math.abs(
                            selectedElementRect.right - targetElementRect.right
                        )
                    );
                    outside = false;
                } else {
                    console.log("outside");

                    top = Math.round(
                        Math.abs(
                            selectedElementRect.top - targetElementRect.bottom
                        )
                    );
                    bottom = Math.round(
                        Math.abs(
                            selectedElementRect.bottom - targetElementRect.top
                        )
                    );
                    left = Math.round(
                        Math.abs(
                            selectedElementRect.left - targetElementRect.right
                        )
                    );
                    right = Math.round(
                        Math.abs(
                            selectedElementRect.right - targetElementRect.left
                        )
                    );
                    outside = true;
                }
                // 判断当前元素是否在iframe中，是的话 top 需要加上 iframe 的 top 值，left 同
                const iframeEle = isElementInIframe(selectedElement);
                let iframeTop, iframeLeft;
                if (iframeEle) {
                    const { top: ifrTop, left: ifrLeft } =
                        iframeEle.getBoundingClientRect();
                    iframeTop = ifrTop;
                    iframeLeft = ifrLeft;
                }

                placeMark(selected, target, "top", `${top}px`, outside, {
                    iframeTop,
                    iframeLeft,
                });
                placeMark(selected, target, "bottom", `${bottom}px`, outside, {
                    iframeTop,
                    iframeLeft,
                });
                placeMark(selected, target, "left", `${left}px`, outside, {
                    iframeTop,
                    iframeLeft,
                });
                placeMark(selected, target, "right", `${right}px`, outside, {
                    iframeTop,
                    iframeLeft,
                });
            }
        });
    }

    function setSelectedElement(): void {
        if (hoveringElement && hoveringElement !== selectedElement) {
            selectedElement = hoveringElement;
            clearPlaceholderElement("selected");
            createPlaceholderElement("selected", selectedElement, "red");
        }
    }

    function setTargetElement(): Promise<void> {
        return new Promise((resolve) => {
            if (
                active &&
                hoveringElement &&
                hoveringElement !== selectedElement &&
                hoveringElement !== targetElement
            ) {
                targetElement = hoveringElement;
                clearPlaceholderElement("target");
                createPlaceholderElement("target", targetElement, "blue");
                resolve();
            }
        });
    }

    function preventPageScroll(active: boolean): void {
        if (active) {
            window.addEventListener(
                "DOMMouseScroll",
                scrollingPreventDefault,
                false
            );
            window.addEventListener("wheel", scrollingPreventDefault, {
                passive: false,
            });
            window.addEventListener("mousewheel", scrollingPreventDefault, {
                passive: false,
            });
        } else {
            window.removeEventListener(
                "DOMMouseScroll",
                scrollingPreventDefault
            );
            window.removeEventListener("wheel", scrollingPreventDefault);
            window.removeEventListener("mousewheel", scrollingPreventDefault);
        }
    }

    function scrollingPreventDefault(e: Event): void {
        e.preventDefault();
    }

    // 监听来自其他内容脚本的消息
    window.addEventListener("message", (event) => {
        // 确保消息来自自己的脚本
        if (event.source !== window) return;

        if (event.data.type && event.data.type === "spacing-mouse-move") {
            cursorMoveHandler((window as any).mouseEventEle);
        }
        if (event.data.type && event.data.type === "spacing-mouse-out") {
            cursorLeaveHandler((window as any).mouseEventEle);
        }

        if (event.data.type && event.data.type === "spacing-destroy") {
            Spacing.stop();
        }
    });
    Spacing.start();
})();
