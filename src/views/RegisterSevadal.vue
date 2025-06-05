<template>
  <v-container fluid class="pa-4">
    <v-row justify="center">
      <v-col cols="12" md="8" lg="6">
        <v-card class="registration-card" elevation="2">
          <v-card-title class="text-h4 text-center py-4">
            Register as Sevadal Member
          </v-card-title>
          
          <v-card-text>
            <v-form
              ref="form"
              v-model="isFormValid"
              @submit.prevent="handleSubmit"
            >
              <!-- Personal Information -->
              <v-card class="mb-4" variant="outlined">
                <v-card-title class="text-h6">
                  <v-icon icon="mdi-account" class="me-2"></v-icon>
                  Personal Information
                </v-card-title>
                <v-card-text>
                  <v-row>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.firstName"
                        label="First Name"
                        :rules="[v => !!v || 'First name is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.lastName"
                        label="Last Name"
                        :rules="[v => !!v || 'Last name is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.email"
                        label="Email"
                        type="email"
                        :rules="[
                          v => !!v || 'Email is required',
                          v => /.+@.+\..+/.test(v) || 'Email must be valid'
                        ]"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.phone"
                        label="Phone Number"
                        :rules="[
                          v => !!v || 'Phone number is required',
                          v => /^[0-9]{10}$/.test(v) || 'Phone number must be 10 digits'
                        ]"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.dateOfBirth"
                        label="Date of Birth"
                        type="date"
                        :rules="[v => !!v || 'Date of birth is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-select
                        v-model="formData.gender"
                        label="Gender"
                        :items="['male', 'female', 'other']"
                        :rules="[v => !!v || 'Gender is required']"
                        required
                        density="compact"
                      ></v-select>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>

              <!-- Address Information -->
              <v-card class="mb-4" variant="outlined">
                <v-card-title class="text-h6">
                  <v-icon icon="mdi-map-marker" class="me-2"></v-icon>
                  Address Information
                </v-card-title>
                <v-card-text>
                  <v-row>
                    <v-col cols="12">
                      <v-textarea
                        v-model="formData.address"
                        label="Full Address"
                        :rules="[v => !!v || 'Address is required']"
                        required
                        density="compact"
                      ></v-textarea>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.city"
                        label="City"
                        :rules="[v => !!v || 'City is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.state"
                        label="State"
                        :rules="[v => !!v || 'State is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.pincode"
                        label="Pincode"
                        :rules="[
                          v => !!v || 'Pincode is required',
                          v => /^[0-9]{6}$/.test(v) || 'Pincode must be 6 digits'
                        ]"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>

              <!-- Sevadal Preferences -->
              <v-card class="mb-4" variant="outlined">
                <v-card-title class="text-h6">
                  <v-icon icon="mdi-heart" class="me-2"></v-icon>
                  Sevadal Preferences
                </v-card-title>
                <v-card-text>
                  <v-row>
                    <v-col cols="12">
                      <v-select
                        v-model="formData.areasOfInterest"
                        label="Areas of Interest"
                        :items="[
                          'Education',
                          'Healthcare',
                          'Environment',
                          'Community Service',
                          'Youth Development',
                          'Women Empowerment',
                          'Elderly Care'
                        ]"
                        multiple
                        chips
                        :rules="[v => v.length > 0 || 'Please select at least one area of interest']"
                        required
                        density="compact"
                      ></v-select>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-select
                        v-model="formData.availability"
                        label="Availability"
                        :items="[
                          'Weekday Mornings',
                          'Weekday Evenings',
                          'Weekends',
                          'Flexible'
                        ]"
                        multiple
                        chips
                        :rules="[v => v.length > 0 || 'Please select your availability']"
                        required
                        density="compact"
                      ></v-select>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-select
                        v-model="formData.preferredLanguage"
                        label="Preferred Language"
                        :items="['English', 'Hindi', 'Marathi', 'Gujarati']"
                        :rules="[v => !!v || 'Preferred language is required']"
                        required
                        density="compact"
                      ></v-select>
                    </v-col>
                    <v-col cols="12">
                      <v-textarea
                        v-model="formData.motivation"
                        label="Why do you want to join Sevadal?"
                        :rules="[v => !!v || 'Please tell us your motivation']"
                        required
                        density="compact"
                      ></v-textarea>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>

              <!-- Emergency Contact -->
              <v-card class="mb-4" variant="outlined">
                <v-card-title class="text-h6">
                  <v-icon icon="mdi-phone-alert" class="me-2"></v-icon>
                  Emergency Contact
                </v-card-title>
                <v-card-text>
                  <v-row>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.emergencyName"
                        label="Emergency Contact Name"
                        :rules="[v => !!v || 'Emergency contact name is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12" md="6">
                      <v-text-field
                        v-model="formData.emergencyPhone"
                        label="Emergency Contact Phone"
                        :rules="[
                          v => !!v || 'Emergency contact phone is required',
                          v => /^[0-9]{10}$/.test(v) || 'Phone number must be 10 digits'
                        ]"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                    <v-col cols="12">
                      <v-text-field
                        v-model="formData.emergencyRelation"
                        label="Relationship with Emergency Contact"
                        :rules="[v => !!v || 'Relationship is required']"
                        required
                        density="compact"
                      ></v-text-field>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>

              <!-- Terms and Conditions -->
              <v-card class="mb-4" variant="outlined">
                <v-card-text>
                  <v-checkbox
                    v-model="formData.termsAccepted"
                    :rules="[v => !!v || 'You must accept the terms and conditions']"
                    required
                    density="compact"
                  >
                    <template v-slot:label>
                      I agree to the 
                      <v-btn
                        variant="text"
                        color="primary"
                        class="pa-0"
                        @click.stop="showTerms = true"
                      >
                        Terms and Conditions
                      </v-btn>
                      and confirm that all information provided is accurate
                    </template>
                  </v-checkbox>
                </v-card-text>
              </v-card>

              <!-- Submit Button -->
              <div class="text-center">
                <v-btn
                  type="submit"
                  color="primary"
                  size="large"
                  :loading="loading"
                  :disabled="!isFormValid"
                >
                  Submit Registration
                </v-btn>
              </div>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Terms and Conditions Dialog -->
    <v-dialog
      v-model="showTerms"
      max-width="800px"
