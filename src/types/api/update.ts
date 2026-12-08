/**
 * Copyright (c) 2024-2026 Beaver IM Team
 * SPDX-License-Identifier: MIT
 * Project: beaver-manager
 * https://github.com/wsrh8888/beaver-manager
 *
 * 中文：
 * 本文件为海狸 IM（Beaver IM）开源项目源代码。
 * 版权所有 © 2024-2026 Beaver IM Team，基于 MIT 协议授权。
 * 禁止删除、篡改或替换本文件头部版权与许可声明。
 * 使用与商业授权说明：https://wsrh8888.github.io/beaver-docs/community/license.html
 *
 * English:
 * This file is part of the Beaver IM open-source project.
 * Copyright (c) 2024-2026 Beaver IM Team. Licensed under the MIT License.
 * Do not remove, alter, or replace this copyright and license header.
 * Usage & commercial licensing: https://wsrh8888.github.io/beaver-docs/community/license.html
 *
 * beaver-manager-header-v1
 */

// App Management
export interface IAddAppReq {
  name: string
  description?: string
}

export interface IAddAppRes {
  id: number
  appId: string
}

export interface IGetAppsReq {
  page?: number
  pageSize?: number
  isActive?: boolean
}

export interface IAppInfo {
  id: number
  appId: string
  name: string
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface IGetAppsRes {
  total: number
  apps: IAppInfo[]
}

// Architecture Management
export interface IAddArchitectureReq {
  appId: string
  platformId: number
  archId: number
  description?: string
}

export interface IAddArchitectureRes {
  id: number
}

export interface IUpdateArchitectureReq {
  id: number
  description?: string
  isActive?: boolean
}

export interface IArchitectureInfo {
  id: number
  appId: string
  appName: string
  platformId: number
  archId: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface IGetArchitecturesReq {
  appId?: string
  page?: number
  pageSize?: number
  isActive?: boolean
}

export interface IGetArchitecturesRes {
  total: number
  architectures: IArchitectureInfo[]
}

// Version Management
export interface IAddVersionReq {
  architectureId: number
  version: string
  fileUrl: string
  description?: string
  releaseNotes?: string
  /** 安装包 MD5，桌面端下载后校验；不传则客户端跳过校验 */
  md5?: string
  /** 安装包 SHA-256，移动端 ota_update 只认这个 */
  sha256?: string
  /** 安装包字节数 */
  size?: number
  /** 仅 iOS 企业签 IPA：上传接口返回的 ipa.bundleId，服务端拿它生成安装清单 */
  bundleId?: string
  /** 仅 iOS 企业签 IPA：安装弹窗里显示的应用名 */
  bundleName?: string
  /** Android 构建号（versionCode） */
  buildNumber?: number
  /** Flutter 引擎版本（第一层热更匹配） */
  engineVersion?: string
  /** 母包名（默认 com.weiliao.im） */
  packageName?: string
  /** 第一层热更 libapp.so.gz 下载地址 */
  patchUrl?: string
  /** 第一层热更 libapp.so.gz SHA-256 */
  patchSha256?: string
  /** 第一层热更 libapp.so.gz Ed25519 签名（Base64/Hex） */
  patchSignature?: string
  /** 第一层热更 libapp.so.gz 字节数 */
  patchSize?: number
}

export interface IAddVersionRes {
  versionId: number
}

export interface IVersionInfo {
  versionId: number
  architectureId: number
  version: string
  fileUrl: string
  description: string
  releaseNotes: string
  releaseDate: string
  buildNumber?: number
  engineVersion?: string
  packageName?: string
  patchUrl?: string
  patchSha256?: string
  patchSignature?: string
  patchSize?: number
  createdAt: string
  updatedAt: string
}

export interface IGetVersionListReq {
  architectureId: number
  appId?: string
  page?: number
  pageSize?: number
}

export interface IGetVersionListRes {
  total: number
  versions: IVersionInfo[]
}

// Release Policy
export interface IUpsertReleasePolicyReq {
  appId: string
  architectureId: number
  stableVersionId: number
  grayVersionId?: number
  rolloutPercent: number
  minVersion?: string
  forceUpdate?: boolean
  isActive?: boolean
  testVersionId?: number
  testUserIds?: string
}

export interface IUpsertReleasePolicyRes {
  id: number
}

export interface IReleasePolicyItem {
  id: number
  appId: string
  architectureId: number
  stableVersionId: number
  grayVersionId: number
  rolloutPercent: number
  minVersion: string
  forceUpdate: boolean
  isActive: boolean
  stableVersion: string
  grayVersion: string
  testVersionId?: number
  testVersion?: string
  testUserIds?: string
  createdAt: string
  updatedAt: string
}

export interface IGetReleasePoliciesReq {
  appId: string
}

export interface IGetReleasePoliciesRes {
  policies: IReleasePolicyItem[]
}

// Upload File
export interface IUploadFileRes {
  fileName: string
} 