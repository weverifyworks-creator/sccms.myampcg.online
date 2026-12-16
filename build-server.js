import * as esbuild from 'esbuild';

async function build() {
  try {
    await esbuild.build({
      entryPoints: ['server.ts'],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile: 'dist/server.js',
      external: [
        'express',
        'multer',
        'nodemailer',
        'axios',
        'stripe',
        'mysql2',
        'firebase',
        'vite',
        'path',
        'fs',
        'url'
      ],
      banner: {
        js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
      },
      // Ensure we don't bundle node_modules that are already external
      packages: 'external',
    });
    console.log('Server bundled successfully');
  } catch (error) {
    console.error('Server bundle failed:', error);
    process.exit(1);
  }
}

build();
