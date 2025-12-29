import React, { useState } from "react";
import { Button, Input, Card, Space, Table, Radio } from "antd";
import { ChromeOutlined, DownloadOutlined } from "@ant-design/icons";
import * as XLSX from "xlsx";

const { TextArea } = Input;

const LocalStorageReader: React.FC = () => {
    const [targetUrl, setTargetUrl] = useState<string>(
        "https://www.example.com/"
    );
    const [storageKey, setStorageKey] = useState<string>("");
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [tableData, setTableData] = useState<
        { key: string; value: string; id: number; url?: string }[]
    >([]);
    const [searchMode, setSearchMode] = useState<"custom" | "default">(
        "custom"
    );

    // 预设的默认URL列表
    const defaultUrls = [
        "https://www.doubao.com/chat/34399188261841410",
        "https://leetcode.cn/studyplan/top-100-liked/",
        "https://blog.csdn.net/qq1195566313/category_11559497.html",
    ];

    const handleReadLocalStorage = async () => {
        setLoading(true);
        setResult(null);
        setTableData([]);

        try {
            if (searchMode === "default") {
                // 默认模式：获取所有预设URL的localStorage
                const allResults = [];

                for (const url of defaultUrls) {
                    try {
                        const response = await chrome.runtime.sendMessage({
                            action: "readLocalStorage",
                            url: url,
                            key: storageKey || null,
                        });

                        if (response.success) {
                            console.log(
                                `读取 ${url} 的LocalStorage结果:`,
                                response.data
                            );

                            // 将结果转换为表格数据，并添加URL信息
                            if (
                                response.data &&
                                typeof response.data === "object"
                            ) {
                                const data = Object.entries(response.data).map(
                                    ([key, value], index) => ({
                                        key: key,
                                        value:
                                            value === null
                                                ? "null"
                                                : value === undefined
                                                ? "undefined"
                                                : String(value),
                                        id: allResults.length + index,
                                        url: url,
                                    })
                                );
                                allResults.push(...data);
                            } else if (storageKey) {
                                // 如果指定了特定key，则显示单个键值对
                                allResults.push({
                                    key: storageKey,
                                    value:
                                        response.data === null
                                            ? "null"
                                            : String(response.data),
                                    id: allResults.length,
                                    url: url,
                                });
                            }
                        } else {
                            console.error(`读取 ${url} 失败:`, response.error);
                        }
                    } catch (error) {
                        console.error(`读取 ${url} 时出错:`, error);
                    }
                }

                setTableData(allResults);
                setResult(allResults);
            } else {
                // 自定义模式：获取单个URL的localStorage
                const response = await chrome.runtime.sendMessage({
                    action: "readLocalStorage",
                    url: targetUrl,
                    key: storageKey || null,
                });

                if (response.success) {
                    setResult(response.data);
                    console.log("LocalStorage读取结果:", response.data);

                    // 将结果转换为表格数据
                    if (response.data && typeof response.data === "object") {
                        const data = Object.entries(response.data).map(
                            ([key, value], index) => ({
                                key: key,
                                value:
                                    value === null
                                        ? "null"
                                        : value === undefined
                                        ? "undefined"
                                        : String(value),
                                id: index,
                            })
                        );
                        setTableData(data);
                    } else if (storageKey) {
                        // 如果指定了特定key，则显示单个键值对
                        setTableData([
                            {
                                key: storageKey,
                                value:
                                    response.data === null
                                        ? "null"
                                        : String(response.data),
                                id: 0,
                            },
                        ]);
                    }
                } else {
                    console.error("读取LocalStorage失败:", response.error);
                    setResult({ error: response.error || "Unknown error" });
                }
            }
        } catch (error) {
            console.error("发送消息失败:", error);
            setResult({
                error: error instanceof Error ? error.message : "Unknown error",
            });
        } finally {
            setLoading(false);
        }
    };

    // 导出Excel文件
    const exportToExcel = () => {
        if (tableData.length === 0) {
            alert("没有数据可导出");
            return;
        }

        // 准备导出数据，移除id字段，只保留需要的列，并截断过长的值
        const exportData = tableData.map(({ key, value, url }) => {
            // 限制value长度以避免Excel文本长度限制
            const truncatedValue =
                value && value.length > 30000
                    ? value.substring(0, 30000) + "...[截断]"
                    : value;

            if (searchMode === "default" && url) {
                return { URL: url, Key: key, Value: truncatedValue };
            } else {
                return { Key: key, Value: truncatedValue };
            }
        });

        // 创建工作簿和工作表
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "LocalStorage数据");

        // 生成并下载Excel文件
        XLSX.writeFile(
            wb,
            `localStorage_${new Date().toISOString().slice(0, 19)}.xlsx`
        );
    };

    return (
        <Card
            title="LocalStorage读取器"
            style={{ width: "100%" }}
            extra={<ChromeOutlined />}
        >
            <Space direction="vertical" style={{ width: "100%" }}>
                <div>
                    <div style={{ marginBottom: 8 }}>搜索模式:</div>
                    <Radio.Group
                        value={searchMode}
                        onChange={(e) => setSearchMode(e.target.value)}
                        style={{ marginBottom: 16 }}
                    >
                        <Radio value="custom">自定义搜索</Radio>
                        <Radio value="default">默认搜索（预设URL）</Radio>
                    </Radio.Group>
                </div>

                {searchMode === "custom" && (
                    <div>
                        <div style={{ marginBottom: 8 }}>目标网站URL:</div>
                        <Input
                            value={targetUrl}
                            onChange={(e) => setTargetUrl(e.target.value)}
                            placeholder="请输入目标网站URL"
                        />
                    </div>
                )}

                {searchMode === "default" && (
                    <div>
                        <div style={{ marginBottom: 8 }}>预设URL列表:</div>
                        <div
                            style={{
                                padding: "8px",
                                backgroundColor: "#f5f5f5",
                                borderRadius: "4px",
                                maxHeight: "100px",
                                overflowY: "auto",
                            }}
                        >
                            {defaultUrls.map((url, index) => (
                                <div
                                    key={index}
                                    style={{
                                        marginBottom: "4px",
                                        fontSize: "12px",
                                    }}
                                >
                                    {index + 1}. {url}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div>
                    <div style={{ marginBottom: 8 }}>
                        LocalStorage Key (可选):
                    </div>
                    <Input
                        value={storageKey}
                        onChange={(e) => setStorageKey(e.target.value)}
                        placeholder="留空则读取全部LocalStorage"
                    />
                </div>

                <Button
                    type="primary"
                    onClick={handleReadLocalStorage}
                    loading={loading}
                    disabled={loading}
                >
                    {searchMode === "default"
                        ? "批量读取预设URL"
                        : "读取LocalStorage"}
                </Button>

                {result && (
                    <div style={{ width: "100%" }}>
                        <div
                            style={{
                                marginBottom: 8,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <span>读取结果:</span>
                            <Button
                                type="primary"
                                icon={<DownloadOutlined />}
                                onClick={exportToExcel}
                                size="small"
                            >
                                导出Excel
                            </Button>
                        </div>

                        {tableData.length > 0 ? (
                            <Table
                                dataSource={tableData}
                                columns={
                                    searchMode === "default"
                                        ? [
                                              {
                                                  title: "URL",
                                                  dataIndex: "url",
                                                  key: "url",
                                                  width: "30%",
                                              },
                                              {
                                                  title: "Key",
                                                  dataIndex: "key",
                                                  key: "key",
                                                  width: "30%",
                                              },
                                              {
                                                  title: "Value",
                                                  dataIndex: "value",
                                                  key: "value",
                                                  width: "40%",
                                              },
                                          ]
                                        : [
                                              {
                                                  title: "Key",
                                                  dataIndex: "key",
                                                  key: "key",
                                                  width: "40%",
                                              },
                                              {
                                                  title: "Value",
                                                  dataIndex: "value",
                                                  key: "value",
                                                  width: "60%",
                                              },
                                          ]
                                }
                                rowKey="id"
                                pagination={{ pageSize: 10 }}
                            />
                        ) : (
                            <TextArea
                                value={JSON.stringify(result, null, 2)}
                                rows={8}
                                readOnly
                                style={{
                                    fontFamily: "monospace",
                                    fontSize: "12px",
                                }}
                            />
                        )}
                    </div>
                )}
            </Space>
        </Card>
    );
};

export default LocalStorageReader;
