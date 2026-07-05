import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// 与 vite.config.ts 共用 React 插件管线，保证 *.test.tsx 的 TSX 转换一致。
// 纯函数 / Zustand store 测试不依赖 DOM，使用 node 环境以保持最快且最确定性的执行。
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // 测试中避免因未处理 rejection 而静默通过
    dangerouslyIgnoreUnhandledErrors: false,
  },
})
