export interface Member {
  id: string
  new_p_no?: string
  full_name: string
  date_of_admission?: string
  father_name?: string
  date_of_birth?: string
  qualification?: string
  occupation?: string
  address?: string
  contact_no?: string
  blood_group?: string
  date_of_belt_badges?: string
  remarks?: string
  date_of_enrollment?: string
  date_of_deletion?: string
  unit_id?: string
  created_at: string
  updated_at: string
  gender?: string
  email?: string
  status: 'Active' | 'Inactive' | 'Deleted'
  registration_status?: 'Registered' | 'Unregistered'
  designation?: string
  group_local?: 'Group A' | 'Group B'
  created_by?: string
  updated_by?: string
  qr_code?: string
}
