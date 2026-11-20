import { ref } from 'vue'
import type { ResumeDetailVO, StructuredResume } from '@mindforge/shared'

export function createEmptyStructured(): StructuredResume {
  return {
    name: '',
    phone: '',
    email: '',
    location: '',
    targetPosition: '',
    summary: '',
    selfEvaluation: '',
    yearsOfExperience: null,
    education: [],
    workExperience: [],
    projects: [],
    skills: [],
    certificates: [],
  }
}

export function useResumeStudioForm() {
  const resumeTitle = ref('')
  const rawContent = ref('')
  const form = ref<StructuredResume>(createEmptyStructured())
  const skillsText = ref('')
  const certsText = ref('')

  function initFromDetail(d: ResumeDetailVO | null, onInitSnapshot?: (title: string, form: StructuredResume) => void): void {
    if (!d) return
    resumeTitle.value = d.name || '个人简历'
    rawContent.value = d.rawContent || ''
    const s = d.structuredJson
    form.value = {
      name: s?.name ?? '',
      phone: s?.phone ?? '',
      email: s?.email ?? '',
      location: s?.location ?? '',
      targetPosition: s?.targetPosition ?? d.targetPosition ?? '',
      summary: s?.summary ?? d.summary ?? '',
      selfEvaluation: s?.selfEvaluation ?? '',
      yearsOfExperience: s?.yearsOfExperience ?? null,
      education: (s?.education ?? []).map((e) => ({ ...e })),
      workExperience: (s?.workExperience ?? []).map((w) => ({ ...w })),
      projects: (s?.projects ?? []).map((p) => ({
        ...p,
        techStack: [...(p.techStack ?? [])],
      })),
      skills: (s?.skills ?? []).map((sk) => ({ ...sk })),
      certificates: [...(s?.certificates ?? [])],
    }
    skillsText.value = form.value.skills.map((sk) => sk.name).join('、')
    certsText.value = form.value.certificates.join('\n')
    onInitSnapshot?.(resumeTitle.value, form.value)
  }

  function syncSkillsAndCerts(): void {
    const names = skillsText.value
      .split(/[,，、;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const existingMap = new Map(form.value.skills.map((s) => [s.name, s]))
    form.value.skills = names.map((name) => existingMap.get(name) ?? {
      name,
      type: null,
      proficiency: null,
      years: null,
    })
    form.value.certificates = certsText.value
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }

  function addWork(): void {
    form.value.workExperience.push({
      company: '',
      position: '',
      startDate: '',
      endDate: '至今',
      description: '',
    })
  }

  function removeWork(idx: number): void {
    form.value.workExperience.splice(idx, 1)
  }

  function addProject(): void {
    form.value.projects.push({
      name: '',
      role: '',
      description: '',
      techStack: [],
    })
  }

  function removeProject(idx: number): void {
    form.value.projects.splice(idx, 1)
  }

  function addEdu(): void {
    form.value.education.push({
      school: '',
      major: '',
      degree: '本科',
      startYear: 2020,
      endYear: 2024,
    })
  }

  function removeEdu(idx: number): void {
    form.value.education.splice(idx, 1)
  }

  function syncStructuredToRaw(): void {
    syncSkillsAndCerts()
    const s = form.value
    const lines: string[] = []
    lines.push(`# ${s.name || resumeTitle.value || '个人简历'}`)
    const meta = [
      s.targetPosition ? `求职意向：${s.targetPosition}` : '',
      s.phone ? `电话：${s.phone}` : '',
      s.email ? `邮箱：${s.email}` : '',
      s.location ? `城市：${s.location}` : '',
      s.yearsOfExperience !== null && s.yearsOfExperience !== undefined
        ? `工作经验：${s.yearsOfExperience}年`
        : '',
    ].filter(Boolean)
    if (meta.length) lines.push(meta.join(' | '))

    if (s.summary) {
      lines.push('\n## 个人总结\n' + s.summary.trim())
    }
    if (s.skills.length) {
      lines.push('\n## 专业技能\n' + s.skills.map((k) => k.name).join('、'))
    }
    if (s.workExperience.length) {
      lines.push('\n## 工作经历')
      for (const w of s.workExperience) {
        lines.push(`### ${w.company || '公司'} · ${w.position || '岗位'} (${w.startDate || ''} ~ ${w.endDate || '至今'})`)
        if (w.description) lines.push(w.description.trim())
      }
    }
    if (s.projects.length) {
      lines.push('\n## 项目经历')
      for (const p of s.projects) {
        const stack = p.techStack?.length ? ` [${p.techStack.join(', ')}]` : ''
        lines.push(`### ${p.name || '项目'}${p.role ? ' · ' + p.role : ''}${stack}`)
        if (p.description) lines.push(p.description.trim())
      }
    }
    if (s.education.length) {
      lines.push('\n## 教育经历')
      for (const e of s.education) {
        lines.push(`- ${e.school} | ${e.major || ''} | ${e.degree || ''} (${e.startYear ?? ''} - ${e.endYear ?? ''})`)
      }
    }
    if (s.certificates.length) {
      lines.push('\n## 证书与荣誉\n' + s.certificates.map((c) => `- ${c}`).join('\n'))
    }
    if (s.selfEvaluation) {
      lines.push('\n## 自我评价\n' + s.selfEvaluation.trim())
    }
    rawContent.value = lines.join('\n')
    ElMessage.success('已根据结构化内容同步更新简历原文')
  }

  return {
    resumeTitle,
    rawContent,
    form,
    skillsText,
    certsText,
    initFromDetail,
    syncSkillsAndCerts,
    addWork,
    removeWork,
    addProject,
    removeProject,
    addEdu,
    removeEdu,
    syncStructuredToRaw,
  }
}
