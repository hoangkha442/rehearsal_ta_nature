import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

// Carry the dependencies' copyright and font notices inside the portable HTML.
const licenses = ['@fontsource-variable/lora','@fontsource/be-vietnam-pro','three','react','react-dom','scheduler']
  .map(pkg => pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .join('\n\n')

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), {
    name: 'offline-notices',
    transformIndexHtml(html) {
      return html.replace('</body>', '<script type="text/plain" id="licenses">' + licenses + '</script></body>')
    }
  }],
  build: { target: 'es2020' }
})
