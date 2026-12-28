import { defineConfig } from 'vite'
import { playtestLog } from './dev/playtest.ts'

export default defineConfig({
  plugins: [playtestLog()],
  server: { watch: { ignored: ['**/.playtest/**'] } },
})