+     :fullscreen="$vuetify.display.smAndDown"
    >
      <v-card>
        <v-card-title class="text-h5">Terms and Conditions</v-card-title>
        <v-card-text>
          <h3 class="text-h6 mb-2">Sevadal Membership Terms</h3>
          <p>By becoming a member of Sevadal, you agree to:</p>
          <ul>
            <li>Participate in community service activities with dedication and commitment</li>
            <li>Maintain confidentiality of sensitive information</li>
            <li>Follow the organization's code of conduct</li>
            <li>Respect and treat all members and beneficiaries with dignity</li>
            <li>Attend regular meetings and training sessions</li>
            <li>Report any concerns or issues to the management</li>
          </ul>
          <p>Sevadal reserves the right to:</p>
          <ul>
            <li>Verify the information provided during registration</li>
            <li>Assign members to different activities based on need and capability</li>
            <li>Terminate membership for violation of terms</li>
          </ul>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="text"
            @click="showTerms = false"
          >
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Success Dialog -->
    <v-dialog v-model="showSuccess" max-width="400px">
      <v-card>
        <v-card-title class="text-h5">Registration Successful!</v-card-title>
        <v-card-text>
          Thank you for registering with Sevadal. We will review your application and contact you soon.
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="text"
            @click="handleSuccessClose"
          >
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const form = ref<{ validate: () => boolean } | null>(null)
const isFormValid = ref(false)
const loading = ref(false)
const showTerms = ref(false)
const showSuccess = ref(false)

const formData = ref({
  // Personal Information
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',

  // Address Information
  address: '',
  city: '',
  state: '',
  pincode: '',

  // Sevadal Preferences
  areasOfInterest: [],
  availability: [],
  preferredLanguage: '',
  motivation: '',

  // Emergency Contact
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelation: '',

  // Terms
  termsAccepted: false
})

const handleSubmit = async () => {
  if (!form.value?.validate()) return

  try {
    loading.value = true
    // Here you would typically make an API call to save the registration
    // For now, we'll just simulate a successful registration
    await new Promise(resolve => setTimeout(resolve, 1500))
    showSuccess.value = true
  } catch (error) {
    console.error('Error submitting registration:', error)
    // Handle error (show notification, etc.)
  } finally {
    loading.value = false
  }
}

const handleSuccessClose = () => {
  showSuccess.value = false
  router.push('/') // Redirect to home page after successful registration
}
</script>

<style scoped>
.registration-card {
  border-radius: 8px; /* Slightly smaller border-radius for a more modern look */
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05); /* Softer shadow */
}

.v-card-title {
  border-bottom: 1px solid rgba(0, 0, 0, 0.08); /* Lighter border */
  padding: 16px 24px; /* Adjust padding */
  background-color: #f5f5f5; /* Light background for title */
}

.v-card-text {
  padding: 24px; /* Keep existing padding */
}

/* Adjustments for form fields to match Sneat's compact style */
.v-input--density-compact .v-input__control {
  min-height: 40px; /* Adjust minimum height for compact fields */
}

.v-input--density-compact .v-field__input {
  padding-top: 8px;
  padding-bottom: 8px;
}

.v-btn.v-btn--size-large {
  padding: 12px 24px; /* Adjust button padding */
  font-size: 0.95rem; /* Slightly smaller font size */
  border-radius: 6px; /* Rounded corners for buttons */
}
</style>