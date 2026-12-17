import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import IDCardPreview from '@/components/idCards/IDCardPreview.vue'
import type { Member } from '@/types/sevadalMember'

const QrcodeStub = {
  name: 'QrcodeVue',
  props: ['value', 'size', 'level', 'margin'],
  template: '<div class="qr-stub" />'
}

const member: Member = {
  id: 'm-1',
  full_name: 'Aarti Deshmukh',
  new_p_no: 'P-2041',
  designation: 'Sevadal',
  group_local: 'Group A',
  qr_code: 'QR-1',
  created_at: '',
  updated_at: '',
  status: 'Active'
}

const mountCard = (props: { member: Member; qrValue?: string }) =>
  mount(IDCardPreview, {
    props,
    global: { stubs: { QrcodeVue: QrcodeStub } }
  })

describe('IDCardPreview (spec 003 R2)', () => {
  it('renders name, meta line, monogram and card number', () => {
    const w = mountCard({ member })
    expect(w.text()).toContain('Aarti Deshmukh')
    expect(w.text()).toContain('Sevadal · Group A')
    expect(w.text()).toContain('P-2041')
    expect(w.find('.id-card__monogram').text()).toBe('AD')
    expect(w.find('.id-card__wordmark').text()).toBe('SNDT Sevadal')
  })

  it('QR value follows issued → member qr_code → id chain', () => {
    expect(
      mountCard({ member, qrValue: 'ISSUED-9' })
        .findComponent({ name: 'QrcodeVue' })
        .props('value')
    ).toBe('ISSUED-9')

    expect(
      mountCard({ member })
        .findComponent({ name: 'QrcodeVue' })
        .props('value')
    ).toBe('QR-1')

    const noQr: Member = { ...member, qr_code: undefined }
    expect(
      mountCard({ member: noQr })
        .findComponent({ name: 'QrcodeVue' })
        .props('value')
    ).toBe('m-1')
  })

  it('meta line tolerates missing designation and group', () => {
    const bare: Member = { ...member, designation: undefined, group_local: undefined }
    const w = mountCard({ member: bare })
    expect(w.find('.id-card__meta').exists()).toBe(false)
  })
})
