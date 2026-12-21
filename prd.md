# 项目：Chrome Video Duration Tracker

## 目标

开发一个基于 Chrome Manifest V3 的视频时长统计扩展。

参考代码：
https://github.com/GoogleChrome/chrome-extensions-samples

## 核心功能

1. 获取 Chrome 所有已打开的普通标签页。
2. 识别网页中的 HTML5 video 元素。
3. 获取视频标题、URL、视频时长、当前播放进度。
4. 汇总所有标签页的视频完整时长。
5. 汇总所有视频的剩余时长。
6. 统计实际观看时间，区分播放、暂停和倍速播放。
7. 支持 YouTube、Bilibili 以及普通 HTML5 视频网站。
8. 使用 chrome.storage.local 持久化统计数据。

## UI

点击扩展图标后展示：

- 检测到的视频数量
- 所有视频完整时长
- 所有视频剩余时长
- 实际累计观看时长
- 视频列表
- 每个视频的标题、网站、时长、播放进度

## 技术约束

- Manifest V3
- 原生 JavaScript
- 不使用第三方 UI 框架
- Service Worker 负责后台协调
- Content Script 负责网页视频检测
- Popup 负责统计展示
- 使用 chrome.tabs、chrome.scripting、chrome.storage API

## 开发要求

1. 先阅读官方示例，分析 API 使用方式。
2. 先输出项目架构和数据流。
3. 再分阶段实现。
4. 每个阶段完成后进行代码检查。
5. 不要直接修改官方示例仓库。
6. 处理视频动态加载、SPA 路由切换、多个 video 元素、重复统计和标签页关闭等情况。

## 特别要求

区分视频完整时长、当前剩余时长和实际观看时间，不能混为一谈。