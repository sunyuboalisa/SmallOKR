import {
  normalizePath,
  transformWithEsbuild,
  defineConfig,
  loadEnv,
} from 'vite';

const extensions = [
  '.web.tsx',
  '.web.ts',
  '.web.jsx',
  '.web.js',
  '.mjs',
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
  '.json',
];
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), ['API_', 'USER_API_']);
  if (!env.API_BASE_URL && !env.API_HOST) env.API_BASE_URL = '/';
  const keys = [
    'API_BASE_URL',
    'API_HOST',
    'API_SCHEME',
    'API_PORT',
    'USER_API_BASE_URL',
  ];
  return {
    build: { commonjsOptions: { transformMixedEsModules: true } },
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    define: { __DEV__: command === 'serve', global: 'globalThis' },
    resolve: {
      alias: [
        ...['Ionicons', 'AntDesign'].map(name => ({
          find: 'react-native-vector-icons/' + name,
          replacement: normalizePath(process.cwd()) + '/web/' + name + '.jsx',
        })),
        { find: /^react-native$/, replacement: 'react-native-web' },
      ],
      extensions,
    },
    optimizeDeps: {
      esbuildOptions: {
        resolveExtensions: extensions,
        loader: { '.js': 'jsx' },
      },
    },
    plugins: [
      {
        enforce: 'pre',
        transform(code, id) {
          if (id.includes('/react-native-chart-kit/') && id.endsWith('.js'))
            return transformWithEsbuild(code, id, {
              loader: 'jsx',
              jsx: 'automatic',
            });
        },
        name: 'smallokr-web',
        resolveId(id) {
          if (['@env', 'react-native-get-random-values'].includes(id))
            return '\0' + id;
        },
        load(id) {
          if (id === '\0@env')
            return keys
              .map(
                key =>
                  'export const ' +
                  key +
                  '=' +
                  JSON.stringify(env[key] || '') +
                  ';',
              )
              .join('\n');
          if (id === '\0react-native-get-random-values') return 'export {}';
        },
      },
    ],
  };
});
