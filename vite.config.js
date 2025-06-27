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
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    }
});
