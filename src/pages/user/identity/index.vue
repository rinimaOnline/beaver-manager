<!--
  Copyright (c) 2024-2026 Beaver IM Team
  SPDX-License-Identifier: MIT
  Project: beaver-manager
  https://github.com/wsrh8888/beaver-manager

  中文：
  本文件为海狸 IM（Beaver IM）开源项目源代码。
  版权所有 © 2024-2026 Beaver IM Team，基于 MIT 协议授权。
  禁止删除、篡改或替换本文件头部版权与许可声明。
  使用与商业授权说明：https://wsrh8888.github.io/beaver-docs/community/license.html

  English:
  This file is part of the Beaver IM open-source project.
  Copyright (c) 2024-2026 Beaver IM Team. Licensed under the MIT License.
  Do not remove, alter, or replace this copyright and license header.
  Usage & commercial licensing: https://wsrh8888.github.io/beaver-docs/community/license.html

  beaver-manager-header-v1
-->

<template>
  <div class="user-identity">
    <div class="user-identity__header">
      <div>
        <h2 class="user-identity__title">实名审核</h2>
        <p class="user-identity__hint">没有接三方核验，每一条都要人工核对姓名、证件号、证件影像和活体帧。已通过、已驳回都可以改判。驳回后用户不能自己再交，要放行只能在这里改成通过。</p>
      </div>
      <el-button
        type="success"
        :disabled="!pendingCount"
        :loading="batchApproving"
        @click="batchApprove"
      >
        一键通过{{ pendingCount ? `（${pendingCount}）` : "" }}
      </el-button>
    </div>

    <el-form :inline="true" class="user-identity__form">
      <el-form-item label="关键词">
        <el-input v-model="searchForm.keyword" placeholder="微聊号/用户ID/姓名/证件号/手机号" clearable style="width: 260px" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="searchForm.status" style="width: 130px">
          <el-option label="全部" :value="-1" />
          <el-option label="待审核" :value="1" />
          <el-option label="已通过" :value="2" />
          <el-option label="已驳回" :value="3" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="identityList" border stripe height="100%">
      <el-table-column label="用户" min-width="180">
        <template #default="{ row }">
          <div class="user-identity__user">
            <el-avatar :src="row.avatar || ''" :size="28">{{ (row.nickName || row.userId).charAt(0) }}</el-avatar>
            <div class="user-identity__user-text">
              <el-link type="primary" @click="goUser(row.userId)">{{ row.nickName || row.userId }}</el-link>
              <span class="user-identity__user-id">微聊号 {{ row.weliaoId || "—" }}</span>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="realName" label="姓名" width="110" />
      <el-table-column label="证件类型" width="120">
        <template #default="{ row }">{{ idTypeLabel(row.idType) }}</template>
      </el-table-column>
      <el-table-column prop="idNumber" label="证件号" min-width="180" />
      <el-table-column label="影像" width="200">
        <template #default="{ row }">
          <div class="user-identity__thumbs">
            <el-image
              v-for="(url, index) in thumbsOf(row)"
              :key="index"
              class="user-identity__thumb"
              :src="url"
              :preview-src-list="thumbsOf(row)"
              :initial-index="index"
              fit="cover"
              preview-teleported
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="submitTime" label="提交时间" width="180" />
      <el-table-column label="操作" width="320" fixed="right">
        <template #default="{ row }">
          <el-popconfirm
            v-if="row.status === IdentityStatus.PENDING || row.status === IdentityStatus.REJECTED"
            :title="approveTitle(row)"
            confirm-button-text="通过"
            cancel-button-text="取消"
            width="280"
            @confirm="quickApprove(row)"
          >
            <template #reference>
              <el-button link type="success" :loading="approvingId === row.userId">
                {{ row.status === IdentityStatus.REJECTED ? "改为通过" : "通过" }}
              </el-button>
            </template>
          </el-popconfirm>
          <el-button v-if="row.status === IdentityStatus.APPROVED" link type="danger" @click="openReview(row)">改为驳回</el-button>
          <el-button
            v-if="row.status === IdentityStatus.PENDING || row.status === IdentityStatus.REJECTED"
            link
            type="primary"
            @click="openReview(row)"
          >
            {{ row.status === IdentityStatus.PENDING ? "审核" : "改判" }}
          </el-button>
          <el-button link type="primary" @click="openEdit(row)">修改</el-button>
          <el-button link @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      class="user-identity__pagination"
      background
      layout="total, prev, pager, next"
      :total="pagination.total"
      :page-size="pagination.pageSize"
      :current-page="pagination.page"
      @current-change="onPageChange"
    />

    <el-dialog v-model="detailVisible" title="实名资料" width="720px">
      <template v-if="current">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="微聊号">{{ current.weliaoId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="用户ID">{{ current.userId }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{ current.nickName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="姓名">{{ current.realName }}</el-descriptions-item>
          <el-descriptions-item label="证件类型">{{ idTypeLabel(current.idType) }}</el-descriptions-item>
          <el-descriptions-item label="证件号">{{ current.idNumber }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ statusLabel(current.status) }}</el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ current.submitTime }}</el-descriptions-item>
          <el-descriptions-item label="审核人">{{ current.reviewerId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="审核时间">{{ current.reviewedAt || '-' }}</el-descriptions-item>
          <el-descriptions-item v-if="current.rejectReason" label="驳回原因" :span="2">{{ current.rejectReason }}</el-descriptions-item>
        </el-descriptions>
        <div class="user-identity__gallery">
          <div v-for="item in galleryOf(current)" :key="item.url" class="user-identity__gallery-item">
            <el-image :src="item.url" :preview-src-list="thumbsOf(current)" fit="contain" preview-teleported />
            <span>{{ item.label }}</span>
          </div>
        </div>
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="current && canRejudge(current)" type="warning" @click="openReviewFromDetail">
          {{ current.status === IdentityStatus.APPROVED ? "改为驳回" : current.status === IdentityStatus.PENDING ? "审核" : "改判" }}
        </el-button>
        <el-button type="primary" @click="openEditFromDetail">修改</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="reviewVisible" :title="reviewTitle" width="480px">
      <el-form ref="reviewFormRef" :model="reviewForm" :rules="reviewRules" label-width="90px">
        <el-form-item label="审核结果" prop="status">
          <el-radio-group v-model="reviewForm.status">
            <el-radio :value="2">通过</el-radio>
            <el-radio :value="3">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="reviewForm.status === 3" label="驳回原因" prop="rejectReason">
          <el-input v-model="reviewForm.rejectReason" type="textarea" :rows="3" placeholder="会展示给用户，请写清楚哪里不符合" />
          <div class="reject-final-hint">驳回后用户不能自己再提交。需要放行时，在本页把这条改回通过。</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReview">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editVisible" title="修改实名信息" width="760px">
      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="100px">
        <IdentityEditForm :model-value="editForm" />
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSubmitting" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts">
import type { FormInstance, FormRules } from "element-plus"
import type { TagType } from "@/types/common"
import type { IIdentityInfo } from "@/types/api/user"
import { ElMessage, ElMessageBox } from "element-plus"
import { getIdentityListApi, reviewIdentityApi, updateIdentityApi } from "@/api/user"
import { IdentityStatus } from "@/types/api/user"
import IdentityEditForm from "@/pages/user/components/identityEditForm.vue"
import { emptyIdentityEdit, identityEditFrom, identityGallery, identityGalleryUrls, idTypeLabel } from "@/utils/identity"

export default defineComponent({
  components: { IdentityEditForm },
  setup() {
    const router = useRouter()
    const route = useRoute()
    const loading = ref(false)
    const submitting = ref(false)
    const approvingId = ref("")
    const batchApproving = ref(false)
    const identityList = ref<IIdentityInfo[]>([])
    const current = ref<IIdentityInfo | null>(null)
    const detailVisible = ref(false)
    const reviewVisible = ref(false)
    const editVisible = ref(false)
    const reviewFormRef = ref<FormInstance>()
    const editFormRef = ref<FormInstance>()
    const editSubmitting = ref(false)
    // 带 ?keyword= 进来的（用户管理里点「去实名审核」）状态默认放开到「全部」：
    // 这页平时是待审工作队列，但指名点到某个人时他多半已经审过了，
    // 还按待审过滤的话会显示成「查不到这个人」。
    const fromQuery = String(route.query.keyword ?? "").trim()
    const searchForm = reactive({
      keyword: fromQuery,
      status: fromQuery ? -1 : (IdentityStatus.PENDING as number)
    })
    const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
    const reviewForm = reactive({ status: IdentityStatus.APPROVED as number, rejectReason: "" })
    const reviewRules: FormRules = {
      status: [{ required: true, message: "请选择审核结果", trigger: "change" }]
    }
    const editForm = reactive({ userId: "", ...emptyIdentityEdit() })
    const editRules: FormRules = {
      realName: [{ required: true, message: "请填写姓名", trigger: "blur" }],
      idNumber: [{ required: true, message: "请填写证件号", trigger: "blur" }]
    }

    const statusLabel = (status: number) => {
      const map: Record<number, string> = {
        [IdentityStatus.NONE]: "未提交",
        [IdentityStatus.PENDING]: "待审核",
        [IdentityStatus.APPROVED]: "已通过",
        [IdentityStatus.REJECTED]: "已驳回"
      }
      return map[status] || "未知"
    }
    const statusTag = (status: number): TagType => {
      const map: Record<number, TagType> = { 1: "warning", 2: "success", 3: "danger" }
      return map[status] || "info"
    }

    // 证件正反面 + 活体帧，审核人要按同一组预览来回比对。
    // 取帧规则和「用户管理」共用一份，见 utils/identity。
    const galleryOf = (row: IIdentityInfo) => identityGallery(row)
    const thumbsOf = (row: IIdentityInfo) => identityGalleryUrls(row)

    const fetchList = async () => {
      loading.value = true
      const res = await getIdentityListApi({
        page: pagination.page,
        pageSize: pagination.pageSize,
        status: searchForm.status,
        keyword: searchForm.keyword || undefined
      })
      loading.value = false
      if (res.code === 0) {
        identityList.value = res.result.list || []
        pagination.total = res.result.total || 0
      } else {
        ElMessage.error(res.msg || "加载失败")
      }
    }

    const handleSearch = () => { pagination.page = 1; fetchList() }
    const handleReset = () => {
      searchForm.keyword = ""
      searchForm.status = IdentityStatus.PENDING
      handleSearch()
    }
    const onPageChange = (page: number) => { pagination.page = page; fetchList() }

    const openDetail = (row: IIdentityInfo) => {
      current.value = row
      detailVisible.value = true
    }

    const openEdit = (row: IIdentityInfo) => {
      current.value = row
      Object.assign(editForm, { userId: row.userId, ...identityEditFrom(row) })
      editVisible.value = true
    }

    const openEditFromDetail = () => {
      if (!current.value) return
      detailVisible.value = false
      openEdit(current.value)
    }

    const submitEdit = async () => {
      if (!editFormRef.value) return
      await editFormRef.value.validate()
      editSubmitting.value = true
      const res = await updateIdentityApi({
        userId: editForm.userId,
        realName: editForm.realName.trim(),
        idNumber: editForm.idNumber.trim(),
        idType: editForm.idType,
        portraitUrl: editForm.portraitUrl,
        emblemUrl: editForm.emblemUrl,
        faceUrl: editForm.faceUrl,
        faceFrames: editForm.faceFrames
      })
      editSubmitting.value = false
      if (res.code === 0) {
        ElMessage.success("实名信息已更新")
        editVisible.value = false
        fetchList()
        return
      }
      ElMessage.error(res.msg || "修改失败")
    }

    const canRejudge = (row: IIdentityInfo) =>
      row.status === IdentityStatus.PENDING
      || row.status === IdentityStatus.APPROVED
      || row.status === IdentityStatus.REJECTED

    const reviewTitle = computed(() =>
      current.value && current.value.status !== IdentityStatus.PENDING ? "改判实名认证" : "审核实名认证"
    )

    const approveTitle = (row: IIdentityInfo) => {
      const name = row.realName || row.nickName
      if (row.status === IdentityStatus.REJECTED) {
        return `确认把「${name}」从驳回改为通过？`
      }
      return `确认通过「${name}」的实名？`
    }

    const openReview = (row: IIdentityInfo) => {
      if (!canRejudge(row)) {
        ElMessage.warning("该记录不能改判")
        return
      }
      current.value = row
      reviewForm.status = row.status === IdentityStatus.APPROVED
        ? IdentityStatus.REJECTED
        : IdentityStatus.APPROVED
      reviewForm.rejectReason = row.status === IdentityStatus.REJECTED ? row.rejectReason : ""
      reviewVisible.value = true
    }

    const openReviewFromDetail = () => {
      if (!current.value) return
      const row = current.value
      detailVisible.value = false
      openReview(row)
    }

    const pendingCount = computed(() =>
      identityList.value.filter(row => row.status === IdentityStatus.PENDING).length
    )

    const applyReview = async (
      row: IIdentityInfo,
      status: number,
      rejectReason = "",
      options: { silent?: boolean } = {}
    ) => {
      const res = await reviewIdentityApi({
        userId: row.userId,
        status,
        rejectReason
      })
      if (res.code === 0) {
        if (!options.silent) {
          ElMessage.success(status === IdentityStatus.APPROVED ? "已通过" : "已驳回")
          reviewVisible.value = false
          fetchList()
        }
        return true
      }
      if (!options.silent) {
        ElMessage.error(res.msg || "审核失败")
      }
      return false
    }

    const quickApprove = async (row: IIdentityInfo) => {
      if (row.status !== IdentityStatus.PENDING && row.status !== IdentityStatus.REJECTED) {
        ElMessage.warning("该记录已经是通过状态")
        return
      }
      approvingId.value = row.userId
      try {
        await applyReview(row, IdentityStatus.APPROVED)
      } finally {
        approvingId.value = ""
      }
    }

    const batchApprove = async () => {
      const pending = identityList.value.filter(row => row.status === IdentityStatus.PENDING)
      if (!pending.length) {
        ElMessage.warning("本页没有待审核记录")
        return
      }
      try {
        await ElMessageBox.confirm(
          `确认通过本页 ${pending.length} 条待审实名？`,
          "一键通过",
          { type: "warning", confirmButtonText: "全部通过", cancelButtonText: "取消" }
        )
      } catch {
        return
      }
      batchApproving.value = true
      let ok = 0
      let fail = 0
      try {
        for (const row of pending) {
          const success = await applyReview(row, IdentityStatus.APPROVED, "", { silent: true })
          if (success) ok += 1
          else fail += 1
        }
      } finally {
        batchApproving.value = false
      }
      await fetchList()
      if (fail) {
        ElMessage.warning(`通过 ${ok} 条，失败 ${fail} 条`)
      } else {
        ElMessage.success(`已通过 ${ok} 条`)
      }
    }

    const submitReview = async () => {
      if (!current.value) return
      if (reviewForm.status === IdentityStatus.REJECTED && !reviewForm.rejectReason.trim()) {
        ElMessage.warning("驳回时请填写原因")
        return
      }
      submitting.value = true
      await applyReview(current.value, reviewForm.status, reviewForm.rejectReason.trim())
      submitting.value = false
    }

    const goUser = (userId: string) => router.push(`/user/profile/${userId}`)

    onMounted(fetchList)

    return {
      IdentityStatus,
      loading, submitting, approvingId, batchApproving, pendingCount,
      identityList, current, detailVisible, reviewVisible, editVisible,
      reviewFormRef, reviewForm, reviewRules, searchForm, pagination,
      editFormRef, editForm, editRules, editSubmitting,
      statusLabel, statusTag, idTypeLabel, galleryOf, thumbsOf,
      canRejudge, reviewTitle, approveTitle,
      handleSearch, handleReset, onPageChange, openDetail, openEdit, openEditFromDetail, openReview, openReviewFromDetail, quickApprove, batchApprove, submitReview, submitEdit, goUser
    }
  }
})
</script>

<style lang="less" scoped>
.user-identity {
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: auto;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;
    flex-shrink: 0;
  }
  &__title { margin: 0 0 4px; }
  &__hint { margin: 0; color: #909399; font-size: 13px; }
  &__form { margin-bottom: 12px; flex-shrink: 0; }
  &__pagination { margin-top: 16px; justify-content: flex-end; flex-shrink: 0; }

  :deep(.el-table) {
    flex: 1;
    min-height: 0;
  }

  &__user { display: flex; align-items: center; gap: 8px; }
  &__user-text { display: flex; flex-direction: column; line-height: 1.3; }
  &__user-id { color: #909399; font-size: 12px; }

  &__thumbs { display: flex; gap: 4px; flex-wrap: wrap; }
  &__thumb { width: 40px; height: 40px; border-radius: 4px; }

  &__gallery {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 16px;
  }
  &__gallery-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #606266;

    .el-image { width: 200px; height: 130px; border: 1px solid #ebeef5; border-radius: 4px; }
  }

}
.reject-final-hint {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.5;
  color: #e6a23c;
}
</style>
