<template>
  <div class="id-card-preview">
    <div
      class="id-card"
      role="img"
      :aria-label="`ID card preview for ${member.full_name}`"
    >
      <div class="id-card__band">
        <span class="id-card__wordmark">SNDT Sevadal</span>
        <span class="id-card__kind">Sevadal ID</span>
      </div>
      <div class="id-card__body">
        <div class="id-card__monogram" aria-hidden="true">{{ initials }}</div>
        <div class="id-card__who">
          <div class="id-card__name">{{ member.full_name }}</div>
          <div v-if="metaLine" class="id-card__meta">{{ metaLine }}</div>
          <div class="id-card__no">{{ member.new_p_no ?? '—' }}</div>
        </div>
        <div class="id-card__qr">
          <QrcodeVue
            v-if="qrEffective"
            :value="qrEffective"
            :size="84"
            level="M"
            :margin="0"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import QrcodeVue from 'qrcode.vue'
import type { Member } from '@/types/sevadalMember'

const props = defineProps<{
  member: Member
  /** Issued QR value — falls back to member.qr_code, then member id. */
  qrValue?: string
}>()

const initials = computed(() =>
  props.member.full_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
)

const metaLine = computed(() =>
  [props.member.designation, props.member.group_local].filter(Boolean).join(' · ')
)

const qrEffective = computed(
  () => props.qrValue || props.member.qr_code || props.member.id
)
</script>

<style scoped>
/* The card is the one bright element (unslop direction): weight from a
   layered shadow and a hairline, colour from the vardi-blue band only. */
.id-card {
  max-width: 340px;
  aspect-ratio: 1.586;
  background: var(--color-surface);
  border: 1px solid rgba(16, 24, 40, 0.08);
  border-radius: 12px;
  box-shadow:
    0 1px 2px rgba(16, 24, 40, 0.06),
    0 12px 24px -8px rgba(16, 24, 40, 0.12);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.id-card__band {
  background: var(--color-primary);
  color: rgb(var(--v-theme-on-primary));
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 10px 14px;
  font-size: 12px;
}

.id-card__wordmark {
  font-weight: 500;
}

.id-card__kind {
  opacity: 0.85;
}

.id-card__body {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  min-height: 0;
}

.id-card__monogram {
  flex: none;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(16, 24, 40, 0.12);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 500;
  color: rgb(var(--v-theme-on-surface));
}

.id-card__who {
  flex: 1;
  min-width: 0;
}

.id-card__name {
  font-size: 15px;
  font-weight: 500;
  color: rgb(var(--v-theme-on-surface));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.id-card__meta {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.id-card__no {
  margin-top: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.id-card__qr {
  flex: none;
  padding: 4px;
  background: var(--color-scan-surface);
  border: 1px solid rgba(16, 24, 40, 0.08);
  border-radius: 6px;
  line-height: 0;
}
</style>
