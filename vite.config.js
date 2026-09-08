import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import VueDevTools from 'vite-plugin-vue-devtools';
import { fileURLToPath, URL } from 'node:url';
import fs from 'fs';
import path from 'path';
// Plugin to read version from VERSION file
function versionPlugin() {
    return {
        name: 'version-plugin',
        config: function () {
            var versionPath = path.resolve(__dirname, 'VERSION');
            var version = '0.0.1';
            try {
                if (fs.existsSync(versionPath)) {
                    version = fs.readFileSync(versionPath, 'utf8').trim();
                }
            }
            catch (error) {
                console.warn('Could not read VERSION file:', error);
            }
            var buildDate = new Date().toISOString().split('T')[0];
            var environment = process.env.NODE_ENV || 'development';
            return {
                define: {
                    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
                    'import.meta.env.VITE_BUILD_DATE': JSON.stringify(buildDate),
                    'import.meta.env.VITE_ENV': JSON.stringify(environment)
                }
            };
        }
    };
}
// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        VueDevTools(),
        versionPlugin()
    ],
    build: {
        target: 'esnext',
        minify: 'terser',
        terserOptions: {
            compress: {
                drop_console: true,
                drop_debugger: true,
                pure_funcs: ['console.log', 'console.info', 'console.debug']
            }
        },
        rollupOptions: {
            output: {
                manualChunks: {
                    'vue-vendor': ['vue', 'vue-router', 'pinia'],
                    'vuetify-vendor': ['vuetify'],
                    'supabase-vendor': ['@supabase/supabase-js'],
                    'chart-vendor': ['chart.js', 'vue-chartjs'],
                    'pdf-vendor': ['jspdf', 'jspdf-autotable']
                },
                chunkFileNames: 'assets/js/[name]-[hash].js',
                entryFileNames: 'assets/js/[name]-[hash].js',
                assetFileNames: 'assets/[ext]/[name]-[hash].[ext]'
            }
        },
        chunkSizeWarningLimit: 1000
    },
    optimizeDeps: {
        include: [
            'vue',
            'vue-router',
            'pinia',
            'vuetify',
            'vuetify/components/VOverlay',
            'vuetify/components/VDialog',
            'vuetify/components/VMenu',
            'vuetify/components/VSelect',
            'vuetify/components/VTooltip'
        ]
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    }
});
