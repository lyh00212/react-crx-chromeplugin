import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import "tui-color-picker/dist/tui-color-picker.css";
import "tui-image-editor/dist/tui-image-editor.css";
import ImageEditor from "tui-image-editor";
import { customTheme, localeCN } from "./imageOptions";

// 配置模板（只读）
const baseOptions = {
    includeUI: {
        menuBarPosition: "bottom",
        locale: localeCN,
        theme: customTheme,
    },
    cssMaxWidth: 700,
    cssMaxHeight: 500,
    selectionStyle: {
        cornerSize: 20,
        rotatingPointOffset: 70,
    },
};

interface LocalImg {
    [key: string]: string;
}

interface ImageEditorRef {
    downloadImg: () => void;
}

const SnapImageEditor = forwardRef<ImageEditorRef>((_, ref) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const imgContent = useRef<ImageEditor | null>(null);

    const downloadImg = () => {
        if (!imgContent.current) return;
        const imgData = imgContent.current.toDataURL();
        const a = document.createElement("a");
        a.href = imgData;
        a.download = "snapshot-editor-image.png";
        a.click();
    };

    useImperativeHandle(ref, () => ({ downloadImg }), []);

    useEffect(() => {
        const init = async () => {
            const result: LocalImg = await chrome.storage.local.get("image");
            const imageUrl = result.image;

            if (!imageUrl || !editorRef.current) return;

            // 创建专属配置
            const finalOptions = {
                ...baseOptions,
                includeUI: {
                    ...baseOptions.includeUI,
                    loadImage: {
                        path: imageUrl,
                        name: "预览图片",
                    },
                },
            };

            // 销毁旧实例
            if (imgContent.current) {
                imgContent.current.destroy();
            }

            imgContent.current = new ImageEditor(
                editorRef.current,
                finalOptions
            );
        };

        init();

        return () => {
            if (imgContent.current) {
                imgContent.current.destroy();
                imgContent.current = null;
            }
        };
    }, []); // 仅执行一次

    return <div id="tui-image-editor" ref={editorRef}></div>;
});

export default SnapImageEditor;
