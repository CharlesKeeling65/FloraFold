"""Create the public Xcode project and check the exact iPhone/iPad release set."""
import hashlib
import json
import plistlib
import stat
import struct
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

IOS = Path(__file__).resolve().parent
ROOT = IOS.parents[1]
OUT = ROOT / 'dist/mobile'
VERSION = '0.12.0'
APP_ID = 'io.github.charleskeeling65.florafold'
BUILD = '1200'
# Digest of the reviewed files.json. It covers all paths, all 263 SHA-256
# digests and the runtime version. Do not regenerate it from incoming assets.
MANIFEST = '479ef8f7daee2449dd3d539c7e63518f4c2b153a288807fcaac61193610a736b'
BASE = 'FloraFold-' + VERSION + '-iOS'
DEVICE, SIM, SOURCE = (BASE + suffix for suffix in
                       ('-unsigned.ipa', '-Simulator.zip', '-Xcode.zip'))
PACKAGES = (DEVICE, SIM, SOURCE)
PROJECT = 'FloraFold.xcodeproj/project.pbxproj'
SOURCES = (
    'App/FloraFold.swift', 'App/Resources.swift', 'App/StudioWebView.swift',
    'App/FileExport.swift', 'Info.plist', 'Tests/OfflineUITests.swift', PROJECT,
    'FloraFold.xcodeproj/xcshareddata/xcschemes/FloraFold.xcscheme',
    'Assets.xcassets/Contents.json', 'Assets.xcassets/AppIcon.appiconset/Contents.json',
    'Assets.xcassets/AppIcon.appiconset/FloraFold.png', 'README.md',
)
APP_FILES = {'FloraFold', 'Info.plist', 'PkgInfo', 'Assets.car',
             'AppIcon60x60@2x.png', 'AppIcon76x76@2x~ipad.png'}


def require(value, message):
    if not value:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def sources():
    files = {name: IOS / name for name in SOURCES}
    files['LICENSE'] = ROOT / 'LICENSE'
    for name, path in files.items():
        require(path.is_file() and path.resolve() == path, 'Unexpected source ' + name)
    settings = files[PROJECT].read_text()
    for key in (f'CURRENT_PROJECT_VERSION = {BUILD};', f'MARKETING_VERSION = {VERSION};',
                f'PRODUCT_BUNDLE_IDENTIFIER = {APP_ID};', 'IPHONEOS_DEPLOYMENT_TARGET = 17.0;'):
        require(settings.count(key) == 2, 'Wrong Xcode setting ' + key)
    require(settings.count('TARGETED_DEVICE_FAMILY = "1,2";') == 4, 'Universal target missing')
    require(all(key not in settings for key in ('DEVELOPMENT_TEAM', 'PROVISIONING_PROFILE',
                                                 'CODE_SIGN_IDENTITY')), 'Signing configuration')
    require(plistlib.loads(files['Info.plist'].read_bytes())['CFBundleDisplayName'] == 'FloraFold',
            'Preview name in release')
    return files


def manifest(data):
    require(digest(data) == MANIFEST, 'Unreviewed runtime manifest')
    value = json.loads(data)
    files = value['files']
    require(value['version'] == VERSION and len(files) == 263 and 'transfer.js' in files,
            'Wrong runtime or missing backup component')
    return {'Studio/' + path: sha for path, sha in files.items()} | {'Studio/files.json': MANIFEST}


