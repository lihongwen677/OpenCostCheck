# OpenCostCheck

Offline line-item checker for construction estimates. Paste four tab-separated columns from a spreadsheet and compare each reported amount with quantity × unit price. No server or dependencies.

## 使用
下载 index.html，用现代浏览器打开。点击「载入示例」试用，再清空并从 Excel 复制四列（项目名称、工程量、单价、合价），不含表头。点击「核对金额」。

每行按十进制计算，乘积和填报合价分别四舍五入到分。净差额为有效行填报金额减计算金额之和。正负差额可能抵消，请逐行复核。支持负数和英文千分位。不支持跨行单元格、货币符号或含税折扣换算。仅检查算术一致性。

## 手动验证
- 内置示例应有一行差异，地砖铺贴应为 760.00 元，净差额为 20.00 元。
- 工程量 1、单价 1.005、合价 1.01 应一致。
- 空白单价应提示无效，且该行不计入净差额。

MIT License
