<!--
  Copyright (c) 2024-2026 Beaver IM Team
  SPDX-License-Identifier: MIT
  Project: beaver-manager
  https://github.com/wsrh8888/beaver-manager

  beaver-manager-header-v1
-->

<template>
  <div class="finance-withdraw">
    <div class="finance-withdraw__header">
      <div>
        <h2 class="finance-withdraw__title">提现审核</h2>
        <p class="finance-withdraw__subtitle">
          按单号、用户、收款人、卡尾号、手机号、微聊号或实名查找。完整卡号、证件和代付信息在详情里。
        </p>
      </div>
      <el-button type="primary" :loading="exporting" @click="exportExcel">导出 Excel</el-button>
    </div>

    <el-form :inline="true" @submit.prevent="search">
      <el-form-item label="状态">
        <el-radio-group v-model="statusFilter" @change="search">
          <el-radio-button :value="1">待审核</el-radio-button>
          <el-radio-button :value="5">打款中</el-radio-button>
          <el-radio-button :value="2">已通过</el-radio-button>
          <el-radio-button :value="3">已驳回</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="搜索">
        <el-input
          v-model="keyword"
          clearable
          placeholder="单号 / 用户ID / 收款人 / 尾号 / 手机号 / 微聊号 / 实名"
          style="width: 380px"
          @clear="search"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="search">查询</el-button>
        <el-button :loading="loading" @click="load">刷新</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border stripe height="100%">
      <el-table-column prop="createdAt" label="申请时间" width="170">
        <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column prop="orderId" label="单号" min-width="180" show-overflow-tooltip />
      <el-table-column prop="userId" label="用户" width="140" show-overflow-tooltip />
      <el-table-column label="金额（元）" width="110" align="right">
        <template #default="{ row }">{{ fenToYuan(row.amount) }}</template>
      </el-table-column>
      <el-table-column label="手续费（元）" width="110" align="right">
        <template #default="{ row }">{{ fenToYuan(row.fee) }}</template>
      </el-table-column>
      <el-table-column label="实际打款（元）" width="120" align="right">
        <template #default="{ row }">{{ fenToYuan(row.realAmount) }}</template>
      </el-table-column>
      <el-table-column label="收款账户" min-width="220">
        <template #default="{ row }">
          <div v-if="row.holderName || row.cardLast4">
            <div>{{ row.holderName || "—" }}</div>
            <div class="finance-withdraw__card-sub">
              {{ row.bankName || "未知银行" }} 尾号 {{ row.cardLast4 || "----" }}
            </div>
          </div>
          <el-text v-else type="warning" size="small">卡信息缺失</el-text>
        </template>
      </el-table-column>
      <el-table-column v-if="statusFilter === 5" label="审核通过时间" width="170">
        <template #default="{ row }">{{ formatTime(row.reviewedAt) }}</template>
      </el-table-column>
      <el-table-column v-if="statusFilter === 3" label="驳回时间" width="170">
        <template #default="{ row }">{{ formatTime(row.reviewedAt) }}</template>
      </el-table-column>
      <el-table-column v-if="statusFilter === 3" label="驳回原因" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">{{ row.failReason || "—" }}</template>
      </el-table-column>
      <el-table-column label="操作" :width="statusFilter === 1 || statusFilter === 5 ? 300 : 100" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          <template v-if="row.status === 1">
            <el-button link type="primary" @click="review(row, true)">通过</el-button>
            <el-button link type="danger" @click="review(row, false)">驳回</el-button>
          </template>
          <template v-else-if="row.status === 5">
            <el-button link type="primary" @click="review(row, true)">确认已到账</el-button>
            <el-button link type="danger" @click="review(row, false)">打款失败退回</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-if="total > 0"
      v-model:current-page="page"
      v-model:page-size="limit"
      background
      class="finance-withdraw__pager"
      layout="total, sizes, prev, pager, next"
      :total="total"
      :page-sizes="[20, 50, 100]"
      @current-change="load"
      @size-change="search"
    />

    <el-dialog v-model="detailVisible" title="提现详情" width="880px" destroy-on-close>
      <div v-loading="detailLoading" class="finance-withdraw__detail">
        <template v-if="detail">
          <div class="finance-withdraw__section">提现单</div>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="单号">
              <span>{{ detail.orderId }}</span>
              <el-button link type="primary" @click="copyText(detail.orderId)">复制</el-button>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="statusTag(detail.status)" size="small">{{ statusText(detail.status) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="提现金额">{{ fenToYuan(detail.amount) }} 元</el-descriptions-item>
            <el-descriptions-item label="手续费">{{ fenToYuan(detail.fee) }} 元</el-descriptions-item>
            <el-descriptions-item label="实际打款">{{ fenToYuan(detail.realAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="币种">{{ show(detail.currency) }}</el-descriptions-item>
            <el-descriptions-item label="申请时间">{{ formatTime(detail.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ formatTime(detail.updatedAt) }}</el-descriptions-item>
            <el-descriptions-item label="出款通道">{{ channelText(detail.channel) }}</el-descriptions-item>
            <el-descriptions-item label="幂等令牌">{{ show(detail.clientToken) }}</el-descriptions-item>
            <el-descriptions-item label="审核人">{{ show(detail.reviewedBy) }}</el-descriptions-item>
            <el-descriptions-item label="审核时间">{{ formatTime(detail.reviewedAt) }}</el-descriptions-item>
            <el-descriptions-item label="备注 / 失败原因" :span="2">{{ show(detail.failReason) }}</el-descriptions-item>
          </el-descriptions>
          <template v-if="detail.channelExtra">
            <div class="finance-withdraw__section">通道附加</div>
            <pre class="finance-withdraw__extra">{{ prettyExtra(detail.channelExtra) }}</pre>
          </template>

          <div class="finance-withdraw__section">申请人</div>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="用户ID">
              <span>{{ detail.userId }}</span>
              <el-button link type="primary" @click="copyText(detail.userId)">复制</el-button>
            </el-descriptions-item>
            <el-descriptions-item label="账号状态">{{ userStatusText(detail) }}</el-descriptions-item>
            <el-descriptions-item label="昵称">{{ show(detail.user.nickName) }}</el-descriptions-item>
            <el-descriptions-item label="微聊号">{{ show(detail.user.weliaoId) }}</el-descriptions-item>
            <el-descriptions-item label="手机号">
              <template v-if="detail.user.phone">
                <span>{{ detail.user.phone }}</span>
                <el-button link type="primary" @click="copyText(detail.user.phone)">复制</el-button>
              </template>
              <span v-else>—</span>
            </el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ show(detail.user.email) }}</el-descriptions-item>
            <el-descriptions-item label="实名状态">{{ identityStatusText(detail) }}</el-descriptions-item>
            <el-descriptions-item label="实名姓名">{{ show(detail.user.realName) }}</el-descriptions-item>
            <el-descriptions-item label="证件类型">{{ detail.user.identityFound ? idTypeLabel(detail.user.idType) : "—" }}</el-descriptions-item>
            <el-descriptions-item label="证件号">
              <template v-if="detail.user.idNumber">
                <span>{{ detail.user.idNumber }}</span>
                <el-button link type="primary" @click="copyText(detail.user.idNumber)">复制</el-button>
              </template>
              <span v-else>—</span>
            </el-descriptions-item>
            <el-descriptions-item label="可用余额">{{ detail.user.accountFound ? `${fenToYuan(detail.user.balance)} 元` : "未开户" }}</el-descriptions-item>
            <el-descriptions-item label="冻结金额">{{ detail.user.accountFound ? `${fenToYuan(detail.user.frozen)} 元` : "—" }}</el-descriptions-item>
            <el-descriptions-item label="钱包状态" :span="2">{{ accountStatusText(detail) }}</el-descriptions-item>
          </el-descriptions>

          <div class="finance-withdraw__section">收款账户</div>
          <el-descriptions v-if="detail.cardFound" :column="2" border size="small">
            <el-descriptions-item label="开户名">{{ show(detail.holderName) }}</el-descriptions-item>
            <el-descriptions-item label="卡状态">{{ cardStatusText(detail.cardStatus) }}</el-descriptions-item>
            <el-descriptions-item label="开户银行">{{ show(detail.bankName) }}</el-descriptions-item>
            <el-descriptions-item label="银行编码">{{ show(detail.bankCode) }}</el-descriptions-item>
            <el-descriptions-item label="卡类型">{{ cardTypeText(detail.cardType) }}</el-descriptions-item>
            <el-descriptions-item label="卡尾号">{{ show(detail.cardLast4) }}</el-descriptions-item>
            <el-descriptions-item label="银行卡号" :span="2">
              <template v-if="detail.cardNo">
                <span class="finance-withdraw__pan">{{ detail.cardNo }}</span>
                <el-button link type="primary" @click="copyText(detail.cardNo)">复制</el-button>
              </template>
              <el-text v-else type="warning">未能解密，仅有尾号 {{ detail.cardLast4 || "—" }}</el-text>
            </el-descriptions-item>
            <el-descriptions-item label="卡ID" :span="2">{{ show(detail.cardId) }}</el-descriptions-item>
          </el-descriptions>
          <el-text v-else type="warning">卡信息缺失</el-text>

          <div class="finance-withdraw__section">代付</div>
          <el-descriptions v-if="detail.payout.hasPayout" :column="2" border size="small">
            <el-descriptions-item label="付款单号">
              <span>{{ detail.payout.orderNo }}</span>
              <el-button link type="primary" @click="copyText(detail.payout.orderNo)">复制</el-button>
            </el-descriptions-item>
            <el-descriptions-item label="代付状态">{{ payoutStatusText(detail.payout.status) }}</el-descriptions-item>
            <el-descriptions-item label="代付通道">{{ show(detail.payout.channelCode) }}</el-descriptions-item>
            <el-descriptions-item label="三方流水">{{ show(detail.payout.tradeNo) }}</el-descriptions-item>
            <el-descriptions-item label="申请金额">{{ fenToYuan(detail.payout.amount) }} 元</el-descriptions-item>
            <el-descriptions-item label="手续费">{{ fenToYuan(detail.payout.fee) }} 元</el-descriptions-item>
            <el-descriptions-item label="实际到账">{{ fenToYuan(detail.payout.realAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(detail.payout.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="打款时间">{{ formatTime(detail.payout.payTime) }}</el-descriptions-item>
            <el-descriptions-item label="代付备注">{{ show(detail.payout.remark) }}</el-descriptions-item>
            <el-descriptions-item label="失败原因" :span="2">{{ show(detail.payout.errorMsg) }}</el-descriptions-item>
          </el-descriptions>
          <el-text v-else type="info">尚未生成代付单</el-text>

          <div class="finance-withdraw__section">操作记录</div>
          <el-table v-if="detail.ops.length" :data="detail.ops" border size="small">
            <el-table-column label="时间" width="170">
              <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column prop="adminId" label="操作人" width="140" show-overflow-tooltip />
            <el-table-column label="操作" width="120">
              <template #default="{ row }">{{ opTypeText(row.opType) }}</template>
            </el-table-column>
            <el-table-column label="状态变化" width="160">
              <template #default="{ row }">{{ statusText(row.beforeStatus) }} → {{ statusText(row.afterStatus) }}</template>
            </el-table-column>
            <el-table-column label="金额（元）" width="110" align="right">
              <template #default="{ row }">{{ fenToYuan(row.amount) }}</template>
            </el-table-column>
            <el-table-column label="备注" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">{{ show(row.remark) }}</template>
            </el-table-column>
          </el-table>
          <el-text v-else type="info">暂无操作记录</el-text>
        </template>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <template v-if="detail && detail.status === 1">
          <el-button type="danger" @click="reviewFromDetail(false)">驳回</el-button>
          <el-button type="primary" @click="reviewFromDetail(true)">通过</el-button>
        </template>
        <template v-else-if="detail && detail.status === 5">
          <el-button type="danger" @click="reviewFromDetail(false)">打款失败退回</el-button>
          <el-button type="primary" @click="reviewFromDetail(true)">确认已到账</el-button>
        </template>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts">
import type { IWithdrawDetail, IWithdrawOrderItem } from "@/types/api/finance"
import { ElMessage, ElMessageBox } from "element-plus"
import { exportWithdrawOrdersApi, getWithdrawDetailApi, getWithdrawOrdersApi } from "@/api/finance"
import { reviewAdminWithdrawApi } from "@/api/wallet"
import { downloadExcel } from "@/utils/excel"
import { idTypeLabel } from "@/utils/identity"
import { fenToYuan, fenToYuanNumber, formatTime } from "@/utils/money"
import { defineComponent, onMounted, ref } from "vue"

const STATUS_LABEL: Record<number, string> = { 1: "待审核", 2: "已通过", 3: "已驳回", 4: "已过期", 5: "打款中" }
const STATUS_TAG: Record<number, "success" | "warning" | "danger" | "info"> = {
  1: "warning",
  2: "success",
  3: "danger",
  4: "info",
  5: "warning"
}
const CARD_TYPE_LABEL: Record<number, string> = { 1: "借记卡", 2: "信用卡" }
const CARD_STATUS_LABEL: Record<number, string> = { 1: "使用中", 2: "已解绑" }
const USER_STATUS_LABEL: Record<number, string> = { 1: "正常", 2: "禁用", 3: "已删除" }
const IDENTITY_STATUS_LABEL: Record<number, string> = { 1: "待审", 2: "已通过", 3: "已驳回" }
const ACCOUNT_STATUS_LABEL: Record<number, string> = { 1: "正常", 2: "已冻结" }
const PAYOUT_STATUS_LABEL: Record<number, string> = { 0: "待处理", 1: "成功", 2: "失败", 3: "打款中" }
const OP_LABEL: Record<number, string> = {
  1: "加款",
  2: "扣款",
  3: "冻结账户",
  4: "解冻账户",
  5: "充值审核",
  6: "提现审核",
  7: "重置支付密码"
}
const CHANNEL_LABEL: Record<string, string> = {
  bank_card: "银行卡",
  admin_manual: "人工",
  alipay: "支付宝",
  wechat: "微信",
  other: "其他"
}

export default defineComponent({
  name: "FinanceWithdraw",
  setup() {
    const loading = ref(false)
    const exporting = ref(false)
    const list = ref<IWithdrawOrderItem[]>([])
    const total = ref(0)
    const page = ref(1)
    const limit = ref(20)
    const statusFilter = ref(1)
    const keyword = ref("")
    const detailVisible = ref(false)
    const detailLoading = ref(false)
    const detail = ref<IWithdrawDetail | null>(null)

    const statusText = (s: number) => STATUS_LABEL[s] || `未知(${s})`
    const statusTag = (s: number) => STATUS_TAG[s] || "info"
    const cardTypeText = (s: number) => CARD_TYPE_LABEL[s] || "—"
    const cardStatusText = (s: number) => CARD_STATUS_LABEL[s] || `未知(${s})`
    const payoutStatusText = (s: number) => PAYOUT_STATUS_LABEL[s] || `未知(${s})`
    const opTypeText = (s: number) => OP_LABEL[s] || `未知(${s})`
    const channelText = (code: string) => CHANNEL_LABEL[code] || code || "—"
    const show = (v?: string | null) => (v && v.trim() ? v : "—")
    const userStatusText = (row: IWithdrawDetail) => {
      if (!row.user.userFound)
        return "用户不存在"
      return USER_STATUS_LABEL[row.user.userStatus] || `未知(${row.user.userStatus})`
    }
    const identityStatusText = (row: IWithdrawDetail) => {
      if (!row.user.identityFound)
        return "未实名"
      return IDENTITY_STATUS_LABEL[row.user.identityStatus] || `未知(${row.user.identityStatus})`
    }
    const accountStatusText = (row: IWithdrawDetail) => {
      if (!row.user.accountFound)
        return "未开户"
      return ACCOUNT_STATUS_LABEL[row.user.accountStatus] || `未知(${row.user.accountStatus})`
    }
    const prettyExtra = (raw: string) => {
      try {
        return JSON.stringify(JSON.parse(raw), null, 2)
      } catch {
        return raw
      }
    }

    const load = async () => {
      loading.value = true
      try {
        const res = await getWithdrawOrdersApi({
          status: statusFilter.value,
          keyword: keyword.value.trim() || undefined,
          page: page.value,
          limit: limit.value
        })
        if (res.code !== 0) {
          ElMessage.error(res.msg || "获取提现单失败")
          return
        }
        list.value = res.result?.list || []
        total.value = res.result?.total || 0
      } finally {
        loading.value = false
      }
    }

    const search = () => {
      page.value = 1
      return load()
    }

    const copyText = async (text?: string) => {
      if (!text)
        return
      try {
        await navigator.clipboard.writeText(text)
        ElMessage.success("已复制")
      } catch {
        ElMessage.error("复制失败")
      }
    }

    const openDetail = async (row: IWithdrawOrderItem) => {
      detailVisible.value = true
      detailLoading.value = true
      detail.value = null
      try {
        const res = await getWithdrawDetailApi(row.orderId)
        if (res.code !== 0 || !res.result) {
          ElMessage.error(res.msg || "获取提现详情失败")
          detailVisible.value = false
          return
        }
        detail.value = res.result
      } catch {
        detailVisible.value = false
      } finally {
        detailLoading.value = false
      }
    }

    const review = async (row: IWithdrawOrderItem, pass: boolean) => {
      let remark = ""
      const payee = `${row.bankName || "未知银行"} 尾号 ${row.cardLast4 || "----"}`

      if (row.status === 5) {
        if (pass) {
          await ElMessageBox.confirm(
            `确认这笔代付已实际到账？\n金额：${fenToYuan(row.amount)} 元\n用户：${row.userId}\n`
            + `收款卡：${payee}\n\n确认后将从冻结中扣减并把提现标为成功，请先在代付通道后台核对。`,
            "人工确认到账",
            { type: "warning", confirmButtonText: "已核实，确认到账", showClose: false }
          )
          const { value } = await ElMessageBox.prompt("备注（可选，建议填通道流水号）", "备注", {
            inputValue: "",
            confirmButtonText: "提交"
          })
          remark = value || ""
        } else {
          const { value } = await ElMessageBox.prompt(
            "失败原因（必填，会展示给用户）。确认后冻结资金退回用户余额。",
            "打款失败退回",
            {
              inputValidator: (input: string) => (input && input.trim() ? true : "请填写失败原因"),
              inputErrorMessage: "请填写失败原因"
            }
          )
          remark = value.trim()
        }
      } else if (pass) {
        await ElMessageBox.confirm(
          `确认通过这笔提现？\n金额：${fenToYuan(row.amount)} 元\n实际打款：${fenToYuan(row.realAmount)} 元\n`
          + `用户：${row.userId}\n收款人：${row.holderName || "未知"}\n收款卡：${payee}`,
          "通过提现",
          { type: "warning", confirmButtonText: "确认通过", showClose: false }
        )
        const { value } = await ElMessageBox.prompt("通过备注（可选）", "备注", {
          inputValue: "",
          confirmButtonText: "提交"
        })
        remark = value || ""
      } else {
        const { value } = await ElMessageBox.prompt("驳回原因（必填，会展示给用户）", "驳回", {
          inputValidator: (input: string) => (input && input.trim() ? true : "请填写驳回原因"),
          inputErrorMessage: "请填写驳回原因"
        })
        remark = value.trim()
      }

      const res = await reviewAdminWithdrawApi({ orderId: row.orderId, pass, remark })
      if (res.code !== 0) {
        ElMessage.error(res.msg || "操作失败")
        return false
      }
      ElMessage.success(row.status === 5 ? (pass ? "已确认到账" : "已退回用户") : (pass ? "已通过" : "已驳回"))
      load()
      return true
    }

    const reviewFromDetail = async (pass: boolean) => {
      if (!detail.value)
        return
      try {
        const ok = await review(detail.value, pass)
        if (ok)
          detailVisible.value = false
      } catch {
        // 审核人关掉了确认框
      }
    }

    const exportExcel = async () => {
      exporting.value = true
      try {
        const res = await exportWithdrawOrdersApi({
          status: statusFilter.value,
          keyword: keyword.value.trim() || undefined
        })
        if (res.code !== 0) {
          ElMessage.error(res.msg || "导出失败")
          return
        }
        const rows = res.result?.list || []
        if (rows.length === 0) {
          ElMessage.warning("当前筛选没有可导出的提现单")
          return
        }
        const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
        const statusName = STATUS_LABEL[statusFilter.value] || "提现"
        downloadExcel(
          `提现打款_${statusName}_${stamp}.xlsx`,
          "提现打款",
          [
            "提现单号",
            "用户ID",
            "收款人姓名",
            "开户银行",
            "银行编码",
            "银行卡号",
            "卡类型",
            "提现金额（元）",
            "手续费（元）",
            "实际打款（元）",
            "申请时间",
            "状态",
            "审核人",
            "审核时间",
            "备注"
          ],
          rows.map(row => [
            row.orderId,
            row.userId,
            row.holderName || "",
            row.bankName || "",
            row.bankCode || "",
            row.cardNo || "",
            CARD_TYPE_LABEL[row.cardType] || "",
            fenToYuanNumber(row.amount),
            fenToYuanNumber(row.fee),
            fenToYuanNumber(row.realAmount),
            formatTime(row.createdAt),
            STATUS_LABEL[row.status] || String(row.status),
            row.reviewedBy || "",
            formatTime(row.reviewedAt),
            row.failReason || ""
          ])
        )
        if (res.result?.truncated)
          ElMessage.warning(`已导出前 ${rows.length} 笔，超出上限的请分批筛选后再导`)
        else
          ElMessage.success(`已导出 ${rows.length} 笔`)
      } finally {
        exporting.value = false
      }
    }

    onMounted(load)

    return {
      loading,
      exporting,
      list,
      total,
      page,
      limit,
      statusFilter,
      keyword,
      detailVisible,
      detailLoading,
      detail,
      fenToYuan,
      formatTime,
      idTypeLabel,
      statusText,
      statusTag,
      cardTypeText,
      cardStatusText,
      payoutStatusText,
      opTypeText,
      channelText,
      show,
      userStatusText,
      identityStatusText,
      accountStatusText,
      prettyExtra,
      load,
      search,
      copyText,
      openDetail,
      review,
      reviewFromDetail,
      exportExcel
    }
  }
})
</script>

<style lang="less" scoped>
.finance-withdraw {
  padding: 8px;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  &__title {
    margin: 0;
  }

  &__subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  &__card-sub {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__pager {
    margin-top: 12px;
    justify-content: flex-end;
  }

  &__detail {
    max-height: 68vh;
    overflow: auto;
  }

  &__section {
    margin: 16px 0 8px;
    font-weight: 600;

    &:first-child {
      margin-top: 0;
    }
  }

  &__pan {
    margin-right: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    letter-spacing: 0.04em;
  }

  &__extra {
    max-height: 160px;
    margin: 0;
    padding: 8px 12px;
    overflow: auto;
    font-size: 12px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-all;
    background: var(--el-fill-color-light);
    border-radius: 4px;
  }
}
</style>
