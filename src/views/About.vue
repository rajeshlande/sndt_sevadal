<template>
  <v-container fluid class="pa-4">
    <!-- Header Section -->
    <div class="d-flex align-center mb-6">
      <div>
        <h1 class="text-h4 mb-2">About Sevadal</h1>
        <p class="text-subtitle-1 text-medium-emphasis">
          Empowering communities through service and compassion
        </p>
      </div>
      <v-spacer></v-spacer>
      <v-btn
        color="primary"
        prepend-icon="mdi-account-plus"
        to="/register-sevadal"
        size="large"
      >
        Join Sevadal
      </v-btn>
    </div>

    <v-row>
      <!-- Main Content -->
      <v-col cols="12" md="8">
        <!-- Mission & Vision Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-target" class="me-2"></v-icon>
            Our Mission & Vision
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="6">
                <div class="mb-4">
                  <h3 class="text-subtitle-1 font-weight-bold mb-2">Mission</h3>
                  <p class="text-body-1">
                    Nirankari Sevadal Kamothe unit 1853.
                  </p>
                </div>
              </v-col>
              <v-col cols="12" md="6">
                <div>
                  <h3 class="text-subtitle-1 font-weight-bold mb-2">Vision</h3>
                  <p class="text-body-1">
                    seva.
                  </p>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Our Values Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-heart" class="me-2"></v-icon>
            Our Values
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="6">
                <v-list>
                  <v-list-item>
                    <template v-slot:prepend>
                      <v-icon icon="mdi-handshake" color="primary"></v-icon>
                    </template>
                    <v-list-item-title>Service</v-list-item-title>
                    <v-list-item-subtitle>Selfless dedication to community welfare</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <template v-slot:prepend>
                      <v-icon icon="mdi-account-group" color="primary"></v-icon>
                    </template>
                    <v-list-item-title>Unity</v-list-item-title>
                    <v-list-item-subtitle>Working together for common goals</v-list-item-subtitle>
                  </v-list-item>
                </v-list>
              </v-col>
              <v-col cols="12" md="6">
                <v-list>
                  <v-list-item>
                    <template v-slot:prepend>
                      <v-icon icon="mdi-lightbulb" color="primary"></v-icon>
                    </template>
                    <v-list-item-title>Innovation</v-list-item-title>
                    <v-list-item-subtitle>Creative solutions to community challenges</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <template v-slot:prepend>
                      <v-icon icon="mdi-shield-check" color="primary"></v-icon>
                    </template>
                    <v-list-item-title>Integrity</v-list-item-title>
                    <v-list-item-subtitle>Honest and ethical conduct in all actions</v-list-item-subtitle>
                  </v-list-item>
                </v-list>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Our Impact Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-chart-line" class="me-2"></v-icon>
            Our Impact
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" sm="4">
                <div class="text-center pa-4">
                  <v-icon
                    icon="mdi-account-group"
                    size="48"
                    color="primary"
                    class="mb-2"
                  ></v-icon>
                  <div class="text-h4 font-weight-bold text-primary mb-2">120+</div>
                  <div class="text-subtitle-1">Active Volunteers</div>
                </div>
              </v-col>
              <v-col cols="12" sm="4">
                <div class="text-center pa-4">
                  <v-icon
                    icon="mdi-map-marker-multiple"
                    size="48"
                    color="primary"
                    class="mb-2"
                  ></v-icon>
                  <div class="text-h4 font-weight-bold text-primary mb-2">50+</div>
                  <div class="text-subtitle-1">Communities Served</div>
                </div>
              </v-col>
              <v-col cols="12" sm="4">
                <div class="text-center pa-4">
                  <v-icon
                    icon="mdi-calendar-check"
                    size="48"
                    color="primary"
                    class="mb-2"
                  ></v-icon>
                  <div class="text-h4 font-weight-bold text-primary mb-2">100+</div>
                  <div class="text-subtitle-1">Events Organized</div>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Join Us Card -->
        <v-card elevation="2">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-account-plus" class="me-2"></v-icon>
            Join Our Community
          </v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="8">
                <p class="text-body-1 mb-4">
                  Become a part of Sevadal.
                </p>
                <v-btn
                  color="primary"
                  size="large"
                  to="/register-sevadal"
                  class="mt-4"
                  block
                >
                  Register as a Sevadal Member
                </v-btn>
              </v-col>
              <v-col cols="12" md="4" class="d-flex align-center justify-center">
                <v-icon
                  icon="mdi-account-group"
                  size="96"
                  color="primary"
                  class="opacity-50"
                ></v-icon>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Sidebar -->
      <v-col cols="12" md="4">
        <!-- App Version Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-information" class="me-2"></v-icon>
            App Information
          </v-card-title>
          <v-card-text>
            <div class="text-body-1 mb-2">
              <strong>Version:</strong> {{ appVersion }}
            </div>
            <div class="text-body-2 text-medium-emphasis mb-2">
              <strong>Build Date:</strong> {{ buildDate }}
            </div>
            <div class="text-body-2 text-medium-emphasis">
              <strong>Environment:</strong> {{ environment }}
            </div>
            <v-divider class="my-3"></v-divider>
            <div class="text-caption text-medium-emphasis">
              Sevadal Member Management System
            </div>
          </v-card-text>
        </v-card>
        <!-- Quick Links Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-link" class="me-2"></v-icon>
            Quick Links
          </v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item
                prepend-icon="mdi-calendar"
                title="Upcoming Events"
                to="/events"
                class="mb-2"
              >
                <template v-slot:append>
                  <v-icon icon="mdi-chevron-right"></v-icon>
                </template>
              </v-list-item>
              <v-list-item
                prepend-icon="mdi-newspaper"
                title="Latest News"
                to="/news"
                class="mb-2"
              >
                <template v-slot:append>
                  <v-icon icon="mdi-chevron-right"></v-icon>
                </template>
              </v-list-item>
              <v-list-item
                prepend-icon="mdi-help-circle"
                title="FAQ"
                to="/faq"
                class="mb-2"
              >
                <template v-slot:append>
                  <v-icon icon="mdi-chevron-right"></v-icon>
                </template>
              </v-list-item>
              <v-list-item
                prepend-icon="mdi-email"
                title="Contact Us"
                to="/contact"
              >
                <template v-slot:append>
                  <v-icon icon="mdi-chevron-right"></v-icon>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <!-- Contact Info Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-information" class="me-2"></v-icon>
            Contact Information
          </v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-map-marker" color="primary"></v-icon>
                </template>
                <v-list-item-title>Address</v-list-item-title>
                <v-list-item-subtitle>
                  Kamothe, Navi Mumbai,<br>
                  Maharashtra<br>
                  India - 400001
                </v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-phone" color="primary"></v-icon>
                </template>
                <v-list-item-title>Phone</v-list-item-title>
                <v-list-item-subtitle>+91 9594883384</v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-email" color="primary"></v-icon>
                </template>
                <v-list-item-title>Email</v-list-item-title>
                <v-list-item-subtitle>support@sndt.odoo.com</v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <!-- Social Media Card -->
        <v-card elevation="2">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-share-variant" class="me-2"></v-icon>
            Connect With Us
          </v-card-title>
          <v-card-text>
            <div class="d-flex justify-space-around">
              <v-btn
                icon="mdi-facebook" aria-label="Facebook"
                variant="text"
                color="primary"
                size="large"
              ></v-btn>
              <v-btn
                icon="mdi-twitter" aria-label="Twitter"
                variant="text"
                color="primary"
                size="large"
              ></v-btn>
              <v-btn
                icon="mdi-instagram" aria-label="Instagram"
                variant="text"
                color="primary"
                size="large"
              ></v-btn>
              <v-btn
                icon="mdi-linkedin" aria-label="LinkedIn"
                variant="text"
                color="primary"
                size="large"
              ></v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
// Get app version information
import { computed } from 'vue'
import { getAppVersion } from '@/utils/version'

const appVersionInfo = computed(() => getAppVersion())
const appVersion = computed(() => appVersionInfo.value.version)
const buildDate = computed(() => appVersionInfo.value.buildDate)
const environment = computed(() => appVersionInfo.value.environment)
</script>

<style scoped>
.v-card {
  border-radius: 8px;
}

.v-list-item {
  border-radius: 4px;
  transition: background-color 0.2s ease;
}

@media (hover: hover) and (pointer: fine) {
  .v-list-item:hover {
    background-color: rgb(var(--v-theme-surface-variant));
  }
}

.v-list-item:active {
  background-color: rgb(var(--v-theme-surface-variant));
}

.opacity-50 {
  opacity: 0.5;
}
</style> 