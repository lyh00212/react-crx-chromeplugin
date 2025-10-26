import Rect from "./rect";
import { LineBorder, Direction } from "./type";

function createLine(
    width: number,
    height: number,
    top: number,
    left: number,
    text: string,
    border: LineBorder = "none",
    iframeRect: any
): void {
    const marker: HTMLSpanElement = document.createElement("span");
    marker.style.backgroundColor = "red";
    marker.style.position = "fixed";
    marker.classList.add(`spacing-js-marker`);
    marker.style.width = `${width}px`;
    marker.style.height = `${height}px`;
    // 竖线
    if (border === "x") {
        marker.style.borderLeft = "1px solid rgba(255, 255, 255, .8)";
        marker.style.borderRight = "1px solid rgba(255, 255, 255, .8)";
    }
    // 横线
    if (border === "y") {
        marker.style.borderTop = "1px solid rgba(255, 255, 255, .8)";
        marker.style.borderBottom = "1px solid rgba(255, 255, 255, .8)";
    }

    marker.style.pointerEvents = "none";
    if (iframeRect.iframeTop) {
        top += iframeRect.iframeTop;
    }
    if (iframeRect.iframeLeft) {
        left += iframeRect.iframeLeft;
    }
    marker.style.top = `${top}px`;
    marker.style.left = `${left}px`;
    marker.style.zIndex = "9998";
    marker.style.boxSizing = "content-box";

    const value: HTMLSpanElement = document.createElement("span");
    value.classList.add(`spacing-js-value`);
    value.style.backgroundColor = "red";
    value.style.color = "white";
    value.style.fontSize = "10px";
    value.style.display = "inline-block";
    value.style.fontFamily = "Helvetica, sans-serif";
    value.style.fontWeight = "bold";
    value.style.borderRadius = "20px";
    value.style.position = "fixed";
    value.style.width = "42px";
    value.style.lineHeight = "15px";
    value.style.height = "16px";
    value.style.textAlign = "center";
    value.style.zIndex = "10000";
    value.style.pointerEvents = "none";
    value.style.boxSizing = "content-box";
    value.innerText = text;

    if (border === "x") {
        let topOffset = top + height / 2 - 7;

        if (topOffset > document.documentElement.clientHeight - 20) {
            topOffset = document.documentElement.clientHeight - 20;
        }
        if (topOffset < 0) {
            topOffset = 6;
        }
        value.style.top = `${topOffset}px`;
        value.style.left = `${left + 6}px`;
    } else if (border === "y") {
        let leftOffset = left + width / 2 - 20;

        if (leftOffset > document.documentElement.clientWidth - 48) {
            leftOffset = document.documentElement.clientWidth - 48;
        }
        if (leftOffset < 0) {
            leftOffset = 6;
        }
        value.style.top = `${top + 6}px`;
        value.style.left = `${leftOffset}px`;
    }
    document.body.appendChild(marker);
    document.body.appendChild(value);
}

export function placeMark(
    rect1: Rect,
    rect2: Rect,
    direction: Direction,
    value: string,
    edgeToEdge: boolean = false,
    iframeRect: any
): void {
    // 提取通用计算逻辑：获取两矩形的重叠中点（水平/垂直）
    const getHorizontalMidpoint = () =>
        Math.floor(
            (Math.min(rect1.right, rect2.right) +
                Math.max(rect1.left, rect2.left)) /
                2
        );

    const getVerticalMidpoint = () =>
        Math.floor(
            (Math.min(rect1.bottom, rect2.bottom) +
                Math.max(rect1.top, rect2.top)) /
                2
        );

    // 定义线的参数（统一结构，避免重复声明变量）
    let lineParams = {
        width: 1,
        height: 1,
        top: 0,
        left: 0,
        axis: "y" as "x" | "y", // 线的方向轴（x/y）
    };

    // 根据方向计算线的参数
    switch (direction) {
        case "top":
            // 垂直方向的线（默认宽度1px）
            lineParams.width = 1;
            lineParams.axis = "x";

            if (edgeToEdge) {
                // 边缘到边缘模式：检查是否可绘制
                if (
                    rect1.bottom <= rect2.top ||
                    rect1.right <= rect2.left ||
                    rect1.left >= rect2.right
                ) {
                    return; // 不满足条件则退出
                }
                lineParams.height = Math.abs(rect1.top - rect2.bottom);
                lineParams.top = Math.min(rect2.bottom, rect1.top);
            } else {
                // 默认模式：两元素上边缘距离
                lineParams.height = Math.abs(rect1.top - rect2.top);
                lineParams.top = Math.min(rect1.top, rect2.top);
            }
            lineParams.left = getHorizontalMidpoint(); // 水平中点
            break;

        case "right":
            // 水平方向的线（默认高度1px）
            lineParams.height = 1;
            lineParams.axis = "y";

            if (edgeToEdge) {
                if (
                    rect1.left >= rect2.right ||
                    rect1.bottom <= rect2.top ||
                    rect1.top >= rect2.bottom
                ) {
                    return;
                }
                lineParams.width = Math.abs(rect1.right - rect2.left);
                lineParams.left = Math.min(rect1.right, rect2.left);
            } else {
                lineParams.width = Math.abs(rect1.right - rect2.right);
                lineParams.left = Math.min(rect1.right, rect2.right);
            }
            lineParams.top = getVerticalMidpoint(); // 垂直中点
            break;

        case "bottom":
            // 垂直方向的线（默认宽度1px）
            lineParams.width = 1;
            lineParams.axis = "x";

            if (edgeToEdge) {
                // 只关心 x 轴上的投影是否相交
                // 它们不相交的条件是：
                // ① rect1 完全在 rect2 左边	-----   right1 < left2
                // ② rect1 完全在 rect2 右边    -----   left1 > right2
                // rect2.bottom < rect1.top：为了确保 rect2 在 rect1 上方（rect1 不在 rect2 上方，不能画“底部”间距线）
                if (
                    rect2.bottom <= rect1.top ||
                    rect1.right <= rect2.left ||
                    rect1.left >= rect2.right
                ) {
                    return;
                }
                lineParams.height = Math.abs(rect1.bottom - rect2.top);
                lineParams.top = Math.min(rect1.bottom, rect2.top);
            } else {
                lineParams.height = Math.abs(rect1.bottom - rect2.bottom);
                lineParams.top = Math.min(rect1.bottom, rect2.bottom);
            }
            lineParams.left = getHorizontalMidpoint(); // 水平中点
            break;
        case "left":
            // 水平方向的线
            lineParams.height = 1;
            lineParams.axis = "y";
            if (edgeToEdge) {
                if (
                    rect1.bottom <= rect2.top ||
                    rect1.top >= rect2.bottom ||
                    rect1.right <= rect2.left
                ) {
                    return;
                }
                lineParams.width = Math.abs(rect1.left - rect2.right);
                lineParams.left = Math.min(rect1.left, rect2.right);
            } else {
                lineParams.width = Math.abs(rect1.left - rect2.left);
                lineParams.left = Math.min(rect1.left, rect2.left);
            }
            lineParams.top = getVerticalMidpoint();
            break;
        default:
            break;
    }

    // 绘制线（统一调用，避免重复代码）
    createLine(
        lineParams.width,
        lineParams.height,
        lineParams.top,
        lineParams.left,
        value,
        lineParams.axis,
        iframeRect
    );
}

export function removeMarks(): void {
    document
        .querySelectorAll<HTMLSpanElement>(".spacing-js-marker")
        .forEach((element) => element.remove());
    document
        .querySelectorAll<HTMLSpanElement>(".spacing-js-value")
        .forEach((element) => element.remove());
}
