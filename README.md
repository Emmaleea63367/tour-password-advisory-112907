# 导览机构的口令暴露通报与分域补验

合成候选通报、本地身份版本以及独立确认回执。数据仅使用随机代号。 所有地点、身份和记录均用于本地合成联调。

## 本地来源接口

运行环境为 Node.js 22.23.4，使用内置模块，无需安装包或连接外部服务。每个来源可以启动自己的本机进程，来源名称为 `advisories`、`local-identities`、`confirmation`。下面的命令启动其中一个来源。

```sh
node lab.mjs advisories 4310
curl http://127.0.0.1:4310/records
```

`GET /records` 返回该来源登记的原始记录。每条记录的 `id` 用于在当前来源内引用，`kind` 标记记录类型。查询接口为 `POST /calls/操作名`，JSON 请求体由字符串字段 `key` 指定对应记录。属于同一个查询键的回执按资料里的顺序返回，复跑测试时重新启动进程。查询到最后一份回执后会保留它。请求不存在的合成记录返回 404，服务不可用或结论未知以配置的状态码和回执区分。资料文件中的 `scripts` 给出固定回执，并不代表本次本机调用已经产生相应的业务结果。

- `confirmation` 的 `verify` 接受 5 组查询键。`notice-a:X2J7T`、`notice-b:X2J7T`、`notice-a:T6A91`、`notice-b:T6A91`、`notice-a:N8W00`。
- `confirmation` 的 `query-receipt` 接受 1 组查询键。`r-7`。
- `local-identities` 的 `login-proof` 接受 2 组查询键。`walk-login-v3`、`gallery-extra`。

bucket 及 reference 为模拟确认端分配的不透明代号，输入没有口令、真实哈希或由口令推导的值。verify 查询键由通报编号与对应版本的 reference 组成，中间以冒号分隔。query-receipt 返回确认端对指定重复查询的收费回执，timingPeriod 从零编号。allowance 是确认端为各合作方共同提供的每期查询上限。login-proof 模拟合作方自己的认证前端。

## 检查来源

```sh
node --test
```

此命令会在回环地址启动独立来源并检查各记录和回执能按上述契约读取，也会核对该项目的关键输入引用。退出后不保留进程或运行数据。
