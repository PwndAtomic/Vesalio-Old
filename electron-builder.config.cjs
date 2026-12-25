// electron-builder configuration. Every name comes from app.config.json (single source of truth).
const cfg = require('./app.config.json');

module.exports = {
  appId: cfg.appId,
  productName: cfg.fullName,
  copyright: 'OsteoAtlas - education only, not for diagnosis',
  directories: { output: 'release', buildResources: 'build' },
  files: ['dist/**/*', 'dist-electron/**/*', 'build/icon.ico', 'package.json', 'app.config.json'],
  // Only the files above and the extra resources below are packaged. sketchfab_token.txt, .env files and logs are never included.
  extraResources: [
    { from: 'data', to: 'data', filter: ['**/*.json'] },
    { from: 'models', to: 'models', filter: ['**/*.glb', '**/*.json', '**/*.txt', '!z-anatomy/*.json'] },
    { from: 'build/legal', to: 'legal' },
  ],
  publish: null, // no auto-update and no publishing: the app never contacts a server
  asar: true,
  compression: 'normal',
  win: {
    target: [{ target: 'nsis', arch: ['x64'] }, { target: 'portable', arch: ['x64'] }],
    icon: 'build/icon.ico',
    executableName: cfg.fileSafeName,
    artifactName: cfg.fileSafeName + '-${version}.${ext}',
    signAndEditExecutable: true,
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    deleteAppDataOnUninstall: false,
    createStartMenuShortcut: true,
    createDesktopShortcut: false,
    shortcutName: cfg.fullName,
    uninstallDisplayName: cfg.fullName,
    installerIcon: 'build/icon.ico',
    uninstallerIcon: 'build/icon.ico',
    installerHeaderIcon: 'build/icon.ico',
    include: 'build/installer.nsh',
    license: 'build/license.txt',
    artifactName: cfg.fileSafeName + '-Setup-${version}.${ext}',
  },
  portable: {
    artifactName: cfg.fileSafeName + '-Portable-${version}.${ext}',
  },
};
