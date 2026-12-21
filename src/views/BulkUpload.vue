<template>
  <v-container fluid class="pa-4">
    <!-- Access Restricted Message -->
    <v-row class="justify-center">
      <v-col cols="12" md="8" lg="6">
        <v-card v-if="!hasAuth" class="mb-4">
          <v-card-text class="text-center py-8">
            <v-icon
              color="error"
              size="64"
              class="mb-4"
            >
              mdi-shield-lock
            </v-icon>
            <h2 class="text-h5 mb-2">Access Restricted</h2>
            <p class="text-body-1 mb-4">
              This feature is only available to administrators. Please contact your system administrator if you need access.
            </p>
            <v-btn
              color="primary"
              variant="tonal"
              :to="{ name: 'dashboard' }"
              prepend-icon="mdi-arrow-left"
            >
              Return to Dashboard
            </v-btn>
          </v-card-text>
        </v-card>

        <!-- Upload Section -->
        <v-card v-else class="pa-4">
          <v-card-title class="d-flex flex-column gap-4">
            <div class="text-h5">Bulk Upload Sevadal Members</div>
            <div class="text-subtitle-1 text-medium-emphasis">
              Upload an Excel file (.xlsx/.xls) to import multiple Sevadal members at once
            </div>
          </v-card-title>

          <v-card-text>
            <div class="d-flex flex-column gap-4">
              <v-file-input
                v-model="selectedFile"
                accept=".xlsx,.xls"
                label="Select Excel File"
                prepend-icon="mdi-file-excel"
                :loading="loading"
                :disabled="loading"
                @update:model-value="handleFileUpload"
                :error-messages="fileError"
                clearable
              ></v-file-input>

              <div class="d-flex gap-2">
                <v-btn
                  color="primary"
                  prepend-icon="mdi-download"
                  @click="downloadSample"
                  :disabled="loading"
                >
                  Download Sample
                </v-btn>
                <v-btn
                  v-if="parsedData.length > 0"
                  color="success"
                  prepend-icon="mdi-upload"
                  @click="uploadToSupabase"
                  :loading="uploading"
                  :disabled="!isValid || uploading"
                >
                  Upload to Database
                </v-btn>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Preview Table -->
    <v-row v-if="parsedData.length > 0">
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex align-center">
            <span class="text-h6">Preview Data</span>
            <v-spacer></v-spacer>
            <v-chip
              :color="isValid ? 'success' : 'warning'"
              size="small"
            >
              {{ isValid ? 'All rows valid' : 'Some rows need attention' }}
            </v-chip>
          </v-card-title>
          <v-card-text>
            <v-data-table
              :headers="headers"
              :items="parsedData"
              :loading="loading"
              class="elevation-1"
              :mobile-breakpoint="600"
              :items-per-page="10"
             no-data-text="Nothing here yet — change filters or add data">
              <template v-slot:item.full_name="{ item }">
                <div class="d-flex align-center">
                  <span>{{ item.full_name }}</span>
                  <v-icon
                    v-if="!item.full_name"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.unit_id="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getUnitName(item.unit_id) }}</span>
                  <v-icon
                    v-if="!isValidUnit(item.unit_id)"
                    color="warning"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.date_of_birth="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getFormattedDateDisplay(item.date_of_birth) }}</span>
                  <v-icon
                    v-if="item.date_of_birth && !formatDate(item.date_of_birth)"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.date_of_admission="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getFormattedDateDisplay(item.date_of_admission) }}</span>
                  <v-icon
                    v-if="item.date_of_admission && !formatDate(item.date_of_admission)"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.date_of_belt_badges="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getFormattedDateDisplay(item.date_of_belt_badges) }}</span>
                  <v-icon
                    v-if="item.date_of_belt_badges && !formatDate(item.date_of_belt_badges)"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.date_of_enrollment="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getFormattedDateDisplay(item.date_of_enrollment) }}</span>
                  <v-icon
                    v-if="item.date_of_enrollment && !formatDate(item.date_of_enrollment)"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>

              <template v-slot:item.date_of_deletion="{ item }">
                <div class="d-flex align-center">
                  <span>{{ getFormattedDateDisplay(item.date_of_deletion) }}</span>
                  <v-icon
                    v-if="item.date_of_deletion && !formatDate(item.date_of_deletion)"
                    color="error"
                    size="small"
                    class="ml-2"
                  >
                    mdi-alert-circle
                  </v-icon>
                </div>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Upload Status -->
    <v-snackbar
      v-model="showSnackbar"
      :color="snackbarColor"
      :timeout="5000"
    >
      {{ snackbarText }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { ref, computed, watch, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'

import { format, parse } from 'date-fns'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

// Get auth store and router
const authStore = useAuthStore()
const router = useRouter()

// Types
interface Member {
  new_p_no: string
  full_name: string
  date_of_admission: string
  father_name: string
  date_of_birth: string
  qualification: string
  occupation: string
  address: string
  contact_no: string
  blood_group: string
  date_of_belt_badges: string
  remarks: string
  date_of_enrollment: string
  date_of_deletion: string
  unit_id: string
  gender: 'male' | 'female'
  email: string
  status: string
  designation: string
  group_local: string
}

interface Unit {
  id: string
  number: number
  name: string
}

// State
const selectedFile = ref<File | null>(null)
const loading = ref(false)
const uploading = ref(false)
const isDirty = ref(false)
watch(selectedFile, (f: File | null) => { if (f) isDirty.value = true })
watch(uploading, (v: boolean) => { if (!v) isDirty.value = false })
useUnsavedGuard(isDirty)
const fileError = ref('')
const parsedData = ref<Member[]>([])
const units = ref<Unit[]>([])
const showSnackbar = ref(false)
const snackbarText = ref('')
const snackbarColor = ref('success')

// Table Headers
const headers = [
  { title: 'New P.No', key: 'new_p_no' },
  { title: 'Full Name', key: 'full_name' },
  { title: 'Date of Admission', key: 'date_of_admission' },
  { title: 'Father Name', key: 'father_name' },
  { title: 'Date of Birth', key: 'date_of_birth' },
  { title: 'Qualification', key: 'qualification' },
  { title: 'Occupation', key: 'occupation' },
  { title: 'Address', key: 'address' },
  { title: 'Contact No', key: 'contact_no' },
  { title: 'Blood Group', key: 'blood_group' },
  { title: 'Date of Belt Badges', key: 'date_of_belt_badges' },
  { title: 'Remarks', key: 'remarks' },
  { title: 'Date of Enrollment', key: 'date_of_enrollment' },
  { title: 'Date of Deletion', key: 'date_of_deletion' },
  { title: 'Unit ID', key: 'unit_id' },
  { title: 'Gender', key: 'gender' },
  { title: 'Email', key: 'email' },
  { title: 'Status', key: 'status' },
  { title: 'Designation', key: 'designation' },
  { title: 'Group Local', key: 'group_local' }
]

// Computed
const isValid = computed(() => {
  return parsedData.value.every(row => row.full_name && isValidUnit(row.unit_id))
})

const hasAuth = computed(() => {
  return authStore.isAdmin
})

// Methods
const isValidDateFormat = (date: string | number | null | undefined): boolean => {
  if (!date) return true // Allow empty dates
  if (typeof date === 'number') return true // Allow Excel date numbers
  const regex = /^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-\d{4}$/
  return regex.test(date)
}

const convertExcelDateToDDMMYYYY = (excelDate: number | string | null | undefined): string | null => {
  try {
    if (!excelDate) return null

    // If it's already a string in DD-MM-YYYY format, return it
    if (typeof excelDate === 'string' && isValidDateFormat(excelDate)) {
      return excelDate
    }

    // If it's a number (Excel date serial), convert it
    if (typeof excelDate === 'number') {
      // Excel's date system starts from December 30, 1899
      const date = new Date((excelDate - 25569) * 86400 * 1000)
      
      // Format to DD-MM-YYYY
      const day = String(date.getDate()).padStart(2, '0')
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const year = date.getFullYear()
      
      return `${day}-${month}-${year}`
    }

    return null
  } catch (error) {
    console.error('Error converting Excel date:', excelDate, error)
    return null
  }
}

const formatDate = (date: string | number | null | undefined): string | null => {
  if (!date) return null
  
  try {
    // First convert Excel date if needed
    const ddMMyyyy = convertExcelDateToDDMMYYYY(date)
    if (!ddMMyyyy) return null

    // Parse DD-MM-YYYY to Date object
    const [day, month, year] = ddMMyyyy.split('-').map(Number)
    
    // Create date using explicit DD-MM-YYYY format
    // Note: month is 0-based in JavaScript Date
    const parsedDate = new Date(year, month - 1, day)

    // Validate the date is valid (e.g., not 31-02-2023)
    if (parsedDate.getDate() !== day || 
        parsedDate.getMonth() !== month - 1 || 
        parsedDate.getFullYear() !== year) {
      console.error('Invalid date:', ddMMyyyy)
      return null
    }

    // Format to YYYY-MM-DD
    const yyyy = parsedDate.getFullYear()
    const mm = String(parsedDate.getMonth() + 1).padStart(2, '0')
    const dd = String(parsedDate.getDate()).padStart(2, '0')
    
    return `${yyyy}-${mm}-${dd}`
  } catch (error) {
    console.error('Error formatting date:', date, error)
    return null
  }
}

const handleFileUpload = async (files: File | File[]) => {
  const file = Array.isArray(files) ? files[0] : files
  if (!file) return

  try {
    loading.value = true
    const data = await file.arrayBuffer()
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(data)
    const worksheet = workbook.getWorksheet(1)
    
    if (!worksheet) {
      throw new Error('No worksheet found in the Excel file')
    }

    const jsonData: any[] = []
    worksheet.eachRow((row, rowNumber) => {
      // Skip header row (row 1)
      if (rowNumber === 1) return
      
      const rowData: any = {}
      row.eachCell((cell, colNumber) => {
        // Get header from first row
        const headerCell = worksheet.getRow(1).getCell(colNumber)
        const header = headerCell.value?.toString() || `Column${colNumber}`
        
        // Get cell value
        let value = cell.value
        
        // Handle date cells
        if (value instanceof Date) {
          value = format(value, 'yyyy-MM-dd')
        }
        
        rowData[header] = value
      })
      jsonData.push(rowData)
    })
    
    // Process dates in the data
    const processedData = jsonData.map((row: any) => {
      const dateFields = [
        'date_of_admission',
        'date_of_birth',
        'date_of_belt_badges',
        'date_of_enrollment',
        'date_of_deletion'
      ]

      const processedRow = { ...row }
      
      // Convert Excel dates to DD-MM-YYYY format
      dateFields.forEach(field => {
        if (row[field]) {
          processedRow[field] = convertExcelDateToDDMMYYYY(row[field])
        }
      })

      return processedRow
    })
    
    parsedData.value = processedData as Member[]
  } catch (error) {
    console.error('Error parsing file:', error)
    snackbarText.value = 'Error parsing file. Please check the file format.'
    snackbarColor.value = 'error'
  } finally {
    loading.value = false
  }
}

const fetchUnits = async () => {
  try {
    const { data, error } = await supabase
      .from('units')
      .select('id, number, name')
    
    if (error) throw error
    
    units.value = data as Unit[]
  } catch (error) {
    console.error('Error fetching units:', error)
  }
}

const getUnitName = (unitId: string | undefined) => {
  if (!unitId) return 'Unknown'
  const unit = units.value.find(u => u.id === unitId)
  return unit ? `${unit.number} - ${unit.name}` : 'Unknown'
}

const isValidUnit = (unitId: string | undefined) => {
  if (!unitId) return true // Optional field
  return units.value.some(u => u.id === unitId)
}

const validateRow = (row: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []
  
  // Mandatory field validation
  if (!row.full_name) {
    errors.push('Full Name is mandatory')
  }

  // Date format validation
  const dateFields = [
    'date_of_admission',
    'date_of_birth',
    'date_of_belt_badges',
    'date_of_enrollment',
    'date_of_deletion'
  ]

  dateFields.forEach(field => {
    if (row[field] && !isValidDateFormat(row[field])) {
      errors.push(`${field.replace(/_/g, ' ')} must be in DD-MM-YYYY format`)
    }
  })

  // Gender validation
  if (row.gender && !['male', 'female'].includes(row.gender.toLowerCase())) {
    errors.push('Gender must be either "male" or "female"')
  }

  // Email validation
  if (row.email && !isValidEmail(row.email)) {
    errors.push('Invalid email format')
  }

  // Status validation
  if (row.status && !['Active', 'Inactive', 'Deleted'].includes(row.status)) {
    errors.push('Status must be "Active", "Inactive", or "Deleted"')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

const uploadToSupabase = async () => {
  if (!parsedData.value) return

  uploading.value = true
  const errors: string[] = []
  const successCount = { total: 0, success: 0 }
  const BATCH_SIZE = 50 // Number of records to upload at once

  try {
    // Process all rows first
    const processedRows = parsedData.value.map((row, index) => {
      successCount.total++
      
      try {
        // Validate row
        const validation = validateRow(row)
        if (!validation.isValid) {
          errors.push(`Row ${index + 1}: ${validation.errors.join(', ')}`)
          return null
        }

        // Format dates and prepare row data
        const formattedRow = {
          ...row,
          date_of_admission: formatDate(row.date_of_admission),
          date_of_birth: formatDate(row.date_of_birth),
          date_of_belt_badges: formatDate(row.date_of_belt_badges),
          date_of_enrollment: formatDate(row.date_of_enrollment),
          date_of_deletion: formatDate(row.date_of_deletion),
          gender: row.gender?.toLowerCase() || null,
          status: row.status || 'active',
          unit_id: row.unit_id && row.unit_id.trim() !== '' ? row.unit_id : null,
          created_by: authStore.user?.id || null,
          updated_by: authStore.user?.id || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }

        return formattedRow
      } catch (error: any) {
        console.error(`Error processing row ${index + 1}:`, error)
        errors.push(`Row ${index + 1}: Error processing data - ${error?.message || 'Unknown error'}`)
        return null
      }
    }).filter(row => row !== null) as any[]

    // Upload in batches
    for (let i = 0; i < processedRows.length; i += BATCH_SIZE) {
      const batch = processedRows.slice(i, i + BATCH_SIZE)
      
      // Update progress
      const progress = Math.round((i / processedRows.length) * 100)
      snackbarText.value = `Uploading... ${progress}% complete`
      snackbarColor.value = 'info'
      showSnackbar.value = true

      try {
        const { error, data } = await supabase
          .from('sevadal_members')
          .insert(batch)
          .select()

        if (error) {
          console.error('Batch upload error:', {
            batchNumber: Math.floor(i / BATCH_SIZE) + 1,
            error,
            batchData: batch
          })
          errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`)
        } else {
          successCount.success += batch.length
          console.log('Batch upload success:', {
            batchNumber: Math.floor(i / BATCH_SIZE) + 1,
            recordsUploaded: batch.length
          })
        }
      } catch (error: any) {
        console.error('Unexpected error during batch upload:', error)
        errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: Unexpected error - ${error?.message || 'Unknown error'}`)
      }
    }

    // Show final results
    if (errors.length > 0) {
      console.error('Upload completed with errors:', errors)
      snackbarText.value = `Uploaded ${successCount.success} of ${successCount.total} records. ${errors.length} errors occurred.`
      snackbarColor.value = 'warning'
    } else {
      console.log('Upload completed successfully:', {
        totalRecords: successCount.total,
        successfulUploads: successCount.success
      })
      snackbarText.value = `Successfully uploaded ${successCount.success} records.`
      snackbarColor.value = 'success'
      parsedData.value = []
      selectedFile.value = null
    }
  } catch (error: any) {
    console.error('Critical upload error:', error)
    snackbarText.value = 'An error occurred during upload.'
    snackbarColor.value = 'error'
  } finally {
    uploading.value = false
  }
}

const downloadSample = async () => {
  // Create sample data with all fields
  const sampleData = [
    {
      new_p_no: 'P001',
      full_name: 'John Doe',
      date_of_admission: '01-01-2023',
      father_name: 'James Doe',
      date_of_birth: '01-01-1990',
      qualification: 'B.Tech',
      occupation: 'Engineer',
      address: '123 Main Street, City',
      contact_no: '1234567890',
      blood_group: 'O+',
      date_of_belt_badges: '01-01-2023',
      remarks: 'Active member',
      date_of_enrollment: '01-01-2023',
      date_of_deletion: '', // Leave empty for active members
      unit_id: '', // Leave empty if no unit assigned
      gender: 'male',
      email: 'john@example.com',
      status: 'Active', // Must be Active, Inactive, or Deleted
      designation: 'Volunteer',
      group_local: 'City Central'
    }
  ]

  // Create workbook (loaded at action time)
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  
  // Create sample data worksheet
  const worksheet = workbook.addWorksheet('Sample')
  
  // Add headers
  const headers = Object.keys(sampleData[0])
  worksheet.addRow(headers)
  
  // Add sample data
  worksheet.addRow(Object.values(sampleData[0]))
  
  // Set column widths
  const colWidths = [
    10, 20, 15, 20, 15, 15, 15, 30, 15, 10, 15, 20, 15, 15, 10, 10, 25, 10, 15, 15
  ]
  worksheet.columns = colWidths.map(width => ({ width }))

  // Add instructions sheet with date format information
  const instructions = [
    ['Sevadal Members Bulk Upload Template - Instructions'],
    [''],
    ['Required Fields:'],
    ['- Full Name (Mandatory)'],
    ['- Gender (Must be either "male" or "female")'],
    ['- Status (Must be "Active", "Inactive", or "Deleted")'],
    [''],
    ['Date Format:'],
    ['- All dates must be in DD-MM-YYYY format (e.g., 01-01-2023)'],
    ['- Excel may convert dates to its internal format. The system will handle this automatically.'],
    ['- You can enter dates in either DD-MM-YYYY format or use Excel\'s date picker.'],
    [''],
    ['Field Descriptions:'],
    ['1. New P.No - Member identification number'],
    ['2. Full Name - Member\'s full name (Mandatory)'],
    ['3. Date of Admission - Date when member joined'],
    ['4. Father Name - Member\'s father\'s name'],
    ['5. Date of Birth - Member\'s birth date'],
    ['6. Qualification - Member\'s educational qualification'],
    ['7. Occupation - Member\'s profession'],
    ['8. Address - Member\'s complete address'],
    ['9. Contact No - Member\'s contact number'],
    ['10. Blood Group - Member\'s blood group'],
    ['11. Date of Belt Badges - Date of belt/badge ceremony'],
    ['12. Remarks - Any additional notes'],
    ['13. Date of Enrollment - Date of official enrollment'],
    ['14. Date of Deletion - Leave blank if member is active'],
    ['15. Unit ID - Member\'s unit identification (Leave blank if no unit)'],
    ['16. Gender - Must be either "male" or "female"'],
    ['17. Email - Member\'s email address'],
    ['18. Status - Must be "Active", "Inactive", or "Deleted"'],
    ['19. Designation - Member\'s designation'],
    ['20. Group Local - Member\'s local group']
  ]

  // Create instructions worksheet
  const instructionsWorksheet = workbook.addWorksheet('Instructions')
  
  instructions.forEach(row => {
    instructionsWorksheet.addRow(row)
  })
  
  instructionsWorksheet.columns = [{ width: 50 }, { width: 60 }]

  // Generate and download file
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'sevadal_members_template.xlsx'
  link.click()
  window.URL.revokeObjectURL(url)
}

// Validation functions
const isValidEmail = (email: string): boolean => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

// Update the preview table to show only converted dates
const getFormattedDateDisplay = (date: string | number | null | undefined) => {
  if (!date) return ''
  
  // Convert Excel date to DD-MM-YYYY format first
  const ddMMyyyy = convertExcelDateToDDMMYYYY(date)
  if (!ddMMyyyy) return 'Invalid date'
  
  // Convert to YYYY-MM-DD for display
  const yyyyMMdd = formatDate(ddMMyyyy)
  return yyyyMMdd || 'Invalid date'
}

// Lifecycle
onMounted(() => {
  if (!authStore.isAdmin) {
    router.push('/dashboard')
    return
  }
  fetchUnits()
})
</script>

<style scoped>
.v-card {
  margin-bottom: 24px;
}

@media (max-width: 600px) {
  .v-card-title {
    padding: 16px;
  }
  
  .v-card-text {
    padding: 16px;
  }
}

.error-row {
  background-color: rgba(255, 0, 0, 0.1);
}

.v-data-table .v-icon {
  margin-left: 4px;
}
</style> 