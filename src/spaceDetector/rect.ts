export default class Rect {
    top: number;
    left: number;
    width: number;
    height: number;
    right: number;
    bottom: number;

    constructor(rect: DOMRect) {
        this.top = rect.top;
        this.left = rect.left;
        this.width = rect.width;
        this.height = rect.height;
        this.right = rect.right;
        this.bottom = rect.bottom;
    }

    // 是否相交
    colliding(other: Rect) {
        // return true - 矩形发生碰撞
        return !(
            this.top > other.bottom ||
            this.right < other.left ||
            this.bottom < other.top ||
            this.left > other.right
        );
    }

    // 当前rect是否完全包含other
    containing(other: Rect) {
        return (
            this.left <= other.left &&
            other.left < this.width &&
            this.top <= other.top &&
            other.top < this.height
        );
    }

    // 当前rect是否被other包含
    inside(other: Rect) {
        return (
            other.top <= this.top &&
            this.top <= other.bottom &&
            other.top <= this.bottom &&
            this.bottom <= other.bottom &&
            other.left <= this.left &&
            this.left <= other.right &&
            other.left <= this.right &&
            this.right <= other.right
        );
    }
}
