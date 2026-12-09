project('shade-shell', version: '0.1.0')

app_id = 'com.caioasmuniz.shade_shell'
name = meson.project_name()
version = meson.project_version()

prefix = get_option('prefix')
datadir = prefix / get_option('datadir')
libdir = prefix / get_option('libdir')
bindir = prefix / get_option('bindir')

gnim = find_program('gnim', 'node_modules/.bin/gnim')

bundle = custom_target(
  command: [gnim, 'bundle', meson.project_source_root() / 'src' / 'main.tsx',
            '--id', app_id, '-o', '@OUTPUT@'],
  output: 'gresource',
  install: true,
  install_dir: datadir / app_id,
)

custom_target(
  command: [gnim, 'exe', datadir / app_id / 'gresource',
            '-o', '@OUTPUT@', '--id', app_id,
            '--prefix', prefix, '--datadir', datadir, '--libdir', libdir],
  output: name,
  install: true,
  install_dir: bindir,
  depends: bundle,
)

custom_target(
  command: [gnim, 'schemas', meson.project_source_root() / 'src' / 'lib',
            '-o', 'schemas', '--compile'],
  output: 'schemas',
  install: true,
  install_dir: datadir / 'glib-2.0',
)

configure_file(
  input: 'data/desktop.in.desktop',
  output: app_id + '.desktop',
  configuration: {
    'exe': bindir / name + ' toggle settings',
    'name': name + 'settings',
    'comment': 'open shade settings'},
  install: true,
  install_dir: datadir / 'applications',
)

install_data(
  ['data/wp-day.jpg', 'data/wp-night.jpg'],
  install_dir: datadir / 'shade-shell',
)

import('gnome').post_install(
  # gtk_update_icon_cache: true,
  glib_compile_schemas: true,
  update_desktop_database: true,
)
