# OpenCostCheck

[在线核对 · Try it](https://lihongwen677.github.io/OpenCostCheck/)　|　[Example workbook](example.xlsx)　|　[Report a problem](https://github.com/lihongwen677/OpenCostCheck/issues)　|　[MIT](LICENSE)

A bilingual, browser-based second check for construction estimates. It compares entered amounts with quantity × unit price and highlights repeated rows and unusual rates. No accounts, analytics, external scripts or uploads of worksheet data.

## Try the six-row example

Choose **English → Try example**. The example has three flagged rows and a net difference of **+20.00**. Export all rows to Excel to keep source row numbers, median rates, the selected threshold and reasons for review.

| Sheet row | What to check | Why |
| --- | --- | --- |
| 4 | Wall paint at 35 per m² | The group median is 20.5, more than 20% below this rate. Check specifications. |
| 5 | Wall paint, 10 × 20 | Matches row 2. Confirm whether these are separate locations. |
| 6 | Three locks at 120 | Entered 380, calculated 360. Check for an omitted fee. |

## Use your own data

1. Paste tab-separated cells or open an unencrypted .xlsx file. Use the first sheet, columns A–D or A–E. Optional header: Item / Unit / Quantity / Unit price / Amount. Omit the unit column for a four-column list.
2. Remove totals, blank headings and merged cells. Use one currency and consistent specifications. Paste formulas as values. Cached results may be stale. The app never recalculates formulas. Hidden rows are included.
3. Select a threshold and run the checks. Review the marked rows against the contract. Export includes all rows, even when filtered.

Each line is rounded to cents, halves away from zero. Net difference is entered minus calculated. Absolute differences reveal offsets. Invalid rows are excluded from totals. Later equal rows are flagged after normalizing names, units and numeric formatting. Rates are compared with the median of at least three positive rates per item and unit, including repeats. Only deviations strictly above the selected percentage are flagged. Repeated work may be legitimate. No automatic deductions.

## 中文操作指南

点击 **试用示例**，6 行中有 3 行待复核，净差额为 20 元。第 4 行单价偏高，第 5 行与第 2 行相同，第 6 行填报 380 元，复算为 360 元。点击 **导出全部结果** 获取带原行号的 Excel 明细。

1. 使用模拟模板，或复制 Excel 单元格。按「项目名称、单位、工程量、单价、合价」排列，也可整列省略单位。请把规格写进项目名称。
2. 只读第一张表，含隐藏行。删除合计行、合并单元格和多余标题，公式先粘贴为值。工具读取缓存值，无法判断缓存是否过期。
3. 同名同单位的正单价达到 3 个时，按中位价筛查，包含重复行。偏差严格超过阈值才标记。相同行仅标记后续出现的行。请核实部位、合同范围和计价依据后再作调整。

## Limits · 使用限制

Modern Chrome, Edge, Firefox or Safari with DecompressionStream (deflate-raw). Up to 5 MiB per file, 16 MiB of decoded XML and 10,000 data rows. Plain decimal numbers with optional comma thousands separators. No legacy .xls, embedded tabs, multiline cells, percentage conversion or currency conversion. For sensitive documents use an approved offline copy.

仅适合规范的明细表，文件最大 5 MiB，所读 XML 解压后最大 16 MiB，数据最多 10,000 行。使用普通十进制数。旧版 .xls、跨行文本及百分比、币种换算不支持。项目资料请按单位规定处理。

## Offline use and contributions

Download the repository ZIP, extract it and open index.html with audit.js and workbook.js in the same directory. Run **node --test audit.test.js** with Node 22 or newer. No package installation required.

To report an issue, include browser version, a small **synthetic** example and expected vs. actual results. Never attach real bills, client names or confidential prices. For changes to a rule, include a regression test.

离线使用请解压整个项目，保留两个脚本与网页同目录。反馈请提供浏览器版本、模拟数据、预期和实际结果，切勿上传真实清单。
