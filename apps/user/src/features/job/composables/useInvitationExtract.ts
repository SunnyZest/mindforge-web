import { computed, onUnmounted, ref, type Ref } from 'vue'
import {
  BizError,
  INVITATION_FILE_TYPES,
  type ExtractedJobEventVO,
  type InvitationExtractDTO,
  type JobEventMode,
  type JobEventType,
  type JobEventVO,
  type JobVO,
} from '@mindforge/shared'
import { calendarApi } from '@/api/calendar'

export type InvitationStep = 'input' | 'extracting' | 'preview'

export interface PreviewRow {
  checked: boolean
  title: string
  eventType: JobEventType | null
  eventAt: string
  eventMode: JobEventMode | ''
  jobId: string
  eventAtDerived: boolean
  eventTypeMissing: boolean
  eventAtMissing: boolean
  duplicated: boolean
  note: string
}

export interface PickedFile {
  name: string
  fileType: string
  base64: string
}

const MAX_FILE_BYTES = 10 * 1024 * 1024

export function useInvitationExtract(options: {
  jobs: Ref<JobVO[]>
  onImportSuccess?: (count: number) => void
  closeDialog?: () => void
}) {
  const step = ref<InvitationStep>('input')
  const sourceTab = ref<'text' | 'file'>('text')
  const text = ref('')
  const picked = ref<PickedFile | null>(null)
  const pickingFile = ref(false)
  const elapsed = ref(0)
  const warning = ref<string | null>(null)
  const rows = ref<PreviewRow[]>([])
  const importing = ref(false)

  const STAGES = computed(() =>
    sourceTab.value === 'text'
      ? [
          { at: 0, label: '正在分析原文…' },
          { at: 4, label: '正在提取日程…' },
        ]
      : [
          { at: 0, label: '正在读取文件…' },
          { at: 3, label: '正在识别文字…' },
          { at: 7, label: '正在提取日程…' },
        ],
  )

  const stageLabel = computed(() => {
    let label = STAGES.value[0].label
    for (const s of STAGES.value) if (elapsed.value >= s.at) label = s.label
    return label
  })

  let timer: number | null = null

  function startTimer(): void {
    elapsed.value = 0
    stopTimer()
    timer = window.setInterval(() => (elapsed.value += 1), 1000)
  }

  function stopTimer(): void {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  onUnmounted(stopTimer)

  const blocking = computed(
    () => rows.value.filter((r) => r.checked && (!r.jobId || !r.eventAt)).length,
  )
  const checkedCount = computed(() => rows.value.filter((r) => r.checked).length)
  const canSubmit = computed(() => checkedCount.value > 0 && blocking.value === 0)

  const footText = computed(() => {
    if (rows.value.length === 0) return ''
    const head = `勾选 ${checkedCount.value} 条`
    const tail = '导入前请核对时间 —— 提醒会在日程开始前 24 小时内发出。'
    return blocking.value > 0
      ? `${head}，其中 ${blocking.value} 条还缺职位或时间。${tail}`
      : `${head}。${tail}`
  })

  function reset(): void {
    step.value = 'input'
    sourceTab.value = 'text'
    text.value = ''
    picked.value = null
    rows.value = []
    warning.value = null
    elapsed.value = 0
    stopTimer()
  }

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  function readAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const result = String(reader.result ?? '')
        resolve(result.slice(result.indexOf(',') + 1))
      }
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  async function handleFileSelect(file: File): Promise<void> {
    const ext = file.name.split('.').pop()?.toUpperCase() ?? ''
    if (!INVITATION_FILE_TYPES.includes(ext as (typeof INVITATION_FILE_TYPES)[number])) {
      ElMessage.error(`只支持 ${INVITATION_FILE_TYPES.join(' / ')}`)
      return
    }
    if (file.size === 0) {
      ElMessage.warning('不能上传空文件（0 字节）')
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      ElMessage.error('文件不能超过 10MB')
      return
    }

    pickingFile.value = true
    try {
      const base64 = await readAsBase64(file)
      picked.value = { name: file.name, fileType: ext === 'JPEG' ? 'JPG' : ext, base64 }
    } catch {
      ElMessage.error('读取文件失败，请重试')
    } finally {
      pickingFile.value = false
    }
  }

  function normalizeEventAt(eventAt: string | null): string {
    if (!eventAt) return ''
    return eventAt.length === 16 ? `${eventAt}:00` : eventAt
  }

  function buildNote(ev: ExtractedJobEventVO): string {
    const parts: string[] = []
    if (ev.interviewer) parts.push(`面试官：${ev.interviewer}`)
    if (ev.meetingUrl) parts.push(`会议链接：${ev.meetingUrl}`)
    if (ev.location) parts.push(`地点：${ev.location}`)
    if (ev.note) parts.push(ev.note)
    return parts.join('；')
  }

  function toRow(ev: ExtractedJobEventVO): PreviewRow {
    const title = ev.title?.trim() || [ev.companyName, ev.positionName].filter(Boolean).join(' ')
    return {
      checked: Boolean(ev.eventAt && ev.matchedJobId),
      title: title || '',
      eventType: ev.eventType,
      eventAt: normalizeEventAt(ev.eventAt),
      eventMode: ev.eventMode ?? '',
      jobId: ev.matchedJobId ?? '',
      eventAtDerived: ev.eventAtDerived,
      eventTypeMissing: ev.eventType === null,
      eventAtMissing: ev.eventAt === null,
      duplicated: false,
      note: buildNote(ev),
    }
  }

  async function markDuplicates(): Promise<void> {
    const dates = rows.value
      .map((r) => r.eventAt?.slice(0, 10))
      .filter((d): d is string => Boolean(d))
    if (!dates.length) return
    dates.sort()
    try {
      const existing = await calendarApi.list({ from: dates[0], to: dates[dates.length - 1] })
      for (const row of rows.value) {
        if (!row.jobId || !row.eventAt) continue
        row.duplicated = existing.some(
          (ex: JobEventVO) =>
            ex.jobId === row.jobId &&
            normalizeEventAt(ex.eventAt) === row.eventAt &&
            ex.title === row.title,
        )
      }
    } catch {
      // 判重失败不阻断流程
    }
  }

  async function onExtract(): Promise<void> {
    const dto: InvitationExtractDTO =
      sourceTab.value === 'text'
        ? { source: 'TEXT', text: text.value.trim() }
        : { source: 'FILE', fileType: picked.value?.fileType, contentBase64: picked.value?.base64 }

    if (dto.source === 'TEXT' && !dto.text) {
      ElMessage.warning('请先粘贴邀约内容')
      return
    }
    if (dto.source === 'FILE' && !dto.contentBase64) {
      ElMessage.warning('请先选择文件')
      return
    }

    step.value = 'extracting'
    startTimer()
    try {
      const data = await calendarApi.extractInvitation(dto)
      if (data.events.length === 0) {
        ElMessage.warning({
          message: data.warning || '没识别出日程，建议手动新建',
          duration: 6000,
        })
        step.value = 'input'
        return
      }
      warning.value = data.warning
      rows.value = data.events.map(toRow)
      step.value = 'preview'
      await markDuplicates()
    } catch (e) {
      step.value = 'input'
      fail(e, '识别失败，请重试')
    } finally {
      stopTimer()
    }
  }

  async function onImport(): Promise<void> {
    const targets = rows.value.filter((r) => r.checked)
    if (!targets.length) return

    importing.value = true
    let successCount = 0
    try {
      for (const row of targets) {
        await calendarApi.create({
          jobId: row.jobId,
          eventType: row.eventType || 'OTHER',
          title: row.title.trim() || '面试日程',
          eventAt: row.eventAt,
          durationMinutes: 60,
          eventMode: row.eventMode || 'ONLINE',
          location: undefined,
          note: row.note || undefined,
        })
        successCount += 1
      }
      ElMessage.success(`成功导入 ${successCount} 场日程`)
      options.onImportSuccess?.(successCount)
      options.closeDialog?.()
    } catch (e) {
      fail(e, `已导入 ${successCount} 场，后续导入中断`)
    } finally {
      importing.value = false
    }
  }

  return {
    step,
    sourceTab,
    text,
    picked,
    pickingFile,
    elapsed,
    stageLabel,
    warning,
    rows,
    blocking,
    checkedCount,
    canSubmit,
    footText,
    importing,
    reset,
    handleFileSelect,
    onExtract,
    onImport,
  }
}