def make_source():
    paths = sources()
    runtime = manifest((IOS / 'Studio/files.json').read_bytes())
    for name in runtime:
        file = IOS / name
        require(file.is_file() and file.resolve() == file, name)
        paths[name] = file
    OUT.mkdir(parents=True, exist_ok=True)
    # Include only the enumerated inputs. No user settings, DerivedData, logs,
    # certificates, sample backups, temporary export directories or Git files.
    with ZipFile(OUT / SOURCE, 'w') as z:
        for name, file in sorted(paths.items()):
            info = ZipInfo('FloraFold/' + name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            z.writestr(info, file.read_bytes(), compress_type=ZIP_DEFLATED)
    verify(OUT / SOURCE)


def check_app(z, prefix, device):
    info = plistlib.loads(z.read(prefix + 'Info.plist'))
    for key, expected in {
        'CFBundleExecutable': 'FloraFold', 'CFBundleIdentifier': APP_ID,
        'CFBundleDisplayName': 'FloraFold', 'CFBundleShortVersionString': VERSION,
        'CFBundleVersion': BUILD, 'UIDeviceFamily': [1, 2], 'MinimumOSVersion': '17.0',
        'CFBundleSupportedPlatforms': ['iPhoneOS' if device else 'iPhoneSimulator'],
    }.items():
        require(info.get(key) == expected, f'Unexpected {key}: {info.get(key)}')
    exe = prefix + 'FloraFold'
    require(z.getinfo(exe).external_attr >> 16 & 0o111, 'App has no executable bit')
    if device:
        # A thin 64-bit arm64 iOS executable, without even an ad-hoc signature.
        binary = z.read(exe)
        magic, cpu, _, kind, count, size = struct.unpack_from('<6I', binary)
        require((magic, cpu, kind) == (0xfeedfacf, 0x0100000c, 2), 'Expected ARM64 MH_EXECUTE')
        offset = 32
        for _ in range(count):
            command, length = struct.unpack_from('<II', binary, offset)
            require(length >= 8 and command != 0x1d, 'Invalid or signed device executable')
            offset += length
        require(offset == 32 + size and offset <= len(binary), 'Invalid Mach-O command size')


def verify(path):
    require(path.name in PACKAGES and path.resolve() == path, 'Unknown archive')
    source = path.name == SOURCE
    device = path.name == DEVICE
    prefix = 'FloraFold/' if source else ('Payload/' if device else '') + 'FloraFold.app/'
    with ZipFile(path) as z:
        names = set()
        for entry in z.infolist():
            name = entry.filename
            require(name not in names and '\\' not in name and
                    not {'', '.', '..'}.intersection(name.rstrip('/').split('/')) and
                    stat.S_IFMT(entry.external_attr >> 16) in (0, stat.S_IFREG, stat.S_IFDIR)
                    and not (entry.flag_bits & 1), 'Invalid ZIP entry ' + name)
            names.add(name)
        files = {n for n in names if not n.endswith('/')}
        directories = {n[:i + 1] for n in files for i, c in enumerate(n) if c == '/'}
        require((names - files) <= directories, 'Unexpected directory')
        runtime = manifest(z.read(prefix + 'Studio/files.json'))
        expected = set(runtime)
        if source:
            for name, file in sources().items():
                expected.add(name)
                require(z.read(prefix + name) == file.read_bytes(), 'Source drift ' + name)
        else:
            expected |= APP_FILES
            if not device:
                expected |= {f for f in ('FloraFold.debug.dylib', '__preview.dylib')
                             if prefix + f in files}
            check_app(z, prefix, device)
        require(files == {prefix + n for n in expected}, 'Missing or extra archive contents')
        for name, sha in runtime.items():
            require(digest(z.read(prefix + name)) == sha, 'Runtime drift ' + name)
        require(z.testzip() is None, 'ZIP integrity failure')
    print('OK', path.name, '263 runtime files, verified package contents')


def verify_set(directory, seal=False):
    files = {p.name for p in directory.iterdir()}
    require(files == set(PACKAGES) | (set() if seal else {'SHA256SUMS'}), 'Unexpected release set')
    sums = ''
    for name in PACKAGES:
        path = directory / name
        verify(path)
        sums += digest(path.read_bytes()) + '  ' + name + '\n'
    output = directory / 'SHA256SUMS'
    if seal:
        output.write_text(sums)
    require(output.resolve() == output and output.read_bytes() == sums.encode(), 'Wrong checksums')
    print('SHA256SUMS', digest(sums.encode()))


if __name__ == '__main__':
    require(json.loads((ROOT / 'package.json').read_text())['version'] == VERSION, 'Wrong version')
    if sys.argv[1:] == ['source']:
        make_source()
    elif sys.argv[1:] == ['seal']:
        verify_set(OUT, seal=True)
    elif sys.argv[1:] == ['verify']:
        verify_set(OUT)
    else:
        sys.exit('Use source, seal or verify')
