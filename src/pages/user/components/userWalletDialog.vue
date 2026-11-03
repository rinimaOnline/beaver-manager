<!--
  Copyright (c) 2024-2026 Beaver IM Team
  SPDX-License-Identifier: MIT
  Project: beaver-manager
  https://github.com/wsrh8888/beaver-manager

  beaver-manager-header-v1
-->

<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="860px"
    @update:model-value="emit('update:modelValue', $event)"
    @open="load"
  >
    <div v-loading="loading">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="可用余额">{{ fenToYuan(account.balance) }} 元</el-descriptions-item>
        <el-descriptions-item label="冻结中">{{ fenToYuan(account.frozen) }} 元</el-descriptions-item>
        <el-descriptions-item label="钱包状态">
          <el-tag :type="account.status === 2 ? 'danger' : 'success'" size="small">
            {{ account.status === 2 ? "已冻结" : "正常" }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="支付密码">{{ account.pwdSet ? "已设置" : "未设置" }}</el-descriptions-item>
      </el-descriptions>
      <p class="wallet-dialog__hint">冻结中是提现处理中的金额，不能在这里直接改。余额调整记入钱包流水。</p>

      <el-form :inline="true" class="wallet-dialog__form">
        <el-form-item label="调整金额（元）">
          <el-input-number v-model="adjustYuan" :precision="2" :step="1" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="adjustRemark" placeholder="必填，写入流水" style="width: 220px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="adjusting" @click="submitAdjust">调整余额</el-button>
        </el-form-item>
      </el-form>
      <p class="wallet-dialog__hint">正数加款，负数减款。减款只动可用余额，不够时会失败。</p>

      <div class="wallet-dialog__row">
        <el-button v-if="account.status !== 2" type="warning" :loading="statusSaving" @click="setFrozen(true)">
          冻结钱包
        </el-button>
        <el-button v-else type="success" :loading="statusSaving" @click="setFrozen(false)">
          解冻钱包
        </el-button>
      </div>

      <el-divider content-position="left">支付密码</el-divider>
      <el-form :inline="true" class="wallet-dialog__form">
        <el-form-item label="新密码">
          <el-input v-model="payPassword" maxlength="6" placeholder="6 位数字" show-password style="width: 140px" />
        </el-form-item>
        <el-form-item label="确认">
          <el-input v-model="payPassword2" maxlength="6" placeholder="再输入一次" show-password style="width: 140px" />
        </el-form-item>
        <el-form-item>
          <el-button :loading="paySaving" @click="submitPayPassword">重置支付密码</el-button>
        </el-form-item>
      </el-form>

      <el-divider content-position="left">银行卡</el-divider>
      <el-alert
        v-if="user.identityStatus !== 2"
        type="warning"
        :closable="false"
        show-icon
        title="实名未通过，不能绑定或更换。开户名必须与已通过的实名姓名一致。"
        class="wallet-dialog__alert"
      />
      <el-alert
        v-else
        type="info"
        :closable="false"
        show-icon
        :title="`开户名固定为「${user.realName}」。换成新卡号时原卡号让出；若该号是本人解绑过的，则重新启用那张。只改银行请把卡号留空。解绑不让出卡号。`"
        class="wallet-dialog__alert"
      />
      <div class="wallet-dialog__toolbar">
        <el-button type="primary" :disabled="user.identityStatus !== 2" @click="openCardForm()">
          绑定新卡
        </el-button>
      </div>
      <el-table :data="cards" border>
        <el-table-column prop="bankName" label="银行" min-width="140" />
        <el-table-column label="卡号" width="120">
          <template #default="{ row }">尾号 {{ row.last4 || "----" }}</template>
        </el-table-column>
        <el-table-column label="类型" width="90">
          <template #default="{ row }">{{ row.cardType === 2 ? "信用卡" : "储蓄卡" }}</template>
        </el-table-column>
        <el-table-column prop="holderName" label="开户名" width="100" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? "使用中" : "已解绑" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center">
          <template #default="{ row }">
            <el-button link type="primary" :disabled="user.identityStatus !== 2" @click="openCardForm(row)">
              更换
            </el-button>
            <el-button v-if="row.status === 1" link type="danger" @click="unbind(row)">
              解绑
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-dialog>

  <el-dialog v-model="cardFormVisible" :title="cardForm.cardId ? `更换尾号 ${cardForm.last4}` : '绑定银行卡'" width="480px" append-to-body>
    <el-form label-width="90px">
      <el-form-item label="开户名">
        <el-input :model-value="user.realName" disabled />
      </el-form-item>
      <el-form-item label="开户银行" required>
        <el-select v-model="cardForm.bankName" placeholder="选择银行" filterable style="width: 100%">
          <el-option v-for="name in bankNames" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item label="卡类型">
        <el-radio-group v-model="cardForm.cardType">
          <el-radio :value="1">储蓄卡</el-radio>
          <el-radio :value="2">信用卡</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item :label="cardForm.cardId ? '新卡号' : '卡号'" :required="!cardForm.cardId">
        <el-input
          v-model="cardForm.cardNo"
          maxlength="23"
          :placeholder="cardForm.cardId ? '换卡号时填写 16~19 位；只改银行留空' : '16~19 位银行卡号'"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="cardFormVisible = false">取消</el-button>
      <el-button type="primary" :loading="cardSaving" @click="saveCard">确定</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts">
import type { PropType } from "vue"
import type { IUserCard, IUserInfo, IUserWalletAccount } from "@/types/api/user"
import { ElMessage, ElMessageBox } from "element-plus"
import {
  adjustUserWalletApi,
  getUserWalletApi,
  resetUserPayPasswordApi,
  saveUserCardApi,
  setUserWalletStatusApi,
  unbindUserCardApi
} from "@/api/user"
import { fenToYuan, yuanToFen } from "@/utils/money"

const BANK_NAMES = [
  "中国工商银行",
  "中国建设银行",
  "中国农业银行",
  "中国银行",
  "招商银行",
  "交通银行",
  "中国邮政储蓄银行",
  "浦发银行",
  "民生银行",
  "兴业银行",
  "光大银行",
  "中信银行",
  "平安银行",
  "华夏银行"
]

const emptyAccount = (): IUserWalletAccount => ({
  accountId: "",
  balance: 0,
  frozen: 0,
  currency: "CNY",
  pwdSet: false,
  status: 1
})

export default defineComponent({
  name: "UserWalletDialog",
  props: {
    modelValue: { type: Boolean, required: true },
    user: { type: Object as PropType<IUserInfo>, required: true }
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const loading = ref(false)
    const adjusting = ref(false)
    const statusSaving = ref(false)
    const paySaving = ref(false)
    const cardSaving = ref(false)
    const cardFormVisible = ref(false)
    const account = ref<IUserWalletAccount>(emptyAccount())
    const cards = ref<IUserCard[]>([])
    const adjustYuan = ref(0)
    const adjustRemark = ref("")
    const payPassword = ref("")
    const payPassword2 = ref("")
    const cardForm = reactive({
      cardId: "",
      last4: "",
      bankName: "",
      cardNo: "",
      cardType: 1
    })

    const title = computed(() => `钱包 · ${props.user.nickName || props.user.id || ""}`)

    const load = async () => {
      if (!props.user.id) return
      loading.value = true
      try {
        const res = await getUserWalletApi(props.user.id)
        if (res.code !== 0) {
          ElMessage.error(res.msg || "获取钱包失败")
          return
        }
        account.value = res.result?.account || emptyAccount()
        cards.value = res.result?.cards || []
      } finally {
        loading.value = false
      }
    }

    const submitAdjust = async () => {
      const amount = yuanToFen(adjustYuan.value)
      if (!amount) {
        ElMessage.warning("请填写非 0 的调整金额")
        return
      }
      const remark = adjustRemark.value.trim()
      if (!remark) {
        ElMessage.warning("请填写备注")
        return
      }
      adjusting.value = true
      try {
        const res = await adjustUserWalletApi({ userId: props.user.id, amount, remark })
        if (res.code !== 0) {
          ElMessage.error(res.msg || "调整余额失败")
          return
        }
        account.value.balance = res.result?.balance ?? account.value.balance
        account.value.frozen = res.result?.frozen ?? account.value.frozen
        adjustYuan.value = 0
        adjustRemark.value = ""
        ElMessage.success("余额已调整")
      } finally {
        adjusting.value = false
      }
    }

    const setFrozen = async (frozen: boolean) => {
      const action = frozen ? "冻结" : "解冻"
      await ElMessageBox.confirm(`确认${action}该用户的钱包？`, `${action}钱包`, { type: "warning" })
      statusSaving.value = true
      try {
        const res = await setUserWalletStatusApi({ userId: props.user.id, frozen })
        if (res.code !== 0) {
          ElMessage.error(res.msg || `${action}失败`)
          return
        }
        account.value.status = res.result?.status || (frozen ? 2 : 1)
        ElMessage.success(`已${action}`)
      } finally {
        statusSaving.value = false
      }
    }

    const submitPayPassword = async () => {
      if (!/^\d{6}$/.test(payPassword.value)) {
        ElMessage.warning("支付密码须为 6 位数字")
        return
      }
      if (payPassword.value !== payPassword2.value) {
        ElMessage.warning("两次输入的密码不一致")
        return
      }
      paySaving.value = true
      try {
        const res = await resetUserPayPasswordApi({
          userId: props.user.id,
          newPassword: payPassword.value
        })
        if (res.code !== 0) {
          ElMessage.error(res.msg || "重置支付密码失败")
          return
        }
        account.value.pwdSet = true
        payPassword.value = ""
        payPassword2.value = ""
        ElMessage.success("支付密码已重置")
      } finally {
        paySaving.value = false
      }
    }

    const openCardForm = (row?: IUserCard) => {
      cardForm.cardId = row?.cardId || ""
      cardForm.last4 = row?.last4 || ""
      cardForm.bankName = row?.bankName || ""
      cardForm.cardNo = ""
      cardForm.cardType = row?.cardType === 2 ? 2 : 1
      cardFormVisible.value = true
    }

    const saveCard = async () => {
      const cardNo = cardForm.cardNo.replace(/\s/g, "")
      if (!cardForm.bankName) {
        ElMessage.warning("请选择开户银行")
        return
      }
      if (cardNo && !/^\d{16,19}$/.test(cardNo)) {
        ElMessage.warning("银行卡号应为 16~19 位数字")
        return
      }
      if (!cardForm.cardId && !/^\d{16,19}$/.test(cardNo)) {
        ElMessage.warning("银行卡号应为 16~19 位数字")
        return
      }
      cardSaving.value = true
      try {
        const res = await saveUserCardApi({
          userId: props.user.id,
          cardId: cardForm.cardId || undefined,
          holderName: props.user.realName,
          bankName: cardForm.bankName,
          cardNo: cardNo || undefined,
          cardType: cardForm.cardType
        })
        if (res.code !== 0) {
          ElMessage.error(res.msg || "保存银行卡失败")
          return
        }
        ElMessage.success("已保存")
        cardFormVisible.value = false
        await load()
      } finally {
        cardSaving.value = false
      }
    }

    const unbind = async (row: IUserCard) => {
      await ElMessageBox.confirm(
        `解绑${row.bankName}尾号 ${row.last4}？卡号仍归该账号，其他人不能绑定。`,
        "解绑银行卡",
        { type: "warning" }
      )
      const res = await unbindUserCardApi({ userId: props.user.id, cardId: row.cardId })
      if (res.code !== 0) {
        ElMessage.error(res.msg || "解绑失败")
        return
      }
      ElMessage.success("已解绑")
      await load()
    }

    return {
      emit,
      title,
      loading,
      adjusting,
      statusSaving,
      paySaving,
      cardSaving,
      cardFormVisible,
      account,
      cards,
      adjustYuan,
      adjustRemark,
      payPassword,
      payPassword2,
      cardForm,
      bankNames: BANK_NAMES,
      fenToYuan,
      load,
      submitAdjust,
      setFrozen,
      submitPayPassword,
      openCardForm,
      saveCard,
      unbind
    }
  }
})
</script>

<style lang="less" scoped>
.wallet-dialog__hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.wallet-dialog__form {
  margin-top: 12px;
}

.wallet-dialog__row {
  margin-top: 4px;
}

.wallet-dialog__alert {
  margin-bottom: 12px;
}

.wallet-dialog__toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
</style>
