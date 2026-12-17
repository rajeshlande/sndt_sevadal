<template>
  <v-select
    v-model="locale"
    :items="localeItems"
    item-title="label"
    item-value="value"
    density="compact"
    variant="outlined"
    hide-details
    class="language-switcher me-2"
    :aria-label="t('common.language')"
    @update:model-value="onChange"
  >
    <template #prepend-item>
      <v-list-subheader>{{ t('common.language') }}</v-list-subheader>
    </template>
  </v-select>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, setLocale, type AppLocale } from '@/i18n'

const { t, locale } = useI18n({ useScope: 'global' })

const localeItems = computed(() =>
  SUPPORTED_LOCALES.map(value => ({ value, label: t(`language.${value}`) }))
)

const onChange = (value: string) => {
  setLocale(value as AppLocale)
}
</script>

<style scoped>
.language-switcher {
  max-width: 130px;
}
</style>
