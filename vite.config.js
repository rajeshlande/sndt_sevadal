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
            var versionPath = path.resolve(import.meta.dirname || process.cwd(), 'VERSION');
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
        minify: 'esbuild',
        rollupOptions: {
            output: {
                manualChunks: function(id) {
                    if (id.includes('node_modules')) {
                        if (id.includes('jspdf') || id.includes('jspdf-autotable')) {
                            return 'pdf-vendor';
                        }
                        if (id.includes('@supabase')) {
                            return 'supabase-vendor';
                        }
                        if (id.includes('vuetify')) {
                            return 'vuetify-vendor';
                        }
                        if (id.includes('/vue/') || id.includes('vue-router') || id.includes('/pinia/')) {
                            return 'vue-vendor';
                        }
                    }
                },
                chunkFileNames: 'assets/js/[name]-[hash].js',
                entryFileNames: 'assets/js/[name]-[hash].js',
                assetFileNames: 'assets/[ext]/[name]-[hash].[ext]'
            }
        },
        chunkSizeWarningLimit: 1500,
        reportCompressedSize: false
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
